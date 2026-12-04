// Feature: case-02-rewind-and-notebook, Property 9: Tagged Case02PresentationContract isolation
//
// Across any legal play sequence with arbitrary restarts/exits and either store-
// listener order, every `step` and `pressure` write carries the active
// `getCase02RunId`, `pressure.on` is `true` only in `'ACT3'` while
// `attentionActive` is `true` (turning `false` synchronously upon choosing
// `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'`), and `getPressure(getCase02RunId())` /
// `getStep(getCase02RunId())` always read `PRESSURE_OFF` / `null` outside `'ACT3'`
// (or `'ACT4'` for `step`) or after a `runId` increment.
//
// **Validates: Requirements R2.3, R10.2, R10.3, R10.4, R17.3**
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  advanceCase02Act3,
  CASE02_POV_CHOICES,
  confirmCase02Restart,
  exitCase02ToBoard,
  getCase02LifecyclePhase,
  getCase02RunId,
  isCase02AttentionAlertActive,
  proceedToCase02Debrief,
  requestCase02Restart,
  restartCase02PlayAgain,
  type Case02PovChoice,
} from '../../../engine/case02';
import { PRESSURE_OFF } from '../../../interaction/case02PresentationContract';
import { createCase02PresentationHarness, type ResetOrder } from '../__fixtures__/harness';

type PlayStep =
  | { readonly kind: 'clock'; readonly ms: number }
  | { readonly kind: 'advanceAct3' }
  | { readonly kind: 'choose'; readonly choice: Case02PovChoice }
  | { readonly kind: 'toDebrief' }
  | { readonly kind: 'restart' }
  | { readonly kind: 'exitBoard' };

const playStepArb: fc.Arbitrary<PlayStep> = fc.oneof(
  fc.record({ kind: fc.constant('clock' as const), ms: fc.integer({ min: 0, max: 2500 }) }),
  fc.constant({ kind: 'advanceAct3' as const }),
  fc.record({
    kind: fc.constant('choose' as const),
    choice: fc.constantFrom(...CASE02_POV_CHOICES),
  }),
  fc.constant({ kind: 'toDebrief' as const }),
  fc.constant({ kind: 'restart' as const }),
  fc.constant({ kind: 'exitBoard' as const }),
);

describe('Property 9: Tagged Case02PresentationContract isolation and ACT3-scoped pressure', () => {
  it('tags every contract write with current runId and synchronizes pressure strictly with ACT3 attentionActive', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<ResetOrder>('resetBeforeController', 'controllerBeforeReset'),
        fc.array(playStepArb, { minLength: 1, maxLength: 16 }),
        (resetOrder, steps) => {
          const h = createCase02PresentationHarness({ resetOrder });
          h.pressReconstruct();

          const assertContractConsistency = () => {
            const state = h.store.getState();
            const runId = getCase02RunId(state);
            const phase = getCase02LifecyclePhase(state);
            const pressureNow = h.contractBundle.contract.getPressure(runId);
            const stepNow = h.contractBundle.contract.getStep(runId);

            if (phase === 'ACT3') {
              const shouldAlert = isCase02AttentionAlertActive(state);
              expect(pressureNow.on).toBe(shouldAlert);
            } else {
              expect(pressureNow).toEqual(PRESSURE_OFF);
            }

            if (phase !== 'ACT3' && phase !== 'ACT4') {
              expect(stepNow).toBeNull();
            }

            // Stale runId (+999) always reads PRESSURE_OFF and null.
            expect(h.contractBundle.contract.getPressure(runId + 999)).toEqual(PRESSURE_OFF);
            expect(h.contractBundle.contract.getStep(runId + 999)).toBeNull();
          };

          assertContractConsistency();

          for (const s of steps) {
            if (s.kind === 'clock') {
              h.clock.advance(s.ms);
            } else if (s.kind === 'advanceAct3') {
              h.store.dispatch(advanceCase02Act3());
            } else if (s.kind === 'choose') {
              const res = h.controller.choiceGate.activate(s.choice, {
                kind: 'click',
                detail: 1,
              });
              if (
                res.kind === 'recorded' &&
                (s.choice === 'BOOKMARKED_SUPPORT' || s.choice === 'CALL_EMILY')
              ) {
                const runId = getCase02RunId(h.store.getState());
                expect(h.contractBundle.contract.getPressure(runId)).toEqual(PRESSURE_OFF);
              }
            } else if (s.kind === 'toDebrief') {
              h.store.dispatch(proceedToCase02Debrief());
            } else if (s.kind === 'restart') {
              const phase = getCase02LifecyclePhase(h.store.getState());
              if (phase === 'ACT4') {
                h.store.dispatch(restartCase02PlayAgain());
              } else {
                h.store.dispatch(requestCase02Restart());
                h.store.dispatch(confirmCase02Restart());
              }
            } else {
              h.store.dispatch(exitCase02ToBoard());
            }

            assertContractConsistency();
          }

          h.dispose();
        },
      ),
      { numRuns: 150 },
    );
  });
});
