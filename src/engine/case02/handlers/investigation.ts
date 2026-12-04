// ACT1 5-tool forensic sub-check handlers & C2_SCARE_01..04 emission (R6.1-R6.12, R7.1-R7.4).
import type { Case02Action } from '../actions';
import type { Case02EventDraft } from '../events';
import {
  CASE02_E1_DOM_ANOMALIES,
  type Case02E1DomAnomaly,
  type Case02EvidenceId,
  type Case02ScareId,
} from '../ids';
import {
  addCase02DomFlag,
  addCase02Evidence,
  addCase02PlayedScare,
  type Case02ActiveState,
} from '../state';

export type Case02EmitDraft = (draft: Case02EventDraft) => void;

function isValidDomAnomaly(value: unknown): value is Case02E1DomAnomaly {
  return (
    typeof value === 'string' && (CASE02_E1_DOM_ANOMALIES as readonly string[]).includes(value)
  );
}

export function emitCase02ScareOnce(
  active: Case02ActiveState,
  scare: Case02ScareId,
  emit: Case02EmitDraft,
): Case02ActiveState {
  if (active.playedScares.includes(scare)) return active;
  emit({ kind: 'C2_SCARE', scare });
  return {
    ...active,
    playedScares: addCase02PlayedScare(active.playedScares, scare),
  };
}

function collectCase02EvidenceOnce(
  active: Case02ActiveState,
  evidenceId: Case02EvidenceId,
  emit: Case02EmitDraft,
): Case02ActiveState {
  if (active.collectedEvidence.includes(evidenceId)) return active;
  emit({ kind: 'EVIDENCE_COLLECTED', evidenceId });
  return {
    ...active,
    collectedEvidence: addCase02Evidence(active.collectedEvidence, evidenceId),
  };
}

export function handleCase02Investigation(
  active: Case02ActiveState,
  action: Case02Action,
  emit: Case02EmitDraft,
): Case02ActiveState | null {
  switch (action.type) {
    case 'INSPECT_SAVED_ALERT_TAB': {
      if (active.phase !== 'ACT1' || active.e1AlertTabOpened) return active;
      let next: Case02ActiveState = { ...active, e1AlertTabOpened: true };
      if (next.e1DomFlags.length === CASE02_E1_DOM_ANOMALIES.length) {
        next = collectCase02EvidenceOnce(next, 'E1', emit);
      }
      return next;
    }

    case 'FLAG_E1_DOM_ANOMALY': {
      if (active.phase !== 'ACT1' || !isValidDomAnomaly(action.anomaly)) return active;
      if (active.e1DomFlags.includes(action.anomaly)) return active;
      const wasZeroFlags = active.e1DomFlags.length === 0;
      let next: Case02ActiveState = {
        ...active,
        e1DomFlags: addCase02DomFlag(active.e1DomFlags, action.anomaly),
      };
      if (wasZeroFlags) {
        next = emitCase02ScareOnce(next, 'C2_SCARE_01', emit);
      }
      if (next.e1AlertTabOpened && next.e1DomFlags.length === CASE02_E1_DOM_ANOMALIES.length) {
        next = collectCase02EvidenceOnce(next, 'E1', emit);
      }
      return next;
    }

    case 'CHECK_OS_SECURITY_LOG': {
      if (active.phase !== 'ACT1' || active.e2SecurityCompared) return active;
      let next: Case02ActiveState = { ...active, e2SecurityCompared: true };
      if (next.e2GuideChecked) {
        next = collectCase02EvidenceOnce(next, 'E2', emit);
      }
      return next;
    }

    case 'CHECK_OFFICIAL_SUPPORT_GUIDE': {
      if (active.phase !== 'ACT1' || active.e2GuideChecked) return active;
      let next: Case02ActiveState = { ...active, e2GuideChecked: true };
      if (next.e2SecurityCompared) {
        next = collectCase02EvidenceOnce(next, 'E2', emit);
      }
      return next;
    }

    case 'COMPARE_SECURITY_AND_GUIDE': {
      if (
        active.phase !== 'ACT1' ||
        (active.e2SecurityCompared &&
          active.e2GuideChecked &&
          active.collectedEvidence.includes('E2'))
      ) {
        return active;
      }
      const next: Case02ActiveState = {
        ...active,
        e2SecurityCompared: true,
        e2GuideChecked: true,
      };
      return collectCase02EvidenceOnce(next, 'E2', emit);
    }

    case 'CHECK_NOTEBOOK_ENTRY': {
      if (active.phase !== 'ACT1' || active.notebookChecked) return active;
      let next: Case02ActiveState = { ...active, notebookChecked: true };
      if (next.callLogChecked) {
        next = collectCase02EvidenceOnce(next, 'E3', emit);
        next = emitCase02ScareOnce(next, 'C2_SCARE_03', emit);
      }
      return next;
    }

    case 'CHECK_OUTGOING_CALL': {
      if (active.phase !== 'ACT1' || active.callLogChecked) return active;
      let next: Case02ActiveState = { ...active, callLogChecked: true };
      if (next.notebookChecked) {
        next = collectCase02EvidenceOnce(next, 'E3', emit);
        next = emitCase02ScareOnce(next, 'C2_SCARE_03', emit);
      }
      return next;
    }

    case 'INSPECT_SESSION_LOG': {
      if (active.phase !== 'ACT1' || active.e4SessionInspected) return active;
      let next: Case02ActiveState = { ...active, e4SessionInspected: true };
      next = collectCase02EvidenceOnce(next, 'E4', emit);
      next = emitCase02ScareOnce(next, 'C2_SCARE_02', emit);
      return next;
    }

    case 'INSPECT_INVOICES': {
      if (active.phase !== 'ACT1' || active.e5InvoicesMatched) return active;
      let next: Case02ActiveState = { ...active, e5InvoicesMatched: true };
      next = collectCase02EvidenceOnce(next, 'E5', emit);
      next = emitCase02ScareOnce(next, 'C2_SCARE_04', emit);
      return next;
    }

    case 'TRACE_PUBLIC_ARTICLES': {
      if (active.phase !== 'ACT1' || active.articleSourceTraced) return active;
      let next: Case02ActiveState = { ...active, articleSourceTraced: true };
      if (next.sameNameChecked) {
        next = collectCase02EvidenceOnce(next, 'E6', emit);
      }
      return next;
    }

    case 'CHECK_SAME_NAME_BUSINESS': {
      if (active.phase !== 'ACT1' || active.sameNameChecked) return active;
      let next: Case02ActiveState = { ...active, sameNameChecked: true };
      if (next.articleSourceTraced) {
        next = collectCase02EvidenceOnce(next, 'E6', emit);
      }
      return next;
    }

    default:
      return null;
  }
}
