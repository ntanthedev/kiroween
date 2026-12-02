// The hint counter and the hint Text_Keys by example (case-engine task 10.5).
// R12.3 (H requests are counted), R12.5 (the passcode Hint), R12.9 (a Hint request
// changes no Scored_Fact), R12.14 (no-op outside ACT1 and ACT2), R12.15 (CLUE_01
// clears the passcode Hint with no replacement), and the Text_Key each Hint kind
// exposes through `getCurrentHint` (R19.8).
//
// Every expected key, ID and card is a literal here. States are built through the
// reducer with the shared reach helpers; the one exception is the ACT4 state, see
// `act4State`.
import { describe, expect, it } from 'vitest';
import {
  applyAll,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAllClues,
  reachAllSolved,
  reachPhoneUnlocked,
  reachSolved,
  reachTrap,
  restartTo,
} from './__fixtures__/reach';
import {
  acceptCase,
  cancelRestart,
  checkDomain,
  closeObj01Closeup,
  dispatch,
  examineObj03,
  getCollectedClues,
  getCurrentHint,
  getHintRequestCount,
  getPhase,
  getRestartConfirmation,
  getSolvedCount,
  getWrongCombinationCount,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  pickUpLoanNote,
  readLeaflet,
  requestHint,
  requestRestart,
  selectCase,
  startGame,
  submitCombination,
  type Action,
  type EngineState,
  type Phase,
} from './index';

/** A Combination of two collected cards that is not a Conclusion's card set: one Wrong_Combination. */
const wrongCombination = (): Action => submitCombination(['CLUE_01', 'CLUE_02']);

/** `n` Wrong_Combinations in ACT2, every clue collected, no Conclusion solved. */
const withWrongCombinations = (n: number): EngineState => {
  const { state } = applyAll(reachAllClues(), [
    openDeductionBoard(),
    ...Array.from({ length: n }, wrongCombination),
  ]);
  expect(getPhase(state)).toBe('ACT2');
  expect(getWrongCombinationCount(state)).toBe(n);
  return state;
};

/** The Hint the next H request makes the Current_Hint, as `getCurrentHint` exposes it. */
const hintAfterRequest = (state: EngineState) => getCurrentHint(dispatch(state, requestHint()).state);

/**
 * An ACT4 state. The Actions that lead to ACT4 (the flashback and the final
 * choice) are written in the M5 tasks, so the state is the ACT3 state of
 * `reachAct3` with the Phase moved to ACT4 and a Final_Choice recorded.
 */
const act4State = (): EngineState => {
  const act3 = reachAct3();
  return { ...act3, run: { ...act3.run, phase: 'ACT4', beat: null, finalChoice: 'CHOICE_C' } };
};

describe('H requests are counted in ACT1 and ACT2 (R12.3)', () => {
  it('counts every request in ACT1, including one that leaves the Hint as it was', () => {
    let state = reachAct1();
    expect(getHintRequestCount(state)).toBe(0);
    for (const expected of [1, 2, 3]) {
      state = dispatch(state, requestHint()).state;
      expect(getPhase(state)).toBe('ACT1');
      expect(getHintRequestCount(state)).toBe(expected);
    }
    expect(getCurrentHint(state)).toEqual({ tier: 'PASSCODE', object: 'OBJ_01', textKey: 'hint.passcode' });
  });

  it('counts every request in ACT2', () => {
    let state = reachAllSolved();
    expect(getPhase(state)).toBe('ACT2');
    expect(getHintRequestCount(state)).toBe(0);
    for (const expected of [1, 2]) {
      state = dispatch(state, requestHint()).state;
      expect(getPhase(state)).toBe('ACT2');
      expect(getHintRequestCount(state)).toBe(expected);
    }
  });

  it('keeps one count across ACT1 and ACT2 within the Run', () => {
    const { state } = applyAll(reachAllClues(), [requestHint(), requestHint(), openDeductionBoard(), requestHint()]);
    expect(getPhase(state)).toBe('ACT2');
    expect(getHintRequestCount(state)).toBe(3);
  });

  it('counts requests of the Run only: a Restart starts again from 0', () => {
    const played = applyAll(reachAct1(), [requestHint(), requestHint()]).state;
    expect(getHintRequestCount(played)).toBe(2);
    const restarted = restartTo(played, 'CASE_BRIEFING');
    expect(getHintRequestCount(restarted)).toBe(0);
    const again = applyAll(restarted, [acceptCase(), requestHint()]).state;
    expect(getPhase(again)).toBe('ACT1');
    expect(getHintRequestCount(again)).toBe(1);
  });
});

describe('an H request is a no-op outside ACT1 and ACT2 (R12.14)', () => {
  const phases: readonly { phase: Phase; build: () => EngineState }[] = [
    { phase: 'START_MENU', build: freshEngineForTest },
    { phase: 'CASE_SELECT', build: () => applyAll(freshEngineForTest(), [startGame()]).state },
    {
      phase: 'CASE_BRIEFING',
      build: () => applyAll(freshEngineForTest(), [startGame(), selectCase('case_01_dem_xe_so')]).state,
    },
    { phase: 'ACT3', build: reachAct3 },
    { phase: 'ACT4', build: act4State },
  ];

  it.each(phases)('in $phase the request returns the same state and emits nothing', ({ phase, build }) => {
    const state = build();
    expect(getPhase(state)).toBe(phase);
    const result = dispatch(state, requestHint());
    expect(result.state).toBe(state);
    expect(result.events).toEqual([]);
    expect(getHintRequestCount(result.state)).toBe(0);
    expect(getCurrentHint(result.state)).toBeNull();
  });
});

describe('an H request is a no-op while the Restart_Confirmation is exposed (R15.11)', () => {
  it('in ACT1 it changes neither the count nor the Hint, and counts again once cancelled', () => {
    const hinted = dispatch(reachAct1(), requestHint()).state;
    const confirming = dispatch(hinted, requestRestart()).state;
    expect(getRestartConfirmation(confirming)).toBe(true);
    const result = dispatch(confirming, requestHint());
    expect(result.state).toBe(confirming);
    expect(result.events).toEqual([]);
    expect(getHintRequestCount(result.state)).toBe(1);
    expect(getCurrentHint(result.state)).toEqual({ tier: 'PASSCODE', object: 'OBJ_01', textKey: 'hint.passcode' });

    const cancelled = applyAll(confirming, [cancelRestart(), requestHint()]).state;
    expect(getRestartConfirmation(cancelled)).toBe(false);
    expect(getHintRequestCount(cancelled)).toBe(2);
  });

  it('in ACT2 it changes neither the count nor the Hint', () => {
    const hinted = dispatch(reachAllSolved(), requestHint()).state;
    const confirming = dispatch(hinted, requestRestart()).state;
    expect(getPhase(confirming)).toBe('ACT2');
    expect(getRestartConfirmation(confirming)).toBe(true);
    const result = dispatch(confirming, requestHint());
    expect(result.state).toBe(confirming);
    expect(getHintRequestCount(result.state)).toBe(1);
    expect(getCurrentHint(result.state)).toEqual({ tier: 'RECONSTRUCT_POINTER', textKey: 'hint.reconstruct' });
  });
});

describe('the passcode Hint (R12.5, R12.15)', () => {
  it('is the Hint while the phone is locked and PIN_Known is not recorded, with the key hint.passcode', () => {
    expect(hintAfterRequest(reachAct1())).toEqual({
      tier: 'PASSCODE',
      object: 'OBJ_01',
      textKey: 'hint.passcode',
    });
  });

  it('is not the Hint once the phone is unlocked: the area Hint names OBJ_01', () => {
    expect(hintAfterRequest(reachPhoneUnlocked())).toEqual({
      tier: 'AREA',
      object: 'OBJ_01',
      textKey: 'hint.area.OBJ_01',
    });
  });

  it('is not the Hint once PIN_Known is recorded: the area Hint names the next object', () => {
    const { state } = applyAll(reachAct1(), [openObj01Closeup(), closeObj01Closeup()]);
    expect(getPhase(state)).toBe('ACT1');
    expect(hintAfterRequest(state)).toEqual({ tier: 'AREA', object: 'OBJ_02', textKey: 'hint.area.OBJ_02' });
  });

  it('is cleared when CLUE_01 is collected, with no replacement, until the next request', () => {
    const hinted = dispatch(reachAct1(), requestHint()).state;
    expect(getCurrentHint(hinted)).toEqual({ tier: 'PASSCODE', object: 'OBJ_01', textKey: 'hint.passcode' });
    expect(getCollectedClues(hinted)).toEqual([]);

    // Other Actions leave the Hint exposed while CLUE_01 is uncollected.
    const stillHinted = dispatch(hinted, openPhone()).state;
    expect(getCurrentHint(stillHinted)).toEqual({ tier: 'PASSCODE', object: 'OBJ_01', textKey: 'hint.passcode' });

    const opened = dispatch(stillHinted, openObj01Closeup()).state;
    expect(getCollectedClues(opened)).toEqual(['CLUE_01']);
    expect(getCurrentHint(opened)).toBeNull();
    expect(opened.run.currentHint).toBeNull();
    expect(getHintRequestCount(opened)).toBe(1);

    // Nothing sets a replacement; only the next request does.
    const later = applyAll(opened, [closeObj01Closeup(), openPhone(), pickUpLoanNote()]).state;
    expect(getCurrentHint(later)).toBeNull();
    expect(getHintRequestCount(later)).toBe(1);
    const next = dispatch(later, requestHint()).state;
    expect(getCurrentHint(next)).toEqual({ tier: 'AREA', object: 'OBJ_03', textKey: 'hint.area.OBJ_03' });
    expect(getHintRequestCount(next)).toBe(2);
  });
});

describe('every Hint kind exposes its Text_Key', () => {
  const prefixes: readonly { object: string; collected: string[]; prefix: Action[] }[] = [
    { object: 'OBJ_01', collected: [], prefix: [] },
    { object: 'OBJ_02', collected: ['CLUE_01'], prefix: [openObj01Closeup()] },
    { object: 'OBJ_03', collected: ['CLUE_01', 'CLUE_02'], prefix: [openObj01Closeup(), pickUpLoanNote()] },
    {
      object: 'OBJ_04',
      collected: ['CLUE_01', 'CLUE_02', 'CLUE_03'],
      prefix: [openObj01Closeup(), pickUpLoanNote(), examineObj03()],
    },
    {
      object: 'OBJ_05',
      collected: ['CLUE_01', 'CLUE_02', 'CLUE_03', 'CLUE_04', 'CLUE_05'],
      prefix: [
        openObj01Closeup(),
        pickUpLoanNote(),
        examineObj03(),
        checkDomain(),
        markTab2Anomaly('SIX_FINGER'),
        markTab2Anomaly('CERT_TEXT'),
      ],
    },
  ];

  it.each(prefixes)('the area Hint for $object is hint.area.$object', ({ object, collected, prefix }) => {
    // OBJ_01 is asked with the phone unlocked: while it is locked the passcode Hint comes first.
    const start = object === 'OBJ_01' ? reachPhoneUnlocked() : reachAct1();
    const { state } = applyAll(start, prefix);
    expect(getCollectedClues(state)).toEqual(collected);
    expect(hintAfterRequest(state)).toEqual({ tier: 'AREA', object, textKey: `hint.area.${object}` });
  });

  type Ded = 'DED_01' | 'DED_02' | 'DED_03';
  const questions: readonly { solved: Ded[]; ded: Ded }[] = [
    { solved: [], ded: 'DED_01' },
    { solved: ['DED_02'], ded: 'DED_01' },
    { solved: ['DED_01'], ded: 'DED_02' },
    { solved: ['DED_01', 'DED_02'], ded: 'DED_03' },
  ];

  it.each(questions)('the Conclusion_Question with $solved solved targets $ded: hint.question.$ded', ({ solved, ded }) => {
    const state = solved.length === 0 ? reachAllClues() : reachSolved(solved);
    expect(getSolvedCount(state)).toBe(solved.length);
    expect(getWrongCombinationCount(state)).toBe(0);
    expect(hintAfterRequest(state)).toEqual({ tier: 'CONCLUSION_QUESTION', ded, textKey: `hint.question.${ded}` });
  });

  it.each([2, 3])('the Pair_Highlight with %i Wrong_Combinations is hint.pairHighlight and names two DED_01 cards', (wrong) => {
    const hint = hintAfterRequest(withWrongCombinations(wrong));
    expect(hint).toMatchObject({ tier: 'PAIR_HIGHLIGHT', ded: 'DED_01', textKey: 'hint.pairHighlight' });
    const cards = hint !== null && hint.tier === 'PAIR_HIGHLIGHT' ? hint.cards : [];
    expect(new Set(cards).size).toBe(2);
    for (const card of cards) expect(['CLUE_01', 'CLUE_05', 'CLUE_06']).toContain(card);
  });

  it.each([4, 5])('the Full_Highlight with %i Wrong_Combinations is hint.fullHighlight and names all DED_01 cards', (wrong) => {
    const hint = hintAfterRequest(withWrongCombinations(wrong));
    expect(hint).toMatchObject({ tier: 'FULL_HIGHLIGHT', ded: 'DED_01', textKey: 'hint.fullHighlight' });
    const cards = hint !== null && hint.tier === 'FULL_HIGHLIGHT' ? [...hint.cards].sort() : [];
    expect(cards).toEqual(['CLUE_01', 'CLUE_05', 'CLUE_06']);
  });

  it('the Reconstruct_Pointer is hint.reconstruct', () => {
    expect(hintAfterRequest(reachAllSolved())).toEqual({
      tier: 'RECONSTRUCT_POINTER',
      textKey: 'hint.reconstruct',
    });
  });
});

describe('an H request changes no Scored_Fact or other run fact (R12.9)', () => {
  const wrongTwiceWithLeaflet = (): EngineState =>
    applyAll(reachAllClues(), [readLeaflet(), openDeductionBoard(), wrongCombination(), wrongCombination()]).state;

  const states: readonly { name: string; build: () => EngineState }[] = [
    { name: 'a fresh ACT1', build: reachAct1 },
    { name: 'ACT1 after a Mistaken_Transfer', build: () => reachTrap('CALM', true) },
    { name: 'ACT2 with two Wrong_Combinations and the Leaflet read', build: wrongTwiceWithLeaflet },
    { name: 'ACT2 with every Conclusion solved', build: reachAllSolved },
  ];

  it.each(states)('keeps every run fact except the count and the Hint: $name', ({ build }) => {
    const before = build();
    const after = dispatch(before, requestHint()).state;

    // Only the request counter and the Current_Hint differ.
    expect(after.run.hintRequestCount).toBe(before.run.hintRequestCount + 1);
    expect(after.run.currentHint).not.toBeNull();
    expect({ ...after.run, hintRequestCount: before.run.hintRequestCount, currentHint: before.run.currentHint }).toEqual(
      before.run,
    );
    expect(after.prefs).toBe(before.prefs);
    expect(after.caseData).toBe(before.caseData);

    // The Scored_Facts, named one by one.
    expect(after.run.collectedClues).toEqual(before.run.collectedClues);
    expect(after.run.solvedConclusions).toEqual(before.run.solvedConclusions);
    expect(after.run.wrongCombinations).toBe(before.run.wrongCombinations);
    expect(after.run.mistakenTransfer).toBe(before.run.mistakenTransfer);
    expect(after.run.leafletRead).toBe(before.run.leafletRead);
    expect(after.run.tab2).toEqual(before.run.tab2);
    expect(after.run.officerFindings).toEqual(before.run.officerFindings);
    expect(after.run.finalChoice).toBe(before.run.finalChoice);
  });

  it('the states above hold the facts that the check would otherwise miss', () => {
    expect(reachTrap('CALM', true).run.mistakenTransfer).toBe(true);
    const wrong = wrongTwiceWithLeaflet();
    expect(wrong.run.wrongCombinations).toBe(2);
    expect(wrong.run.leafletRead).toBe(true);
    expect(reachAllSolved().run.solvedConclusions).toEqual(['DED_01', 'DED_02', 'DED_03']);
  });
});
