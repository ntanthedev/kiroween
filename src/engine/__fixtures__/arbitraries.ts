// Shared fast-check arbitraries (design "Generators"). Test-only code: the lint
// boundary ignores `__fixtures__`, so this file may import `src/cases`.
//
// Nothing here reads a clock or a random source; fast-check supplies all the
// randomness, so every value is reproducible from a seed.
import fc from 'fast-check';
import { case01 } from '../../cases';
import {
  CASE_CATALOG,
  CLUE_IDS,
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
} from '../index';
import { freshEngineForTest, reachAct1 } from './reach';

/** The member of `Action` whose `type` is `T`. */
type ActionOf<T extends Action['type']> = Extract<Action, { type: T }>;

// ---------------------------------------------------------------------------
// Payloads
// ---------------------------------------------------------------------------

/**
 * Every value of the union `U`, written as `{ value: value }`, so the compiler
 * rejects a missing value, an extra key and a value that is not in `U`.
 */
type AllValues<U extends PropertyKey> = { readonly [K in U]: K };

function allValuesOf<U extends PropertyKey>(values: AllValues<U>): fc.Arbitrary<U> {
  const list: U[] = Object.values<U>(values);
  return fc.constantFrom(...list);
}

const CASE01_ID = CASE_CATALOG[0].caseId;
const OTHER_CATALOG_IDS = CASE_CATALOG.slice(1).map((entry) => entry.caseId);

/** Case #01 most often, then the other catalog entries, then unknown IDs. */
const caseIdArb: fc.Arbitrary<string> = fc.oneof(
  { weight: 4, arbitrary: fc.constant(CASE01_ID) },
  { weight: 2, arbitrary: fc.constantFrom(...OTHER_CATALOG_IDS) },
  { weight: 1, arbitrary: fc.constant('case_99') },
  { weight: 1, arbitrary: fc.string() },
);

const CORRECT_PIN = case01.phonePin;

/** Any 4-digit PIN other than the correct one. */
const wrongDigitsPinArb = fc
  .array(fc.integer({ min: 0, max: 9 }), { minLength: 4, maxLength: 4 })
  .map((digits) => digits.join(''))
  .filter((pin) => pin !== CORRECT_PIN);

/**
 * The correct PIN, a wrong 4-digit PIN, and malformed PINs: a letter O in place
 * of a zero (`20O9`), empty, 5 digits and the correct PIN after a space.
 */
const pinArb: fc.Arbitrary<string> = fc.oneof(
  { weight: 3, arbitrary: fc.constant(CORRECT_PIN) },
  { weight: 2, arbitrary: wrongDigitsPinArb },
  { weight: 1, arbitrary: fc.constant('20O9') },
  { weight: 1, arbitrary: fc.constant('') },
  { weight: 1, arbitrary: fc.constant('12345') },
  { weight: 1, arbitrary: fc.constant(` ${CORRECT_PIN}`) },
);

const knownClueArb = fc.constantFrom(...CLUE_IDS);

/**
 * SUBMIT_COMBINATION lists: either a raw list (up to 8 entries) that mixes
 * known clue IDs, duplicates, `CLUE_99` and arbitrary strings at any position,
 * or a list of distinct known clue IDs only.
 */
const cluesArb: fc.Arbitrary<string[]> = fc.oneof(
  fc.array(
    fc.oneof(
      { weight: 4, arbitrary: knownClueArb },
      { weight: 1, arbitrary: fc.constant('CLUE_99') },
      { weight: 1, arbitrary: fc.string() },
    ),
    { maxLength: 8 },
  ),
  fc.uniqueArray(knownClueArb, { maxLength: CLUE_IDS.length }),
);

const languageArb = allValuesOf<ActionOf<'SET_LANGUAGE'>['language']>({ VI: 'VI', EN: 'EN' });
const anomalyArb = allValuesOf<ActionOf<'MARK_TAB2_ANOMALY'>['anomaly']>({
  SIX_FINGER: 'SIX_FINGER',
  CERT_TEXT: 'CERT_TEXT',
});
const threadArb = allValuesOf<ActionOf<'OPEN_THREAD'>['thread']>({ 1: 1, 2: 2 });
const findingArb = allValuesOf<ActionOf<'MARK_OFFICER_FINDING'>['finding']>({
  INSIGNIA: 'INSIGNIA',
  NAMEPLATE: 'NAMEPLATE',
  ACCOUNT: 'ACCOUNT',
});
const phoneActionArb = allValuesOf<ActionOf<'CHOOSE'>['phoneAction']>({
  TRANSFER: 'TRANSFER',
  DECLINE: 'DECLINE',
  ANSWER: 'ANSWER',
});

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

/**
 * `fc.oneof` weights. The flow Actions that walk the menu into ACT1 get the
 * highest weight, so random sequences often leave START_MENU; the other Actions
 * that M1 already handles come next; every other Action (still a no-op in M1,
 * or out of phase) gets 1. With today's 36 variants the total is
 * 3 x 4 + 7 x 3 + 26 x 1 = 59, so START_GAME is drawn with probability 4/59 and
 * any weight-1 Action with 1/59.
 */
const FLOW_WEIGHT = 4; // START_GAME, SELECT_CASE, ACCEPT_CASE
const M1_WEIGHT = 3; // OPEN/CLOSE_OBJ01_CLOSEUP, REQUEST/CONFIRM/CANCEL_RESTART, SET_LANGUAGE, SET_REDUCE_EFFECTS
const OTHER_WEIGHT = 1;

/** One weighted arbitrary per Action variant; a variant without an entry is a compile error. */
type ActionTable = {
  readonly [T in Action['type']]: { readonly weight: number; readonly arbitrary: fc.Arbitrary<ActionOf<T>> };
};

/** The same frozen Action every time, built with its engine constructor. */
const fixed = <A extends Action>(action: A): fc.Arbitrary<A> => fc.constant<A>(Object.freeze(action));

const ACTION_TABLE = {
  // flow
  START_GAME: { weight: FLOW_WEIGHT, arbitrary: fixed(startGame()) },
  SELECT_CASE: { weight: FLOW_WEIGHT, arbitrary: caseIdArb.map(selectCase) },
  ACCEPT_CASE: { weight: FLOW_WEIGHT, arbitrary: fixed(acceptCase()) },
  DISMISS_COMING_SOON_NOTICE: { weight: OTHER_WEIGHT, arbitrary: fixed(dismissComingSoonNotice()) },
  OPEN_DEDUCTION_BOARD: { weight: OTHER_WEIGHT, arbitrary: fixed(openDeductionBoard()) },
  CLOSE_DEDUCTION_BOARD: { weight: OTHER_WEIGHT, arbitrary: fixed(closeDeductionBoard()) },
  // ACT1 objects / clues
  OPEN_OBJ01_CLOSEUP: { weight: M1_WEIGHT, arbitrary: fixed(openObj01Closeup()) },
  CLOSE_OBJ01_CLOSEUP: { weight: M1_WEIGHT, arbitrary: fixed(closeObj01Closeup()) },
  PICK_UP_LOAN_NOTE: { weight: OTHER_WEIGHT, arbitrary: fixed(pickUpLoanNote()) },
  READ_LEAFLET: { weight: OTHER_WEIGHT, arbitrary: fixed(readLeaflet()) },
  EXAMINE_OBJ03: { weight: OTHER_WEIGHT, arbitrary: fixed(examineObj03()) },
  CHECK_DOMAIN: { weight: OTHER_WEIGHT, arbitrary: fixed(checkDomain()) },
  MARK_TAB2_ANOMALY: { weight: OTHER_WEIGHT, arbitrary: anomalyArb.map(markTab2Anomaly) },
  USE_XRAY_THREAD1: { weight: OTHER_WEIGHT, arbitrary: fixed(xrayThread1()) },
  // ACT1 phone
  OPEN_PHONE: { weight: OTHER_WEIGHT, arbitrary: fixed(openPhone()) },
  SUBMIT_PIN: { weight: OTHER_WEIGHT, arbitrary: pinArb.map(submitPin) },
  OPEN_THREAD: { weight: OTHER_WEIGHT, arbitrary: threadArb.map(openThread) },
  PRESS_TRANSFER: { weight: OTHER_WEIGHT, arbitrary: fixed(pressTransfer()) },
  CLOSE_WARNING: { weight: OTHER_WEIGHT, arbitrary: fixed(closeWarning()) },
  CLOSE_VERIFY: { weight: OTHER_WEIGHT, arbitrary: fixed(closeVerify()) },
  MARK_OFFICER_FINDING: { weight: OTHER_WEIGHT, arbitrary: findingArb.map(markOfficerFinding) },
  // ACT2 board
  SUBMIT_COMBINATION: { weight: OTHER_WEIGHT, arbitrary: cluesArb.map(submitCombination) },
  PRESS_RECONSTRUCT: { weight: OTHER_WEIGHT, arbitrary: fixed(pressReconstruct()) },
  // ACT3 flashback
  CONFIRM_TEST_DEPOSIT: { weight: OTHER_WEIGHT, arbitrary: fixed(confirmTestDeposit()) },
  ADVANCE_BEAT: { weight: OTHER_WEIGHT, arbitrary: fixed(advanceBeat()) },
  REPORT_BEAT4_PRESENTED: { weight: OTHER_WEIGHT, arbitrary: fixed(reportBeat4Presented()) },
  CHOOSE: { weight: OTHER_WEIGHT, arbitrary: phoneActionArb.map(choose) },
  PROCEED_FROM_CONSEQUENCE: { weight: OTHER_WEIGHT, arbitrary: fixed(proceedFromConsequence()) },
  // hints
  REQUEST_HINT: { weight: OTHER_WEIGHT, arbitrary: fixed(requestHint()) },
  // restart
  RESTART_PLAY_AGAIN: { weight: OTHER_WEIGHT, arbitrary: fixed(restartPlayAgain()) },
  RESTART_TO_BOARD: { weight: OTHER_WEIGHT, arbitrary: fixed(restartToBoard()) },
  REQUEST_RESTART: { weight: M1_WEIGHT, arbitrary: fixed(requestRestart()) },
  CONFIRM_RESTART: { weight: M1_WEIGHT, arbitrary: fixed(confirmRestart()) },
  CANCEL_RESTART: { weight: M1_WEIGHT, arbitrary: fixed(cancelRestart()) },
  // preferences
  SET_LANGUAGE: { weight: M1_WEIGHT, arbitrary: languageArb.map(setLanguage) },
  SET_REDUCE_EFFECTS: { weight: M1_WEIGHT, arbitrary: fc.boolean().map(setReduceEffects) },
} satisfies ActionTable;

const weightedActions: fc.WeightedArbitrary<Action>[] = Object.values(ACTION_TABLE);

/**
 * Any Action of the full union (every variant), including out-of-phase
 * Actions, unknown `caseId`s, malformed PINs, Preference changes, and
 * SUBMIT_COMBINATION lists with duplicated and unknown clue IDs. Weights are
 * documented at `FLOW_WEIGHT`.
 */
export const actionArb: fc.Arbitrary<Action> = fc.oneof(...weightedActions);

/**
 * Up to 60 Actions. `size: 'max'` lets lengths reach 60: with fast-check's
 * default size an array stays at 10 entries or fewer whatever its `maxLength`.
 */
export const sequenceArb: fc.Arbitrary<Action[]> = fc.array(actionArb, {
  maxLength: 60,
  size: 'max',
});

// ---------------------------------------------------------------------------
// Start states
// ---------------------------------------------------------------------------

/** Where a scenario starts: a Fresh_Run in START_MENU, or ACT1 via the menu flow. */
export type StartLabel = 'FRESH' | 'ACT1';

export const startLabelArb: fc.Arbitrary<StartLabel> = fc.constantFrom<StartLabel>('FRESH', 'ACT1');

/** The Engine state a `StartLabel` names, built through the normal play path. */
export function startStateFor(label: StartLabel): EngineState {
  return label === 'FRESH' ? freshEngineForTest() : reachAct1();
}

/** A fresh Engine state in START_MENU or in ACT1. */
export const startStateArb: fc.Arbitrary<EngineState> = startLabelArb.map(startStateFor);

// ---------------------------------------------------------------------------
// Engine_Store scenarios (P32, P33) as plain data
// ---------------------------------------------------------------------------
//
// These types describe a scenario; they do not run it. The runner, the model
// and any fc.Command classes belong to the property tests (task 3.11).
//
// Running rules the runner must follow:
//
// - Termination: each Trigger fires at most once, on the given call of the
//   listener it belongs to, and a listener created by a Reaction carries no
//   Triggers. So the number of re-entrant dispatches is bounded by the number
//   of Triggers in the scenario, and re-entrant dispatch always terminates.
//   Without this rule, two listeners that each dispatch SET_LANGUAGE on every
//   call would notify each other forever.
// - `target` of an unsubscribe is an index into the subscriptions still live at
//   that moment (state and event listeners together, in subscription order),
//   taken modulo their count. With no live subscription it is a no-op.

/** What a listener does when one of its Triggers fires. */
export type Reaction =
  | { kind: 'dispatch'; action: Action }
  | { kind: 'subscribeState' } // a new State_Listener with no Triggers
  | { kind: 'subscribeEvents' } // a new Event_Listener with no Triggers
  | { kind: 'unsubscribe'; target: number };

/** Fires once, on the listener's `onCall`-th call (0-based, 0..3). */
export type Trigger = { onCall: number; reaction: Reaction };

/** One top-level step of a store scenario. */
export type StoreStep =
  | { kind: 'dispatch'; action: Action }
  | { kind: 'subscribeState'; triggers: Trigger[] }
  | { kind: 'subscribeEvents'; triggers: Trigger[] }
  | { kind: 'unsubscribe'; target: number };

const targetArb = fc.nat({ max: 15 });

const reactionArb: fc.Arbitrary<Reaction> = fc.oneof(
  { weight: 3, arbitrary: actionArb.map((action): Reaction => ({ kind: 'dispatch', action })) },
  { weight: 1, arbitrary: fc.constant<Reaction>({ kind: 'subscribeState' }) },
  { weight: 1, arbitrary: fc.constant<Reaction>({ kind: 'subscribeEvents' }) },
  { weight: 1, arbitrary: targetArb.map((target): Reaction => ({ kind: 'unsubscribe', target })) },
);

const triggerArb: fc.Arbitrary<Trigger> = fc.record({
  onCall: fc.integer({ min: 0, max: 3 }),
  reaction: reactionArb,
});

const triggersArb = fc.array(triggerArb, { maxLength: 3 });

export const storeStepArb: fc.Arbitrary<StoreStep> = fc.oneof(
  { weight: 4, arbitrary: actionArb.map((action): StoreStep => ({ kind: 'dispatch', action })) },
  {
    weight: 2,
    arbitrary: triggersArb.map((triggers): StoreStep => ({ kind: 'subscribeState', triggers })),
  },
  {
    weight: 2,
    arbitrary: triggersArb.map((triggers): StoreStep => ({ kind: 'subscribeEvents', triggers })),
  },
  { weight: 1, arbitrary: targetArb.map((target): StoreStep => ({ kind: 'unsubscribe', target })) },
);

/** A start state label and up to 40 store steps (`size: 'max'`, see `sequenceArb`). */
export const storeScenarioArb: fc.Arbitrary<{ start: StartLabel; steps: StoreStep[] }> = fc.record({
  start: startLabelArb,
  steps: fc.array(storeStepArb, { maxLength: 40, size: 'max' }),
});
