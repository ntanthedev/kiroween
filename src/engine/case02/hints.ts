// Pure 4-tier progressive hint computation and stale-hint clearing for Case #02 (R10.1-R10.7).
import {
  CASE02_EVIDENCE_IDS,
  CASE02_HINT_OBJ_IDS,
  CASE02_HYPOTHESIS_IDS,
  type Case02HintObjId,
} from './ids';
import type { Case02ActiveState, Case02Hint } from './state';
import type { Case02Data, Case02HypothesisSpec } from './types';

export type Case02DeductionHintOrdinal = 1 | 2 | 3;

export function computeCase02HintTier(wrongAttempts: number): Case02DeductionHintOrdinal {
  if (wrongAttempts < 2) return 1;
  if (wrongAttempts <= 3) return 2;
  return 3;
}

export function hasPendingInspectionOnObject(
  active: Case02ActiveState,
  obj: Case02HintObjId,
): boolean {
  switch (obj) {
    case 'OBJ_01':
      return !active.notebookChecked;
    case 'OBJ_02':
      return !active.e5InvoicesMatched;
    case 'OBJ_04':
      return (
        !active.e1AlertTabOpened ||
        active.e1DomFlags.length < 2 ||
        !active.e2SecurityCompared ||
        !active.e2GuideChecked ||
        !active.e4SessionInspected ||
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
    const pendingObj = CASE02_HINT_OBJ_IDS.find((obj) =>
      hasPendingInspectionOnObject(active, obj),
    );
    if (pendingObj !== undefined) return { tier: 'AREA', object: pendingObj };
  }

  const target = firstUnsolvedHypothesis(active, caseData);
  if (target !== null) {
    const ordinal = computeCase02HintTier(active.wrongAttempts);
    if (ordinal === 1) {
      return { tier: 'HYPOTHESIS_QUESTION', hypothesisId: target.id };
    }
    if (ordinal === 2) {
      return {
        tier: 'HYPOTHESIS_PAIR_HIGHLIGHT',
        hypothesisId: target.id,
        evidenceIds: [target.requiredEvidence[0], target.requiredEvidence[1]],
      };
    }
    return {
      tier: 'HYPOTHESIS_FULL_GUIDE',
      hypothesisId: target.id,
      evidenceIds: [target.requiredEvidence[0], target.requiredEvidence[1]],
      verdict: target.expectedVerdict,
      chronology:
        target.expectedChronology === undefined
          ? null
          : [target.expectedChronology[0], target.expectedChronology[1]],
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
      return !hasPendingInspectionOnObject(active, hint.object);
    case 'HYPOTHESIS_QUESTION':
    case 'HYPOTHESIS_PAIR_HIGHLIGHT':
    case 'HYPOTHESIS_FULL_GUIDE':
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
