// Feature: case-02-the-other-end, Property 13: Player-paced 4-beat ACT3 progression and DECISION choice step
import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  case02PovChoiceArb,
  case02SequenceArb,
  unknownIdArb,
} from '../__fixtures__/arbitraries';
import {
  reachCase02Act3Beat1,
  runCase02Actions,
} from '../__fixtures__/reach';
import {
  CASE02_POV_CHOICES,
  advanceCase02Act3,
  chooseCase02Pov,
  dispatchCase02,
  getCase02Act3View,
  proceedToCase02Debrief,
  reportCase02DecisionPresented,
} from '../index';

describe('Property 13: Player-paced 4-beat ACT3 progression and DECISION choice step', () => {
  test.prop([case02PovChoiceArb, unknownIdArb], { numRuns: 100 })(
    'BEAT_1 -> BEAT_2 -> DECISION advances only via ADVANCE_CASE02_ACT3 and rejects premature or unknown choices',
    (validChoice, badChoice) => {
      const beat1 = reachCase02Act3Beat1();
      expect(getCase02Act3View(beat1)?.step).toBe('BEAT_1');
      expect(getCase02Act3View(beat1)?.choices).toEqual([]);
      expect(getCase02Act3View(beat1)?.canAdvance).toBe(true);

      // Premature CHOOSE_CASE02_POV, REPORT_CASE02_DECISION_PRESENTED, and PROCEED_TO_CASE02_DEBRIEF in BEAT_1 are strict no-ops.
      expect(Object.is(dispatchCase02(beat1, chooseCase02Pov(validChoice)).state, beat1)).toBe(true);
      expect(Object.is(dispatchCase02(beat1, reportCase02DecisionPresented()).state, beat1)).toBe(
        true,
      );
      expect(Object.is(dispatchCase02(beat1, proceedToCase02Debrief()).state, beat1)).toBe(true);

      const beat2 = dispatchCase02(beat1, advanceCase02Act3()).state;
      expect(getCase02Act3View(beat2)?.step).toBe('BEAT_2');
      expect(getCase02Act3View(beat2)?.choices).toEqual([]);
      expect(getCase02Act3View(beat2)?.canAdvance).toBe(true);
      expect(Object.is(dispatchCase02(beat2, chooseCase02Pov(validChoice)).state, beat2)).toBe(true);

      const decision = dispatchCase02(beat2, advanceCase02Act3()).state;
      const decisionView = getCase02Act3View(decision);
      expect(decisionView?.step).toBe('DECISION');
      expect(decisionView?.canAdvance).toBe(false);
      expect(decisionView?.decisionPresented).toBe(false);
      expect(decisionView?.choices.map((c) => c.choice)).toEqual([...CASE02_POV_CHOICES]);

      // Further ADVANCE_CASE02_ACT3 or unknown choice in DECISION is a strict no-op.
      expect(Object.is(dispatchCase02(decision, advanceCase02Act3()).state, decision)).toBe(true);
      expect(Object.is(dispatchCase02(decision, chooseCase02Pov(badChoice)).state, decision)).toBe(
        true,
      );

      // REPORT_CASE02_DECISION_PRESENTED marks decisionPresented = true idempotently.
      const presented1 = dispatchCase02(decision, reportCase02DecisionPresented());
      expect(presented1.state.active.decisionPresented).toBe(true);
      expect(getCase02Act3View(presented1.state)?.decisionPresented).toBe(true);
      const presented2 = dispatchCase02(presented1.state, reportCase02DecisionPresented());
      expect(Object.is(presented2.state, presented1.state)).toBe(true);
    },
  );

  test.prop([case02SequenceArb(40)], { numRuns: 100 })(
    'across arbitrary ACT3 sequences, choices is non-empty iff step === DECISION',
    (actions) => {
      const { history } = runCase02Actions(reachCase02Act3Beat1(), actions);
      for (const step of history) {
        const view = getCase02Act3View(step.next);
        if (view !== null) {
          if (view.step === 'DECISION') {
            expect(view.choices).toHaveLength(3);
          } else {
            expect(view.choices).toEqual([]);
          }
        }
      }
    },
  );
});
