import { describe, expect, it } from 'vitest';
import {
  EFFECTS,
  EFFECT_IDS,
  maxFlashesInAnyOneSecond,
  variantOf,
  type EffectId,
  type EffectVariant,
} from './effects';
import { SEQUENCES } from './sequences';

describe('effect catalogue', () => {
  it('has the six design effects plus messageArrival and consequenceScene', () => {
    expect([...EFFECT_IDS].sort()).toEqual(
      [
        'beat1Flash',
        'beat3Shake',
        'consequenceScene',
        'messageArrival',
        'phoneVibration',
        'rewindLightCut',
        'spinClock',
        'vhsNoise',
      ].sort(),
    );
    for (const id of EFFECT_IDS) expect(EFFECTS[id].id).toBe(id);
  });

  it('has no more than three flash times in any one-second window', () => {
    for (const id of EFFECT_IDS) {
      expect(maxFlashesInAnyOneSecond(EFFECTS[id].flashTimesMs)).toBeLessThanOrEqual(3);
    }
  });

  it('lists a flash at 0 ms for the rewind light cut and the Beat 1 flash, none for the rest', () => {
    expect(EFFECTS.rewindLightCut.flashTimesMs).toEqual([0]);
    expect(EFFECTS.beat1Flash.flashTimesMs).toEqual([0]);
    const others: EffectId[] = [
      'vhsNoise',
      'spinClock',
      'beat3Shake',
      'phoneVibration',
      'messageArrival',
      'consequenceScene',
    ];
    for (const id of others) expect(EFFECTS[id].flashTimesMs).toEqual([]);
  });

  it('keeps every flash time inside its sequence', () => {
    for (const id of EFFECT_IDS) {
      for (const trigger of EFFECTS[id].triggers) {
        const steps = SEQUENCES[trigger.kind].steps;
        const last = steps[steps.length - 1].atMs;
        for (const t of EFFECTS[id].flashTimesMs) {
          expect(t).toBeGreaterThanOrEqual(0);
          expect(t).toBeLessThanOrEqual(last);
        }
      }
    }
  });

  it('triggers on steps that exist in the sequence table', () => {
    for (const id of EFFECT_IDS) {
      expect(EFFECTS[id].triggers.length).toBeGreaterThan(0);
      for (const trigger of EFFECTS[id].triggers) {
        const ids = SEQUENCES[trigger.kind].steps.map((s) => s.id);
        expect(ids).toContain(trigger.step);
      }
    }
  });

  it('triggers each effect at the steps of the design table', () => {
    expect(EFFECTS.rewindLightCut.triggers).toEqual([{ kind: 'rewind', step: 'cut' }]);
    expect(EFFECTS.vhsNoise.triggers).toEqual([{ kind: 'rewind', step: 'noise' }]);
    expect(EFFECTS.spinClock.triggers).toEqual([{ kind: 'rewind', step: 'cut' }]);
    expect(EFFECTS.beat1Flash.triggers).toEqual([{ kind: 'beat1Result', step: 'result' }]);
    expect(EFFECTS.beat3Shake.triggers).toEqual([{ kind: 'beat3', step: 'frozen' }]);
    expect(EFFECTS.consequenceScene.triggers).toEqual([{ kind: 'consequence', step: 'scene' }]);
  });

  it('shares one trigger between the full and the reduced variant', () => {
    // The trigger lives on the effect, so a variant cannot carry its own.
    for (const id of EFFECT_IDS) {
      for (const variant of [EFFECTS[id].full, EFFECTS[id].reduced]) {
        expect(Object.keys(variant)).not.toContain('triggers');
        expect(Object.keys(variant)).not.toContain('triggerStep');
        expect(Object.keys(variant)).not.toContain('flashTimesMs');
      }
    }
  });

  it('gives no variant a sound field', () => {
    const soundish = /sound|audio|cue|volume|play/i;
    for (const id of EFFECT_IDS) {
      for (const variant of [EFFECTS[id].full, EFFECTS[id].reduced]) {
        for (const key of Object.keys(variant)) expect(key).not.toMatch(soundish);
      }
    }
  });

  it('differs between variants in look', () => {
    for (const id of EFFECT_IDS) {
      const { full, reduced } = EFFECTS[id];
      const same = full.look === reduced.look && full.fadeMs === reduced.fadeMs && full.stepMs === reduced.stepMs;
      if (id === 'spinClock') expect(full.stepMs).not.toBe(reduced.stepMs);
      else expect(same).toBe(false);
    }
  });

  it('follows the design table for timings', () => {
    expect(EFFECTS.rewindLightCut.full.fadeMs).toBe(0);
    expect(EFFECTS.rewindLightCut.reduced.fadeMs).toBe(600);
    expect(EFFECTS.spinClock.full.stepMs).toBe(20);
    expect(EFFECTS.spinClock.reduced.stepMs).toBe(334);
    expect(EFFECTS.beat1Flash.reduced.fadeMs).toBe(500);
    // R18.2 and R18.3: the gradual replacements last at least 0.5 s.
    expect(EFFECTS.rewindLightCut.reduced.fadeMs ?? 0).toBeGreaterThanOrEqual(500);
    expect(EFFECTS.beat1Flash.reduced.fadeMs ?? 0).toBeGreaterThanOrEqual(500);
    // R18.2: the reduced clock changes at most three times per second.
    expect(1000 / (EFFECTS.spinClock.reduced.stepMs ?? 0)).toBeLessThanOrEqual(3);
  });
});

describe('variantOf', () => {
  it('returns the full variant when Reduce effects is off and the reduced one when on', () => {
    for (const id of EFFECT_IDS) {
      const full: EffectVariant = variantOf(id, false);
      const reduced: EffectVariant = variantOf(id, true);
      expect(full).toBe(EFFECTS[id].full);
      expect(reduced).toBe(EFFECTS[id].reduced);
    }
  });
});

describe('maxFlashesInAnyOneSecond', () => {
  it('is 0 for no times and 1 for one time', () => {
    expect(maxFlashesInAnyOneSecond([])).toBe(0);
    expect(maxFlashesInAnyOneSecond([500])).toBe(1);
  });

  it('counts times inside a half-open one-second window', () => {
    expect(maxFlashesInAnyOneSecond([0, 999])).toBe(2);
    expect(maxFlashesInAnyOneSecond([0, 1000])).toBe(1);
    expect(maxFlashesInAnyOneSecond([0, 300, 600, 900])).toBe(4);
    expect(maxFlashesInAnyOneSecond([0, 300, 600, 1000])).toBe(3);
  });

  it('ignores input order and finds a later dense window', () => {
    expect(maxFlashesInAnyOneSecond([5000, 0, 5100, 5200, 2500])).toBe(3);
  });

  it('counts equal times separately', () => {
    expect(maxFlashesInAnyOneSecond([100, 100, 100, 100])).toBe(4);
  });
});
