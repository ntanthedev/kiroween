// Feature: case-02-rewind-and-notebook, Property 2: Pause-freeze timing equivalence
//
// For any `Case02SequenceKind` definition and any total unpaused running duration
// `T >= 0`, the set of reached steps and `elapsedMs()` after `T ms` of unpaused time
// are identical regardless of how many `pause()` / `resume()` intervals of arbitrary
// duration are inserted, and zero steps or clock milliseconds advance while `held`.
//
// **Validates: Requirements R5.3**
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { createFakeCase02Audio } from '../__fixtures__/FakeCase02Audio';
import { createFakeClock } from '../__fixtures__/FakeClock';
import { CASE02_SEQUENCE_ORDER, CASE02_SEQUENCES, type Case02SequenceDef } from '../sequences';
import { createCase02Sequencer } from '../sequencer';

type Segment =
  | { readonly kind: 'run'; readonly ms: number }
  | {
      readonly kind: 'hold';
      readonly ms: number;
      readonly pauses: 1 | 2;
      readonly resumes: 1 | 2;
    };

type ReachEntry = {
  readonly index: number;
  readonly id: string;
  readonly atRunningMs: number;
};

const sequenceDefArb: fc.Arbitrary<Case02SequenceDef> = fc.oneof(
  fc.constantFrom(...CASE02_SEQUENCE_ORDER).map((kind) => CASE02_SEQUENCES[kind]),
  fc
    .tuple(
      fc.constantFrom(...CASE02_SEQUENCE_ORDER),
      fc.array(fc.integer({ min: 0, max: 5000 }), { minLength: 1, maxLength: 8 }),
    )
    .map(([kind, offsets]) => ({
      kind,
      steps: [...offsets]
        .sort((a, b) => a - b)
        .map((atMs, index) => ({
          id: `s${index}`,
          atMs,
          ...(index === 1 ? { cues: [{ cue: 'tapeSeekSweep' as const }] } : {}),
        })),
    })),
);

const segmentArb: fc.Arbitrary<Segment> = fc.oneof(
  fc.record({ kind: fc.constant('run' as const), ms: fc.integer({ min: 0, max: 2500 }) }),
  fc.record({
    kind: fc.constant('hold' as const),
    ms: fc.integer({ min: 0, max: 25_000 }),
    pauses: fc.constantFrom(1 as const, 2 as const),
    resumes: fc.constantFrom(1 as const, 2 as const),
  }),
);

const scheduleArb = fc.array(segmentArb, { minLength: 0, maxLength: 14 });

function totalRunningMs(schedule: readonly Segment[]): number {
  let sum = 0;
  for (const seg of schedule) {
    if (seg.kind === 'run') sum += seg.ms;
  }
  return sum;
}

function expectedReached(def: Case02SequenceDef, totalMs: number) {
  return def.steps
    .map((step, index) => ({ index, id: step.id, atMs: step.atMs }))
    .filter((entry) => entry.atMs <= totalMs);
}

function runSchedule(def: Case02SequenceDef, schedule: readonly Segment[]) {
  const clock = createFakeClock();
  const audio = createFakeCase02Audio(clock);
  const reached: ReachEntry[] = [];
  let held = false;
  let reachedWhileHeld = 0;
  let heldInvariantsOk = true;
  let accruedBeforeSegment = 0;
  let segmentStartedAt = 0;
  const runningNow = () => accruedBeforeSegment + (clock.now() - segmentStartedAt);

  const sequencer = createCase02Sequencer({
    def,
    runId: 1,
    isCurrentRun: () => true,
    getReduceEffects: () => false,
    clock,
    audio,
    onStep: (index, step) => {
      if (held) reachedWhileHeld += 1;
      reached.push({ index, id: step.id, atRunningMs: runningNow() });
    },
  });

  segmentStartedAt = clock.now();
  sequencer.start();

  for (const seg of schedule) {
    if (seg.kind === 'run') {
      clock.advance(seg.ms);
      continue;
    }
    accruedBeforeSegment = runningNow();
    for (let i = 0; i < seg.pauses; i += 1) sequencer.pause();
    held = true;
    const elapsedAtPause = sequencer.elapsedMs();
    const audioPosAtPause = audio.handles.map((h) => h.positionMs);
    if (sequencer.status !== 'held' && sequencer.status !== 'done') {
      heldInvariantsOk = false;
    }
    if (clock.pendingCount !== 0) {
      heldInvariantsOk = false;
    }

    clock.advance(seg.ms);

    if (sequencer.elapsedMs() !== elapsedAtPause) {
      heldInvariantsOk = false;
    }
    if (audio.handles.some((h, idx) => h.positionMs !== audioPosAtPause[idx])) {
      heldInvariantsOk = false;
    }
    if (clock.pendingCount !== 0) {
      heldInvariantsOk = false;
    }

    held = false;
    segmentStartedAt = clock.now();
    for (let i = 0; i < seg.resumes; i += 1) sequencer.resume();
  }

  return {
    reached,
    reachedWhileHeld,
    heldInvariantsOk,
    finalElapsedMs: sequencer.elapsedMs(),
    finalReachedIndex: sequencer.reached,
  };
}

describe('Property 2: Pause-freeze timing equivalence (0 ms drift)', () => {
  it('reaches identical steps at exact unpaused offsets with zero drift across arbitrary pauses', () => {
    fc.assert(
      fc.property(sequenceDefArb, scheduleArb, (def, schedule) => {
        const totalMs = totalRunningMs(schedule);
        const expected = expectedReached(def, totalMs);

        const withPauses = runSchedule(def, schedule);
        const continuous = runSchedule(def, [{ kind: 'run', ms: totalMs }]);

        for (const res of [withPauses, continuous]) {
          expect(res.reached.map(({ index, id }) => ({ index, id }))).toEqual(
            expected.map(({ index, id }) => ({ index, id })),
          );
          for (const entry of res.reached) {
            expect(entry.atRunningMs).toBe(def.steps[entry.index]?.atMs);
          }
          expect(res.finalReachedIndex).toBe(expected.length - 1);
          expect(res.reachedWhileHeld).toBe(0);
          expect(res.heldInvariantsOk).toBe(true);
        }

        if (expected.length < def.steps.length) {
          expect(withPauses.finalElapsedMs).toBe(totalMs);
          expect(continuous.finalElapsedMs).toBe(totalMs);
        } else {
          const endMs = def.steps.at(-1)?.atMs ?? 0;
          expect(withPauses.finalElapsedMs).toBe(endMs);
          expect(continuous.finalElapsedMs).toBe(endMs);
        }
      }),
      { numRuns: 200 },
    );
  });
});
