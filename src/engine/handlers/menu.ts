// START_MENU, CASE_SELECT and CASE_BRIEFING (design "Reducer routing", "Preferences
// and Case_Status", "Coming_Soon_Notice", R3.2–R3.6, R3.12, R3.15–R3.18).
import type { Action } from '../actions';
import { caseStatusOf } from '../catalog';
import type { PhaseHandler } from '../reducer';
import type { Preferences, RunState } from '../state';

function handleCaseSelect(run: RunState, action: Action, prefs: Preferences): RunState {
  switch (action.type) {
    case 'SELECT_CASE': {
      const status = caseStatusOf(action.caseId, prefs.case01Finished);
      // Case #01 moves to CASE_BRIEFING and hides the Coming_Soon_Notice (R3.4,
      // R3.17); leaving CASE_SELECT never leaves a notice behind (R3.18).
      if (status === 'UNLOCKED') {
        return { ...run, phase: 'CASE_BRIEFING', comingSoonNoticeVisible: false };
      }
      // A COMING_SOON case exposes the notice and stays in CASE_SELECT (R3.12).
      if (status === 'COMING_SOON') {
        return run.comingSoonNoticeVisible ? run : { ...run, comingSoonNoticeVisible: true };
      }
      // A LOCKED case (R3.5) or a caseId outside the Case_Catalog (R2.6).
      return run;
    }
    case 'DISMISS_COMING_SOON_NOTICE':
      return run.comingSoonNoticeVisible ? { ...run, comingSoonNoticeVisible: false } : run;
    default:
      return run;
  }
}

/** The handler for START_MENU, CASE_SELECT and CASE_BRIEFING. */
export const handleMenu: PhaseHandler = (run, action, { prefs }) => {
  switch (run.phase) {
    case 'START_MENU':
      return action.type === 'START_GAME' ? { ...run, phase: 'CASE_SELECT' } : run;
    case 'CASE_SELECT':
      return handleCaseSelect(run, action, prefs);
    case 'CASE_BRIEFING':
      return action.type === 'ACCEPT_CASE' ? { ...run, phase: 'ACT1' } : run;
    default:
      return run;
  }
};
