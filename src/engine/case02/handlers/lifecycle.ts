// Lifecycle phase navigation handlers (`IDLE <-> CASE_BRIEFING -> ACT1 <-> ACT2`) (R4.5-R4.8).
import type { Case02Action } from '../actions';
import type { Case02ActiveState } from '../state';

export function handleCase02Lifecycle(
  active: Case02ActiveState,
  action: Case02Action,
): Case02ActiveState | null {
  switch (action.type) {
    case 'SELECT_CASE_02':
      if (active.phase !== 'IDLE') return active;
      return { ...active, phase: 'CASE_BRIEFING' };

    case 'ACCEPT_CASE_02':
      if (active.phase !== 'CASE_BRIEFING') return active;
      return { ...active, phase: 'ACT1' };

    case 'OPEN_CASE02_BOARD':
      if (active.phase !== 'ACT1') return active;
      return { ...active, phase: 'ACT2' };

    case 'CLOSE_CASE02_BOARD':
      if (active.phase !== 'ACT2') return active;
      return { ...active, phase: 'ACT1' };

    default:
      return null;
  }
}
