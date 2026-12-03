// Feature: case-engine, Property 13: For any state and any Action that the listed requirements make invalid in its Phase or in the current Run_State (for example a thread Action while the phone is locked, closing the OBJ_01 close-up before its first opening, a Beat 4 presentation report while Beat 4 is not the exposed Beat, or a Combination containing an unknown clue ID), or that names an unknown ID, Run_State is unchanged and no Engine_Event is emitted.
//
// **Validates: Requirements 2.6, 3.5, 3.16, 5.4, 6.6, 6.11, 7.11, 7.12, 7.13, 7.14, 8.11, 10.4, 10.9, 11.3, 11.8, 11.11, 11.13, 12.14, 13.6, 15.9, 15.11**
//
// How the test works:
//
// - `invalidReasons(state, action)` is an independent model written in this file
//   from the requirements, not from the handlers. It reads only the state's
//   facts and returns the requirement IDs that make the Action invalid there, or
//   an empty list when the Action is accepted (or, for a repeat the requirements
//   do not call invalid, left unclassified). It is a table of which Action types
//   each Phase accepts plus the conditions of the listed requirements:
//   unknown case, clue, anomaly, finding, thread and Phone_Action values, a
//   LOCKED case, malformed Combinations, the phone lock, TRAP_01 states, Beat
//   state, the Restart_Actions out of context, and every Action except confirm
//   and cancel while the Restart_Confirmation is exposed. Preference Actions are
//   never invalid.
// - Start states are built through the `reachX` helpers (a state in each Phase,
//   at each TRAP_01 state, Beat, Consequence, with a Coming_Soon_Notice and with
//   a Restart_Confirmation exposed). A short or long `sequenceArb` noise prefix
//   moves some of them on. A list of candidate Actions (all of `actionArb`, plus
//   unknown IDs, malformed PINs and Combinations, and values outside the fixed
//   sets) is drawn per case; every candidate the model calls invalid in the end
//   state must return the very same state object and no event.
// - A table-driven example block gives at least one concrete state for each
//   listed criterion and checks both the no-op and that the model names that
//   criterion. A positive-control block shows the same Action types do change
//   the state where the model accepts them, and a non-vacuity example shows that
//   the generated cases hit every criterion in every Phase.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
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
  restartTo,
} from '../__fixtures__/reach';
import {
  acceptCase,
  advanceBeat,
  cancelRestart,
  checkDomain,
  choose,
  closeDeductionBoard,
  closeObj01Closeup,
  closeVerify,
  closeWarning,
  confirmRestart,
  confirmTestDeposit,
  dismissComingSoonNotice,
  dispatch,
  examineObj03,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  pressTransfer,
  proceedFromConsequence,
  readLeaflet,
  reportBeat4Presented,
  requestHint,
  requestRestart,
  restartPlayAgain,
  restartToBoard,
  selectCase,
  setLanguage,
  setReduceEffects,
  startGame,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type EngineState,
  type Phase,
} from '../index';

// ---------------------------------------------------------------------------
// The independent model
// ---------------------------------------------------------------------------

const CASE_01 = 'case_01_dem_xe_so';
const CATALOG_IDS: readonly string[] = [CASE_01, 'case_02', 'case_03'];
const CLUES: readonly string[] = ['CLUE_01', 'CLUE_02', 'CLUE_03', 'CLUE_04', 'CLUE_05', 'CLUE_06', 'CLUE_07'];
const DED_SETS: Readonly<Record<string, readonly string[]>> = {
  DED_01: ['CLUE_01', 'CLUE_05', 'CLUE_06'],
  DED_02: ['CLUE_03', 'CLUE_04'],
  DED_03: ['CLUE_02', 'CLUE_07'],
};
const PAUSE_PHASES: readonly Phase[] = ['ACT1', 'ACT2', 'ACT3'];

/** The Action types each Phase accepts (before conditions), written from the design's handler table. */
const ACCEPTED_TYPES: Readonly<Record<Phase, readonly Action['type'][]>> = {
  START_MENU: ['START_GAME'],
  CASE_SELECT: ['SELECT_CASE', 'DISMISS_COMING_SOON_NOTICE'],
  CASE_BRIEFING: ['ACCEPT_CASE'],
  ACT1: [
    'OPEN_OBJ01_CLOSEUP',
    'CLOSE_OBJ01_CLOSEUP',
    'PICK_UP_LOAN_NOTE',
    'READ_LEAFLET',
    'EXAMINE_OBJ03',
    'CHECK_DOMAIN',
    'MARK_TAB2_ANOMALY',
    'USE_XRAY_THREAD1',
    'OPEN_PHONE',
    'SUBMIT_PIN',
    'OPEN_THREAD',
    'PRESS_TRANSFER',
    'CLOSE_WARNING',
    'CLOSE_VERIFY',
    'MARK_OFFICER_FINDING',
    'OPEN_DEDUCTION_BOARD',
    'REQUEST_HINT',
  ],
  ACT2: ['SUBMIT_COMBINATION', 'CLOSE_DEDUCTION_BOARD', 'PRESS_RECONSTRUCT', 'REQUEST_HINT'],
  ACT3: ['CONFIRM_TEST_DEPOSIT', 'ADVANCE_BEAT', 'REPORT_BEAT4_PRESENTED', 'CHOOSE', 'PROCEED_FROM_CONSEQUENCE'],
  ACT4: [],
};

const TAB2_FIELD: Readonly<Record<string, 'sixFinger' | 'certText'>> = {
  SIX_FINGER: 'sixFinger',
  CERT_TEXT: 'certText',
};

const sameSet = (a: ReadonlySet<string>, b: readonly string[]): boolean =>
  a.size === b.length && b.every((entry) => a.has(entry));

/**
 * The requirement IDs that make `action` invalid in `state`, or `[]` when the
 * requirements accept it or do not call it invalid. Reads the state's facts only.
 */
function invalidReasons(state: EngineState, action: Action): string[] {
  const { run, prefs } = state;
  const { phase } = run;

  // Preference Actions are valid in every Phase and in every state (R16.2).
  if (action.type === 'SET_LANGUAGE' || action.type === 'SET_REDUCE_EFFECTS') return [];

  // While the Restart_Confirmation is exposed only confirm and cancel do anything (R15.11).
  if (run.restartConfirmationVisible) {
    return action.type === 'CONFIRM_RESTART' || action.type === 'CANCEL_RESTART' ? [] : ['R15.11'];
  }

  // Restart_Actions out of context (R15.9), before any Phase rule (R15.12).
  switch (action.type) {
    case 'REQUEST_RESTART':
      return PAUSE_PHASES.includes(phase) ? [] : ['R15.9'];
    case 'RESTART_PLAY_AGAIN':
    case 'RESTART_TO_BOARD':
      return phase === 'ACT4' ? [] : ['R15.9'];
    case 'CONFIRM_RESTART':
    case 'CANCEL_RESTART':
      return ['R15.9'];
    default:
      break;
  }

  const reasons: string[] = [];
  const has = (list: readonly string[], id: string): boolean => list.includes(id);
  const beat = phase === 'ACT3' ? run.beat : null;

  if (!ACCEPTED_TYPES[phase].includes(action.type)) reasons.push('R2.6');
  const phoneGate = (): void => {
    if (phase === 'ACT1' && !run.phoneUnlocked) reasons.push('R6.6');
  };
  const collecting = (clue?: string): void => {
    if (phase !== 'ACT1') reasons.push('R5.4');
    if (clue !== undefined && has(run.collectedClues, clue)) reasons.push('R5.2');
  };

  switch (action.type) {
    case 'SELECT_CASE':
      if (!CATALOG_IDS.includes(action.caseId)) reasons.push('R2.6');
      else if (action.caseId === 'case_03' || (action.caseId === 'case_02' && !prefs.case01Finished)) {
        reasons.push('R3.5');
      }
      break;
    case 'DISMISS_COMING_SOON_NOTICE':
      if (!run.comingSoonNoticeVisible) reasons.push('R3.16');
      break;
    case 'OPEN_OBJ01_CLOSEUP':
      collecting();
      if (run.obj01EverOpened) reasons.push('R5.7');
      break;
    case 'CLOSE_OBJ01_CLOSEUP':
      if (!run.obj01EverOpened || has(run.emittedScares, 'SCARE_01')) reasons.push('R13.6');
      break;
    case 'PICK_UP_LOAN_NOTE':
      collecting('CLUE_02');
      break;
    case 'READ_LEAFLET':
      if (run.leafletRead) reasons.push('R5.8');
      break;
    case 'EXAMINE_OBJ03':
      collecting('CLUE_03');
      break;
    case 'CHECK_DOMAIN':
      collecting('CLUE_04');
      break;
    case 'MARK_TAB2_ANOMALY': {
      collecting();
      const field = TAB2_FIELD[action.anomaly as string];
      if (field === undefined) reasons.push('R2.6');
      else if (run.tab2[field]) reasons.push('R5.8');
      break;
    }
    case 'USE_XRAY_THREAD1':
      phoneGate();
      collecting('CLUE_06');
      break;
    case 'SUBMIT_PIN':
      if (phase === 'ACT1' && run.phoneUnlocked) reasons.push('R6.11');
      break;
    case 'OPEN_THREAD':
      phoneGate();
      if ((action.thread as unknown) !== 1 && (action.thread as unknown) !== 2) reasons.push('R2.6');
      break;
    case 'PRESS_TRANSFER':
      phoneGate();
      if (run.trap !== 'FLOODING') reasons.push('R7.14');
      break;
    case 'CLOSE_WARNING':
      if (run.trap !== 'WARNING') reasons.push('R7.13');
      break;
    case 'CLOSE_VERIFY':
      phoneGate();
      if (run.trap === 'UNOPENED' || run.trap === 'ENDED') reasons.push('R7.12');
      break;
    case 'MARK_OFFICER_FINDING':
      phoneGate();
      collecting();
      if (run.trap !== 'ENDED') reasons.push('R7.11');
      if (!['INSIGNIA', 'NAMEPLATE', 'ACCOUNT'].includes(action.finding as string)) reasons.push('R2.6');
      else if (has(run.officerFindings, action.finding)) reasons.push('R5.8');
      break;
    case 'SUBMIT_COMBINATION': {
      if (action.clues.some((entry) => !CLUES.includes(entry))) {
        reasons.push('R8.11', 'R2.6');
        break;
      }
      const cards = new Set(action.clues);
      if (cards.size < 2 || [...cards].some((card) => !has(run.collectedClues, card))) {
        reasons.push('R8.5');
      } else if (run.solvedConclusions.some((ded) => sameSet(cards, DED_SETS[ded] ?? []))) {
        reasons.push('R8.4');
      }
      break;
    }
    case 'PRESS_RECONSTRUCT':
      if (!(phase === 'ACT2' && run.solvedConclusions.length === 3 && !run.rewindHappened)) reasons.push('R9.5');
      break;
    case 'CONFIRM_TEST_DEPOSIT':
      if (!(beat === 1 && !run.beat1Confirmed)) reasons.push('R10.9');
      break;
    case 'ADVANCE_BEAT':
      if (!(beat === 2 || beat === 3 || (beat === 1 && run.beat1Confirmed))) reasons.push('R10.4');
      break;
    case 'REPORT_BEAT4_PRESENTED':
      if (!(beat === 4 && run.finalChoice === null)) reasons.push('R11.11');
      else if (run.beat4Presented) reasons.push('R11.7');
      break;
    case 'CHOOSE':
      if (beat !== 4) reasons.push('R11.3');
      else if (!run.beat4Presented) reasons.push('R11.8');
      if (run.finalChoice !== null) reasons.push('R11.2');
      if (!['TRANSFER', 'DECLINE', 'ANSWER'].includes(action.phoneAction as string)) reasons.push('R2.6');
      break;
    case 'PROCEED_FROM_CONSEQUENCE':
      if (!(phase === 'ACT3' && run.finalChoice !== null)) reasons.push('R11.13');
      break;
    case 'REQUEST_HINT':
      if (phase !== 'ACT1' && phase !== 'ACT2') reasons.push('R12.14');
      break;
    default:
      break;
  }
  return reasons;
}

/** The criteria of the property's Validates line that the model names (R2.6 stands for all unknown IDs and out-of-phase Actions). */
const CRITERIA = [
  'R2.6',
  'R3.5',
  'R3.16',
  'R5.4',
  'R6.6',
  'R6.11',
  'R7.11',
  'R7.12',
  'R7.13',
  'R7.14',
  'R8.11',
  'R10.4',
  'R10.9',
  'R11.3',
  'R11.8',
  'R11.11',
  'R11.13',
  'R12.14',
  'R13.6',
  'R15.9',
  'R15.11',
] as const;

// ---------------------------------------------------------------------------
// Named states, built through the reducer and cached (states are immutable)
// ---------------------------------------------------------------------------

const withActions = (from: EngineState, actions: readonly Action[]): EngineState => applyAll(from, actions).state;

const builders: Record<string, () => EngineState> = {
  'START_MENU': () => freshEngineForTest(),
  'CASE_SELECT': () => withActions(freshEngineForTest(), [startGame()]),
  'CASE_BRIEFING': () => withActions(freshEngineForTest(), [startGame(), selectCase(CASE_01)]),
  'CASE_SELECT finished': () => restartTo(reachAct4(), 'CASE_SELECT'),
  'CASE_SELECT notice': () => withActions(restartTo(reachAct4(), 'CASE_SELECT'), [selectCase('case_02')]),
  'ACT1': () => reachAct1(),
  'ACT1 obj01 opened': () => withActions(reachAct1(), [openObj01Closeup()]),
  'ACT1 SCARE_01 emitted': () => withActions(reachAct1(), [openObj01Closeup(), closeObj01Closeup()]),
  'ACT1 partial clues': () =>
    withActions(reachAct1(), [pickUpLoanNote(), examineObj03(), markTab2Anomaly('SIX_FINGER'), readLeaflet()]),
  'ACT1 phone unlocked': () => reachPhoneUnlocked(),
  'ACT1 flooding': () => reachTrap('FLOODING', false),
  'ACT1 warning': () => reachTrap('WARNING', true),
  'ACT1 calm': () => reachTrap('CALM', true),
  'ACT1 trap ended': () => withActions(reachTrap('CALM', true), [closeVerify()]),
  'ACT1 all clues': () => reachAllClues(),
  'ACT2 nothing collected': () => withActions(reachAct1(), [openDeductionBoard()]),
  'ACT2 none solved': () => reachSolved([]),
  'ACT2 DED_02 solved': () => reachSolved(['DED_02']),
  'ACT2 all solved': () => reachAllSolved(),
  'ACT3 Beat 1': () => reachAct3(),
  'ACT3 Beat 1 confirmed': () => withActions(reachAct3(), [confirmTestDeposit()]),
  'ACT3 Beat 2': () => withActions(reachAct3(), [confirmTestDeposit(), advanceBeat()]),
  'ACT3 Beat 3': () => withActions(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat()]),
  'ACT3 Beat 4 not presented': () => reachBeat4(false),
  'ACT3 Beat 4 presented': () => reachBeat4(true),
  'ACT3 Consequence A': () => reachConsequence('CHOICE_A'),
  'ACT3 Consequence B': () => reachConsequence('CHOICE_B'),
  'ACT3 Consequence C': () => reachConsequence('CHOICE_C'),
  'ACT4': () => reachAct4(),
  'ACT4 Mistaken_Transfer, choice A': () => reachAct4({ mistakenTransfer: true, choice: 'CHOICE_A' }),
  'ACT1 Restart_Confirmation': () => withActions(reachAct1(), [requestRestart()]),
  'ACT1 warning Restart_Confirmation': () => withActions(reachTrap('WARNING', true), [requestRestart()]),
  'ACT1 calm Restart_Confirmation': () => withActions(reachTrap('CALM', true), [requestRestart()]),
  'ACT2 none solved Restart_Confirmation': () => withActions(reachSolved([]), [requestRestart()]),
  'ACT3 Beat 4 presented Restart_Confirmation': () => withActions(reachBeat4(true), [requestRestart()]),
  'ACT3 Consequence Restart_Confirmation': () => withActions(reachConsequence('CHOICE_A'), [requestRestart()]),
};

const stateCache = new Map<string, EngineState>();
function S(name: string): EngineState {
  const cached = stateCache.get(name);
  if (cached !== undefined) return cached;
  const build = builders[name];
  if (build === undefined) throw new Error(`unknown state ${name}`);
  const built = build();
  stateCache.set(name, built);
  return built;
}

const STATE_NAMES = Object.keys(builders);

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

const asAction = (value: unknown): Action => value as Action;

/** Actions with a value outside the fixed set the Action accepts, or an unknown ID. */
const unknownValueActionArb: fc.Arbitrary<Action> = fc.constantFrom<Action>(
  selectCase('case_99'),
  selectCase(''),
  selectCase('CASE_01_DEM_XE_SO'),
  selectCase('case_01_dem_xe_so '),
  asAction({ type: 'MARK_TAB2_ANOMALY', anomaly: 'HAND' }),
  asAction({ type: 'MARK_TAB2_ANOMALY', anomaly: 'six_finger' }),
  asAction({ type: 'OPEN_THREAD', thread: 3 }),
  asAction({ type: 'OPEN_THREAD', thread: 0 }),
  asAction({ type: 'OPEN_THREAD', thread: '2' }),
  asAction({ type: 'MARK_OFFICER_FINDING', finding: 'BADGE' }),
  asAction({ type: 'MARK_OFFICER_FINDING', finding: 'insignia' }),
  asAction({ type: 'CHOOSE', phoneAction: 'SELL' }),
  asAction({ type: 'CHOOSE', phoneAction: 'transfer' }),
  submitPin(''),
  submitPin('20O9'),
  submitPin('12345'),
  submitPin(' 2009'),
  submitPin('0000'),
  submitPin('2009'),
);

const knownClueArb = fc.constantFrom(...CLUES);
const unknownClueArb = fc.constantFrom('CLUE_99', 'CLUE_08', 'CLUE_00', 'clue_01', '', ' CLUE_01', 'DED_01', 'OBJ_01');

/** Combinations with at least one unknown entry, at any position, mixed with known and repeated entries. */
const unknownCombinationArb: fc.Arbitrary<Action> = fc
  .tuple(
    fc.array(knownClueArb, { maxLength: 5 }),
    fc.array(unknownClueArb, { minLength: 1, maxLength: 2 }),
    fc.nat({ max: 7 }),
  )
  .map(([known, unknown, at]) => {
    const list = [...known];
    list.splice(Math.min(at, list.length), 0, ...unknown);
    return submitCombination(list);
  });

/** Combinations that would solve a Conclusion, written out, plus a stray unknown entry. */
const almostSolvingCombinationArb: fc.Arbitrary<Action> = fc
  .tuple(fc.constantFrom(...Object.values(DED_SETS)), unknownClueArb, fc.boolean())
  .map(([set, unknown, first]) => submitCombination(first ? [unknown, ...set] : [...set, set[0] ?? '', unknown]));

/** The Actions that depend on the Beat, the trap or the Restart_Confirmation, drawn more often than in ctionArb. */
const focusedActionArb: fc.Arbitrary<Action> = fc.constantFrom<Action>(
  choose('TRANSFER'),
  choose('DECLINE'),
  choose('ANSWER'),
  reportBeat4Presented(),
  advanceBeat(),
  confirmTestDeposit(),
  proceedFromConsequence(),
  pressTransfer(),
  closeWarning(),
  closeVerify(),
  markOfficerFinding('INSIGNIA'),
  closeObj01Closeup(),
  requestHint(),
  dismissComingSoonNotice(),
  restartPlayAgain(),
  confirmRestart(),
);

const candidateArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 4, arbitrary: actionArb },
  { weight: 3, arbitrary: focusedActionArb },
  { weight: 2, arbitrary: unknownValueActionArb },
  { weight: 1, arbitrary: unknownCombinationArb },
  { weight: 1, arbitrary: almostSolvingCombinationArb },
);

const noiseArb: fc.Arbitrary<Action[]> = fc.oneof(
  { weight: 3, arbitrary: fc.constant<Action[]>([]) },
  { weight: 3, arbitrary: fc.array(actionArb, { maxLength: 6 }) },
  { weight: 2, arbitrary: sequenceArb },
);

const stateNameArb = fc.constantFrom(...STATE_NAMES);
const caseArb = fc.tuple(stateNameArb, noiseArb, fc.array(candidateArb, { minLength: 10, maxLength: 30 }));

/** The state a generated case ends in, after its noise prefix. */
const endState = (name: string, noise: readonly Action[]): EngineState => withActions(S(name), noise);

/** Asserts that `action` is a no-op in `state`: the very same object, no event, nothing mutated. */
function expectNoOp(state: EngineState, action: Action): void {
  const before = JSON.stringify(state);
  const result = dispatch(state, action);
  expect(result.state, JSON.stringify(action)).toBe(state);
  expect(result.events).toEqual([]);
  expect(JSON.stringify(state)).toBe(before);
}

describe('Property 13: invalid actions are no-ops', () => {
  test.prop([caseArb], { numRuns: 1000 })(
    'every Action the model calls invalid returns the same state object and no event',
    ([name, noise, candidates]) => {
      const state = endState(name, noise);
      for (const action of candidates) {
        if (invalidReasons(state, action).length > 0) expectNoOp(state, action);
      }
    },
    30_000,
  );

  test.prop([stateNameArb, noiseArb, fc.boolean(), fc.constantFrom<'VI' | 'EN'>('VI', 'EN')], { numRuns: 100 })(
    'Preference Actions are never invalid in the model, so they are never counted as no-ops',
    (name, noise, on, language) => {
      const state = endState(name, noise);
      expect(invalidReasons(state, setLanguage(language))).toEqual([]);
      expect(invalidReasons(state, setReduceEffects(on))).toEqual([]);
    },
  );

  it('the generated cases hit every criterion in the Validates line and every Phase, and also draw accepted Actions', () => {
    const hits = new Map<string, number>();
    const phasesWithInvalid = new Map<Phase, number>();
    let accepted = 0;
    let candidatesSeen = 0;
    for (const [name, noise, candidates] of fc.sample(caseArb, { numRuns: 1000, seed: 13 })) {
      const state = endState(name, noise);
      for (const action of candidates) {
        candidatesSeen += 1;
        const reasons = invalidReasons(state, action);
        if (reasons.length === 0) accepted += 1;
        else phasesWithInvalid.set(state.run.phase, (phasesWithInvalid.get(state.run.phase) ?? 0) + 1);
        for (const reason of reasons) hits.set(reason, (hits.get(reason) ?? 0) + 1);
      }
    }
    for (const criterion of CRITERIA) {
      expect(hits.get(criterion) ?? 0, `criterion ${criterion} drawn`).toBeGreaterThanOrEqual(10);
    }
    for (const phase of ['START_MENU', 'CASE_SELECT', 'CASE_BRIEFING', 'ACT1', 'ACT2', 'ACT3', 'ACT4'] as const) {
      expect(phasesWithInvalid.get(phase) ?? 0, `invalid candidates in ${phase}`).toBeGreaterThanOrEqual(30);
    }
    expect(accepted).toBeGreaterThanOrEqual(candidatesSeen / 10);
  });
});

// ---------------------------------------------------------------------------
// Table-driven examples: at least one concrete state per criterion
// ---------------------------------------------------------------------------

type Row = { criterion: (typeof CRITERIA)[number]; state: string; action: Action; label: string };

const row = (criterion: Row['criterion'], state: string, action: Action, label: string): Row => ({
  criterion,
  state,
  action,
  label,
});

const THREE_CHOICES = ['TRANSFER', 'DECLINE', 'ANSWER'] as const;

const EXAMPLES: readonly Row[] = [
  // R2.6: unknown IDs, values outside the fixed sets, out-of-phase Actions
  row('R2.6', 'CASE_SELECT', selectCase('case_99'), 'a case ID outside the Case_Catalog'),
  row('R2.6', 'CASE_SELECT', selectCase(''), 'an empty case ID'),
  row('R2.6', 'CASE_SELECT finished', selectCase('CASE_01_DEM_XE_SO'), 'a case ID in the wrong case'),
  row('R2.6', 'START_MENU', acceptCase(), 'ACCEPT_CASE in START_MENU'),
  row('R2.6', 'CASE_BRIEFING', startGame(), 'START_GAME in CASE_BRIEFING'),
  row('R2.6', 'ACT1', startGame(), 'START_GAME in ACT1'),
  row('R2.6', 'ACT1', closeDeductionBoard(), 'CLOSE_DEDUCTION_BOARD in ACT1'),
  row('R2.6', 'ACT2 none solved', openDeductionBoard(), 'OPEN_DEDUCTION_BOARD in ACT2'),
  row('R2.6', 'ACT2 none solved', openPhone(), 'OPEN_PHONE in ACT2'),
  row('R2.6', 'ACT1 phone unlocked', asAction({ type: 'OPEN_THREAD', thread: 3 }), 'thread 3'),
  row('R2.6', 'ACT1 phone unlocked', asAction({ type: 'OPEN_THREAD', thread: '2' }), 'thread "2"'),
  row('R2.6', 'ACT1', asAction({ type: 'MARK_TAB2_ANOMALY', anomaly: 'HAND' }), 'an unknown anomaly'),
  row('R2.6', 'ACT1 trap ended', asAction({ type: 'MARK_OFFICER_FINDING', finding: 'BADGE' }), 'an unknown finding'),
  row('R2.6', 'ACT3 Beat 4 presented', asAction({ type: 'CHOOSE', phoneAction: 'SELL' }), 'an unknown Phone_Action'),
  row('R2.6', 'ACT3 Beat 1', selectCase(CASE_01), 'SELECT_CASE in ACT3'),
  row('R2.6', 'ACT3 Beat 1', openDeductionBoard(), 'OPEN_DEDUCTION_BOARD in ACT3'),
  row('R2.6', 'ACT4', startGame(), 'START_GAME in ACT4'),
  row('R2.6', 'ACT4', chooseOf('ANSWER'), 'CHOOSE in ACT4'),
  // R3.5: a LOCKED case
  row('R3.5', 'CASE_SELECT', selectCase('case_02'), 'Case #02 before Case #01 is finished'),
  row('R3.5', 'CASE_SELECT', selectCase('case_03'), 'Case #03 before Case #01 is finished'),
  row('R3.5', 'CASE_SELECT finished', selectCase('case_03'), 'Case #03 after Case #01 is finished'),
  row('R3.5', 'CASE_SELECT notice', selectCase('case_03'), 'Case #03 while the Coming_Soon_Notice shows'),
  // R3.16: dismissing a notice that is not exposed
  row('R3.16', 'CASE_SELECT', dismissComingSoonNotice(), 'dismiss in CASE_SELECT, no notice'),
  row('R3.16', 'CASE_SELECT finished', dismissComingSoonNotice(), 'dismiss after finishing, no notice'),
  row('R3.16', 'START_MENU', dismissComingSoonNotice(), 'dismiss in START_MENU'),
  row('R3.16', 'ACT1', dismissComingSoonNotice(), 'dismiss in ACT1'),
  // R5.4: Collecting_Interactions outside ACT1
  row('R5.4', 'ACT2 nothing collected', pickUpLoanNote(), 'loan note in ACT2'),
  row('R5.4', 'ACT2 nothing collected', examineObj03(), 'OBJ_03 in ACT2'),
  row('R5.4', 'ACT2 nothing collected', checkDomain(), 'Check Domain in ACT2'),
  row('R5.4', 'ACT2 nothing collected', openObj01Closeup(), 'OBJ_01 close-up in ACT2'),
  row('R5.4', 'ACT2 nothing collected', markTab2Anomaly('SIX_FINGER'), 'tab 2 mark in ACT2'),
  row('R5.4', 'ACT2 nothing collected', xrayThread1(), 'X-Ray in ACT2'),
  row('R5.4', 'ACT3 Beat 1', pickUpLoanNote(), 'loan note in ACT3'),
  row('R5.4', 'ACT3 Beat 1', openObj01Closeup(), 'OBJ_01 close-up in ACT3'),
  row('R5.4', 'ACT4', examineObj03(), 'OBJ_03 in ACT4'),
  row('R5.4', 'CASE_BRIEFING', checkDomain(), 'Check Domain in CASE_BRIEFING'),
  // R6.6: the five thread Actions while the phone is locked
  row('R6.6', 'ACT1', openThread(1), 'open thread 1'),
  row('R6.6', 'ACT1', openThread(2), 'open thread 2'),
  row('R6.6', 'ACT1', xrayThread1(), 'X-Ray'),
  row('R6.6', 'ACT1', pressTransfer(), 'Transfer_Button'),
  row('R6.6', 'ACT1', closeVerify(), 'Close_Verify'),
  row('R6.6', 'ACT1', markOfficerFinding('INSIGNIA'), 'mark an Officer_Finding'),
  row('R6.6', 'ACT1 partial clues', openThread(2), 'open thread 2 with some clues collected'),
  // R6.11: a PIN while the phone is unlocked
  row('R6.11', 'ACT1 phone unlocked', submitPin('2009'), 'the correct PIN again'),
  row('R6.11', 'ACT1 phone unlocked', submitPin('0000'), 'a wrong PIN'),
  row('R6.11', 'ACT1 phone unlocked', submitPin('20O9'), 'a malformed PIN'),
  row('R6.11', 'ACT1 all clues', submitPin(''), 'an empty PIN'),
  // R7.11: an Officer_Finding before Close_Verify
  row('R7.11', 'ACT1 phone unlocked', markOfficerFinding('INSIGNIA'), 'TRAP_01 not opened'),
  row('R7.11', 'ACT1 flooding', markOfficerFinding('NAMEPLATE'), 'while flooding'),
  row('R7.11', 'ACT1 warning', markOfficerFinding('ACCOUNT'), 'while the warning shows'),
  row('R7.11', 'ACT1 calm', markOfficerFinding('INSIGNIA'), 'after the warning is closed'),
  // R7.12: Close_Verify while TRAP_01 is not active
  row('R7.12', 'ACT1 phone unlocked', closeVerify(), 'TRAP_01 not opened'),
  row('R7.12', 'ACT1 trap ended', closeVerify(), 'TRAP_01 already ended'),
  row('R7.12', 'ACT1 all clues', closeVerify(), 'after all clues'),
  // R7.13: closing a warning that is not exposed
  row('R7.13', 'ACT1 phone unlocked', closeWarning(), 'TRAP_01 not opened'),
  row('R7.13', 'ACT1 flooding', closeWarning(), 'while flooding'),
  row('R7.13', 'ACT1 calm', closeWarning(), 'warning already closed'),
  row('R7.13', 'ACT1 trap ended', closeWarning(), 'TRAP_01 ended'),
  // R7.14: the Transfer_Button while the flood is not exposed
  row('R7.14', 'ACT1 phone unlocked', pressTransfer(), 'TRAP_01 not opened'),
  row('R7.14', 'ACT1 warning', pressTransfer(), 'while the warning shows'),
  row('R7.14', 'ACT1 calm', pressTransfer(), 'after the warning is closed'),
  row('R7.14', 'ACT1 trap ended', pressTransfer(), 'after Close_Verify'),
  // R8.11: a Combination with an unknown entry
  row('R8.11', 'ACT2 none solved', submitCombination(['CLUE_03', 'CLUE_04', 'CLUE_99']), 'DED_02 plus CLUE_99'),
  row('R8.11', 'ACT2 none solved', submitCombination(['CLUE_99', 'CLUE_03', 'CLUE_04']), 'CLUE_99 first'),
  row('R8.11', 'ACT2 none solved', submitCombination(['CLUE_03', 'CLUE_03', 'CLUE_04', 'clue_01']), 'repeats and a lower-case ID'),
  row('R8.11', 'ACT2 none solved', submitCombination(['CLUE_01', 'CLUE_05', 'CLUE_06', 'CLUE_08']), 'DED_01 plus CLUE_08'),
  row('R8.11', 'ACT2 none solved', submitCombination(['CLUE_99']), 'one unknown entry'),
  row('R8.11', 'ACT2 none solved', submitCombination(['CLUE_01', '']), 'an empty entry'),
  row('R8.11', 'ACT2 DED_02 solved', submitCombination(['CLUE_02', 'CLUE_07', 'OBJ_01']), 'DED_03 plus an object ID'),
  // R10.4: advance-beat where there is no next Beat
  row('R10.4', 'ACT3 Beat 1', advanceBeat(), 'Beat 1 before Confirm'),
  row('R10.4', 'ACT3 Beat 4 not presented', advanceBeat(), 'Beat 4, not presented'),
  row('R10.4', 'ACT3 Beat 4 presented', advanceBeat(), 'Beat 4, presented'),
  row('R10.4', 'ACT3 Consequence A', advanceBeat(), 'while the Consequence is exposed'),
  row('R10.4', 'ACT1', advanceBeat(), 'in ACT1'),
  // R10.9: Confirm outside Beat 1 or a second Confirm
  row('R10.9', 'ACT3 Beat 1 confirmed', confirmTestDeposit(), 'a second Confirm'),
  row('R10.9', 'ACT3 Beat 2', confirmTestDeposit(), 'in Beat 2'),
  row('R10.9', 'ACT3 Beat 3', confirmTestDeposit(), 'in Beat 3'),
  row('R10.9', 'ACT3 Beat 4 presented', confirmTestDeposit(), 'in Beat 4'),
  row('R10.9', 'ACT3 Consequence B', confirmTestDeposit(), 'in the Consequence'),
  row('R10.9', 'ACT1', confirmTestDeposit(), 'in ACT1'),
  row('R10.9', 'ACT2 all solved', confirmTestDeposit(), 'in ACT2'),
  // R11.3: a choice outside Beat 4
  ...THREE_CHOICES.flatMap((p) => [
    row('R11.3', 'ACT3 Beat 1', chooseOf(p), `${p} in Beat 1`),
    row('R11.3', 'ACT3 Beat 2', chooseOf(p), `${p} in Beat 2`),
    row('R11.3', 'ACT3 Beat 3', chooseOf(p), `${p} in Beat 3`),
    row('R11.3', 'ACT3 Consequence A', chooseOf(p), `${p} while the Consequence is exposed`),
    row('R11.3', 'ACT1', chooseOf(p), `${p} in ACT1`),
  ]),
  // R11.8: a choice in Beat 4 before the presentation is recorded
  ...THREE_CHOICES.map((p) => row('R11.8', 'ACT3 Beat 4 not presented', chooseOf(p), `${p} before Beat4_Presented`)),
  // R11.11: a Beat 4 report while Beat 4 is not the exposed Beat
  row('R11.11', 'ACT3 Beat 1', reportBeat4Presented(), 'in Beat 1'),
  row('R11.11', 'ACT3 Beat 2', reportBeat4Presented(), 'in Beat 2'),
  row('R11.11', 'ACT3 Beat 3', reportBeat4Presented(), 'in Beat 3'),
  row('R11.11', 'ACT3 Consequence C', reportBeat4Presented(), 'after the Final_Choice'),
  row('R11.11', 'ACT1', reportBeat4Presented(), 'in ACT1'),
  row('R11.11', 'ACT2 all solved', reportBeat4Presented(), 'in ACT2'),
  row('R11.11', 'ACT4', reportBeat4Presented(), 'in ACT4'),
  // R11.13: proceeding while no Consequence is exposed
  row('R11.13', 'ACT3 Beat 1', proceedFromConsequence(), 'in Beat 1'),
  row('R11.13', 'ACT3 Beat 2', proceedFromConsequence(), 'in Beat 2'),
  row('R11.13', 'ACT3 Beat 3', proceedFromConsequence(), 'in Beat 3'),
  row('R11.13', 'ACT3 Beat 4 not presented', proceedFromConsequence(), 'in Beat 4, not presented'),
  row('R11.13', 'ACT3 Beat 4 presented', proceedFromConsequence(), 'in Beat 4, presented'),
  row('R11.13', 'ACT1', proceedFromConsequence(), 'in ACT1'),
  row('R11.13', 'ACT2 all solved', proceedFromConsequence(), 'in ACT2'),
  row('R11.13', 'ACT4', proceedFromConsequence(), 'in ACT4'),
  // R12.14: a Hint request outside ACT1 and ACT2
  row('R12.14', 'START_MENU', requestHint(), 'START_MENU'),
  row('R12.14', 'CASE_SELECT', requestHint(), 'CASE_SELECT'),
  row('R12.14', 'CASE_BRIEFING', requestHint(), 'CASE_BRIEFING'),
  row('R12.14', 'ACT3 Beat 1', requestHint(), 'ACT3 Beat 1'),
  row('R12.14', 'ACT3 Beat 4 presented', requestHint(), 'ACT3 Beat 4'),
  row('R12.14', 'ACT3 Consequence A', requestHint(), 'ACT3 Consequence'),
  row('R12.14', 'ACT4', requestHint(), 'ACT4'),
  // R13.6: closing OBJ_01 before its first opening or after SCARE_01
  row('R13.6', 'ACT1', closeObj01Closeup(), 'before the first opening'),
  row('R13.6', 'ACT1 partial clues', closeObj01Closeup(), 'before the first opening, other clues collected'),
  row('R13.6', 'ACT1 SCARE_01 emitted', closeObj01Closeup(), 'after SCARE_01'),
  row('R13.6', 'ACT1 all clues', closeObj01Closeup(), 'after SCARE_01, all clues'),
  // R15.9: Restart_Actions out of context
  ...(['START_MENU', 'CASE_SELECT', 'CASE_BRIEFING'] as const).flatMap((state) => [
    row('R15.9', state, requestRestart(), `REQUEST_RESTART in ${state}`),
    row('R15.9', state, restartPlayAgain(), `RESTART_PLAY_AGAIN in ${state}`),
    row('R15.9', state, restartToBoard(), `RESTART_TO_BOARD in ${state}`),
    row('R15.9', state, confirmRestart(), `CONFIRM_RESTART in ${state}`),
    row('R15.9', state, cancelRestart(), `CANCEL_RESTART in ${state}`),
  ]),
  ...(['ACT1', 'ACT2 none solved', 'ACT3 Beat 4 presented', 'ACT3 Consequence A'] as const).flatMap((state) => [
    row('R15.9', state, restartPlayAgain(), `RESTART_PLAY_AGAIN in ${state}`),
    row('R15.9', state, restartToBoard(), `RESTART_TO_BOARD in ${state}`),
    row('R15.9', state, confirmRestart(), `CONFIRM_RESTART with no confirmation in ${state}`),
    row('R15.9', state, cancelRestart(), `CANCEL_RESTART with no confirmation in ${state}`),
  ]),
  row('R15.9', 'ACT4', requestRestart(), 'REQUEST_RESTART in ACT4'),
  row('R15.9', 'ACT4', confirmRestart(), 'CONFIRM_RESTART in ACT4'),
  row('R15.9', 'ACT4', cancelRestart(), 'CANCEL_RESTART in ACT4'),
  // R15.11: every Action but confirm and cancel while the Restart_Confirmation is exposed
  ...(
    [
      ['ACT1 warning Restart_Confirmation', [closeWarning(), pressTransfer(), closeVerify(), markOfficerFinding('INSIGNIA'), openDeductionBoard(), openObj01Closeup(), submitPin('2009')]],
      ['ACT1 calm Restart_Confirmation', [closeVerify(), markOfficerFinding('INSIGNIA'), requestHint(), pickUpLoanNote()]],
      ['ACT2 none solved Restart_Confirmation', [submitCombination(['CLUE_03', 'CLUE_04']), submitCombination(['CLUE_01', 'CLUE_02']), closeDeductionBoard(), pressReconstruct(), requestHint()]],
      ['ACT3 Beat 4 presented Restart_Confirmation', [chooseOf('ANSWER'), chooseOf('TRANSFER'), advanceBeat(), proceedFromConsequence(), reportBeat4Presented(), confirmTestDeposit()]],
      ['ACT3 Consequence Restart_Confirmation', [proceedFromConsequence(), chooseOf('DECLINE'), advanceBeat()]],
    ] as const satisfies readonly (readonly [string, readonly Action[]])[]
  ).flatMap(([state, actions]) => [
    ...actions.map((action) => row('R15.11', state, action, `${action.type} while the confirmation shows in ${state}`)),
    row('R15.11', state, requestRestart(), `REQUEST_RESTART again in ${state}`),
    row('R15.11', state, restartPlayAgain(), `RESTART_PLAY_AGAIN in ${state}`),
    row('R15.11', state, restartToBoard(), `RESTART_TO_BOARD in ${state}`),
    row('R15.11', state, startGame(), `START_GAME in ${state}`),
  ]),
];

function chooseOf(phoneAction: 'TRANSFER' | 'DECLINE' | 'ANSWER'): Action {
  return choose(phoneAction);
}

describe('Property 13: example states, one table row per criterion', () => {
  it('has at least one row for each criterion of the Validates line', () => {
    for (const criterion of CRITERIA) {
      expect(EXAMPLES.filter((example) => example.criterion === criterion).length, criterion).toBeGreaterThanOrEqual(1);
    }
  });

  it.each(EXAMPLES.map((example) => [`${example.criterion}: ${example.label} (${example.state})`, example] as const))(
    '%s is a no-op and the model names the criterion',
    (_title, { criterion, state, action }) => {
      const start = S(state);
      expectNoOp(start, action);
      expect(invalidReasons(start, action)).toContain(criterion);
    },
  );

  it('Preference Actions change only the Preferences in every named state', () => {
    for (const name of STATE_NAMES) {
      const start = S(name);
      for (const action of [setLanguage('EN'), setLanguage('VI'), setReduceEffects(true), setReduceEffects(false)]) {
        const result = dispatch(start, action);
        expect(result.state.run).toBe(start.run);
        expect(result.events).toEqual([]);
        expect(invalidReasons(start, action)).toEqual([]);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Positive controls: the same Action types do change the state where they are valid
// ---------------------------------------------------------------------------

const CONTROLS: readonly { state: string; action: Action; label: string }[] = [
  { state: 'START_MENU', action: startGame(), label: 'START_GAME in START_MENU' },
  { state: 'CASE_SELECT', action: selectCase(CASE_01), label: 'Case #01 in CASE_SELECT' },
  { state: 'CASE_SELECT finished', action: selectCase('case_02'), label: 'Case #02 once Case #01 is finished' },
  { state: 'CASE_SELECT notice', action: dismissComingSoonNotice(), label: 'dismiss with the notice exposed' },
  { state: 'CASE_BRIEFING', action: acceptCase(), label: 'ACCEPT_CASE in CASE_BRIEFING' },
  { state: 'ACT1', action: openObj01Closeup(), label: 'first OBJ_01 opening' },
  { state: 'ACT1 obj01 opened', action: closeObj01Closeup(), label: 'first OBJ_01 close' },
  { state: 'ACT1', action: submitPin('2009'), label: 'the correct PIN on the locked phone' },
  { state: 'ACT1', action: submitPin('20O9'), label: 'a malformed PIN is a wrong PIN on the locked phone' },
  { state: 'ACT1 phone unlocked', action: openThread(2), label: 'thread 2 on the unlocked phone' },
  { state: 'ACT1 phone unlocked', action: xrayThread1(), label: 'X-Ray on the unlocked phone' },
  { state: 'ACT1 flooding', action: pressTransfer(), label: 'Transfer_Button while flooding' },
  { state: 'ACT1 warning', action: closeWarning(), label: 'close the warning' },
  { state: 'ACT1 calm', action: closeVerify(), label: 'Close_Verify while calm' },
  { state: 'ACT1 warning', action: closeVerify(), label: 'Close_Verify while the warning shows' },
  { state: 'ACT1 trap ended', action: markOfficerFinding('NAMEPLATE'), label: 'a new finding after Close_Verify' },
  { state: 'ACT1 all clues', action: openDeductionBoard(), label: 'open the board' },
  { state: 'ACT1', action: requestHint(), label: 'a Hint request in ACT1' },
  { state: 'ACT1', action: requestRestart(), label: 'REQUEST_RESTART in ACT1' },
  { state: 'ACT2 none solved', action: submitCombination(['CLUE_03', 'CLUE_04']), label: 'DED_02 on the board' },
  { state: 'ACT2 none solved', action: submitCombination(['CLUE_01', 'CLUE_02']), label: 'a wrong Combination' },
  { state: 'ACT2 all solved', action: pressReconstruct(), label: 'the Reconstruct_Action' },
  { state: 'ACT2 none solved', action: closeDeductionBoard(), label: 'close the board' },
  { state: 'ACT3 Beat 1', action: confirmTestDeposit(), label: 'Confirm in Beat 1' },
  { state: 'ACT3 Beat 1 confirmed', action: advanceBeat(), label: 'advance after Confirm' },
  { state: 'ACT3 Beat 2', action: advanceBeat(), label: 'advance in Beat 2' },
  { state: 'ACT3 Beat 4 not presented', action: reportBeat4Presented(), label: 'the Beat 4 report' },
  { state: 'ACT3 Beat 4 presented', action: chooseOf('DECLINE'), label: 'a choice after the presentation' },
  { state: 'ACT3 Consequence A', action: proceedFromConsequence(), label: 'proceed from the Consequence' },
  { state: 'ACT4', action: restartPlayAgain(), label: 'Play again in ACT4' },
  { state: 'ACT4', action: restartToBoard(), label: 'Back to the board in ACT4' },
  { state: 'ACT1 Restart_Confirmation', action: confirmRestart(), label: 'confirm the Restart' },
  { state: 'ACT1 Restart_Confirmation', action: cancelRestart(), label: 'cancel the Restart' },
];

describe('Property 13: positive controls for the model', () => {
  it.each(CONTROLS.map((control) => [control.label, control] as const))(
    '%s changes the state and the model does not call it invalid',
    (_label, { state, action }) => {
      const start = S(state);
      expect(invalidReasons(start, action)).toEqual([]);
      expect(dispatch(start, action).state).not.toBe(start);
    },
  );
});
