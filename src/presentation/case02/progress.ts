// Pure step-progress query helpers ordered by `CASE02_SEQUENCE_ORDER`
// (case-02-rewind-and-notebook/1.5; design §2.6, R1.5, R6.3, R9.2).
import type { Case02SequenceKind, Case02StepRef } from './contract';
import { CASE02_SEQUENCE_ORDER, CASE02_SEQUENCES } from './sequences';

export type Case02SequenceProgress = {
  readonly reached: number;
  readonly done: boolean;
  readonly stepId: string | null;
};

const NOT_STARTED: Case02SequenceProgress = Object.freeze({
  reached: -1,
  done: false,
  stepId: null,
});

function orderOf(kind: Case02SequenceKind): number {
  return CASE02_SEQUENCE_ORDER.indexOf(kind);
}

/**
 * Computes `{ reached, done, stepId }` for `kind` given `effectiveRef` (from
 * `effectiveCase02Step(state, ref)`).
 */
export function case02ProgressOf(
  kind: Case02SequenceKind,
  effectiveRef: Case02StepRef | null,
): Case02SequenceProgress {
  if (effectiveRef === null) return NOT_STARTED;

  const steps = CASE02_SEQUENCES[kind].steps;
  const lastIndex = steps.length - 1;
  const targetOrd = orderOf(kind);
  const currentOrd = orderOf(effectiveRef.kind);

  if (currentOrd < targetOrd) return NOT_STARTED;
  if (currentOrd > targetOrd) {
    return {
      reached: lastIndex,
      done: true,
      stepId: lastIndex >= 0 ? (steps[lastIndex]?.id ?? null) : null,
    };
  }

  const clamped = Math.max(-1, Math.min(lastIndex, effectiveRef.index));
  const done = effectiveRef.status === 'done' || (lastIndex >= 0 && clamped >= lastIndex);
  return {
    reached: clamped,
    done,
    stepId: clamped >= 0 ? (steps[clamped]?.id ?? null) : null,
  };
}

/** True iff `effectiveRef` has reached or passed `stepId` inside sequence `kind`. */
export function hasReachedCase02Step(
  kind: Case02SequenceKind,
  stepId: string,
  effectiveRef: Case02StepRef | null,
): boolean {
  const steps = CASE02_SEQUENCES[kind].steps;
  const targetIdx = steps.findIndex((s) => s.id === stepId);
  if (targetIdx < 0) return false;
  const progress = case02ProgressOf(kind, effectiveRef);
  return progress.reached >= targetIdx;
}
