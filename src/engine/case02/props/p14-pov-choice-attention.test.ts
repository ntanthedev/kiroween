// Feature: case-02-the-other-end, Property 14: Immutable primaryPovChoice, OUTCOME mutual exclusion, and attentionActive easing
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  case02PovChoiceArb,
  case02GameplayActionArb,
} from '../__fixtures__/arbitraries';
import {
  reachCase02Act3Decision,
  runCase02Actions,
} from '../__fixtures__/reach';
import {
  advanceCase02Act3,
  chooseCase02Pov,
  dispatchCase02,
  getCase02Act3View,
  isCase02AttentionAlertActive,
  proceedToCase02Debrief,
} from '../index';

describe('Property 14: Immutable primaryPovChoice, OUTCOME mutual exclusion, and attentionActive easing', () => {
  test.prop(
    [
      case02PovChoiceArb,
      case02PovChoiceArb,
      fc.boolean(),
      fc.array(case02GameplayActionArb, { maxLength: 20 }),
    ],
    { numRuns: 100 },
  )(
    'first valid CHOOSE_CASE02_POV locks primaryPovChoice, eases attentionActive appropriately, and clears attentionActive in ACT4',
    (firstChoice, secondChoice, presentedFirst, extraActions) => {
      const decision = reachCase02Act3Decision(presentedFirst);
      expect(isCase02AttentionAlertActive(decision)).toBe(true);

      const outcome = dispatchCase02(decision, chooseCase02Pov(firstChoice)).state;
      const view = getCase02Act3View(outcome);
      expect(outcome.active.act3Step).toBe('OUTCOME');
      expect(outcome.active.primaryPovChoice).toBe(firstChoice);
      expect(view?.step).toBe('OUTCOME');
      expect(view?.choices).toEqual([]);
      expect(view?.chosenPov).toBe(firstChoice);
      expect(view?.canProceedToDebrief).toBe(true);
      expect(view?.outcomeReactionKey).not.toBeNull();
      expect(view?.outcomeExplanationKey).not.toBeNull();

      const expectedAttention = firstChoice === 'CALL_POPUP';
      expect(outcome.active.attentionActive).toBe(expectedAttention);
      expect(isCase02AttentionAlertActive(outcome)).toBe(expectedAttention);

      // Subsequent CHOOSE_CASE02_POV and ADVANCE_CASE02_ACT3 dispatches are strict no-ops.
      expect(Object.is(dispatchCase02(outcome, chooseCase02Pov(secondChoice)).state, outcome)).toBe(
        true,
      );
      expect(Object.is(dispatchCase02(outcome, advanceCase02Act3()).state, outcome)).toBe(true);

      // Non-resetting gameplay actions never mutate primaryPovChoice within the same Run.
      const runId = outcome.active.runId;
      const { history } = runCase02Actions(outcome, extraActions);
      for (const step of history) {
        if (step.next.active.runId === runId) {
          expect(step.next.active.primaryPovChoice).toBe(firstChoice);
        }
      }

      // Proceeding to ACT4 debrief always sets attentionActive = false.
      const act4 = dispatchCase02(outcome, proceedToCase02Debrief()).state;
      expect(act4.active.phase).toBe('ACT4');
      expect(act4.active.primaryPovChoice).toBe(firstChoice);
      expect(act4.active.attentionActive).toBe(false);
      expect(isCase02AttentionAlertActive(act4)).toBe(false);
    },
  );
});
