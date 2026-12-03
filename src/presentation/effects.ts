// The effect catalogue (design "Fixed data", DD-9, R18.1, R18.5, R18.7).
// Each effect has a `full` and a `reduced` variant. A variant carries timing and
// look only: no sound field, so sounds never depend on Reduce effects (R18.5).
// The trigger steps and the flash times belong to the effect, so both variants
// start at the same moment (R18.1).
import type { SequenceKind } from '../interaction/presentationContract';

export type EffectId =
  | 'rewindLightCut'
  | 'vhsNoise'
  | 'spinClock'
  | 'beat1Flash'
  | 'beat3Shake'
  | 'phoneVibration'
  | 'messageArrival'
  | 'consequenceScene';

/** A step of a sequence in `sequences.ts`. */
export type EffectTrigger = { readonly kind: SequenceKind; readonly step: string };

export type EffectVariant = {
  /** How the effect looks. Names are the vocabulary of the World and UI components. */
  readonly look: string;
  /** Length of the fade or tint in ms; 0 is an instant change. Absent when not a fade. */
  readonly fadeMs?: number;
  /** Time between two visible changes in ms. Present only for the spin clock. */
  readonly stepMs?: number;
};

export type EffectDef = {
  readonly id: EffectId;
  /** The steps that start the effect; the same for both variants. */
  readonly triggers: readonly EffectTrigger[];
  /** Luminance flash times in ms within the effect's sequence; empty when there is none. */
  readonly flashTimesMs: readonly number[];
  readonly full: EffectVariant;
  readonly reduced: EffectVariant;
};

export const EFFECTS: Readonly<Record<EffectId, EffectDef>> = {
  rewindLightCut: {
    id: 'rewindLightCut',
    triggers: [{ kind: 'rewind', step: 'cut' }],
    flashTimesMs: [0],
    full: { look: 'lightsOutAtOnce', fadeMs: 0 },
    reduced: { look: 'lightsFade', fadeMs: 600 },
  },
  vhsNoise: {
    id: 'vhsNoise',
    triggers: [{ kind: 'rewind', step: 'noise' }],
    flashTimesMs: [],
    full: { look: 'animatedNoise' },
    reduced: { look: 'stillDimOverlay' },
  },
  spinClock: {
    id: 'spinClock',
    triggers: [{ kind: 'rewind', step: 'cut' }],
    flashTimesMs: [],
    full: { look: 'spin', stepMs: 20 },
    reduced: { look: 'spin', stepMs: 334 },
  },
  beat1Flash: {
    id: 'beat1Flash',
    triggers: [{ kind: 'beat1Result', step: 'result' }],
    flashTimesMs: [0],
    full: { look: 'greenFlashFireworks', fadeMs: 0 },
    reduced: { look: 'greenTintStillHighlight', fadeMs: 500 },
  },
  beat3Shake: {
    id: 'beat3Shake',
    triggers: [{ kind: 'beat3', step: 'frozen' }],
    flashTimesMs: [],
    full: { look: 'canvasShake' },
    reduced: { look: 'motionlessHighlight' },
  },
  phoneVibration: {
    id: 'phoneVibration',
    triggers: [
      { kind: 'beat4', step: 'officer' },
      { kind: 'beat4', step: 'follow1' },
      { kind: 'beat4', step: 'follow2' },
    ],
    flashTimesMs: [],
    full: { look: 'phoneShake' },
    reduced: { look: 'motionlessHighlight' },
  },
  messageArrival: {
    id: 'messageArrival',
    triggers: [
      { kind: 'beat2', step: 'g1' },
      { kind: 'beat2', step: 'g2' },
      { kind: 'beat2', step: 'g3' },
      { kind: 'beat2', step: 'g4' },
      { kind: 'beat4', step: 'officer' },
      { kind: 'beat4', step: 'follow1' },
      { kind: 'beat4', step: 'follow2' },
    ],
    flashTimesMs: [],
    full: { look: 'slideIn' },
    reduced: { look: 'appear' },
  },
  consequenceScene: {
    id: 'consequenceScene',
    triggers: [{ kind: 'consequence', step: 'scene' }],
    flashTimesMs: [],
    full: { look: 'animatedScene' },
    reduced: { look: 'stillScene' },
  },
};

export const EFFECT_IDS: readonly EffectId[] = Object.keys(EFFECTS) as EffectId[];

/** The variant of an effect for the Reduce effects preference. Nothing else depends on it (R18.1). */
export function variantOf(effectId: EffectId, reduceEffects: boolean): EffectVariant {
  const effect = EFFECTS[effectId];
  return reduceEffects ? effect.reduced : effect.full;
}

/** The most flash times that fall into one window of 1000 ms (half open: `[t, t + 1000)`). */
export function maxFlashesInAnyOneSecond(times: readonly number[]): number {
  const sorted = [...times].sort((a, b) => a - b);
  let best = 0;
  let start = 0;
  for (let end = 0; end < sorted.length; end += 1) {
    while (sorted[end] - sorted[start] >= 1000) start += 1;
    best = Math.max(best, end - start + 1);
  }
  return best;
}
