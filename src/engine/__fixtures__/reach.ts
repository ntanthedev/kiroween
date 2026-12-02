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
  acceptCase,
  confirmRestart,
  createEngine,
  dispatch,
  requestRestart,
  selectCase,
  startGame,
  type Action,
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
