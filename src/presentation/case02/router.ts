// History-independent Case #02 ACT3/ACT4 screen router and late-adoption helpers
// (case-02-rewind-and-notebook/1.5; design §2.6, Property 6, R1.5, R2.2, R3.6, R3.7, R9.2).
import {
  getCase02Act3View,
  getCase02LifecyclePhase,
  getCase02RunId,
  type Case02PovChoice,
  type Case02State,
} from '../../engine/case02';
import type {
  Case02PresentationContract,
  Case02SequenceKind,
  Case02StepRef,
} from './contract';
import { CASE02_SEQUENCES } from './sequences';

export type Case02Act3Screen =
  | { readonly kind: 'rewind' }
  | { readonly kind: 'beat1' }
  | { readonly kind: 'beat2' }
  | { readonly kind: 'decision' }
  | { readonly kind: 'outcome'; readonly choice: Case02PovChoice };

function doneStepFor(kind: Case02SequenceKind): Case02StepRef {
  return Object.freeze({
    kind,
    index: CASE02_SEQUENCES[kind].steps.length - 1,
    status: 'done',
  });
}

/**
 * Reads the run-tagged `Case02StepRef` for `state` when in `'ACT3'` or `'ACT4'`,
 * returning `null` in every other lifecycle phase.
 */
export function readCase02Step(
  state: Case02State,
  contract: Case02PresentationContract,
): Case02StepRef | null {
  const phase = getCase02LifecyclePhase(state);
  if (phase !== 'ACT3' && phase !== 'ACT4') return null;
  return contract.getStep(getCase02RunId(state));
}

/**
 * Computes the settled (`status: 'done'`) step corresponding to `state` when UI
 * remounts or a controller adopts an already-active `'ACT3'` or `'ACT4'` state.
 * Never returns `'rewind'` so `C2_SCARE_06` is never replayed on adoption (R1.5).
 */
export function adoptedCase02StepFor(state: Case02State): Case02StepRef | null {
  const phase = getCase02LifecyclePhase(state);
  if (phase === 'ACT4') {
    return doneStepFor('notebookEntry');
  }
  if (phase !== 'ACT3') return null;
  const view = getCase02Act3View(state);
  if (view === null) return null;
  switch (view.step) {
    case 'BEAT_1':
      return doneStepFor('beat1');
    case 'BEAT_2':
      return doneStepFor('beat2');
    case 'DECISION':
      return doneStepFor('decision');
    case 'OUTCOME':
      return doneStepFor('outcome');
  }
}

/** Returns `ref` when present, falling back to `adoptedCase02StepFor(state)`. */
export function effectiveCase02Step(
  state: Case02State,
  ref: Case02StepRef | null,
): Case02StepRef | null {
  const phase = getCase02LifecyclePhase(state);
  if (phase !== 'ACT3' && phase !== 'ACT4') return null;
  return ref ?? adoptedCase02StepFor(state);
}

/**
 * Pure screen router for `'ACT3'`: returns `{ kind: 'rewind' }` iff `ref` is an
 * unfinished (`'running'` or `'held'`) `'rewind'` step, and otherwise maps
 * `getCase02Act3View(state)` deterministically.
 */
export function case02ScreenFor(
  state: Case02State,
  ref: Case02StepRef | null,
): Case02Act3Screen | null {
  if (getCase02LifecyclePhase(state) !== 'ACT3') return null;
  const view = getCase02Act3View(state);
  if (view === null) return null;

  if (ref !== null && ref.kind === 'rewind' && ref.status !== 'done') {
    return { kind: 'rewind' };
  }

  switch (view.step) {
    case 'BEAT_1':
      return { kind: 'beat1' };
    case 'BEAT_2':
      return { kind: 'beat2' };
    case 'DECISION':
      return { kind: 'decision' };
    case 'OUTCOME':
      return view.chosenPov !== null
        ? { kind: 'outcome', choice: view.chosenPov }
        : { kind: 'decision' };
  }
}
