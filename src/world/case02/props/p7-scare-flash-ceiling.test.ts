// Feature: case-02-investigation-study, Property 7: Scare flash-rate ceiling (`<= 3` flashes/sec) and `reduceEffects` smooth-ramp guarantee (`>= 500 ms`)
//
// **Validates: Requirements 9.7, 9.8**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  CASE02_ROOM_SCARE_IDS,
  case02ScarePlan,
  countWindowFlashes,
  MAX_FLASHES_PER_SECOND,
  REDUCED_RAMP_MS,
  sampleCase02Track,
  type Case02RoomScareId,
  type Case02ScareTrack,
} from '../case02ScarePlayback';

const LIGHT_TRACKS: readonly Case02ScareTrack[] = ['webcamLed', 'bankersDip', 'transformerArc'];

describe('Property 7: flash-rate ceiling (<= 3 flashes/s) and reduceEffects >= 500 ms smooth ramps', () => {
  test.prop(
    [
      fc.constantFrom(...CASE02_ROOM_SCARE_IDS),
      fc.double({ min: -150, max: 1400, noNaN: true }),
    ],
    { numRuns: 150 },
  )(
    'every 1000 ms sliding window on every scare track has <= 3 flashes in FULL and 0 flashes + >= 500 ms spans in REDUCED',
    (scare, windowStartMs) => {
      const fullPlan = case02ScarePlan(scare, false)!;
      const reducedPlan = case02ScarePlan(scare, true)!;

      expect(reducedPlan.sounds).toEqual(fullPlan.sounds);

      for (const keys of Object.values(fullPlan.tracks)) {
        const flashes = countWindowFlashes((ms) => sampleCase02Track(keys!, ms), windowStartMs, 1000);
        expect(flashes).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
      }

      for (const keys of Object.values(reducedPlan.tracks)) {
        for (let i = 1; i < keys!.length; i++) {
          expect(keys![i]!.atMs - keys![i - 1]!.atMs).toBeGreaterThanOrEqual(REDUCED_RAMP_MS);
        }
        const flashes = countWindowFlashes((ms) => sampleCase02Track(keys!, ms), windowStartMs, 1000);
        expect(flashes).toBe(0);
      }
    },
  );

  test.prop(
    [
      fc.record({
        C2_SCARE_01: fc.double({ min: 0, max: 1200, noNaN: true }),
        C2_SCARE_02: fc.double({ min: 0, max: 1200, noNaN: true }),
        C2_SCARE_04: fc.double({ min: 0, max: 1200, noNaN: true }),
      }),
      fc.double({ min: 0, max: 1500, noNaN: true }),
    ],
    { numRuns: 150 },
  )(
    'even simultaneous or staggered multi-scare light superpositions never exceed 3 flashes in any 1000 ms window',
    (offsets, windowStartMs) => {
      const scareOffsets: ReadonlyArray<readonly [Case02RoomScareId, number]> = [
        ['C2_SCARE_01', offsets.C2_SCARE_01],
        ['C2_SCARE_02', offsets.C2_SCARE_02],
        ['C2_SCARE_04', offsets.C2_SCARE_04],
      ];

      let totalLightFlashes = 0;
      for (const [scare, startOffsetMs] of scareOffsets) {
        const plan = case02ScarePlan(scare, false)!;
        for (const track of LIGHT_TRACKS) {
          const keys = plan.tracks[track];
          if (keys === undefined) continue;
          totalLightFlashes += countWindowFlashes(
            (ms) => sampleCase02Track(keys, ms - startOffsetMs),
            windowStartMs,
            1000,
          );
        }
      }

      expect(totalLightFlashes).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
    },
  );
});
