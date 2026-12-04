// Feature: case-02-the-other-end, Property 15: No ACT4 debrief without a recorded primaryPovChoice
import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02SequenceArb, unknownIdArb } from '../__fixtures__/arbitraries';
import {
  bootCase02Engine,
  reachCase02Act3Decision,
  runCase02Actions,
} from '../__fixtures__/reach';
import {
  CASE02_POV_CHOICES,
  chooseCase02Pov,
  getCase02Act3View,
  getCase02DebriefView,
  proceedToCase02Debrief,
  type Case02Action,
} from '../index';

function isValidPovChoiceAction(action: Case02Action): boolean {
  return (
    action.type === 'CHOOSE_CASE02_POV' &&
    (CASE02_POV_CHOICES as readonly string[]).includes(action.choice)
  );
}

describe('Property 15: No ACT4 debrief without a recorded primaryPovChoice', () => {
  test.prop([case02SequenceArb(50)], { numRuns: 100 })(
    'filtering out valid CHOOSE_CASE02_POV actions from any sequence keeps primaryPovChoice null and never enters ACT4',
    (rawActions) => {
      const actions = rawActions.filter((a) => !isValidPovChoiceAction(a));
      const { state, history } = runCase02Actions(bootCase02Engine(), actions);

      for (const step of history) {
        expect(step.next.active.primaryPovChoice).toBeNull();
        expect(getCase02Act3View(step.next)?.chosenPov ?? null).toBeNull();
        expect(step.next.active.phase).not.toBe('ACT4');
        expect(getCase02DebriefView(step.next)).toBeNull();
      }
      expect(state.prefs.case02Finished).toBe(false);
    },
  );

  test.prop([unknownIdArb, case02SequenceArb(25)], { numRuns: 100 })(
    'starting right at ACT3 DECISION without a valid choice never reaches ACT4 even when PROCEED_TO_CASE02_DEBRIEF is spammed',
    (badChoice, rawActions) => {
      const start = reachCase02Act3Decision(true);
      const actions: Case02Action[] = [
        chooseCase02Pov(badChoice),
        proceedToCase02Debrief(),
        ...rawActions.filter((a) => !isValidPovChoiceAction(a)),
        proceedToCase02Debrief(),
      ];

      const { history } = runCase02Actions(start, actions);
      for (const step of history) {
        expect(step.next.active.primaryPovChoice).toBeNull();
        expect(step.next.active.phase).not.toBe('ACT4');
        expect(getCase02DebriefView(step.next)).toBeNull();
      }
    },
  );
});
