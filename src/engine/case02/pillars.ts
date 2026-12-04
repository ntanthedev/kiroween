// Pure 4-Pillar Epistemic Review for Case #02: The Other End (R4.9, R10.6, R12.1, R12.2).
// Strictly isolated from Case #01 scoring: zero scoreDelta, zero numeric totals,
// and zero dependence on hintCount or debriefPreviewChoice.
import type { TextKey } from '../textkeys';
import {
  CASE02_PILLAR_IDS,
  type Case02PillarGrade,
  type Case02PillarId,
  type Case02PovChoice,
} from './ids';
import type { Case02ActiveState } from './state';
import {
  case02PillarFeedbackKey,
  case02PillarGradeKey,
  case02PillarNameKey,
} from './textkeys';

export type Case02EpistemicFacts = {
  readonly h1WrongAttempts: number;
  readonly h2ChronologyReversed: boolean;
  readonly h2WrongAttempts: number;
  readonly h3SingleSourceTriggered: boolean;
  readonly h3WrongAttempts: number;
  readonly primaryPovChoice: Case02PovChoice | null;
};

export type Case02PillarReview = {
  readonly pillarId: Case02PillarId;
  readonly titleKey: TextKey;
  readonly tier: Case02PillarGrade;
  readonly tierKey: TextKey;
  readonly summaryKey: TextKey;
};

export type Case02PillarReviewItem = Case02PillarReview;

const EMPTY_PILLARS: readonly Case02PillarReview[] = Object.freeze([]);

export function deriveCase02EpistemicFacts(active: Case02ActiveState): Case02EpistemicFacts {
  return {
    h1WrongAttempts: active.h1WrongAttempts,
    h2ChronologyReversed: active.h2ChronologyReversed,
    h2WrongAttempts: active.h2WrongAttempts,
    h3SingleSourceTriggered: active.h3SingleSourceTriggered,
    h3WrongAttempts: active.h3WrongAttempts,
    primaryPovChoice: active.primaryPovChoice,
  };
}

function evaluatePillarTier(
  pillarId: Case02PillarId,
  facts: Case02EpistemicFacts,
  primaryChoice: Case02PovChoice,
): Case02PillarGrade {
  switch (pillarId) {
    case 'originVerification':
      if (primaryChoice === 'CALL_POPUP') return 'NEEDS_ATTENTION';
      return facts.h1WrongAttempts === 0 ? 'EXEMPLARY' : 'VERIFIED';

    case 'sequenceReconstruction':
      if (facts.h2ChronologyReversed) return 'NEEDS_ATTENTION';
      return facts.h2WrongAttempts === 0 ? 'EXEMPLARY' : 'VERIFIED';

    case 'sourceIndependence':
      if (facts.h3SingleSourceTriggered) return 'NEEDS_ATTENTION';
      return facts.h3WrongAttempts === 0 ? 'EXEMPLARY' : 'VERIFIED';

    case 'epistemicRestraint':
      if (primaryChoice === 'CALL_POPUP') return 'NEEDS_ATTENTION';
      return facts.h3SingleSourceTriggered ? 'VERIFIED' : 'EXEMPLARY';
  }
}

export function computeCase02PillarReview(
  facts: Case02EpistemicFacts,
): readonly Case02PillarReview[] {
  const primaryChoice = facts.primaryPovChoice;
  if (primaryChoice === null) return EMPTY_PILLARS;

  return Object.freeze(
    CASE02_PILLAR_IDS.map((pillarId) => {
      const tier = evaluatePillarTier(pillarId, facts, primaryChoice);
      return Object.freeze({
        pillarId,
        titleKey: case02PillarNameKey(pillarId),
        tier,
        tierKey: case02PillarGradeKey(tier),
        summaryKey: case02PillarFeedbackKey(pillarId, tier),
      });
    }),
  );
}
