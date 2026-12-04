// Feature: case-02-rewind-and-notebook, Property 3: Synchronous stale-run cancellation
//
// For any interleaving of ACT3/ACT4 sequences, SoundHandles, `pauseOpen` states,
// and a run-changing action (`CONFIRM_CASE02_RESTART`, `RESTART_CASE02_PLAY_AGAIN`,
// or `EXIT_CASE_02_TO_BOARD`), regardless of store-listener registration order,
// once `getCase02RunId` increments: zero callbacks, contract writes, or audio
// `play`/`resume` calls from the prior `runId` ever fire no matter how far `Clock`
// advances, and every prior `SoundHandle` is stopped synchronously.
//
// **Validates: Requirements R17.1, R17.2, R17.3, R17.4**
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  advanceCase02Act3,
  confirmCase02Restart,
  exitCase02ToBoard,
  getCase02LifecyclePhase,
  getCase02RunId,
  proceedToCase02Debrief,
  requestCase02Restart,
  restartCase02PlayAgain,
} from '../../../engine/case02';
import { PRESSURE_OFF } from '../../../interaction/case02PresentationContract';
import { createCase02PresentationHarness, type ResetOrder } from '../__fixtures__/harness';

type PreResetOp =
  | { readonly kind: 'advanceClock'; readonly ms: number }
  | { readonly kind: 'pause' }
  | { readonly kind: 'resume' }
  | { readonly kind: 'advanceBeat' }
  | { readonly kind: 'chooseEmily' }
  | { readonly kind: 'toDebrief' };

type ResetKind = 'confirmRestart' | 'playAgainFromAct4' | 'exitToBoard';

const preResetOpArb: fc.Arbitrary<PreResetOp> = fc.oneof(
  fc.record({ kind: fc.constant('advanceClock' as const), ms: fc.integer({ min: 0, max: 2000 }) }),
  fc.constant({ kind: 'pause' as const }),
  fc.constant({ kind: 'resume' as const }),
  fc.constant({ kind: 'advanceBeat' as const }),
  fc.constant({ kind: 'chooseEmily' as const }),
  fc.constant({ kind: 'toDebrief' as const }),
);

const resetOrderArb = fc.constantFrom<ResetOrder>('resetBeforeController', 'controllerBeforeReset');
const resetKindArb = fc.constantFrom<ResetKind>('confirmRestart', 'playAgainFromAct4', 'exitToBoard');

describe('Property 3: Synchronous stale-run cancellation across ACT3, ACT4, and held pauses', () => {
  it('stops all prior SoundHandles synchronously and emits zero stale writes or audio calls after runId increments', () => {
    fc.assert(
      fc.property(
        resetOrderArb,
        fc.array(preResetOpArb, { minLength: 1, maxLength: 12 }),
        resetKindArb,
        fc.integer({ min: 100, max: 20_000 }),
        (resetOrder, ops, resetKind, postResetMs) => {
          const h = createCase02PresentationHarness({ resetOrder });
          h.pressReconstruct();
          const oldRunId = getCase02RunId(h.store.getState());

          for (const op of ops) {
            if (op.kind === 'advanceClock') h.clock.advance(op.ms);
            else if (op.kind === 'pause') h.contractBundle.pause.open();
            else if (op.kind === 'resume') h.contractBundle.pause.close();
            else if (op.kind === 'advanceBeat') h.store.dispatch(advanceCase02Act3());
            else if (op.kind === 'chooseEmily') {
              h.controller.choiceGate.activate('CALL_EMILY', { kind: 'click', detail: 1 });
            } else {
              h.store.dispatch(proceedToCase02Debrief());
            }
          }

          // Trigger a legal run-changing action from current phase.
          const phase = getCase02LifecyclePhase(h.store.getState());
          if (phase === 'ACT4') {
            if (resetKind === 'exitToBoard') {
              h.store.dispatch(exitCase02ToBoard());
            } else {
              h.store.dispatch(restartCase02PlayAgain());
            }
          } else {
            h.store.dispatch(requestCase02Restart());
            h.store.dispatch(confirmCase02Restart());
            if (resetKind === 'exitToBoard') {
              h.store.dispatch(exitCase02ToBoard());
            }
          }

          const newRunId = getCase02RunId(h.store.getState());
          expect(newRunId).toBeGreaterThan(oldRunId);

          // Every handle created in oldRunId must already be synchronously stopped.
          for (const handle of h.audio.handles) {
            expect(handle.state).toBe('stopped');
          }

          const callsRightAfterReset = h.audio.calls.length;
          let postResetContractNotifications = 0;
          const unsub = h.contractBundle.contract.subscribe(() => {
            postResetContractNotifications += 1;
          });

          h.clock.advance(postResetMs);

          expect(h.audio.calls.length).toBe(callsRightAfterReset);
          expect(postResetContractNotifications).toBe(0);
          expect(h.contractBundle.contract.getStep(newRunId)).toBeNull();
          expect(h.contractBundle.contract.getPressure(newRunId)).toEqual(PRESSURE_OFF);
          expect(h.controller.presentationClock.current()).toBeNull();
          expect(h.controller.presentationClock.elapsedMs()).toBe(0);

          unsub();
          h.dispose();
        },
      ),
      { numRuns: 150 },
    );
  });
});
