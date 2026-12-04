// Restart confirmation modal guard and run-reset handlers (R13.1-R13.6).
import type { Case02Action } from '../actions';
import type { Case02LifecyclePhase } from '../phase';
import { freshCase02Active, type Case02State } from '../state';

const PAUSE_PHASES: readonly Case02LifecyclePhase[] = ['ACT1', 'ACT2', 'ACT3'];

function startFreshRun(state: Case02State, targetPhase: Case02LifecyclePhase): Case02State {
  const newRunId = state.nextRunId;
  return {
    ...state,
    nextRunId: newRunId + 1,
    active: freshCase02Active(targetPhase, newRunId),
  };
}

/**
 * Evaluates modal confirmation guard and restart/exit actions.
 * Returns a non-null `Case02State` when handled (including modal blocking),
 * or `null` when normal phase handlers should proceed.
 */
export function handleCase02Restart(
  state: Case02State,
  action: Case02Action,
): Case02State | null {
  if (state.active.restartConfirmationVisible) {
    switch (action.type) {
      case 'CONFIRM_CASE02_RESTART':
        return startFreshRun(state, 'CASE_BRIEFING');
      case 'CANCEL_CASE02_RESTART':
        return {
          ...state,
          active: { ...state.active, restartConfirmationVisible: false },
        };
      default:
        return state;
    }
  }

  switch (action.type) {
    case 'REQUEST_CASE02_RESTART':
      if (!PAUSE_PHASES.includes(state.active.phase)) return state;
      return {
        ...state,
        active: { ...state.active, restartConfirmationVisible: true },
      };

    case 'CONFIRM_CASE02_RESTART':
    case 'CANCEL_CASE02_RESTART':
      return state;

    case 'RESTART_CASE02_PLAY_AGAIN':
      if (state.active.phase !== 'ACT4') return state;
      return startFreshRun(state, 'CASE_BRIEFING');

    case 'EXIT_CASE_02_TO_BOARD':
      if (state.active.phase !== 'CASE_BRIEFING' && state.active.phase !== 'ACT4') return state;
      return startFreshRun(state, 'IDLE');

    default:
      return null;
  }
}
