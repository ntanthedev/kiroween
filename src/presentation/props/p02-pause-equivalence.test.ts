// Feature: rewind-and-debrief, Property 2: Pause does not change what is reached
// For any sequence definition and any total running time T, the steps reached
// after T ms of running time are the same whatever the number, position and
// length of the pauses inserted, and no step is reached while the sequence is
// held.
//
// **Validates: Requirements 5.3, 9.11**
//
// How the test works:
//
// - The sequence definition is random: 0 to 8 steps with random offsets (equal
//   offsets and offset 0 allowed), sorted so that `atMs` never decreases.
// - A schedule is a list of segments. A `run` segment advances the FakeClock
//   with the sequencer running. A `hold` segment pauses (once or twice in a
//   row), advances the clock by any length, then resumes (once or twice in a
//   row). T is the sum of the `run` lengths, so it is known before the run.
// - The expected steps are written out by the test from the definition: the
//   steps whose offset is <= T, in index order. The production sequencer is
//   never asked what it should have reached.
// - The same definition also runs once with no pause at all; both runs must
//   reach exactly the expected steps.
// - The test keeps its own running-time total. Each step must be reached at the
//   moment the total equals its offset, so a hold that moved a step earlier or
//   later is caught, not only a hold that lost a step.
// - While a hold segment runs, `held` is true. No step may be reached then, the
//   sequencer reports `held` and keeps no timer.
// - A non-vacuity test counts the schedules with holds, with a hold that
//   covers a step offset, and the definitions whose steps all fall inside T.
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { createSilentAudioPort } from '../ports';
import { createSequencer, type SequenceDef } from '../sequencer';
import { createFakeClock } from '../__fixtures__/FakeClock';

type Segment =
  | { readonly kind: 'run'; readonly ms: number }
  | { readonly kind: 'hold'; readonly ms: number; readonly pauses: 1 | 2; readonly resumes: 1 | 2 };

type Reach = { readonly index: number; readonly id: string; readonly atRunningMs: number };

type Outcome = {
  readonly reached: readonly Reach[];
  readonly reachedWhileHeld: number;
  readonly heldStatusOk: boolean;
  readonly heldTimersOk: boolean;
  readonly finalElapsed: number;
  readonly finalReachedIndex: number;
};

const defArb: fc.Arbitrary<SequenceDef> = fc
  .array(fc.integer({ min: 0, max: 5000 }), { minLength: 0, maxLength: 8 })
  .map((offsets) => ({
    kind: 'beat2' as const,
    steps: [...offsets]
      .sort((a, b) => a - b)
      .map((atMs, index) => ({ id: `s${index}`, atMs })),
  }));

const segmentArb: fc.Arbitrary<Segment> = fc.oneof(
  fc.record({ kind: fc.constant('run' as const), ms: fc.integer({ min: 0, max: 3000 }) }),
  fc.record({
    kind: fc.constant('hold' as const),
    ms: fc.integer({ min: 0, max: 20_000 }),
    pauses: fc.constantFrom(1 as const, 2 as const),
    resumes: fc.constantFrom(1 as const, 2 as const),
  }),
);

const scheduleArb = fc.array(segmentArb, { minLength: 0, maxLength: 14 });

function totalRunning(schedule: readonly Segment[]): number {
  let total = 0;
  for (const segment of schedule) if (segment.kind === 'run') total += segment.ms;
  return total;
}

/** The expected result, from the definition alone. */
function expectedReach(def: SequenceDef, totalMs: number): { index: number; id: string }[] {
  const out: { index: number; id: string }[] = [];
  def.steps.forEach((step, index) => {
    if (step.atMs <= totalMs) out.push({ index, id: step.id });
  });
  return out;
}

function play(def: SequenceDef, schedule: readonly Segment[]): Outcome {
  const clock = createFakeClock();
  const reached: Reach[] = [];
  let held = false;
  let reachedWhileHeld = 0;
  let heldStatusOk = true;
  let heldTimersOk = true;
  // The test's own running time: the total of the finished run segments plus
  // the part of the current run segment that has gone by.
  let runBase = 0;
  let segmentStart = 0;
  const runningNow = (): number => runBase + (clock.now() - segmentStart);

  const sequencer = createSequencer({
    def,
    runId: 1,
    isCurrentRun: () => true,
    clock,
    audio: createSilentAudioPort(),
    onStep: (index, step) => {
      if (held) reachedWhileHeld += 1;
      reached.push({ index, id: step.id, atRunningMs: runningNow() });
    },
  });

  segmentStart = clock.now();
  sequencer.start();
  for (const segment of schedule) {
    if (segment.kind === 'run') {
      clock.advance(segment.ms);
      continue;
    }
    runBase = runningNow();
    for (let i = 0; i < segment.pauses; i += 1) sequencer.pause();
    held = true;
    if (sequencer.status !== 'held' && sequencer.status !== 'done') heldStatusOk = false;
    if (clock.pendingCount !== 0) heldTimersOk = false;
    clock.advance(segment.ms);
    if (sequencer.status !== 'held' && sequencer.status !== 'done') heldStatusOk = false;
    if (clock.pendingCount !== 0) heldTimersOk = false;
    held = false;
    segmentStart = clock.now();
    for (let i = 0; i < segment.resumes; i += 1) sequencer.resume();
  }

  return {
    reached,
    reachedWhileHeld,
    heldStatusOk,
    heldTimersOk,
    finalElapsed: sequencer.elapsedMs(),
    finalReachedIndex: sequencer.reached,
  };
}

describe('Property 2: pause does not change what is reached', () => {
  it('reaches the same steps, at the same running times, whatever the pauses', () => {
    fc.assert(
      fc.property(defArb, scheduleArb, (def, schedule) => {
        const totalMs = totalRunning(schedule);
        const expected = expectedReach(def, totalMs);

        const paused = play(def, schedule);
        const unpaused = play(def, [{ kind: 'run', ms: totalMs }]);

        for (const outcome of [paused, unpaused]) {
          expect(outcome.reached.map(({ index, id }) => ({ index, id }))).toEqual(expected);
          // Each step is reached when the running time equals its offset.
          for (const entry of outcome.reached) {
            expect(entry.atRunningMs).toBe(def.steps[entry.index]?.atMs);
          }
          expect(outcome.finalReachedIndex).toBe(expected.length - 1);
          expect(outcome.reachedWhileHeld).toBe(0);
          expect(outcome.heldStatusOk).toBe(true);
          expect(outcome.heldTimersOk).toBe(true);
        }
        // The elapsed presentation time counts running time only, until the sequence is done.
        if (expected.length < def.steps.length) {
          expect(paused.finalElapsed).toBe(totalMs);
          expect(unpaused.finalElapsed).toBe(totalMs);
        }
      }),
      { numRuns: 300 },
    );
  });

  it('reaches nothing while held, however long the hold lasts', () => {
    fc.assert(
      fc.property(
        defArb,
        fc.integer({ min: 0, max: 6000 }),
        fc.integer({ min: 0, max: 1_000_000 }),
        (def, beforeMs, holdMs) => {
          const result = play(def, [
            { kind: 'run', ms: beforeMs },
            { kind: 'hold', ms: holdMs, pauses: 1, resumes: 1 },
          ]);
          expect(result.reachedWhileHeld).toBe(0);
          expect(result.reached.map(({ id }) => id)).toEqual(
            expectedReach(def, beforeMs).map(({ id }) => id),
          );
        },
      ),
      { numRuns: 200 },
    );
  });

  it('is not vacuous: the generated cases include holds that cover step offsets', () => {
    let withHold = 0;
    let holdCoversStep = 0;
    let allStepsInside = 0;
    let someStepsOutside = 0;
    const samples = fc.sample(fc.tuple(defArb, scheduleArb), { numRuns: 300, seed: 42 });
    for (const [def, schedule] of samples) {
      const totalMs = totalRunning(schedule);
      if (schedule.some((segment) => segment.kind === 'hold')) withHold += 1;
      let runSoFar = 0;
      let covers = false;
      for (const segment of schedule) {
        if (segment.kind === 'run') {
          runSoFar += segment.ms;
        } else if (segment.ms > 0 && def.steps.some((step) => step.atMs > runSoFar && step.atMs <= totalMs)) {
          covers = true;
        }
      }
      if (covers) holdCoversStep += 1;
      if (def.steps.length > 0 && def.steps.every((step) => step.atMs <= totalMs)) allStepsInside += 1;
      if (def.steps.some((step) => step.atMs > totalMs)) someStepsOutside += 1;
    }
    expect(withHold).toBeGreaterThanOrEqual(100);
    expect(holdCoversStep).toBeGreaterThanOrEqual(50);
    expect(allStepsInside).toBeGreaterThanOrEqual(10);
    expect(someStepsOutside).toBeGreaterThanOrEqual(10);
  });
});
