// The three states of Beat 4 (design "Beat 4 states", DD-14), derived only from
// the Engine state and the current StepRef.
import { getBeat, getFinalChoice, getPhase, type EngineState } from '../engine';
import type { StepRef } from '../interaction/presentationContract';

export type Beat4State = 'running' | 'done' | 'chosen';

/**
 * `chosen`: ACT3 with a Final_Choice recorded. `running`: Beat 4 with a `beat4`
 * ref that is running or held. `done`: Beat 4 with a `done` `beat4` ref, or no
 * ref (router fallback, adoption). `null` otherwise, including Beat 4 with a ref
 * of another sequence.
 */
export function beat4StateOf(state: EngineState, ref: StepRef | null): Beat4State | null {
  if (getPhase(state) === 'ACT3' && getFinalChoice(state) !== null) return 'chosen';
  if (getBeat(state) !== 4) return null;
  if (ref === null) return 'done';
  if (ref.kind !== 'beat4') return null;
  return ref.status === 'done' ? 'done' : 'running';
}
