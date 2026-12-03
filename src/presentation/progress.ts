// Progress of one ACT3 sequence kind, read from the effective StepRef (design
// "Pure helpers", DD-2). The caller passes `ref ?? adoptedStepFor(state)`, so
// a screen depends on the Engine state and the ref, never on history.
import type { SequenceKind, StepRef } from '../interaction/presentationContract';
import { SEQUENCES, SEQUENCE_KIND_ORDER } from './sequences';

/** `reached` is the index of the last step reached, -1 before the first; `done` is the end of the sequence. */
export type Progress = { readonly reached: number; readonly done: boolean };

/**
 * A kind earlier than `ref.kind` is complete, a later kind has not started, and
 * the same kind uses `ref` itself.
 */
export function progressOf(kind: SequenceKind, ref: StepRef): Progress {
  const order = SEQUENCE_KIND_ORDER.indexOf(kind) - SEQUENCE_KIND_ORDER.indexOf(ref.kind);
  if (order < 0) return { reached: SEQUENCES[kind].steps.length - 1, done: true };
  if (order > 0) return { reached: -1, done: false };
  return { reached: ref.index, done: ref.status === 'done' };
}
