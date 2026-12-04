// Pure hint computation and clearing for Case #02.
import type { Case02ActiveState, Case02Hint } from './state';
import {
  CASE02_EVIDENCE_IDS,
  CASE02_HYPOTHESIS_IDS,
  type Case02Data,
  type Case02HypothesisSpec,
  type Case02ObjId,
} from './types';

function objectNeedsAction(active: Case02ActiveState, obj: Case02ObjId): boolean {
  switch (obj) {
    case 'OBJ_01':
      return !active.notebookChecked;
    case 'OBJ_02':
      return !active.collectedEvidence.includes('E5');
    case 'OBJ_03':
      return false;
    case 'OBJ_04':
      return (
        !active.collectedEvidence.includes('E1') ||
        !active.collectedEvidence.includes('E2') ||
        !active.collectedEvidence.includes('E4') ||
        !active.articleSourceTraced ||
        !active.sameNameChecked
      );
    case 'OBJ_05':
      return !active.callLogChecked;
  }
}

export function allCase02EvidenceCollected(active: Case02ActiveState): boolean {
  return CASE02_EVIDENCE_IDS.every((id) => active.collectedEvidence.includes(id));
}

export function allCase02HypothesesSolved(active: Case02ActiveState): boolean {
  return CASE02_HYPOTHESIS_IDS.every((id) => active.solvedHypotheses.includes(id));
}

function firstUnsolvedHypothesis(
  active: Case02ActiveState,
  caseData: Case02Data,
): Case02HypothesisSpec | null {
  for (const id of CASE02_HYPOTHESIS_IDS) {
    if (active.solvedHypotheses.includes(id)) continue;
    const spec = caseData.hypotheses.find((h) => h.id === id);
    if (spec !== undefined) return spec;
  }
  return null;
}

export function computeCase02Hint(
  active: Case02ActiveState,
  caseData: Case02Data,
): Case02Hint | null {
  if (!allCase02EvidenceCollected(active)) {
    const order: readonly Case02ObjId[] = ['OBJ_01', 'OBJ_02', 'OBJ_04', 'OBJ_05'];
    const pendingObj = order.find((obj) => objectNeedsAction(active, obj));
    if (pendingObj !== undefined) return { tier: 'AREA', object: pendingObj };
  }

  const target = firstUnsolvedHypothesis(active, caseData);
  if (target !== null) {
    if (active.wrongAttempts < 2) {
      return { tier: 'HYPOTHESIS_QUESTION', hypothesisId: target.id };
    }
    return {
      tier: 'HYPOTHESIS_GUIDE',
      hypothesisId: target.id,
      evidenceIds: [...target.requiredEvidence],
      verdict: target.expectedVerdict,
    };
  }

  if (!active.rewindHappened) {
    return { tier: 'RECONSTRUCT_POINTER' };
  }

  return null;
}

export function requestCase02HintOnActive(
  active: Case02ActiveState,
  caseData: Case02Data,
): Case02ActiveState {
  const nextHint = computeCase02Hint(active, caseData);
  return {
    ...active,
    hintCount: active.hintCount + 1,
    currentHint: nextHint ?? active.currentHint,
  };
}

function isHintStale(hint: Case02Hint, active: Case02ActiveState): boolean {
  if (active.rewindHappened) return true;
  switch (hint.tier) {
    case 'AREA':
      return !objectNeedsAction(active, hint.object);
    case 'HYPOTHESIS_QUESTION':
    case 'HYPOTHESIS_GUIDE':
      return active.solvedHypotheses.includes(hint.hypothesisId);
    case 'RECONSTRUCT_POINTER':
      return false;
  }
}

export function maybeClearCase02Hint(active: Case02ActiveState): Case02ActiveState {
  if (active.currentHint === null || !isHintStale(active.currentHint, active)) return active;
  return { ...active, currentHint: null };
}
