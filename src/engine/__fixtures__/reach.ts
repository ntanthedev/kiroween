// Shared test fixtures: Engine states built through the normal play path
// (design "Generators", `reachX` helpers). Test-only code: the lint boundary
// ignores `__fixtures__`, so this file may import `src/cases` and `src/locales`.
//
// Every helper runs Actions through the pure reducer `dispatch`, never by
// editing state by hand. A broken postcondition throws a plain `Error` (not a
// Vitest `expect`), so the helpers also work inside fast-check predicates and
// arbitrary `map`s.
import { case01, validateCaseData } from '../../cases';
import { locales } from '../../locales';
import {
  DED_IDS,
  acceptCase,
  advanceBeat,
  checkDomain,
  choose,
  closeObj01Closeup,
  closeVerify,
  closeWarning,
  confirmRestart,
  confirmTestDeposit,
  createEngine,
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
  requestRestart,
  restartPlayAgain,
  restartToBoard,
  selectCase,
  startGame,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type ChoiceId,
  type DedId,
  type EngineEvent,
  type EngineState,
  type Phase,
} from '../index';

/**
 * The Engine state at game load for the production Case #01 data: a Fresh_Run
 * in START_MENU, built by `validateCaseData(case01, locales)` and `createEngine`
 * exactly as the composition root does. Throws if the data is rejected.
 */
export function freshEngineForTest(): EngineState {
  const created = createEngine(validateCaseData(case01, locales));
  if (!created.ok) {
    throw new Error(
      `freshEngineForTest: case01 was rejected: ${JSON.stringify(created.error.issues)}`,
    );
  }
  return created.state;
}

/**
 * Folds `actions` through the pure reducer, starting from `state`, and returns
 * the end state with every Engine_Event emitted on the way, in order.
 */
export function applyAll(
  state: EngineState,
  actions: readonly Action[],
): { state: EngineState; events: EngineEvent[] } {
  let current = state;
  const events: EngineEvent[] = [];
  for (const action of actions) {
    const result = dispatch(current, action);
    current = result.state;
    events.push(...result.events);
  }
  return { state: current, events };
}

/** Frozen copies so a test cannot change a shared prefix or its Actions. */
const frozenActions = (actions: Action[]): readonly Action[] =>
  Object.freeze(actions.map((action) => Object.freeze(action)));

/** START_MENU -> CASE_SELECT -> CASE_BRIEFING -> ACT1 for Case #01. */
export const ACT1_PREFIX: readonly Action[] = frozenActions([
  startGame(),
  selectCase('case_01_dem_xe_so'),
  acceptCase(),
]);

/** Pause_Menu "Play this case again", then confirm: Restart to CASE_BRIEFING. */
export const RESTART_PREFIX: readonly Action[] = frozenActions([requestRestart(), confirmRestart()]);

/**
 * Applies `ACT1_PREFIX` to `from` (default: `freshEngineForTest()`). Throws
 * unless the result is in ACT1 with no Restart_Confirmation exposed, so `from`
 * must be a state where the prefix walks the menu flow (a Fresh_Run in
 * START_MENU).
 */
export function reachAct1(from: EngineState = freshEngineForTest()): EngineState {
  const { state } = applyAll(from, ACT1_PREFIX);
  if (state.run.phase !== 'ACT1') {
    throw new Error(`reachAct1: expected phase ACT1, got ${state.run.phase}`);
  }
  if (state.run.restartConfirmationVisible) {
    throw new Error('reachAct1: Restart_Confirmation is still visible');
  }
  return state;
}

/** A state is in ACT1 with no Restart_Confirmation, or the helper throws. */
function assertInAct1(helper: string, state: EngineState): void {
  if (state.run.phase !== 'ACT1') {
    throw new Error(`${helper}: expected phase ACT1, got ${state.run.phase}`);
  }
  if (state.run.restartConfirmationVisible) {
    throw new Error(`${helper}: Restart_Confirmation is still visible`);
  }
}

/**
 * Opens the phone and submits the Case #01 PIN, as a player does after finding
 * the note or by trying PINs: the correct PIN is accepted whether or not the
 * notebook was read (R6.4). `from` is an ACT1 state (default: `reachAct1()`)
 * whose phone is still locked.
 *
 * Throws unless the result is in ACT1 with the phone unlocked and no
 * Restart_Confirmation exposed.
 */
export function reachPhoneUnlocked(from: EngineState = reachAct1()): EngineState {
  assertInAct1('reachPhoneUnlocked', from);
  const { state } = applyAll(from, [openPhone(), submitPin(case01.phonePin)]);
  assertInAct1('reachPhoneUnlocked', state);
  if (!state.run.phoneUnlocked) throw new Error('reachPhoneUnlocked: the phone is still locked');
  return state;
}

/** A TRAP_01 state that the Engine can reach while it is active (R7.1-R7.5). */
export type ActiveTrapState = 'FLOODING' | 'WARNING' | 'CALM';

/**
 * Drives TRAP_01 to `trap` through the phone's thread 2, with the Mistaken_Transfer
 * recorded or not. `from` is an ACT1 state with the phone unlocked and TRAP_01
 * not yet started (default: `reachPhoneUnlocked()`).
 *
 * - `FLOODING`, not mistaken: thread 2 opened.
 * - `FLOODING`, mistaken: Transfer_Button pressed, then thread 2 reopened (R7.9).
 * - `WARNING`, mistaken: Transfer_Button pressed.
 * - `CALM`, mistaken: the warning closed after the press.
 *
 * `WARNING` and `CALM` are only reachable through a press, so asking for them
 * without a Mistaken_Transfer throws.
 *
 * Throws unless the result is in ACT1 with no Restart_Confirmation exposed, the
 * requested `trap` and the requested `mistakenTransfer`.
 */
export function reachTrap(
  trap: ActiveTrapState,
  mistaken: boolean,
  from: EngineState = reachPhoneUnlocked(),
): EngineState {
  assertInAct1('reachTrap', from);
  if (from.run.trap !== 'UNOPENED' || !from.run.phoneUnlocked) {
    throw new Error('reachTrap: `from` must have the phone unlocked and TRAP_01 not started');
  }
  if (trap !== 'FLOODING' && !mistaken) {
    throw new Error(`reachTrap: ${trap} is only reachable after a Mistaken_Transfer`);
  }
  const path: Action[] = [openThread(2)];
  if (mistaken) path.push(pressTransfer());
  if (mistaken && trap === 'FLOODING') path.push(openThread(2));
  if (trap === 'CALM') path.push(closeWarning());
  const { state } = applyAll(from, path);
  assertInAct1('reachTrap', state);
  if (state.run.trap !== trap) {
    throw new Error(`reachTrap: expected trap ${trap}, got ${state.run.trap}`);
  }
  if (state.run.mistakenTransfer !== mistaken) {
    throw new Error(`reachTrap: expected mistakenTransfer ${mistaken}, got ${state.run.mistakenTransfer}`);
  }
  return state;
}

/**
 * Collects all seven clues through the normal play path, in ACT1: the OBJ_01
 * close-up (opened and closed), the loan note, OBJ_03, the domain check, both
 * tab 2 anomalies, the phone unlocked with the Case #01 PIN, X-Ray on thread 1,
 * and thread 2 read calmly (Close_Verify, then one Officer_Finding). `from` is an
 * ACT1 state with nothing collected yet (default: `reachAct1()`).
 *
 * Throws unless the result is in ACT1 with all seven clues collected and no
 * Restart_Confirmation exposed.
 */
export function reachAllClues(from: EngineState = reachAct1()): EngineState {
  assertInAct1('reachAllClues', from);
  const { state } = applyAll(from, [
    openObj01Closeup(),
    closeObj01Closeup(),
    pickUpLoanNote(),
    examineObj03(),
    checkDomain(),
    markTab2Anomaly('SIX_FINGER'),
    markTab2Anomaly('CERT_TEXT'),
    openPhone(),
    submitPin(case01.phonePin),
    xrayThread1(),
    openThread(2),
    closeVerify(),
    markOfficerFinding('INSIGNIA'),
  ]);
  assertInAct1('reachAllClues', state);
  if (state.run.collectedClues.length !== case01.clues.length) {
    throw new Error(`reachAllClues: collected ${state.run.collectedClues.join(', ')}`);
  }
  return state;
}
/** A state is in `phase` with no Restart_Confirmation, or the helper throws. */
function assertInPhase(helper: string, state: EngineState, phase: Phase): void {
  if (state.run.phase !== phase) {
    throw new Error(`${helper}: expected phase ${phase}, got ${state.run.phase}`);
  }
  if (state.run.restartConfirmationVisible) {
    throw new Error(`${helper}: Restart_Confirmation is still visible`);
  }
}

/** The requiredClues of one Conclusion of the production Case #01 data. */
function requiredCluesOf(ded: DedId): readonly string[] {
  const found = case01.deductions.find((candidate) => candidate.id === ded);
  if (found === undefined) throw new Error(`requiredCluesOf: ${ded} is not in Case #01`);
  return found.requiredClues;
}

/**
 * Opens the Deduction_Board and submits the exact requiredClues of each
 * Conclusion in `order`, in that order, as a player does (R8.1, R8.6). `from` is
 * an ACT1 state that has collected every clue those Conclusions need and has no
 * Conclusion solved (default: `reachAllClues()`).
 *
 * Throws unless the result is in ACT2 with no Restart_Confirmation exposed,
 * exactly the Conclusions of `order` solved and no Wrong_Combination counted
 * beyond what `from` had.
 */
export function reachSolved(order: readonly DedId[], from: EngineState = reachAllClues()): EngineState {
  assertInAct1('reachSolved', from);
  const { state } = applyAll(from, [
    openDeductionBoard(),
    ...order.map((ded) => submitCombination(requiredCluesOf(ded))),
  ]);
  assertInPhase('reachSolved', state, 'ACT2');
  const expected = [...new Set(order)].sort();
  if (state.run.solvedConclusions.join() !== expected.join()) {
    throw new Error(
      `reachSolved: expected ${expected.join(', ') || 'none'} solved, got ${state.run.solvedConclusions.join(', ') || 'none'}`,
    );
  }
  if (state.run.wrongCombinations !== from.run.wrongCombinations) {
    throw new Error(`reachSolved: counted ${state.run.wrongCombinations} Wrong_Combinations`);
  }
  return state;
}

/**
 * Solves DED_01, DED_02 and DED_03 in that order on the Deduction_Board, so the
 * Reconstruct_Action is available. `from` is an ACT1 state with every clue
 * collected and nothing solved (default: `reachAllClues()`).
 *
 * Throws unless the result is in ACT2 with no Restart_Confirmation exposed, all
 * three Conclusions solved and no Rewind.
 */
export function reachAllSolved(from: EngineState = reachAllClues()): EngineState {
  const state = reachSolved(DED_IDS, from);
  if (state.run.rewindHappened) throw new Error('reachAllSolved: the Rewind already happened');
  return state;
}

/**
 * Presses the Reconstruct_Action: the Rewind to ACT3 with Beat 1 exposed (R9.4).
 * `from` is an ACT2 state with all Conclusions solved and no Rewind (default:
 * `reachAllSolved()`).
 *
 * Throws unless the result is in ACT3 at Beat 1 with the Rewind recorded, no
 * Final_Choice and no Restart_Confirmation exposed.
 */
export function reachAct3(from: EngineState = reachAllSolved()): EngineState {
  assertInPhase('reachAct3', from, 'ACT2');
  const { state } = applyAll(from, [pressReconstruct()]);
  assertInPhase('reachAct3', state, 'ACT3');
  if (state.run.beat !== 1 || !state.run.rewindHappened || state.run.finalChoice !== null) {
    throw new Error('reachAct3: expected Beat 1 after the Rewind, with no Final_Choice');
  }
  return state;
}
/**
 * Confirms the test deposit and advances to Beat 4, then reports the Beat 4
 * presentation when `presented` is true (R10.2, R10.3, R11.7). `from` is an ACT3
 * state at Beat 1 with nothing confirmed (default: `reachAct3()`).
 *
 * Throws unless the result is in ACT3 at Beat 4 with Beat4_Presented equal to
 * `presented`, no Final_Choice and no Restart_Confirmation exposed.
 */
export function reachBeat4(presented: boolean, from: EngineState = reachAct3()): EngineState {
  assertInPhase('reachBeat4', from, 'ACT3');
  const path: Action[] = [confirmTestDeposit(), advanceBeat(), advanceBeat(), advanceBeat()];
  if (presented) path.push(reportBeat4Presented());
  const { state } = applyAll(from, path);
  assertInPhase('reachBeat4', state, 'ACT3');
  if (state.run.beat !== 4 || state.run.beat4Presented !== presented || state.run.finalChoice !== null) {
    throw new Error(`reachBeat4: expected Beat 4 with Beat4_Presented ${presented}, no Final_Choice`);
  }
  return state;
}

/** The Phone_Action that records each Final_Choice (R11.6). */
const PHONE_ACTION_OF: Readonly<Record<ChoiceId, 'TRANSFER' | 'DECLINE' | 'ANSWER'>> = {
  CHOICE_A: 'TRANSFER',
  CHOICE_B: 'DECLINE',
  CHOICE_C: 'ANSWER',
};

/**
 * Makes the choice with the Phone_Action of `choice` in Beat 4, which exposes
 * the Consequence in ACT3 (R11.1). `from` is an ACT3 state at Beat 4 with
 * Beat4_Presented recorded (default: `reachBeat4(true)`).
 *
 * Throws unless the result is in ACT3 with `choice` recorded, no Beat exposed
 * and no Restart_Confirmation exposed.
 */
export function reachConsequence(choice: ChoiceId, from: EngineState = reachBeat4(true)): EngineState {
  assertInPhase('reachConsequence', from, 'ACT3');
  const { state } = applyAll(from, [choose(PHONE_ACTION_OF[choice])]);
  assertInPhase('reachConsequence', state, 'ACT3');
  if (state.run.finalChoice !== choice || state.run.beat !== null) {
    throw new Error(`reachConsequence: expected ${choice} recorded with no Beat exposed`);
  }
  return state;
}

/** What `reachAct4` varies; the rest of the Run is the same every time. */
export type ReachAct4Options = {
  /** Press the Transfer_Button on the flood before Close_Verify (default false). */
  mistakenTransfer?: boolean;
  /** Read the Leaflet before leaving ACT1 (default false). */
  leafletRead?: boolean;
  /** How many Officer_Findings to mark, 1 to 3 (default 1). */
  officerFindings?: 1 | 2 | 3;
  /** The Final_Choice to make (default CHOICE_C). */
  choice?: ChoiceId;
};

const OFFICER_FINDING_ORDER = ['INSIGNIA', 'NAMEPLATE', 'ACCOUNT'] as const;

/**
 * Plays a whole Run through the normal play path to ACT4: all seven clues (with
 * the Leaflet, the Mistaken_Transfer and the number of Officer_Findings that
 * `options` ask for), the three Conclusions, the Rewind, the four Beats, the
 * choice and the proceed from the Consequence. `from` is an ACT1 state with
 * nothing collected (default: `reachAct1()`).
 *
 * Throws unless the result is in ACT4 with no Restart_Confirmation exposed, the
 * requested Final_Choice, Mistaken_Transfer and Officer_Findings recorded, and
 * Case_01_Finished set.
 */
export function reachAct4(options: ReachAct4Options = {}, from: EngineState = reachAct1()): EngineState {
  const { mistakenTransfer = false, leafletRead = false, officerFindings = 1, choice = 'CHOICE_C' } = options;
  assertInAct1('reachAct4', from);
  const findings = OFFICER_FINDING_ORDER.slice(0, officerFindings).map((finding) =>
    markOfficerFinding(finding),
  );
  const clues: Action[] = [
    openObj01Closeup(),
    closeObj01Closeup(),
    pickUpLoanNote(),
    ...(leafletRead ? [readLeaflet()] : []),
    examineObj03(),
    checkDomain(),
    markTab2Anomaly('SIX_FINGER'),
    markTab2Anomaly('CERT_TEXT'),
    openPhone(),
    submitPin(case01.phonePin),
    xrayThread1(),
    openThread(2),
    ...(mistakenTransfer ? [pressTransfer()] : []),
    closeVerify(),
    ...findings,
  ];
  const investigated = applyAll(from, clues).state;
  assertInAct1('reachAct4', investigated);
  const atBeat4 = reachBeat4(true, reachAct3(reachAllSolved(investigated)));
  const { state } = applyAll(reachConsequence(choice, atBeat4), [proceedFromConsequence()]);
  assertInPhase('reachAct4', state, 'ACT4');
  if (
    state.run.finalChoice !== choice ||
    state.run.mistakenTransfer !== mistakenTransfer ||
    state.run.leafletRead !== leafletRead ||
    state.run.officerFindings.length !== officerFindings ||
    !state.prefs.case01Finished
  ) {
    throw new Error('reachAct4: the Run does not match the requested options');
  }
  return state;
}
/** The Phases where the Pause_Menu offers a Restart (R15.7). */
const PAUSE_PHASES: readonly Phase[] = ['ACT1', 'ACT2', 'ACT3'];

/**
 * Restarts through the normal play path and returns the Fresh_Run at `target`:
 *
 * - From ACT1, ACT2 or ACT3: the Pause_Menu request and its confirmation
 *   (`RESTART_PREFIX`), whose only Restart_Target is `'CASE_BRIEFING'` (R15.6).
 * - From ACT4: "Play Case #01 again" for `'CASE_BRIEFING'` (R15.4) and "Back to
 *   the case board" for `'CASE_SELECT'` (R15.5).
 *
 * Throws for a Phase outside ACT1 to ACT4, and for `'CASE_SELECT'` from ACT1 to
 * ACT3. A Restart_Confirmation that is already visible is fine: REQUEST_RESTART
 * is then a no-op and CONFIRM_RESTART still restarts.
 *
 * Postcondition (throws otherwise): the state is in `target` with no
 * Restart_Confirmation and a `run.runId` greater than before.
 */
export function restartTo(state: EngineState, target: 'CASE_BRIEFING' | 'CASE_SELECT'): EngineState {
  const { phase } = state.run;
  let path: readonly Action[];
  if (phase === 'ACT4') {
    path = [target === 'CASE_BRIEFING' ? restartPlayAgain() : restartToBoard()];
  } else if (PAUSE_PHASES.includes(phase)) {
    if (target !== 'CASE_BRIEFING') {
      throw new Error(`restartTo: ${target} is only a Restart_Target from ACT4, not from ${phase}`);
    }
    path = RESTART_PREFIX;
  } else {
    throw new Error(`restartTo: expected phase ACT1, ACT2, ACT3 or ACT4, got ${phase}`);
  }
  const before = state.run.runId;
  const { state: next } = applyAll(state, path);
  if (next.run.phase !== target) {
    throw new Error(`restartTo: expected phase ${target}, got ${next.run.phase}`);
  }
  if (next.run.restartConfirmationVisible) {
    throw new Error('restartTo: Restart_Confirmation is still visible');
  }
  if (!(next.run.runId > before)) {
    throw new Error(`restartTo: runId ${next.run.runId} is not greater than ${before}`);
  }
  return next;
}
/**
 * Builds each start state at most once per key. Call it at the top level of one
 * test file: every call owns a new cache, so no state is shared between test
 * files or between two helpers of the same file.
 */
export function cachedStarts<Key>(
  build: (key: Key) => EngineState,
  keyOf: (key: Key) => string = String,
): (key: Key) => EngineState {
  const cache = new Map<string, EngineState>();
  return (key) => {
    const id = keyOf(key);
    const cached = cache.get(id);
    if (cached !== undefined) return cached;
    const built = build(key);
    cache.set(id, built);
    return built;
  };
}
