// Feature: case-02-investigation-study, Property 5: Penlight world-pose offset bound and zero-sway under `reduceEffects` or `pauseOpen`
//
// **Validates: Requirements 8.3, 8.4, 8.6**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { quatFromCameraPose } from '../../flashlightMath';
import { CASE02_EYE_HEIGHT, CASE02_PLAYER_RADIUS, CASE02_ROOM_BOUNDS } from '../case02Layout';
import {
  computePenlightIntensity,
  computePenlightSway,
  computePenlightWorldPose,
  PENLIGHT_SPOT_INTENSITY,
  ZERO_SWAY,
} from '../case02PenlightMath';

const R = CASE02_PLAYER_RADIUS;

const cameraPosArb = fc.record({
  x: fc.double({ min: CASE02_ROOM_BOUNDS.minX + R, max: CASE02_ROOM_BOUNDS.maxX - R, noNaN: true }),
  y: fc.constant(CASE02_EYE_HEIGHT),
  z: fc.double({ min: CASE02_ROOM_BOUNDS.minZ + R, max: CASE02_ROOM_BOUNDS.maxZ - R, noNaN: true }),
});

describe('Property 5: Penlight emitter offset bound, OFF zero-intensity, and ZERO_SWAY under freezeOrReduced', () => {
  test.prop(
    [
      cameraPosArb,
      fc.double({ min: 0, max: 360, noNaN: true }),
      fc.double({ min: -85, max: 85, noNaN: true }),
      fc.double({ min: 0, max: 600, noNaN: true }),
      fc.double({ min: -0.5, max: 1.5, noNaN: true }),
      fc.double({ min: -200, max: 200, noNaN: true }),
      fc.double({ min: -200, max: 200, noNaN: true }),
      fc.double({ min: -0.5, max: 1.5, noNaN: true }),
    ],
    { numRuns: 150 },
  )(
    'places emitter inside PLAYER_RADIUS (< 0.30 m), sets intensity 0 when OFF, and returns exact ZERO_SWAY when frozen/reduced',
    (camPos, yawDeg, pitchDeg, timeS, moveWeight, lookVelX, lookVelY, lightLevel) => {
      const quat = quatFromCameraPose(yawDeg, pitchDeg);
      const pose = computePenlightWorldPose(camPos, quat);

      const emitterOffset = Math.hypot(
        pose.spotPosition.x - camPos.x,
        pose.spotPosition.y - camPos.y,
        pose.spotPosition.z - camPos.z,
      );
      expect(emitterOffset).toBeLessThan(CASE02_PLAYER_RADIUS);

      //Emitter stays strictly inside room walls whenever camera is inside walkable bounds
      expect(pose.spotPosition.x).toBeGreaterThan(CASE02_ROOM_BOUNDS.minX);
      expect(pose.spotPosition.x).toBeLessThan(CASE02_ROOM_BOUNDS.maxX);
      expect(pose.spotPosition.z).toBeGreaterThan(CASE02_ROOM_BOUNDS.minZ);
      expect(pose.spotPosition.z).toBeLessThan(CASE02_ROOM_BOUNDS.maxZ);

      // Aim direction is unit length
      const aimLen = Math.hypot(pose.aimDirection.x, pose.aimDirection.y, pose.aimDirection.z);
      expect(aimLen).toBeCloseTo(1, 9);

      // OFF intensity is strictly zero while keeping SpotLight mounted
      expect(computePenlightIntensity(false, lightLevel)).toEqual({
        spotIntensity: 0,
        lensEmissive: 0,
      });

      const onIntensity = computePenlightIntensity(true, lightLevel);
      expect(onIntensity.spotIntensity).toBeGreaterThanOrEqual(0);
      expect(onIntensity.spotIntensity).toBeLessThanOrEqual(PENLIGHT_SPOT_INTENSITY);

      // Exact ZERO_SWAY whenever reduceEffects || pauseOpen
      expect(computePenlightSway(timeS, moveWeight, lookVelX, lookVelY, true)).toBe(ZERO_SWAY);
    },
  );
});
