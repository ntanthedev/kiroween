// ACT2 3-Verdict Hypothesis Corkboard & Reconstruct handlers (R7.5-R7.6, R8.2-R8.7, R9.1-R9.5).
import type { Case02Action } from '../actions';
import { allCase02HypothesesSolved } from '../hints';
import {
  CASE02_EVIDENCE_IDS,
  CASE02_HYPOTHESIS_IDS,
  CASE02_VERDICTS,
  type Case02EvidenceId,
  type Case02HypothesisId,
  type Case02Verdict,
} from '../ids';
import {
  addCase02SolvedHypothesis,
  type Case02ActiveState,
  type Case02BoardFeedback,
} from '../state';
import type { Case02Data } from '../types';
import { emitCase02ScareOnce, type Case02EmitDraft } from './investigation';

function isValidHypothesisId(value: unknown): value is Case02HypothesisId {
  return (
    typeof value === 'string' && (CASE02_HYPOTHESIS_IDS as readonly string[]).includes(value)
  );
}

function isValidVerdict(value: unknown): value is Case02Verdict {
  return typeof value === 'string' && (CASE02_VERDICTS as readonly string[]).includes(value);
}

function isValidEvidenceId(value: unknown): value is Case02EvidenceId {
  return typeof value === 'string' && (CASE02_EVIDENCE_IDS as readonly string[]).includes(value);
}

function areAllRawEvidenceIdsValid(ids: readonly string[]): ids is readonly Case02EvidenceId[] {
  return Array.isArray(ids) && ids.every(isValidEvidenceId);
}

function isRawChronologyValid(
  chronology: readonly [string | null, string | null] | undefined,
): chronology is readonly [Case02EvidenceId | null, Case02EvidenceId | null] | undefined {
  if (chronology === undefined) return true;
  if (!Array.isArray(chronology) || chronology.length !== 2) return false;
  const [first, second] = chronology;
  return (
    (first === null || isValidEvidenceId(first)) &&
    (second === null || isValidEvidenceId(second))
  );
}

function recordWrongSubmission(
  active: Case02ActiveState,
  hypothesisId: Case02HypothesisId,
  feedback: Case02BoardFeedback,
  chronoReversed = false,
): Case02ActiveState {
  return {
    ...active,
    h3SingleSourceCalloutVisible: false,
    lastFeedback: feedback,
    wrongAttempts: active.wrongAttempts + 1,
    h1WrongAttempts:
      hypothesisId === 'H1' ? active.h1WrongAttempts + 1 : active.h1WrongAttempts,
    h2WrongAttempts:
      hypothesisId === 'H2' ? active.h2WrongAttempts + 1 : active.h2WrongAttempts,
    h2ChronologyReversed: active.h2ChronologyReversed || chronoReversed,
    h3WrongAttempts:
      hypothesisId === 'H3' ? active.h3WrongAttempts + 1 : active.h3WrongAttempts,
  };
}

export function handleCase02Deduction(
  active: Case02ActiveState,
  caseData: Case02Data,
  action: Case02Action,
  emit: Case02EmitDraft,
): Case02ActiveState | null {
  switch (action.type) {
    case 'SUBMIT_HYPOTHESIS': {
      // R8.2: Validate phase and all raw IDs BEFORE deduplication or H3 + SUPPORTED handling.
      if (
        active.phase !== 'ACT2' ||
        !isValidHypothesisId(action.hypothesisId) ||
        !isValidVerdict(action.verdict) ||
        !areAllRawEvidenceIdsValid(action.evidenceIds) ||
        !isRawChronologyValid(action.chronology) ||
        active.solvedHypotheses.includes(action.hypothesisId)
      ) {
        return active;
      }

      const spec = caseData.hypotheses.find((h) => h.id === action.hypothesisId);
      if (spec === undefined) return active;

      // R8.3, R7.5: H3 + SUPPORTED triggers single-source callout + once-per-run C2_SCARE_05.
      if (spec.id === 'H3' && action.verdict === 'SUPPORTED') {
        const next: Case02ActiveState = {
          ...active,
          h3SingleSourceCalloutVisible: true,
          h3SingleSourceTriggered: true,
          lastFeedback: 'H3_SINGLE_SOURCE',
          wrongAttempts: active.wrongAttempts + 1,
          h3WrongAttempts: active.h3WrongAttempts + 1,
        };
        return emitCase02ScareOnce(next, 'C2_SCARE_05', emit);
      }

      // R8.5(1): Evidence match (zero duplicates, all collected, exact required set).
      const uniqueSubmitted = new Set<Case02EvidenceId>(action.evidenceIds);
      const hasDuplicates = uniqueSubmitted.size !== action.evidenceIds.length;
      const allCollected = action.evidenceIds.every((id) =>
        active.collectedEvidence.includes(id),
      );
      const matchesRequiredSet =
        !hasDuplicates &&
        allCollected &&
        uniqueSubmitted.size === spec.requiredEvidence.length &&
        spec.requiredEvidence.every((req) => uniqueSubmitted.has(req));

      if (!matchesRequiredSet) {
        return recordWrongSubmission(active, spec.id, 'WRONG_EVIDENCE');
      }

      // R8.5(2): Verdict match.
      if (action.verdict !== spec.expectedVerdict) {
        return recordWrongSubmission(active, spec.id, 'WRONG_VERDICT');
      }

      // R8.5(3): Chronology match (H2: 19:14 E3 -> 19:22 E4).
      if (spec.requiresChronology) {
        const expected = spec.expectedChronology;
        if (
          expected === undefined ||
          action.chronology === undefined ||
          action.chronology[0] !== expected[0] ||
          action.chronology[1] !== expected[1]
        ) {
          return recordWrongSubmission(active, spec.id, 'WRONG_ORDER', spec.id === 'H2');
        }
      }

      // R8.6: Solve hypothesis.
      return {
        ...active,
        solvedHypotheses: addCase02SolvedHypothesis(active.solvedHypotheses, spec.id),
        h3SingleSourceCalloutVisible: false,
        lastFeedback: null,
      };
    }

    case 'DISMISS_H3_CALLOUT': {
      if (
        active.phase !== 'ACT2' ||
        (!active.h3SingleSourceCalloutVisible && active.lastFeedback !== 'H3_SINGLE_SOURCE')
      ) {
        return active;
      }
      return {
        ...active,
        h3SingleSourceCalloutVisible: false,
        lastFeedback: active.lastFeedback === 'H3_SINGLE_SOURCE' ? null : active.lastFeedback,
      };
    }

    case 'PRESS_CASE02_RECONSTRUCT': {
      if (
        active.phase !== 'ACT2' ||
        !allCase02HypothesesSolved(active) ||
        active.rewindHappened
      ) {
        return active;
      }
      emit({ kind: 'CASE02_RECONSTRUCTED' });
      const withScare = emitCase02ScareOnce(active, 'C2_SCARE_06', emit);
      return {
        ...withScare,
        phase: 'ACT3',
        act3Step: 'BEAT_1',
        decisionPresented: false,
        rewindHappened: true,
        attentionActive: true,
        h3SingleSourceCalloutVisible: false,
        lastFeedback: null,
      };
    }

    default:
      return null;
  }
}
