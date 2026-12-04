// Feature: case-02-rewind-and-notebook, Property 8: Live Language and reduceEffects invariance
//
// For any ACT3 or ACT4 state and any sequence of `setCase02Language` and
// `setCase02ReduceEffects` dispatches, `Case02PresentationController` step index,
// status, `presentationClock.elapsedMs()`, `Case02ChoiceGateSnapshot`,
// `primaryPovChoice`, and `debriefPreviewChoice` remain identical before and after,
// and every `CASE02_EFFECT_CATALOG` entry yields `0` flashes under
// `reduceEffects === true` and `<= 3` flashes in any `1000 ms` window under
// `reduceEffects === false`.
//
// **Validates: Requirements R7.3, R18.1, R18.2, R18.3, R20.2**
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  advanceCase02Act3,
  CASE02_POV_CHOICES,
  getCase02Act3View,
  getCase02DebriefView,
  getCase02RunId,
  previewCase02DebriefChoice,
  proceedToCase02Debrief,
  setCase02Language,
  setCase02ReduceEffects,
} from '../../../engine/case02';
import { createCase02PresentationHarness } from '../__fixtures__/harness';
import {
  CASE02_EFFECT_IDS,
  case02VariantOf,
  maxFlashesInAnyOneSecond,
} from '../effects';

type PrefCmd =
  | { readonly kind: 'lang'; readonly language: 'EN' | 'VI' }
  | { readonly kind: 'reduce'; readonly on: boolean };

const prefCmdArb: fc.Arbitrary<PrefCmd> = fc.oneof(
  fc.record({
    kind: fc.constant('lang' as const),
    language: fc.constantFrom('EN' as const, 'VI' as const),
  }),
  fc.record({ kind: fc.constant('reduce' as const), on: fc.boolean() }),
);

describe('Property 8: Live Language and reduceEffects invariance over sequence progress and choice locks', () => {
  it('leaves presentation step, presentationClock, choiceGate, primaryChoice, and previewChoice invariant across preference toggles', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 6000 }),
        fc.integer({ min: 0, max: 3 }),
        fc.constantFrom(...CASE02_POV_CHOICES),
        fc.boolean(),
        fc.array(prefCmdArb, { minLength: 1, maxLength: 12 }),
        (clockMs, stageIdx, povChoice, enterAct4, prefCmds) => {
          const h = createCase02PresentationHarness();
          h.pressReconstruct();
          h.clock.advance(clockMs);

          if (stageIdx >= 1) h.store.dispatch(advanceCase02Act3());
          if (stageIdx >= 2) {
            h.store.dispatch(advanceCase02Act3());
            h.clock.advance(450);
          }
          if (stageIdx >= 3) {
            h.controller.choiceGate.activate(povChoice, { kind: 'click', detail: 1 });
            if (enterAct4) {
              h.store.dispatch(proceedToCase02Debrief());
              const alt = CASE02_POV_CHOICES.find((c) => c !== povChoice)!;
              h.store.dispatch(previewCase02DebriefChoice(alt));
            }
          }

          const runId = getCase02RunId(h.store.getState());
          const stepBefore = h.contractBundle.contract.getStep(runId);
          const clockBefore = h.controller.presentationClock.elapsedMs();
          const gateBefore = h.controller.choiceGate.getSnapshot();
          const act3ChosenBefore = getCase02Act3View(h.store.getState())?.chosenPov ?? null;
          const debriefBefore = getCase02DebriefView(h.store.getState());

          for (const cmd of prefCmds) {
            if (cmd.kind === 'lang') h.store.dispatch(setCase02Language(cmd.language));
            else h.store.dispatch(setCase02ReduceEffects(cmd.on));
          }

          expect(h.contractBundle.contract.getStep(runId)).toEqual(stepBefore);
          expect(h.controller.presentationClock.elapsedMs()).toBe(clockBefore);
          expect(h.controller.choiceGate.getSnapshot()).toEqual(gateBefore);
          expect(getCase02Act3View(h.store.getState())?.chosenPov ?? null).toBe(act3ChosenBefore);

          const debriefAfter = getCase02DebriefView(h.store.getState());
          expect(debriefAfter?.primaryChoice ?? null).toBe(debriefBefore?.primaryChoice ?? null);
          expect(debriefAfter?.previewChoice ?? null).toBe(debriefBefore?.previewChoice ?? null);

          for (const effectId of CASE02_EFFECT_IDS) {
            expect(case02VariantOf(effectId, true).flashTimesMs).toEqual([]);
            expect(maxFlashesInAnyOneSecond(case02VariantOf(effectId, false).flashTimesMs)).toBeLessThanOrEqual(3);
          }

          h.dispose();
        },
      ),
      { numRuns: 150 },
    );
  });
});
