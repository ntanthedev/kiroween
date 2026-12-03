// The ACT3 screen router (design "Router", DD-2, DD-13). Pure: it reads the
// Engine state and the presentationStep ref, and always returns exactly one
// screen. Only a running or held `rewind` ref gives the rewind screen, so a
// remount or a late controller never replays the rewind.
import {
  getBeat,
  getConsequence,
  getFinalChoice,
  getPhase,
  getRunIdentity,
  getTestDepositResult,
  type EngineState,
} from '../engine';
import type { PresentationContract, SequenceKind, StepRef } from '../interaction/presentationContract';
import { SEQUENCES } from './sequences';

export type Act3Screen =
  | { readonly kind: 'rewind' }
  | { readonly kind: 'beat'; readonly beat: 1 | 2 | 3 | 4 }
  | { readonly kind: 'consequence' };

/**
 * The stored step while the Phase is ACT3, `null` otherwise. A value tagged
 * with another Run reads as `null` (the contract applies the tag).
 */
export function readStep(state: EngineState, contract: PresentationContract): StepRef | null {
  return getPhase(state) === 'ACT3' ? contract.getStep(getRunIdentity(state)) : null;
}

/** The screen the Selectors alone show: no rewind. */
function selectorScreen(state: EngineState): Exclude<Act3Screen, { kind: 'rewind' }> {
  if (getConsequence(state) !== null) return { kind: 'consequence' };
  // A recorded Final_Choice with no Consequence means Case_Data has no entry
  // for it: keep Beat 4, whose buttons the UI removes (Case_Data-mismatch guard).
  if (getFinalChoice(state) !== null) return { kind: 'beat', beat: 4 };
  return { kind: 'beat', beat: getBeat(state) ?? 1 };
}

/** The `done` ref of `kind`: its last step, finished. */
function doneRef(kind: SequenceKind): StepRef {
  return { kind, index: SEQUENCES[kind].steps.length - 1, status: 'done' };
}

/**
 * The `done` ref of the shown screen's sequence: `rewind` for Beat 1 before
 * Confirm, `beat1Result` after it, then `beat2`, `beat3`, `beat4`, `consequence`.
 */
export function adoptedStepFor(state: EngineState): StepRef {
  const screen = selectorScreen(state);
  if (screen.kind === 'consequence') return doneRef('consequence');
  if (screen.beat === 1) return doneRef(getTestDepositResult(state) === null ? 'rewind' : 'beat1Result');
  return doneRef(screen.beat === 2 ? 'beat2' : screen.beat === 3 ? 'beat3' : 'beat4');
}

/** `ref` is `readStep(state, contract)`, or `null` for a fresh mount. */
export function act3ScreenFor(state: EngineState, ref: StepRef | null): Act3Screen {
  const effective = ref ?? adoptedStepFor(state);
  if (effective.kind === 'rewind' && effective.status !== 'done') return { kind: 'rewind' };
  return selectorScreen(state);
}
