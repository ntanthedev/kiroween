// Feature: case-02-rewind-and-notebook, Property 1: Case02Sequencer monotonic step ordering and zero step replay
//
// For any `Case02SequenceKind` definition, any `runId`, and any arbitrary
// interleaving of `clock.advance(ms)`, `pause()`, `resume()`, duplicate `start()`
// calls, and duplicate `C2_SCARE_06` event deliveries with the same `EventId`,
// every step is reached at most once, in strictly increasing `0 .. steps.length - 1`
// order, and `reached` never decreases.
//
// **Validates: Requirements R3.1, R3.8, R5.3, R6.3**
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  getCase02RunId,
  type Case02Event,
  type Case02EventListener,
} from '../../../engine/case02';
import { createFakeCase02Audio } from '../__fixtures__/FakeCase02Audio';
import { createFakeClock } from '../__fixtures__/FakeClock';
import { createCase02PresentationHarness } from '../__fixtures__/harness';
import { CASE02_SEQUENCE_ORDER, CASE02_SEQUENCES } from '../sequences';
import { createCase02Sequencer } from '../sequencer';

type SeqCmd =
  | { readonly kind: 'start' }
  | { readonly kind: 'advance'; readonly ms: number }
  | { readonly kind: 'pause' }
  | { readonly kind: 'resume' };

const seqCmdArb: fc.Arbitrary<SeqCmd> = fc.oneof(
  fc.constant({ kind: 'start' as const }),
  fc.record({ kind: fc.constant('advance' as const), ms: fc.integer({ min: 0, max: 1500 }) }),
  fc.constant({ kind: 'pause' as const }),
  fc.constant({ kind: 'resume' as const }),
);

describe('Property 1: Case02Sequencer monotonic step ordering and zero step replay', () => {
  it('reaches each step at most once in strictly increasing 0..N-1 order with non-decreasing reached', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...CASE02_SEQUENCE_ORDER),
        fc.integer({ min: 1, max: 50 }),
        fc.array(seqCmdArb, { minLength: 1, maxLength: 20 }),
        (kind, runId, cmds) => {
          const def = CASE02_SEQUENCES[kind];
          const clock = createFakeClock();
          const audio = createFakeCase02Audio(clock);
          const firedIndices: number[] = [];

          const seq = createCase02Sequencer({
            def,
            runId,
            isCurrentRun: () => true,
            clock,
            audio,
            onStep: (idx) => firedIndices.push(idx),
          });

          let prevReached = seq.reached;
          seq.start();
          expect(seq.reached).toBeGreaterThanOrEqual(prevReached);
          prevReached = seq.reached;

          for (const cmd of cmds) {
            if (cmd.kind === 'start') seq.start();
            else if (cmd.kind === 'advance') clock.advance(cmd.ms);
            else if (cmd.kind === 'pause') seq.pause();
            else seq.resume();

            expect(seq.reached).toBeGreaterThanOrEqual(prevReached);
            prevReached = seq.reached;
          }

          for (let i = 0; i < firedIndices.length; i += 1) {
            expect(firedIndices[i]).toBe(i);
          }
          expect(firedIndices.length).toBeLessThanOrEqual(def.steps.length);
        },
      ),
      { numRuns: 150 },
    );
  });

  it('ignores duplicate C2_SCARE_06 EventId deliveries so rewind never restarts or replays', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 3500 }),
        fc.integer({ min: 1, max: 5 }),
        (elapsedBeforeDuplicate, duplicateCount) => {
          const listeners: Case02EventListener[] = [];
          let emittedScare06: Case02Event | null = null;
          const h = createCase02PresentationHarness({
            storeWrapper: (inner) => ({
              ...inner,
              subscribeEvents(listener) {
                listeners.push(listener);
                return inner.subscribeEvents((ev) => {
                  if (ev.kind === 'C2_SCARE' && ev.scare === 'C2_SCARE_06') {
                    emittedScare06 = ev;
                  }
                  listener(ev);
                });
              },
            }),
          });

          h.pressReconstruct();
          const runId = getCase02RunId(h.store.getState());
          expect(emittedScare06).not.toBeNull();
          h.clock.advance(elapsedBeforeDuplicate);
          const stepBefore = h.contractBundle.contract.getStep(runId);
          const audioCallsBefore = h.audio.calls.length;

          // Re-deliver duplicate C2_SCARE_06 with the exact emitted EventId
          const dupEvent: Case02Event = emittedScare06!;
          for (let i = 0; i < duplicateCount; i += 1) {
            for (const l of listeners) l(dupEvent);
          }

          expect(h.contractBundle.contract.getStep(runId)).toEqual(stepBefore);
          expect(h.audio.calls.length).toBe(audioCallsBefore);
          h.dispose();
        },
      ),
      { numRuns: 100 },
    );
  });
});
