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
  checkDomain,
  closeObj01Closeup,
  closeVerify,
  closeWarning,
  confirmRestart,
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
  requestRestart,
  selectCase,
  startGame,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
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
/** The Phases where the Pause_Menu offers a Restart (R15.7). */
const PAUSE_PHASES: readonly Phase[] = ['ACT1', 'ACT2', 'ACT3'];

/**
 * Restarts through the normal play path by applying `RESTART_PREFIX`
 * (REQUEST_RESTART, CONFIRM_RESTART) to `state`.
 *
 * Precondition: `state` is in ACT1, ACT2 or ACT3; any other Phase throws. A
 * Restart_Confirmation that is already visible is fine: REQUEST_RESTART is then
 * a no-op and CONFIRM_RESTART still restarts.
 *
 * Postcondition (throws otherwise): the state is in CASE_BRIEFING with no
 * Restart_Confirmation and a `run.runId` greater than before.
 *
 * Only the `'CASE_BRIEFING'` target exists for now. The debrief Restarts from
 * ACT4 (RESTART_PLAY_AGAIN, RESTART_TO_BOARD) join this helper in task 16.1.
 */
export function restartTo(state: EngineState, target: 'CASE_BRIEFING'): EngineState {
  if (!PAUSE_PHASES.includes(state.run.phase)) {
    throw new Error(`restartTo: expected phase ACT1, ACT2 or ACT3, got ${state.run.phase}`);
  }
  const before = state.run.runId;
  const { state: next } = applyAll(state, RESTART_PREFIX);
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
