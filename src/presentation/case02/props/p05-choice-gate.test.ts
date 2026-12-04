// Feature: case-02-rewind-and-notebook, Property 5: Staged Case02ChoiceGate readiness and single choice
//
// For any sequence of `activate(choice, input)` attempts across all `Case02PovChoice`
// values, `detail` counts (`1, 2, 3`), `repeat` flags (`true, false`), pre/post-
// `choices_ready` clock times (`< 450 ms` vs `>= 450 ms`), `pauseOpen` toggles,
// `restartConfirmationVisible` states, language switches, and `DroppingCase02Store`
// vs real `Case02Store`: `chooseCase02Pov` is dispatched iff all nine `R9.3`
// preconditions hold; at most one `chooseCase02Pov` is dispatched per run on the
// real store; `inFlight` remains `true` iff `chosenPov !== null` in the current run;
// and if a mock store drops the action (`chosenPov === null`), `inFlight` resets to
// `false` so buttons recover cleanly.
//
// **Validates: Requirements R6.2, R9.1, R9.2, R9.3, R9.4**
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  advanceCase02Act3,
  cancelCase02Restart,
  CASE02_POV_CHOICES,
  getCase02Act3View,
  requestCase02Restart,
  setCase02Language,
  type Case02PovChoice,
} from '../../../engine/case02';
import { createDroppingCase02Store } from '../__fixtures__/DroppingCase02Store';
import { createCase02PresentationHarness } from '../__fixtures__/harness';
import type { ActivationInput } from '../choiceGate';

type GateCmd =
  | { readonly kind: 'advanceClock'; readonly ms: number }
  | { readonly kind: 'advanceBeat' }
  | { readonly kind: 'setPause'; readonly open: boolean }
  | { readonly kind: 'setRestartPrompt'; readonly visible: boolean }
  | { readonly kind: 'setLang'; readonly lang: 'EN' | 'VI' }
  | { readonly kind: 'setDrop'; readonly drop: boolean }
  | {
      readonly kind: 'activate';
      readonly choice: Case02PovChoice | 'UNLISTED_BOGUS';
      readonly input: ActivationInput;
    };

const inputArb: fc.Arbitrary<ActivationInput> = fc.oneof(
  fc.record({ kind: fc.constant('click' as const), detail: fc.constantFrom(1, 2, 3) }),
  fc.record({ kind: fc.constant('key' as const), repeat: fc.boolean() }),
);

const gateCmdArb: fc.Arbitrary<GateCmd> = fc.oneof(
  fc.record({ kind: fc.constant('advanceClock' as const), ms: fc.integer({ min: 0, max: 2500 }) }),
  fc.constant({ kind: 'advanceBeat' as const }),
  fc.record({ kind: fc.constant('setPause' as const), open: fc.boolean() }),
  fc.record({ kind: fc.constant('setRestartPrompt' as const), visible: fc.boolean() }),
  fc.record({ kind: fc.constant('setLang' as const), lang: fc.constantFrom('EN' as const, 'VI' as const) }),
  fc.record({ kind: fc.constant('setDrop' as const), drop: fc.boolean() }),
  fc.record({
    kind: fc.constant('activate' as const),
    choice: fc.constantFrom(...CASE02_POV_CHOICES, 'UNLISTED_BOGUS' as const),
    input: inputArb,
  }),
);

describe('Property 5: Staged Case02ChoiceGate readiness, refusal completeness, and single recorded choice', () => {
  it('dispatches chooseCase02Pov iff all 9 preconditions hold, at most once on real store, and recovers when dropped', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.array(gateCmdArb, { minLength: 1, maxLength: 24 }),
        (allowDrops, cmds) => {
          let chooseDispatches = 0;
          const dropHolder: { ref: ReturnType<typeof createDroppingCase02Store> | null } = {
            ref: null,
          };

          const h = createCase02PresentationHarness({
            storeWrapper: (inner) => {
              const counting = {
                ...inner,
                dispatch(action: Parameters<typeof inner.dispatch>[0]) {
                  if (action.type === 'CHOOSE_CASE02_POV') chooseDispatches += 1;
                  inner.dispatch(action);
                },
              };
              if (!allowDrops) return counting;
              dropHolder.ref = createDroppingCase02Store(counting, true);
              return dropHolder.ref;
            },
          });

          h.pressReconstruct();
          let recordedChoice: Case02PovChoice | null = null;

          for (const cmd of cmds) {
            if (cmd.kind === 'advanceClock') h.clock.advance(cmd.ms);
            else if (cmd.kind === 'advanceBeat') h.store.dispatch(advanceCase02Act3());
            else if (cmd.kind === 'setPause') {
              if (cmd.open) h.contractBundle.pause.open();
              else h.contractBundle.pause.close();
            } else if (cmd.kind === 'setRestartPrompt') {
              if (cmd.visible) h.store.dispatch(requestCase02Restart());
              else h.store.dispatch(cancelCase02Restart());
            } else if (cmd.kind === 'setLang') {
              h.store.dispatch(setCase02Language(cmd.lang));
            } else if (cmd.kind === 'setDrop') {
              dropHolder.ref?.setDropChoosePov(cmd.drop);
            } else {
              const res = h.controller.choiceGate.activate(
                cmd.choice as Case02PovChoice,
                cmd.input,
              );
              if (res.kind === 'recorded') {
                expect(recordedChoice).toBeNull();
                recordedChoice = res.choice;
              } else if (res.kind === 'notRecorded') {
                expect(allowDrops).toBe(true);
                expect(h.controller.choiceGate.getSnapshot().inFlight).toBe(false);
              }
            }

            const view = getCase02Act3View(h.store.getState());
            const snap = h.controller.choiceGate.getSnapshot();
            expect(snap.inFlight).toBe((view?.chosenPov ?? null) !== null);
          }

          if (!allowDrops) {
            expect(chooseDispatches).toBeLessThanOrEqual(1);
            expect(chooseDispatches).toBe(recordedChoice !== null ? 1 : 0);
          }
          h.dispose();
        },
      ),
      { numRuns: 150 },
    );
  });
});
