// Feature: rewind-and-debrief, Property 1: A sequence never replays a step
// For any sequence definition, any run, any interleaving of clock advances,
// pauses, resumes, duplicate `start` calls and duplicate SCARE_05 deliveries of
// the same `EventId`, each step is reached at most once, steps are reached in
// index order, and `reached` never decreases.
//
// **Validates: Requirements 3.6, 9.11, 9.14**
//
// How the test works:
//
// - Property A drives one Sequencer (real sequence tables and random ones, with
//   equal and zero `atMs` values) over a FakeClock. A small model keeps its own
//   count of the milliseconds the sequence has been running (idle and held time
//   does not count) and, after every operation, the test expects `reached` to
//   be the number of steps with `atMs <= model time`, minus one. The model uses
//   plain arithmetic on the step table, not the Sequencer. The `onStep` log must
//   be exactly 0, 1, 2, ... with the right step each time, and the audio port
//   must have been asked for exactly the cues of the reached steps, once each.
// - Property B drives the real controller through the harness (real store, real
//   contract, FakeClock, FakeAudio) from the all-solved ACT2 state. The
//   operations press the Reconstruct_Action (a duplicate press does nothing),
//   deliver the recorded SCARE_05 event again, advance time and open or close
//   the Pause_Menu. The `step.set` log must show the rewind starting once, its
//   index never going down or skipping, and each rewind cue played once.
// - Two fixed tests pin the literal values the properties are built on.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { EngineEvent } from '../../engine';
import { createFakeAudio } from '../__fixtures__/FakeAudio';
import { createFakeClock } from '../__fixtures__/FakeClock';
import { createHarness } from '../__fixtures__/harness';
import type { CueId } from '../ports';
import { createSequencer } from '../sequencer';
import { SEQUENCES, type SequenceDef, type StepDef } from '../sequences';

const NUM_RUNS = 200;
const TIMEOUT_MS = 60_000;

// --- Property A: the Sequencer --------------------------------------------

type SeqOp =
  | { readonly op: 'advance'; readonly ms: number }
  | { readonly op: 'pause' }
  | { readonly op: 'resume' }
  | { readonly op: 'start' };

const seqOpArb: fc.Arbitrary<SeqOp> = fc.oneof(
  { weight: 5, arbitrary: fc.integer({ min: 0, max: 3000 }).map((ms): SeqOp => ({ op: 'advance', ms })) },
  { weight: 2, arbitrary: fc.constant<SeqOp>({ op: 'pause' }) },
  { weight: 2, arbitrary: fc.constant<SeqOp>({ op: 'resume' }) },
  { weight: 2, arbitrary: fc.constant<SeqOp>({ op: 'start' }) },
);

const cueArb: fc.Arbitrary<CueId> = fc.constantFrom<CueId>('messagePing', 'ting', 'frozenThud');

/** Steps with non-decreasing `atMs`, zero and equal times included; 0 to 8 steps. */
const randomDefArb: fc.Arbitrary<SequenceDef> = fc
  .array(
    fc.record({
      gap: fc.integer({ min: 0, max: 1500 }),
      cues: fc.array(cueArb, { maxLength: 2 }),
    }),
    { maxLength: 8 },
  )
  .map((rows) => {
    let at = 0;
    const steps: StepDef[] = rows.map((row, index) => {
      at += row.gap;
      return { id: `s${index}`, atMs: at, cues: row.cues.map((cue) => ({ cue })) };
    });
    return { kind: 'rewind', steps };
  });

const realDefArb: fc.Arbitrary<SequenceDef> = fc.constantFrom(
  SEQUENCES.rewind,
  SEQUENCES.beat1Result,
  SEQUENCES.beat2,
  SEQUENCES.beat3,
  SEQUENCES.beat4,
  SEQUENCES.consequence,
);

const defArb: fc.Arbitrary<SequenceDef> = fc.oneof(realDefArb, randomDefArb);

const seqOpsArb: fc.Arbitrary<SeqOp[]> = fc.array(seqOpArb, { maxLength: 40, size: 'max' });

describe('Property 1 (sequencer): a sequence never replays a step', () => {
  test.prop([defArb, seqOpsArb], { numRuns: NUM_RUNS })(
    'each step is reached once, in order, and reached never decreases',
    (def, ops) => {
      const clock = createFakeClock();
      const audio = createFakeAudio(clock);
      const log: { index: number; id: string }[] = [];
      const sequencer = createSequencer({
        def,
        runId: 1,
        isCurrentRun: (runId) => runId === 1,
        clock,
        audio,
        onStep: (index, step) => log.push({ index, id: step.id }),
      });

      // The model: milliseconds of running time, and whether the sequence runs.
      let started = false;
      let held = false;
      let modelMs = 0;
      let previousReached = -1;

      const check = (): void => {
        const due = def.steps.filter((step) => step.atMs <= modelMs).length;
        const expected = started ? due - 1 : -1;
        expect(sequencer.reached).toBe(expected);
        expect(sequencer.reached).toBeGreaterThanOrEqual(previousReached);
        previousReached = sequencer.reached;
        expect(log.map((entry) => entry.index)).toEqual(Array.from({ length: expected + 1 }, (_, i) => i));
        for (const entry of log) expect(entry.id).toBe(def.steps[entry.index]?.id);
        const cueCount = def.steps.slice(0, expected + 1).reduce((sum, step) => sum + (step.cues?.length ?? 0), 0);
        expect(audio.handles).toHaveLength(cueCount);
      };

      check();
      for (const op of ops) {
        const finished = started && def.steps.every((step) => step.atMs <= modelMs);
        if (op.op === 'advance') {
          clock.advance(op.ms);
          if (started && !held) modelMs += op.ms;
        } else if (op.op === 'start') {
          sequencer.start();
          started = true;
        } else if (op.op === 'pause') {
          sequencer.pause();
          if (started && !finished) held = true;
        } else {
          sequencer.resume();
          if (started && !finished) held = false;
        }
        check();
      }
    },
    TIMEOUT_MS,
  );

  it('reaches the six rewind steps once each at the table times (literal values)', () => {
    const clock = createFakeClock();
    const audio = createFakeAudio(clock);
    const log: string[] = [];
    const sequencer = createSequencer({
      def: SEQUENCES.rewind,
      runId: 1,
      isCurrentRun: () => true,
      clock,
      audio,
      onStep: (index, step) => log.push(`${index}:${step.id}@${clock.now()}`),
    });
    sequencer.start();
    sequencer.start();
    clock.advance(1000);
    sequencer.pause();
    sequencer.pause();
    clock.advance(9000);
    sequencer.resume();
    sequencer.resume();
    clock.advance(10_000);
    sequencer.start();
    expect(log).toEqual([
      '0:cut@0',
      '1:noise@300',
      '2:breath@1000',
      '3:switch@10600',
      '4:relight@11800',
      '5:done@13000',
    ]);
    expect(audio.handles.map((handle) => handle.cue)).toEqual(['rewindCassette', 'heavyBreathing']);
    expect(sequencer.reached).toBe(5);
    expect(sequencer.status).toBe('done');
  });
});

// --- Property B: the controller and duplicate SCARE_05 --------------------

type CtlOp =
  | { readonly op: 'advance'; readonly ms: number }
  | { readonly op: 'reconstruct' }
  | { readonly op: 'dupScare' }
  | { readonly op: 'openPause' }
  | { readonly op: 'closePause' };

const ctlOpArb: fc.Arbitrary<CtlOp> = fc.oneof(
  { weight: 5, arbitrary: fc.integer({ min: 0, max: 2500 }).map((ms): CtlOp => ({ op: 'advance', ms })) },
  { weight: 3, arbitrary: fc.constant<CtlOp>({ op: 'reconstruct' }) },
  { weight: 3, arbitrary: fc.constant<CtlOp>({ op: 'dupScare' }) },
  { weight: 2, arbitrary: fc.constant<CtlOp>({ op: 'openPause' }) },
  { weight: 2, arbitrary: fc.constant<CtlOp>({ op: 'closePause' }) },
);

const ctlOpsArb: fc.Arbitrary<CtlOp[]> = fc.array(ctlOpArb, { maxLength: 30, size: 'max' });

function isScare05(event: EngineEvent): boolean {
  return event.kind === 'SCARE' && event.scare === 'SCARE_05';
}

describe('Property 1 (controller): a duplicate SCARE_05 does not replay the rewind', () => {
  test.prop([ctlOpsArb], { numRuns: NUM_RUNS })(
    'the rewind starts at most once and its index never goes down or skips',
    (ops) => {
      const harness = createHarness({ start: 'ACT2' });
      try {
        for (const op of ops) {
          if (op.op === 'advance') harness.advance(op.ms);
          else if (op.op === 'reconstruct') harness.reconstruct();
          else if (op.op === 'dupScare') {
            const event = harness.events.find(isScare05);
            if (event !== undefined) harness.deliverEvent(event);
          } else if (op.op === 'openPause') harness.openPause();
          else harness.closePause();
        }

        // Walk the step writes: -1 starts a sequence, then the index is the same
        // (a hold or a resume) or one more (a step reached).
        let starts = 0;
        let maxIndex = -2;
        for (const write of harness.stepWrites) {
          expect(write.ref).not.toBeNull();
          const ref = write.ref;
          if (ref === null) continue;
          expect(ref.kind).toBe('rewind');
          if (ref.index === -1) {
            starts += 1;
            expect(maxIndex).toBe(-2);
            expect(ref.status).toBe('running');
            maxIndex = -1;
          } else {
            expect([maxIndex, maxIndex + 1]).toContain(ref.index);
            maxIndex = Math.max(maxIndex, ref.index);
          }
        }
        const pressed = harness.events.some(isScare05);
        expect(starts).toBe(pressed ? 1 : 0);
        expect(maxIndex).toBeLessThanOrEqual(5);

        // Each cue of the rewind was started once at most.
        const count = (cue: CueId): number => harness.audio.handles.filter((handle) => handle.cue === cue).length;
        expect(count('rewindCassette')).toBeLessThanOrEqual(1);
        expect(count('heavyBreathing')).toBeLessThanOrEqual(1);
      } finally {
        harness.dispose();
      }
    },
    TIMEOUT_MS,
  );

  it('plays the rewind once through two duplicate deliveries (literal values)', () => {
    const harness = createHarness({ start: 'ACT2' });
    try {
      harness.reconstruct();
      const event = harness.events.find(isScare05);
      expect(event).toBeDefined();
      if (event === undefined) return;
      harness.deliverEvent(event);
      harness.advance(1500);
      harness.deliverEvent(event);
      harness.reconstruct();
      harness.advance(5000);
      harness.deliverEvent(event);
      const rewindIndexes = harness.stepWrites.map((write) => write.ref?.index);
      expect(rewindIndexes.filter((index) => index === -1)).toHaveLength(1);
      expect(rewindIndexes).toEqual([-1, 0, 1, 2, 3, 4, 5]);
      expect(harness.audio.handles.map((handle) => handle.cue)).toEqual(['rewindCassette', 'heavyBreathing']);
      expect(harness.step()).toEqual({ kind: 'rewind', index: 5, status: 'done' });
    } finally {
      harness.dispose();
    }
  });
});
