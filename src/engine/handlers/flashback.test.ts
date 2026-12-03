// case-engine/12.8: example tests for the Beats walkthrough and Beat 4 per outcome.
// Covers R10.1-R10.3, R10.5, R10.8, R10.10-R10.12, R11.7, R11.10, R11.14. Expected
// Text_Keys are written out as literals; the Engine is driven only by Actions from
// `reachAct3()` (Beat 1 after the Rewind), so the examples use the normal play path.
import { describe, expect, it } from 'vitest';
import { locales } from '../../locales';
import { applyAll, reachAct3 } from '../__fixtures__/reach';
import {
  advanceBeat,
  choose,
  confirmTestDeposit,
  dispatch,
  getBeat,
  getBeatContentKeys,
  getConsequence,
  getFinalChoice,
  getPhoneActions,
  getTestDepositResult,
  openDeductionBoard,
  pressReconstruct,
  proceedFromConsequence,
  reportBeat4Presented,
  requestHint,
  setLanguage,
  setReduceEffects,
  type Action,
  type EngineState,
} from '../index';

/** The three Phone_Actions of Beat 4 with their choices and caption keys, in screen order (R10.5, R11.6). */
const PHONE_ACTIONS = [
  { phoneAction: 'TRANSFER', choice: 'CHOICE_A', captionKey: 'choice.CHOICE_A.caption' },
  { phoneAction: 'DECLINE', choice: 'CHOICE_B', captionKey: 'choice.CHOICE_B.caption' },
  { phoneAction: 'ANSWER', choice: 'CHOICE_C', captionKey: 'choice.CHOICE_C.caption' },
];

/** What the Selectors expose about the exposed Beat in one state. */
function exposed(state: EngineState) {
  const content = getBeatContentKeys(state);
  return {
    beat: getBeat(state),
    contentKeys: content === null ? null : content.contentKeys,
    explanationKey: content === null ? null : content.explanationKey,
    depositResult: getTestDepositResult(state),
  };
}

/** Actions that are not advance-beat Actions and must leave the Beat and the Run where they are. */
const IDLE_ACTIONS: readonly Action[] = [
  openDeductionBoard(),
  pressReconstruct(),
  requestHint(),
  proceedFromConsequence(),
  setLanguage('EN'),
  setReduceEffects(true),
];

describe('the Beats walkthrough (R10.1-R10.3, R10.5, R10.8, R10.10-R10.12)', () => {
  it('walks Beat 1 to Beat 4 in order, exposing each explanation key and the deposit result after Confirm only', () => {
    // Beat 1, before Confirm: its content, no explanation and no deposit result (R10.1, R10.12).
    const beat1 = reachAct3();
    expect(exposed(beat1)).toEqual({
      beat: 1,
      contentKeys: ['beat.1.content'],
      explanationKey: null,
      depositResult: null,
    });
    expect(getPhoneActions(beat1)).toBeNull();
    // The advance-beat Action does nothing before Confirm (R10.3, R10.4).
    expect(dispatch(beat1, advanceBeat())).toEqual({ state: beat1, events: [] });

    // Confirm exposes the result and the Beat 1 explanation together, and stays in Beat 1 (R10.2, R10.8, R10.10).
    const confirmed = dispatch(beat1, confirmTestDeposit());
    expect(confirmed.events).toEqual([]);
    expect(exposed(confirmed.state)).toEqual({
      beat: 1,
      contentKeys: ['beat.1.content'],
      explanationKey: 'beat.1.explanation',
      depositResult: 'beat.1.depositResult',
    });
    // A second Confirm changes nothing (R10.9).
    expect(dispatch(confirmed.state, confirmTestDeposit())).toEqual({ state: confirmed.state, events: [] });

    // Beat 2 exposes its explanation, with no deposit result (R10.3, R10.11).
    const beat2 = dispatch(confirmed.state, advanceBeat());
    expect(beat2.events).toEqual([]);
    expect(exposed(beat2.state)).toEqual({
      beat: 2,
      contentKeys: ['beat.2.content'],
      explanationKey: 'beat.2.explanation',
      depositResult: null,
    });
    // Confirm outside Beat 1 changes nothing (R10.9).
    expect(dispatch(beat2.state, confirmTestDeposit())).toEqual({ state: beat2.state, events: [] });

    // Beat 3 exposes its explanation (R10.3, R10.11).
    const beat3 = dispatch(beat2.state, advanceBeat());
    expect(beat3.events).toEqual([]);
    expect(exposed(beat3.state)).toEqual({
      beat: 3,
      contentKeys: ['beat.3.content'],
      explanationKey: 'beat.3.explanation',
      depositResult: null,
    });

    // Beat 4: the officer message and Minh's call, the three Phone_Actions with captions, no explanation (R10.5, R10.12).
    const beat4 = dispatch(beat3.state, advanceBeat());
    expect(beat4.events).toEqual([]);
    expect(exposed(beat4.state)).toEqual({
      beat: 4,
      contentKeys: ['beat.4.officerMessage', 'beat.4.incomingCall'],
      explanationKey: null,
      depositResult: null,
    });
    expect(getPhoneActions(beat4.state)).toEqual({ enabled: false, actions: PHONE_ACTIONS });
    // Advance-beat does not leave Beat 4 (R10.4).
    expect(dispatch(beat4.state, advanceBeat())).toEqual({ state: beat4.state, events: [] });
  });

  it('moves one Beat per advance-beat Action and never on any other Action (R10.8)', () => {
    let state = reachAct3();
    const beats: (number | null)[] = [];
    // After each step: a batch of Actions that are not advance-beat, then the advance-beat Action.
    const steps: readonly Action[] = [confirmTestDeposit(), advanceBeat(), advanceBeat(), advanceBeat()];
    for (const step of steps) {
      beats.push(getBeat(state));
      for (const idle of IDLE_ACTIONS) {
        const after = dispatch(state, idle).state;
        expect(getBeat(after), `${idle.type} in Beat ${String(getBeat(state))}`).toBe(getBeat(state));
        expect(after.run, `${idle.type} in Beat ${String(getBeat(state))}`).toEqual(state.run);
      }
      state = dispatch(state, step).state;
    }
    beats.push(getBeat(state));
    // Beat 1 is shown before and after Confirm; each later Beat appears after exactly one advance-beat Action.
    expect(beats).toEqual([1, 1, 2, 3, 4]);
  });

  it('keeps Beat 4 until the player acts, with the Phone_Actions disabled until the presentation is reported (R10.5, R11.7)', () => {
    const beat4 = applyAll(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat(), advanceBeat()]).state;
    expect(getBeat(beat4)).toBe(4);
    expect(getPhoneActions(beat4)).toEqual({ enabled: false, actions: PHONE_ACTIONS });
    const presented = dispatch(beat4, reportBeat4Presented());
    expect(presented.events).toEqual([]);
    expect(getBeat(presented.state)).toBe(4);
    expect(getPhoneActions(presented.state)).toEqual({ enabled: true, actions: PHONE_ACTIONS });
    expect(exposed(presented.state).explanationKey).toBeNull();
  });
});

/** One row per outcome: the Phone_Action, the choice it records, and the three Consequence keys. */
const OUTCOMES = [
  {
    phoneAction: 'TRANSFER',
    choice: 'CHOICE_A',
    outcome: 'bad',
    titleKey: 'consequence.bad.title',
    textKey: 'consequence.bad.text',
    moneyKey: 'consequence.bad.money',
  },
  {
    phoneAction: 'DECLINE',
    choice: 'CHOICE_B',
    outcome: 'neutral',
    titleKey: 'consequence.neutral.title',
    textKey: 'consequence.neutral.text',
    moneyKey: 'consequence.neutral.money',
  },
  {
    phoneAction: 'ANSWER',
    choice: 'CHOICE_C',
    outcome: 'best',
    titleKey: 'consequence.best.title',
    textKey: 'consequence.best.text',
    moneyKey: 'consequence.best.money',
  },
] as const;

describe('Beat 4 and the Consequence per outcome (R11.7, R11.10, R11.14)', () => {
  it.each(OUTCOMES)(
    '$phoneAction in a presented Beat 4 records $choice and exposes only the $outcome Consequence',
    ({ phoneAction, choice, outcome, titleKey, textKey, moneyKey }) => {
      const atBeat4 = applyAll(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat(), advanceBeat()]).state;
      expect(getBeat(atBeat4)).toBe(4);
      expect(getConsequence(atBeat4)).toBeNull();
      // The choice waits for the presentation report (R11.8).
      expect(dispatch(atBeat4, choose(phoneAction))).toEqual({ state: atBeat4, events: [] });

      const presented = dispatch(atBeat4, reportBeat4Presented()).state;
      const chosen = dispatch(presented, choose(phoneAction));
      expect(chosen.events).toEqual([]);

      // The choice is recorded, Beat 4 is gone and the Phase is kept at ACT3 (R11.1).
      expect(chosen.state.run.phase).toBe('ACT3');
      expect(getFinalChoice(chosen.state)).toBe(choice);
      expect(getBeat(chosen.state)).toBeNull();
      expect(getBeatContentKeys(chosen.state)).toBeNull();
      expect(getPhoneActions(chosen.state)).toBeNull();

      // Only this outcome's title, text and money keys are exposed (R11.10, R11.14).
      const consequence = getConsequence(chosen.state);
      expect(consequence).toEqual({ outcome, titleKey, textKey, moneyKey });
      for (const other of OUTCOMES.filter((row) => row.outcome !== outcome)) {
        expect(JSON.stringify(consequence)).not.toContain(other.titleKey);
        expect(JSON.stringify(consequence)).not.toContain(other.textKey);
        expect(JSON.stringify(consequence)).not.toContain(other.moneyKey);
      }

      // The three keys have text in both Languages; the wording itself is a copy review (R19.5).
      for (const key of [titleKey, textKey, moneyKey]) {
        expect(locales.vi[key]?.trim(), `VI ${key}`).toBeTruthy();
        expect(locales.en[key]?.trim(), `EN ${key}`).toBeTruthy();
      }
    },
  );
});
