// Restart_Confirmation and Restart routing (design "Reducer routing" steps 2 and
// 3, "Restart and Run_Identity", Requirement 15). These run before any Phase rule
// (R15.12).
import type { Action } from '../actions';
import type { Phase } from '../phase';
import { freshRun, type EngineState } from '../state';

/** The Phases in which the Pause_Menu offers "Play this case again" (R15.7). */
const PAUSE_PHASES: readonly Phase[] = ['ACT1', 'ACT2', 'ACT3'];

/**
 * Replaces the Run with a Fresh_Run at `target` and gives it the next
 * Run_Identity (R15.1). Preferences and the rest of the state are kept (R15.3,
 * R16.3). The new Run's `seq` starts at 0, so every later event carries the new
 * `runId` (R15.10).
 */
function restartTo(state: EngineState, target: Phase): EngineState {
  return {
    ...state,
    nextRunOrdinal: state.nextRunOrdinal + 1,
    run: freshRun(target, state.nextRunOrdinal),
  };
}

/**
 * Returns `null` when the Action is not for this step, so the caller goes on to
 * the Phase handler. Otherwise the Action is claimed and the result is the next
 * state, or `state` itself for a no-op.
 *
 * - While the Restart_Confirmation is exposed, only CONFIRM_RESTART (Restart to
 *   CASE_BRIEFING, R15.6) and CANCEL_RESTART (clear the flag, R15.8) do anything.
 *   Every other Action is claimed as a no-op (R15.11).
 * - Otherwise REQUEST_RESTART exposes the Restart_Confirmation in ACT1, ACT2 and
 *   ACT3 and changes nothing else (R15.7). A Restart_Action out of context is a
 *   no-op (R15.9).
 * - In ACT4, RESTART_PLAY_AGAIN restarts at CASE_BRIEFING (R15.4) and
 *   RESTART_TO_BOARD at CASE_SELECT (R15.5). Out of ACT4 both do nothing (R15.9).
 */
export function routeRestart(state: EngineState, action: Action): EngineState | null {
  const { run } = state;

  if (run.restartConfirmationVisible) {
    switch (action.type) {
      case 'CONFIRM_RESTART':
        return restartTo(state, 'CASE_BRIEFING');
      case 'CANCEL_RESTART':
        return { ...state, run: { ...run, restartConfirmationVisible: false } };
      default:
        return state;
    }
  }

  switch (action.type) {
    case 'REQUEST_RESTART':
      return PAUSE_PHASES.includes(run.phase)
        ? { ...state, run: { ...run, restartConfirmationVisible: true } }
        : state;
    case 'RESTART_PLAY_AGAIN':
      return run.phase === 'ACT4' ? restartTo(state, 'CASE_BRIEFING') : state;
    case 'RESTART_TO_BOARD':
      return run.phase === 'ACT4' ? restartTo(state, 'CASE_SELECT') : state;
    case 'CONFIRM_RESTART':
    case 'CANCEL_RESTART':
      return state;
    default:
      return null;
  }
}
