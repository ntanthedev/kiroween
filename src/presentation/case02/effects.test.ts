import { describe, expect, test } from 'vitest';
import {
  CASE02_EFFECT_CATALOG,
  CASE02_EFFECT_IDS,
  case02VariantOf,
  maxFlashesInAnyOneSecond,
} from './effects';
import { CASE02_SEQUENCES } from './sequences';

describe('CASE02_EFFECT_CATALOG & flash-rate bounds (case-02-rewind-and-notebook/1.4)', () => {
  test('every effect aligns to an existing sequence step, has 0 reduced flashes, and <= 3 full flashes/s', () => {
    expect(CASE02_EFFECT_IDS).toHaveLength(7);

    for (const id of CASE02_EFFECT_IDS) {
      const def = CASE02_EFFECT_CATALOG[id];
      const full = case02VariantOf(id, false);
      const reduced = case02VariantOf(id, true);

      expect(full).toBe(def.full);
      expect(reduced).toBe(def.reduced);
      expect(full.triggerStepId).toBe(reduced.triggerStepId);

      const seqSteps = CASE02_SEQUENCES[def.sequenceKind].steps.map((s) => s.id);
      expect(seqSteps).toContain(full.triggerStepId);

      expect(reduced.flashTimesMs).toEqual([]);
      expect(maxFlashesInAnyOneSecond(reduced.flashTimesMs)).toBe(0);
      expect(maxFlashesInAnyOneSecond(full.flashTimesMs)).toBeLessThanOrEqual(3);
    }
  });

  test('maxFlashesInAnyOneSecond computes exact half-open [t, t + 1000) sliding window density', () => {
    expect(maxFlashesInAnyOneSecond([])).toBe(0);
    expect(maxFlashesInAnyOneSecond([100])).toBe(1);
    expect(maxFlashesInAnyOneSecond([0, 400, 999])).toBe(3);
    expect(maxFlashesInAnyOneSecond([0, 400, 1000])).toBe(2);
    expect(maxFlashesInAnyOneSecond([200, 500, 700, 1199])).toBe(4);
  });
});
