// ACT3 19:12-19:14 Margaret POV handlers (R11.2-R11.7).
import type { Case02Action } from '../actions';
import { CASE02_POV_CHOICES, type Case02PovChoice } from '../ids';
import type { Case02ActiveState } from '../state';
import type { Case02Data } from '../types';

function isValidPovChoice(value: unknown): value is Case02PovChoice {
  return typeof value === 'string' && (CASE02_POV_CHOICES as readonly string[]).includes(value);
}

export function handleCase02Flashback(
  active: Case02ActiveState,
  caseData: Case02Data,
  action: Case02Action,
): Case02ActiveState | null {
  switch (action.type) {
    case 'ADVANCE_CASE02_ACT3': {
      if (active.phase !== 'ACT3') return active;
      if (active.act3Step === 'BEAT_1') {
        return { ...active, act3Step: 'BEAT_2' };
      }
      if (active.act3Step === 'BEAT_2') {
        return { ...active, act3Step: 'DECISION', decisionPresented: false, attentionActive: true };
      }
      return active;
    }

    case 'REPORT_CASE02_DECISION_PRESENTED': {
      if (
        active.phase !== 'ACT3' ||
        active.act3Step !== 'DECISION' ||
        active.primaryPovChoice !== null ||
        active.decisionPresented
      ) {
        return active;
      }
      return { ...active, decisionPresented: true };
    }

    case 'CHOOSE_CASE02_POV': {
      if (
        active.phase !== 'ACT3' ||
        active.act3Step !== 'DECISION' ||
        active.primaryPovChoice !== null ||
        !isValidPovChoice(action.choice)
      ) {
        return active;
      }
      const choiceSpec = caseData.povChoices.find((c) => c.id === action.choice);
      const eases = choiceSpec?.easesAttention ?? false;
      return {
        ...active,
        primaryPovChoice: action.choice,
        decisionPresented: true,
        act3Step: 'OUTCOME',
        attentionActive: !eases,
      };
    }

    case 'PROCEED_TO_CASE02_DEBRIEF': {
      if (
        active.phase !== 'ACT3' ||
        active.act3Step !== 'OUTCOME' ||
        active.primaryPovChoice === null
      ) {
        return active;
      }
      return {
        ...active,
        phase: 'ACT4',
        act3Step: null,
        attentionActive: false,
      };
    }

    default:
      return null;
  }
}
