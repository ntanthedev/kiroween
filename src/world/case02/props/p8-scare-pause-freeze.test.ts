// Feature: case-02-investigation-study, Property 8: `pauseOpen` freezes `advanceScareClock` with zero drift on resume
//
// **Validates: Requirements 9.9, 15.2**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  advanceScareClock,
  CASE02_ROOM_SCARE_IDS,
  case02ScarePlan,
  sampleCase02Track,
} from '../case02ScarePlayback';

const frameStepArb = fc.record({
  deltaSec: fc.double({ min: 0.001, max: 0.35, noNaN: true }),
  pauseOpen: fc.boolean(),
});

describe('Property 8: pauseOpen freezes advanceScareClock with zero drift on resume', () => {
  test.prop(
    [
      fc.constantFrom(...CASE02_ROOM_SCARE_IDS),
      fc.boolean(),
      fc.array(frameStepArb, { minLength: 1, maxLength: 120 }),
    ],
    { numRuns: 150 },
  )(
    'accumulated scare clock and sampled track values match the unpaused subsequence bit-for-bit',
    (scare, reduceEffects, frames) => {
      let clockWithPauses = 0;
      let clockUnpausedOnly = 0;

      for (const frame of frames) {
        const before = clockWithPauses;
        clockWithPauses = advanceScareClock(clockWithPauses, frame.deltaSec, frame.pauseOpen);
        if (frame.pauseOpen) {
          // Exact zero drift while paused
          expect(clockWithPauses).toBe(before);
        } else {
          clockUnpausedOnly = advanceScareClock(clockUnpausedOnly, frame.deltaSec, false);
        }
      }

      expect(clockWithPauses).toBe(clockUnpausedOnly);

      const plan = case02ScarePlan(scare, reduceEffects)!;
      for (const keys of Object.values(plan.tracks)) {
        const sampledWithPauses = sampleCase02Track(keys!, clockWithPauses);
        const sampledUnpausedOnly = sampleCase02Track(keys!, clockUnpausedOnly);
        expect(sampledWithPauses).toBe(sampledUnpausedOnly);
      }
    },
  );
});
