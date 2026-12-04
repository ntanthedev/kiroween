// Unit tests for pure Case #02 Investigator Penlight aiming, sway, and intensity math (R8.3-R8.6, DD-5).

import { describe, expect, test } from 'vitest';
import { quatFromCameraPose } from '../flashlightMath';
import { CASE02_PLAYER_RADIUS, CASE02_SPAWN_POINT } from './case02Layout';
import {
  computePenlightIntensity,
  computePenlightSway,
  computePenlightWorldPose,
  PENLIGHT_ANGLE,
  PENLIGHT_COLOR,
  PENLIGHT_DECAY,
  PENLIGHT_DISTANCE,
  PENLIGHT_PENUMBRA,
  PENLIGHT_SPOT_INTENSITY,
  PENLIGHT_TARGET_DISTANCE,
  ZERO_SWAY,
} from './case02PenlightMath';

describe('case02PenlightMath pure calculations', () => {
  test('exports warm brushed-brass penlight constants matching design §2', () => {
    expect(PENLIGHT_COLOR).toBe('#ffebd0');
    expect(PENLIGHT_SPOT_INTENSITY).toBe(22);
    expect(PENLIGHT_DISTANCE).toBe(9.5);
    expect(PENLIGHT_ANGLE).toBe(0.48);
    expect(PENLIGHT_PENUMBRA).toBe(0.68);
    expect(PENLIGHT_DECAY).toBe(1.55);
  });

  test('computePenlightWorldPose places emitter inside CASE02_PLAYER_RADIUS (< 0.30 m) and aims forward', () => {
    const camPos = { x: CASE02_SPAWN_POINT.x, y: CASE02_SPAWN_POINT.y, z: CASE02_SPAWN_POINT.z };
    const quat = quatFromCameraPose(180, -22);
    const pose = computePenlightWorldPose(camPos, quat);

    const emitterDist = Math.hypot(
      pose.spotPosition.x - camPos.x,
      pose.spotPosition.y - camPos.y,
      pose.spotPosition.z - camPos.z,
    );
    expect(emitterDist).toBeLessThan(CASE02_PLAYER_RADIUS);

    const targetDist = Math.hypot(
      pose.targetPosition.x - camPos.x,
      pose.targetPosition.y - camPos.y,
      pose.targetPosition.z - camPos.z,
    );
    expect(targetDist).toBeCloseTo(PENLIGHT_TARGET_DISTANCE, 9);
    // Facing yaw 180 (-Z), target lies North (-Z) and slightly downward (-Y)
    expect(pose.targetPosition.z).toBeLessThan(camPos.z);
    expect(pose.targetPosition.y).toBeLessThan(camPos.y);
  });

  test('computePenlightIntensity returns 0 when OFF while scaling cleanly in [0, 1] when ON (R8.4)', () => {
    expect(computePenlightIntensity(false, 1)).toEqual({ spotIntensity: 0, lensEmissive: 0 });
    expect(computePenlightIntensity(false, 0.5)).toEqual({ spotIntensity: 0, lensEmissive: 0 });
    expect(computePenlightIntensity(true, 0)).toEqual({ spotIntensity: 0, lensEmissive: 0 });
    expect(computePenlightIntensity(true, 1)).toEqual({
      spotIntensity: PENLIGHT_SPOT_INTENSITY,
      lensEmissive: 1,
    });
    expect(computePenlightIntensity(true, 0.5)).toEqual({
      spotIntensity: PENLIGHT_SPOT_INTENSITY * 0.5,
      lensEmissive: 0.5,
    });
    expect(computePenlightIntensity(true, 2)).toEqual({
      spotIntensity: PENLIGHT_SPOT_INTENSITY,
      lensEmissive: 1,
    });
  });

  test('computePenlightSway returns exact ZERO_SWAY when freezeOrReduced is true or time is non-finite (R8.6)', () => {
    expect(computePenlightSway(2.4, 1, 18, -12, true)).toBe(ZERO_SWAY);
    expect(computePenlightSway(Number.NaN, 1, 10, 10, false)).toBe(ZERO_SWAY);

    const active = computePenlightSway(1.3, 0.8, 12, -8, false);
    expect(Math.abs(active.offsetX) + Math.abs(active.offsetY)).toBeGreaterThan(0);
    expect(Math.abs(active.rotY)).toBeLessThanOrEqual(0.04 + 1e-9);
    expect(Math.abs(active.rotX)).toBeLessThanOrEqual(0.042 + 1e-9);
  });
});
