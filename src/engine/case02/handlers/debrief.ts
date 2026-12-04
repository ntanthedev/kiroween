// ACT4 The Notebook inline 19:14 simulator handler (R12.3).
import type { Case02Action } from '../actions';
import { CASE02_POV_CHOICES, type Case02PovChoice } from '../ids';
import type { Case02ActiveState } from '../state';

function isValidPovChoice(value: unknown): value is Case02PovChoice {
  return typeof value === 'string' && (CASE02_POV_CHOICES as readonly string[]).includes(value);
}

export function handleCase02Debrief(
  active: Case02ActiveState,
  action: Case02Action,
): Case02ActiveState | null {
  if (action.type !== 'PREVIEW_CASE02_DEBRIEF_CHOICE') return null;
  if (active.phase !== 'ACT4' || active.primaryPovChoice === null) return active;

  if (action.choice === null) {
    if (active.debriefPreviewChoice === null) return active;
    return { ...active, debriefPreviewChoice: null };
  }

  if (
    !isValidPovChoice(action.choice) ||
    action.choice === active.primaryPovChoice ||
    action.choice === active.debriefPreviewChoice
  ) {
    return active;
  }

  return { ...active, debriefPreviewChoice: action.choice };
}
