import { describe, expect, test } from 'vitest';
import { TUBE_LIGHT, WINDOW, ROOM_BOUNDS } from '../room/layout';
import { AMBIENT_CYCLE_S, PRESENT_BLOCKS, ROOM_BLOCKS, TUBE_LIGHT_AT, ambientLevels } from '../room/roomBlocks';
import { MAX_FLASHES_PER_SECOND, TUBE_DIM, scarePlan } from './playback';
import { SCARE_ANCHORS } from './scareAnchors';
import { AMBIENT_TUBE_QUIET_S, combinedTubeLevel, scareHoldMs, scareTubeLevel } from './tubeScare';

describe('the Room has one ceiling tube (R23.1)', () => {
  test('one tube block, at the one anchor in layout.ts', () => {
    const tubes = [...ROOM_BLOCKS, ...PRESENT_BLOCKS].filter((block) => block.id.includes('tube'));
    expect(tubes.map((block) => block.id)).toEqual(['ceiling-tube']);
    expect([...TUBE_LIGHT_AT]).toEqual([TUBE_LIGHT.x, TUBE_LIGHT.y, TUBE_LIGHT.z]);
  });
});

describe('the SCARE_02 anchors sit at the window (R23.2)', () => {
  const left = WINDOW.x - WINDOW.width / 2;
  const right = WINDOW.x + WINDOW.width / 2;
  const bottom = WINDOW.y - WINDOW.height / 2;
  const top = WINDOW.y + WINDOW.height / 2;
  test('the lightning light is in front of the window centre', () => {
    const { lightning } = SCARE_ANCHORS;
    expect(lightning.x).toBeCloseTo(WINDOW.x, 9);
    expect(lightning.y).toBeCloseTo(WINDOW.y, 9);
    expect(lightning.z).toBeGreaterThan(ROOM_BOUNDS.minZ);
  });
  test('the shadow lies inside the window bounds, in front of the glass', () => {
    const { shadow } = SCARE_ANCHORS;
    expect(shadow.x - shadow.width / 2).toBeGreaterThanOrEqual(left);
    expect(shadow.x + shadow.width / 2).toBeLessThanOrEqual(right);
    expect(shadow.y - shadow.height / 2).toBeGreaterThanOrEqual(bottom);
    expect(shadow.y + shadow.height / 2).toBeLessThanOrEqual(top);
    expect(shadow.z).toBeGreaterThan(ROOM_BOUNDS.minZ + 0.02);
    expect(shadow.z).toBeLessThan(ROOM_BOUNDS.minZ + 0.03);
  });
  test('the shadow is on the curtain side (the window left edge)', () => {
    expect(SCARE_ANCHORS.shadow.x).toBeLessThan(WINDOW.x);
  });
});

describe('the ambient tube dips and SCARE_01 share one tube (R23.1, R23.6)', () => {
  const STEP_MS = 2;
  const keys = scarePlan('SCARE_01', false)?.tracks.tube ?? [];
  const tubeAt = (ambientStartS: number, tMs: number): number => {
    const startMs = scareHoldMs(ambientStartS);
    return combinedTubeLevel(
      ambientLevels(ambientStartS + tMs / 1000, false).tube,
      scareTubeLevel(keys, startMs, tMs),
    );
  };
  // A dip is the tube falling below 0.75; a recovery is it rising back above it.
  const edges = (ambientStartS: number): { dips: number[]; recoveries: number[] } => {
    const dips: number[] = [];
    const recoveries: number[] = [];
    let low = false;
    for (let t = -1500; t <= 4000; t += STEP_MS) {
      const isLow = tubeAt(ambientStartS, t) < 0.75;
      if (isLow && !low) dips.push(t);
      if (!isLow && low) recoveries.push(t);
      low = isLow;
    }
    return { dips, recoveries };
  };
  const maxInAnySecond = (times: readonly number[]): number =>
    Math.max(0, ...times.map((start) => times.filter((t) => t >= start && t < start + 1000).length));

  test('whenever SCARE_01 arrives, dips and recoveries together stay within three in any second', () => {
    // t < 0 is before the scare arrives: only the ambient dips.
    for (let a = 0; a < AMBIENT_CYCLE_S; a += 0.05) {
      const { dips, recoveries } = edges(a);
      expect(maxInAnySecond(dips), `dips, scare at ambient ${a.toFixed(2)} s`).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
      expect(maxInAnySecond(recoveries), `recoveries, scare at ambient ${a.toFixed(2)} s`).toBeLessThanOrEqual(
        MAX_FLASHES_PER_SECOND,
      );
    }
  });

  test('after SCARE_01 the tube stays dim, whatever the ambient cycle does', () => {
    for (let a = 0; a < AMBIENT_CYCLE_S; a += 0.25) {
      const settledMs = scareHoldMs(a) + 1500;
      for (let t = settledMs; t < settledMs + 3 * AMBIENT_CYCLE_S * 1000; t += 10) {
        expect(tubeAt(a, t)).toBeCloseTo(TUBE_DIM, 9);
      }
    }
  });

  test('before SCARE_01 the ambient level shows, and a scare that waits holds only in the ambient event', () => {
    expect(combinedTubeLevel(0.35, null)).toBe(0.35);
    expect(scareHoldMs(1.99)).toBe(0);
    expect(scareHoldMs(2.0)).toBeCloseTo((AMBIENT_TUBE_QUIET_S - 2) * 1000, 6);
    expect(scareHoldMs(AMBIENT_TUBE_QUIET_S + 0.01)).toBe(0);
    expect(scareHoldMs(2 + AMBIENT_CYCLE_S + 0.1)).toBeCloseTo((AMBIENT_TUBE_QUIET_S - 2.1) * 1000, 6);
    expect(scareTubeLevel(keys, 500, 499)).toBeNull();
    expect(scareTubeLevel(keys, 500, 500)).toBe(1);
  });
});
