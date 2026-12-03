// Text_Key exposure walk (case-engine task 18.4). R19.1, R19.8.
//
// A fixed set of states, each reached through the reducer with the shared reach
// helpers, covers every Stage, Hint kind, Beat, outcome, Skill_Result pair and
// both Languages. For each state and Language, the Text_Keys the Selectors return
// are collected. Per Language, their union must equal the Required_Key_Set of
// Case #01 for that Language: no required key is unreachable and no Selector
// returns a key outside the set.
import { describe, expect, it } from 'vitest';
import { case01 } from '../cases';
import {
  applyAll,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllClues,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
  reachPhoneUnlocked,
  reachSolved,
  reachTrap,
} from './__fixtures__/reach';
import {
  CASE_CATALOG,
  advanceBeat,
  checkDomain,
  closeObj01Closeup,
  closeVerify,
  confirmTestDeposit,
  dispatch,
  examineObj03,
  getBeatContentKeys,
  getCaseCatalog,
  getClockLabel,
  getComingSoonNotice,
  getConclusionChain,
  getConsequence,
  getCurrentHint,
  getDebrief,
  getFindPasscodeMessage,
  getHudHeader,
  getNotebook,
  getPhoneActions,
  getReconstruct,
  getSkillResults,
  getSolvedConclusionCards,
  getStage,
  getTestDepositResult,
  getThread2View,
  getWrongPasscodeMessage,
  markOfficerFinding,
  markTab2Anomaly,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  requestHint,
  requiredTextKeys,
  restartToBoard,
  selectCase,
  setLanguage,
  startGame,
  submitCombination,
  submitPin,
  xrayThread1,
  type EngineState,
  type Language,
  type TextKey,
} from './index';

const LANGUAGES_UNDER_TEST: readonly Language[] = ['VI', 'EN'];

/** Property names that carry a Text_Key (or a list of them) in a Selector result. */
const KEY_NAME = /keys?$/i;

function collectKeys(value: unknown, name: string, out: Set<TextKey>): void {
  if (typeof value === 'string') {
    if (KEY_NAME.test(name)) out.add(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, name, out);
  } else if (value !== null && typeof value === 'object') {
    for (const [childName, child] of Object.entries(value)) collectKeys(child, childName, out);
  }
}

/** Every Text_Key the Selectors return for `state`. */
function exposedKeys(state: EngineState): Set<TextKey> {
  const out = new Set<TextKey>();
  const results: Record<string, unknown> = {
    comingSoonKey: getComingSoonNotice(state),
    findPasscodeKey: getFindPasscodeMessage(state),
    wrongPasscodeKey: getWrongPasscodeMessage(state),
    clockKey: getClockLabel(state),
    depositResultKey: getTestDepositResult(state),
    catalog: getCaseCatalog(state),
    thread2: getThread2View(state),
    notebook: getNotebook(state),
    solvedCards: getSolvedConclusionCards(state),
    chain: getConclusionChain(state),
    reconstruct: getReconstruct(state),
    hud: getHudHeader(state),
    stage: getStage(state),
    beat: getBeatContentKeys(state),
    phoneActions: getPhoneActions(state),
    consequence: getConsequence(state),
    hint: getCurrentHint(state),
    skills: getSkillResults(state),
    debrief: getDebrief(state),
  };
  for (const [name, value] of Object.entries(results)) collectKeys(value, name, out);
  return out;
}

const inLanguage = (state: EngineState, language: Language): EngineState =>
  dispatch(state, setLanguage(language)).state;

const withHint = (state: EngineState): EngineState => dispatch(state, requestHint()).state;

// --- The fixed set of reachable states ----------------------------------------

const WRONG_PAIR = ['CLUE_01', 'CLUE_02'];

function buildStates(): EngineState[] {
  const states: EngineState[] = [];
  const add = (...more: EngineState[]): void => {
    states.push(...more);
  };

  // START_MENU and CASE_SELECT, with the Coming_Soon_Notice.
  const menu = freshEngineForTest();
  const board = dispatch(menu, startGame()).state;
  // Case #02 is COMING_SOON only once Case #01 is finished (R3.11, R3.12).
  const finishedBoard = dispatch(reachAct4(), restartToBoard()).state;
  const comingSoon = dispatch(finishedBoard, selectCase(CASE_CATALOG[1].caseId)).state;
  add(menu, board, finishedBoard, comingSoon);

  // ACT1: arrival, passcode hint, locked phone, wrong passcode.
  const act1 = reachAct1();
  const locked = applyAll(act1, [openPhone()]).state;
  const wrongPin = applyAll(locked, [submitPin('0000')]).state;
  add(act1, withHint(act1), locked, wrongPin);

  // ACT1 area hints, in the order the investigation goes: OBJ_02 .. OBJ_05.
  const afterObj01 = applyAll(act1, [openObj01Closeup(), closeObj01Closeup()]).state;
  const afterNote = applyAll(afterObj01, [pickUpLoanNote()]).state;
  const afterObj03 = applyAll(afterNote, [examineObj03()]).state;
  const afterDomain = applyAll(afterObj03, [checkDomain()]).state;
  const afterTab2 = applyAll(afterDomain, [
    markTab2Anomaly('SIX_FINGER'),
    markTab2Anomaly('CERT_TEXT'),
  ]).state;
  add(
    afterObj01,
    withHint(afterObj01),
    afterNote,
    withHint(afterNote),
    afterObj03,
    withHint(afterObj03),
    afterDomain,
    withHint(afterDomain),
    afterTab2,
    withHint(afterTab2),
  );

  // Stage "connect": CLUE_02 and CLUE_07 collected, other clues missing.
  const connect = applyAll(afterNote, [
    openPhone(),
    submitPin(case01.phonePin),
    xrayThread1(),
    openThread(2),
    closeVerify(),
    markOfficerFinding('INSIGNIA'),
  ]).state;
  add(connect, withHint(connect));

  // The phone's thread 2 in each TRAP_01 state, including the warning key.
  const unlocked = reachPhoneUnlocked();
  // PIN guessed without OBJ_01: the area Hint then names OBJ_01.
  add(
    unlocked,
    withHint(unlocked),
    reachTrap('FLOODING', false),
    reachTrap('FLOODING', true),
    reachTrap('WARNING', true),
    reachTrap('CALM', true),
  );

  // ACT1 with every clue, then the Conclusion hints of each tier.
  const allClues = reachAllClues();
  add(allClues, withHint(allClues));
  const onBoard = reachSolved([], allClues);
  const wrongTwice = applyAll(onBoard, [
    submitCombination(WRONG_PAIR),
    submitCombination(WRONG_PAIR),
  ]).state;
  const wrongFourTimes = applyAll(wrongTwice, [
    submitCombination(WRONG_PAIR),
    submitCombination(WRONG_PAIR),
  ]).state;
  add(onBoard, withHint(onBoard), withHint(wrongTwice), withHint(wrongFourTimes));

  // Question hints for DED_01, DED_02 and DED_03, then the Reconstruct_Pointer.
  const solved1 = reachSolved(['DED_01'], allClues);
  const solved2 = reachSolved(['DED_01', 'DED_02'], allClues);
  const solved3 = reachAllSolved(allClues);
  add(
    solved1,
    withHint(solved1),
    solved2,
    withHint(solved2),
    solved3,
    withHint(solved3),
  );

  // ACT3: Beats 1 to 4, then each Consequence.
  const beat1 = reachAct3(solved3);
  const beat1Confirmed = applyAll(beat1, [confirmTestDeposit()]).state;
  const beat2 = applyAll(beat1Confirmed, [advanceBeat()]).state;
  const beat3 = applyAll(beat2, [advanceBeat()]).state;
  const beat4 = reachBeat4(false, beat1);
  const beat4Presented = reachBeat4(true, beat1);
  add(beat1, beat1Confirmed, beat2, beat3, beat4, beat4Presented);
  add(
    reachConsequence('CHOICE_A', beat4Presented),
    reachConsequence('CHOICE_B', beat4Presented),
    reachConsequence('CHOICE_C', beat4Presented),
  );

  // ACT4: the Runs cover all 11 Skill_Result pairs, a Mistaken_Transfer and the share invitation.
  add(
    reachAct4({ choice: 'CHOICE_A' }),
    reachAct4({ choice: 'CHOICE_B' }),
    reachAct4({ choice: 'CHOICE_C', leafletRead: true, officerFindings: 3, mistakenTransfer: true }),
  );

  return states;
}

describe('Text_Key exposure walk (R19.1, R19.8)', () => {
  const states = buildStates();

  const exposedIn = (language: Language): Set<TextKey> => {
    const union = new Set<TextKey>();
    for (const state of states) {
      for (const key of exposedKeys(inLanguage(state, language))) union.add(key);
    }
    return union;
  };

  const required = requiredTextKeys(case01);

  it.each(LANGUAGES_UNDER_TEST)('the keys the Selectors return in %s equal the Required_Key_Set', (language) => {
    const expected = required
      .filter((entry) => entry.languages.includes(language))
      .map((entry) => entry.key)
      .sort();
    expect([...exposedIn(language)].sort()).toEqual(expected);
  });

  it('the walk visits every Stage, Hint kind, Beat, outcome and Skill_Result pair', () => {
    const stages = new Set<string>();
    const hints = new Set<string>();
    const hintAreas = new Set<string>();
    const beats = new Set<number>();
    const outcomes = new Set<string>();
    const pairs = new Set<string>();
    for (const state of states) {
      const stage = getStage(state);
      if (stage !== null) stages.add(stage.stage);
      const hint = getCurrentHint(state);
      if (hint !== null) {
        hints.add(hint.tier);
        if (hint.tier === 'AREA') hintAreas.add(hint.object);
        if (hint.tier === 'CONCLUSION_QUESTION') hints.add(`QUESTION:${hint.ded}`);
      }
      const beat = getBeatContentKeys(state);
      if (beat !== null) beats.add(beat.beat);
      const consequence = getConsequence(state);
      if (consequence !== null) outcomes.add(consequence.outcome);
      for (const result of getSkillResults(state)) pairs.add(`${result.skill}.${result.level}`);
    }
    expect([...stages].sort()).toEqual(
      ['allClues', 'arrival', 'connect', 'decision', 'flashback', 'loanNote', 'phoneLocked', 'reconstruct'],
    );
    expect([...hintAreas].sort()).toEqual(['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05']);
    expect([...hints].sort()).toEqual(
      [
        'AREA',
        'CONCLUSION_QUESTION',
        'FULL_HIGHLIGHT',
        'PAIR_HIGHLIGHT',
        'PASSCODE',
        'QUESTION:DED_01',
        'QUESTION:DED_02',
        'QUESTION:DED_03',
        'RECONSTRUCT_POINTER',
      ],
    );
    expect([...beats].sort()).toEqual([1, 2, 3, 4]);
    expect([...outcomes].sort()).toEqual(['bad', 'best', 'neutral']);
    expect(pairs.size).toBe(11);
  });
});
