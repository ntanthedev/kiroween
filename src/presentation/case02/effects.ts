// Case #02 visual effect catalog and flash-rate bounds
// (case-02-rewind-and-notebook/1.4; design §2.7, R18.1–R18.3).
//
// Every effect pairs a `full` variant with a `reduced` variant triggered at the
// exact same sequence step, with `0` flashes in every `reduced` variant and at
// most `3` flashes in any `1000 ms` window in every `full` variant.
import type { Case02SequenceKind } from './contract';

export type Case02EffectId =
  | 'rewindBlackoutCut'
  | 'tapeScanlines'
  | 'rewindClockSpin'
  | 'hijackModalLockup'
  | 'attentionVignette'
  | 'tabCloseTransition'
  | 'fountainPenInkReveal';

export type Case02EffectVariant = {
  readonly triggerStepId: string;
  readonly look: string;
  readonly durationMs: number;
  readonly flashTimesMs: readonly number[];
};

export type Case02EffectDef = {
  readonly id: Case02EffectId;
  readonly sequenceKind: Case02SequenceKind;
  readonly full: Case02EffectVariant;
  readonly reduced: Case02EffectVariant;
};

function freezeVariant(v: Case02EffectVariant): Case02EffectVariant {
  return Object.freeze({
    triggerStepId: v.triggerStepId,
    look: v.look,
    durationMs: v.durationMs,
    flashTimesMs: Object.freeze([...v.flashTimesMs]),
  });
}

function freezeDef(def: Case02EffectDef): Case02EffectDef {
  return Object.freeze({
    id: def.id,
    sequenceKind: def.sequenceKind,
    full: freezeVariant(def.full),
    reduced: freezeVariant(def.reduced),
  });
}

export const CASE02_EFFECT_CATALOG: Readonly<Record<Case02EffectId, Case02EffectDef>> =
  Object.freeze({
    rewindBlackoutCut: freezeDef({
      id: 'rewindBlackoutCut',
      sequenceKind: 'rewind',
      full: {
        triggerStepId: 'cut',
        look: 'instantBlackoutCut',
        durationMs: 0,
        flashTimesMs: [0],
      },
      reduced: {
        triggerStepId: 'cut',
        look: 'smoothDuskFade',
        durationMs: 600,
        flashTimesMs: [],
      },
    }),
    tapeScanlines: freezeDef({
      id: 'tapeScanlines',
      sequenceKind: 'rewind',
      full: {
        triggerStepId: 'power_hum',
        look: 'animatedMagneticScanlines',
        durationMs: 3850,
        flashTimesMs: [],
      },
      reduced: {
        triggerStepId: 'power_hum',
        look: 'stillDimOverlay',
        durationMs: 3850,
        flashTimesMs: [],
      },
    }),
    rewindClockSpin: freezeDef({
      id: 'rewindClockSpin',
      sequenceKind: 'rewind',
      full: {
        triggerStepId: 'cut',
        look: 'continuousReverseSweep',
        durationMs: 3600,
        flashTimesMs: [],
      },
      reduced: {
        triggerStepId: 'cut',
        look: 'stepped400msSweep',
        durationMs: 3600,
        flashTimesMs: [],
      },
    }),
    hijackModalLockup: freezeDef({
      id: 'hijackModalLockup',
      sequenceKind: 'beat1',
      full: {
        triggerStepId: 'hijack_lockup',
        look: 'crimsonModalSnap',
        durationMs: 180,
        flashTimesMs: [550],
      },
      reduced: {
        triggerStepId: 'hijack_lockup',
        look: 'crimsonModalGentleFade',
        durationMs: 550,
        flashTimesMs: [],
      },
    }),
    attentionVignette: freezeDef({
      id: 'attentionVignette',
      sequenceKind: 'beat1',
      full: {
        triggerStepId: 'hijack_lockup',
        look: 'pulsingAmberCrimsonVignette',
        durationMs: 850,
        flashTimesMs: [],
      },
      reduced: {
        triggerStepId: 'hijack_lockup',
        look: 'steadyAmberBorder',
        durationMs: 1000,
        flashTimesMs: [],
      },
    }),
    tabCloseTransition: freezeDef({
      id: 'tabCloseTransition',
      sequenceKind: 'outcome',
      full: {
        triggerStepId: 'enactment',
        look: 'browserTabCollapse',
        durationMs: 360,
        flashTimesMs: [],
      },
      reduced: {
        triggerStepId: 'enactment',
        look: 'instantOfficialGuideSwap',
        durationMs: 0,
        flashTimesMs: [],
      },
    }),
    fountainPenInkReveal: freezeDef({
      id: 'fountainPenInkReveal',
      sequenceKind: 'notebookEntry',
      full: {
        triggerStepId: 'ink_stroke',
        look: 'clipPathInkStroke',
        durationMs: 1100,
        flashTimesMs: [],
      },
      reduced: {
        triggerStepId: 'ink_stroke',
        look: 'staticFullInscription',
        durationMs: 0,
        flashTimesMs: [],
      },
    }),
  });

export const CASE02_EFFECT_IDS: readonly Case02EffectId[] = Object.freeze(
  Object.keys(CASE02_EFFECT_CATALOG) as Case02EffectId[],
);

export function case02VariantOf(
  effectId: Case02EffectId,
  reduceEffects: boolean,
): Case02EffectVariant {
  const entry = CASE02_EFFECT_CATALOG[effectId];
  return reduceEffects ? entry.reduced : entry.full;
}

/** Maximum flash timestamps falling inside any half-open `[t, t + 1000)` window. */
export function maxFlashesInAnyOneSecond(timesMs: readonly number[]): number {
  const finite = timesMs.filter((t) => Number.isFinite(t)).sort((a, b) => a - b);
  let best = 0;
  let start = 0;
  for (let end = 0; end < finite.length; end += 1) {
    while ((finite[end]! - finite[start]!) >= 1000) {
      start += 1;
    }
    best = Math.max(best, end - start + 1);
  }
  return best;
}
