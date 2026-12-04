// Pure aiming, viewmodel sway, and intensity scaling math for Case #02's
// InvestigatorPenlightRig (design §2, R8.3-R8.6, DD-5).
// Zero React or Three imports so unit and property tests run directly in Node.

import { rotateVectorByQuat, ZERO_SWAY, type Quat, type Vec3 } from '../flashlightMath';

export { ZERO_SWAY, type Quat, type Vec3 };

export const PENLIGHT_COLOR = '#ffebd0'; // Warm brushed-brass tungsten cone
export const PENLIGHT_SPOT_INTENSITY = 22;
export const PENLIGHT_DISTANCE = 9.5;
export const PENLIGHT_ANGLE = 0.48; // Tighter forensic inspection beam than Case #01 halogen
export const PENLIGHT_PENUMBRA = 0.68;
export const PENLIGHT_DECAY = 1.55;
export const PENLIGHT_AIM_PITCH_OFFSET_RAD = -0.045;
export const PENLIGHT_TARGET_DISTANCE = 4.2;

/** Local emitter offset in camera space (distance ~0.251 m < CASE02_PLAYER_RADIUS 0.30 m so emitter stays inside walls). */
export const PENLIGHT_SPOT_LOCAL_OFFSET: Vec3 = Object.freeze({ x: 0.13, y: -0.10, z: -0.19 });

/** Foreground brushed-brass penlight + trench-coat cuff viewmodel base offset and tilt in camera space. */
export const PENLIGHT_VIEWMODEL_OFFSET: Vec3 = Object.freeze({ x: 0.195, y: -0.145, z: -0.32 });
export const PENLIGHT_VIEWMODEL_ROTATION: readonly [number, number, number] = [0.05, 0.12, -0.06];

export type PenlightWorldPose = {
  readonly spotPosition: Vec3;
  readonly targetPosition: Vec3;
  readonly aimDirection: Vec3;
};

export type PenlightSway = {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly offsetZ: number;
  readonly rotX: number;
  readonly rotY: number;
  readonly rotZ: number;
};

export type PenlightIntensity = {
  readonly spotIntensity: number;
  readonly lensEmissive: number;
};

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/**
 * Computes world-space SpotLight emitter and target positions from camera position
 * and orientation quaternion. Uses zero bounce PointLights so the room's total light
 * count remains constant at `1 AmbientLight + 4 PointLights + 1 SpotLight` (DD-5).
 */
export function computePenlightWorldPose(
  cameraPos: Vec3,
  cameraQuat: Quat,
  pitchOffsetRad: number = PENLIGHT_AIM_PITCH_OFFSET_RAD,
  targetDistance: number = PENLIGHT_TARGET_DISTANCE,
): PenlightWorldPose {
  const localAim: Vec3 = {
    x: 0,
    y: Math.sin(pitchOffsetRad),
    z: -Math.cos(pitchOffsetRad),
  };
  const aimDirection = rotateVectorByQuat(localAim, cameraQuat);
  const spotOffsetWorld = rotateVectorByQuat(PENLIGHT_SPOT_LOCAL_OFFSET, cameraQuat);

  return {
    spotPosition: {
      x: cameraPos.x + spotOffsetWorld.x,
      y: cameraPos.y + spotOffsetWorld.y,
      z: cameraPos.z + spotOffsetWorld.z,
    },
    targetPosition: {
      x: cameraPos.x + aimDirection.x * targetDistance,
      y: cameraPos.y + aimDirection.y * targetDistance,
      z: cameraPos.z + aimDirection.z * targetDistance,
    },
    aimDirection,
  };
}

/**
 * Computes subtle viewmodel hand sway and walk bob in camera-local space.
 * Returns exact `ZERO_SWAY` whenever `freezeOrReduced` (`reduceEffects || pauseOpen`) is `true` (R8.6).
 */
export function computePenlightSway(
  timeS: number,
  moveWeight: number,
  lookVelX: number,
  lookVelY: number,
  freezeOrReduced: boolean,
): PenlightSway {
  if (freezeOrReduced || !Number.isFinite(timeS)) return ZERO_SWAY;

  const move = Number.isFinite(moveWeight) ? clamp(moveWeight, 0, 1) : 0;
  const vx = Number.isFinite(lookVelX) ? lookVelX : 0;
  const vy = Number.isFinite(lookVelY) ? lookVelY : 0;

  const idleX = 0.0018 * Math.sin(timeS * 1.45);
  const idleY = 0.0022 * Math.cos(timeS * 1.1);

  const walkPhase = timeS * 7.5;
  const walkX = move * 0.0095 * Math.sin(walkPhase);
  const walkY = move * 0.0078 * Math.cos(walkPhase * 2);
  const walkZ = move * 0.0035 * Math.sin(walkPhase);

  const lagRotY = clamp(-vx * 0.0005, -0.04, 0.04);
  const lagRotX = clamp(-vy * 0.0004, -0.032, 0.032);
  const walkRotZ = move * 0.019 * Math.sin(walkPhase);

  return {
    offsetX: idleX + walkX,
    offsetY: idleY + walkY,
    offsetZ: walkZ,
    rotX: lagRotX + move * 0.01 * Math.cos(walkPhase * 2),
    rotY: lagRotY,
    rotZ: walkRotZ,
  };
}

/**
 * Scales SpotLight and lens emissive intensities by both player toggle (`on`)
 * and room light level (`0..1`, `0` during ACT3 dark cut). When `on === false`,
 * `spotIntensity` is `0` while keeping the `SpotLight` mounted (R8.4, R8.5).
 */
export function computePenlightIntensity(on: boolean, lightLevel: number): PenlightIntensity {
  const level = on && Number.isFinite(lightLevel) ? clamp(lightLevel, 0, 1) : 0;
  return {
    spotIntensity: PENLIGHT_SPOT_INTENSITY * level,
    lensEmissive: level,
  };
}
