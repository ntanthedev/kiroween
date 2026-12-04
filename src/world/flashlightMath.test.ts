import { describe, expect, test, vi } from 'vitest';
import {
  getFlashlightOn,
  resetFlashlight,
  setFlashlightOn,
  subscribeFlashlight,
  toggleFlashlight,
} from '../interaction/flashlightState';
import {
  computeFlashlightIntensity,
  computeFlashlightSway,
  computeFlashlightWorldPose,
  FLASHLIGHT_AIM_PITCH_OFFSET_RAD,
  FLASHLIGHT_ANGLE,
  FLASHLIGHT_BOUNCE_INTENSITY,
  FLASHLIGHT_BOUNCE_LOCAL_OFFSET,
  FLASHLIGHT_SPOT_INTENSITY,
  FLASHLIGHT_SPOT_LOCAL_OFFSET,
  FLASHLIGHT_TARGET_DISTANCE,
  quatFromCameraPose,
  ZERO_SWAY,
} from './flashlightMath';
import { OBJ_ANCHORS, PLAYER_RADIUS, SPAWN_POINT } from './room/layout';

describe('flashlightState', () => {
  test('defaults to true, toggles, notifies only on change, and resets to true', () => {
    resetFlashlight();
    expect(getFlashlightOn()).toBe(true);

    const listener = vi.fn();
    const unsubscribe = subscribeFlashlight(listener);

    setFlashlightOn(true);
    expect(listener).not.toHaveBeenCalled();

    expect(toggleFlashlight()).toBe(false);
    expect(getFlashlightOn()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);

    expect(toggleFlashlight()).toBe(true);
    expect(getFlashlightOn()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);

    setFlashlightOn(false);
    expect(getFlashlightOn()).toBe(false);
    resetFlashlight();
    expect(getFlashlightOn()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(4);

    unsubscribe();
    toggleFlashlight();
    expect(listener).toHaveBeenCalledTimes(4);
    resetFlashlight();
  });
});

describe('computeFlashlightWorldPose', () => {
  test('applies the -0.055 rad downward aim pitch offset along camera look direction', () => {
    expect(FLASHLIGHT_AIM_PITCH_OFFSET_RAD).toBeCloseTo(-0.055, 9);
    const q = quatFromCameraPose(180, 0);
    const pose = computeFlashlightWorldPose({ x: 0, y: 1.6, z: 0 }, q);

    expect(pose.aimDirection.x).toBeCloseTo(0, 6);
    expect(pose.aimDirection.y).toBeCloseTo(Math.sin(-0.055), 6);
    expect(pose.aimDirection.z).toBeCloseTo(-Math.cos(-0.055), 6);
    expect(pose.targetPosition.y).toBeCloseTo(1.6 + Math.sin(-0.055) * FLASHLIGHT_TARGET_DISTANCE, 6);
    expect(pose.targetPosition.z).toBeCloseTo(-Math.cos(-0.055) * FLASHLIGHT_TARGET_DISTANCE, 6);
  });

  test('at Spawn S-01 naturally holds OBJ_01 torn passbook inside the SpotLight cone', () => {
    const q = quatFromCameraPose(SPAWN_POINT.yawDeg, SPAWN_POINT.pitchDeg);
    const pose = computeFlashlightWorldPose(SPAWN_POINT, q);
    const obj01 = OBJ_ANCHORS.OBJ_01;

    const spotAxis = {
      x: pose.targetPosition.x - pose.spotPosition.x,
      y: pose.targetPosition.y - pose.spotPosition.y,
      z: pose.targetPosition.z - pose.spotPosition.z,
    };
    const axisLen = Math.hypot(spotAxis.x, spotAxis.y, spotAxis.z);
    const toObj = {
      x: obj01.x - pose.spotPosition.x,
      y: obj01.y - pose.spotPosition.y,
      z: obj01.z - pose.spotPosition.z,
    };
    const objDist = Math.hypot(toObj.x, toObj.y, toObj.z);
    const dot =
      (toObj.x * spotAxis.x + toObj.y * spotAxis.y + toObj.z * spotAxis.z) / (objDist * axisLen);
    const angleFromAxis = Math.acos(dot);

    expect(angleFromAxis).toBeLessThan(FLASHLIGHT_ANGLE);
  });

  test('keeps light emitter offsets inside PLAYER_RADIUS so lights never clip behind walls', () => {
    const spotDist = Math.hypot(
      FLASHLIGHT_SPOT_LOCAL_OFFSET.x,
      FLASHLIGHT_SPOT_LOCAL_OFFSET.y,
      FLASHLIGHT_SPOT_LOCAL_OFFSET.z,
    );
    const bounceDist = Math.hypot(
      FLASHLIGHT_BOUNCE_LOCAL_OFFSET.x,
      FLASHLIGHT_BOUNCE_LOCAL_OFFSET.y,
      FLASHLIGHT_BOUNCE_LOCAL_OFFSET.z,
    );
    expect(spotDist).toBeLessThan(PLAYER_RADIUS);
    expect(bounceDist).toBeLessThan(PLAYER_RADIUS);
  });
});

describe('computeFlashlightSway', () => {
  test('clamps strictly to ZERO_SWAY when reduceEffects is true', () => {
    expect(computeFlashlightSway(2.5, 1, 40, -25, true)).toEqual(ZERO_SWAY);
    expect(computeFlashlightSway(10.1, 0.7, -120, 80, true)).toEqual({
      offsetX: 0,
      offsetY: 0,
      offsetZ: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
    });
  });

  test('produces smooth bounded sway and walk bob when reduceEffects is false', () => {
    const idle = computeFlashlightSway(1.2, 0, 0, 0, false);
    const walking = computeFlashlightSway(1.2, 1, 15, -10, false);

    expect(Math.abs(idle.offsetX)).toBeGreaterThan(0);
    expect(Math.abs(idle.offsetX)).toBeLessThan(0.01);
    expect(Math.abs(walking.offsetX)).toBeLessThan(0.03);
    expect(Math.abs(walking.offsetY)).toBeLessThan(0.03);
    expect(Math.abs(walking.rotY)).toBeLessThanOrEqual(0.05);
    expect(Math.abs(walking.rotX)).toBeLessThanOrEqual(0.05);
  });
});

describe('computeFlashlightIntensity', () => {
  test('scales spot, bounce, and lens emissive to 0 when lit === false (SCARE_05) or flashlight is OFF', () => {
    expect(computeFlashlightIntensity(true, 1)).toEqual({
      spotIntensity: FLASHLIGHT_SPOT_INTENSITY,
      bounceIntensity: FLASHLIGHT_BOUNCE_INTENSITY,
      lensEmissive: 1,
    });
    expect(computeFlashlightIntensity(true, 0)).toEqual({
      spotIntensity: 0,
      bounceIntensity: 0,
      lensEmissive: 0,
    });
    expect(computeFlashlightIntensity(false, 1)).toEqual({
      spotIntensity: 0,
      bounceIntensity: 0,
      lensEmissive: 0,
    });
    expect(computeFlashlightIntensity(true, 0.5)).toEqual({
      spotIntensity: FLASHLIGHT_SPOT_INTENSITY * 0.5,
      bounceIntensity: FLASHLIGHT_BOUNCE_INTENSITY * 0.5,
      lensEmissive: 0.5,
    });
  });
});
