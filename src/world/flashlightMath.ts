// Pure flashlight aiming, viewmodel sway, and intensity scaling math for FlashlightRig.
// No React or Three import so unit tests run directly in Node.

export type Vec3 = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
};

export type Quat = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
};

export type FlashlightWorldPose = {
  readonly spotPosition: Vec3;
  readonly targetPosition: Vec3;
  readonly bouncePosition: Vec3;
  readonly aimDirection: Vec3;
};

export type FlashlightSway = {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly offsetZ: number;
  readonly rotX: number;
  readonly rotY: number;
  readonly rotZ: number;
};

export type FlashlightIntensity = {
  readonly spotIntensity: number;
  readonly bounceIntensity: number;
  readonly lensEmissive: number;
};

export const FLASHLIGHT_COLOR = '#fff0d4';
export const FLASHLIGHT_BOUNCE_COLOR = '#ffe8c4';
export const FLASHLIGHT_SPOT_INTENSITY = 26;
export const FLASHLIGHT_BOUNCE_INTENSITY = 0.75;
export const FLASHLIGHT_DISTANCE = 10.5;
export const FLASHLIGHT_ANGLE = 0.56;
export const FLASHLIGHT_PENUMBRA = 0.65;
export const FLASHLIGHT_DECAY = 1.5;
export const FLASHLIGHT_BOUNCE_DISTANCE = 2.2;

/** Slight downward aim offset (radians) so Spawn S-01 naturally illuminates OBJ_01 on the desk. */
export const FLASHLIGHT_AIM_PITCH_OFFSET_RAD = -0.055;
export const FLASHLIGHT_TARGET_DISTANCE = 4.0;

/** Local offsets in camera space (kept within PLAYER_RADIUS 0.30 m so lights stay inside walls). */
export const FLASHLIGHT_SPOT_LOCAL_OFFSET: Vec3 = Object.freeze({ x: 0.14, y: -0.11, z: -0.2 });
export const FLASHLIGHT_BOUNCE_LOCAL_OFFSET: Vec3 = Object.freeze({ x: 0.14, y: -0.12, z: -0.22 });

/** Foreground viewmodel base offset and tilt in camera space (bottom-right). */
export const FLASHLIGHT_VIEWMODEL_OFFSET: Vec3 = Object.freeze({ x: 0.21, y: -0.155, z: -0.34 });
export const FLASHLIGHT_VIEWMODEL_ROTATION: readonly [number, number, number] = [0.06, 0.13, -0.08];

export const ZERO_SWAY: FlashlightSway = Object.freeze({
  offsetX: 0,
  offsetY: 0,
  offsetZ: 0,
  rotX: 0,
  rotY: 0,
  rotZ: 0,
});

const DEG_TO_RAD = Math.PI / 180;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** Rotates vector `v` by unit quaternion `q`. */
export function rotateVectorByQuat(v: Vec3, q: Quat): Vec3 {
  const tx = 2 * (q.y * v.z - q.z * v.y);
  const ty = 2 * (q.z * v.x - q.x * v.z);
  const tz = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

/**
 * Builds the Three.js `YXZ` camera quaternion matching PlayerRig's convention:
 * `yawDeg = 180` faces `-Z` (`rotation.y = 0`), `pitchDeg` positive looks up.
 */
export function quatFromCameraPose(yawDeg: number, pitchDeg: number): Quat {
  const halfYaw = ((yawDeg - 180) * DEG_TO_RAD) / 2;
  const halfPitch = (pitchDeg * DEG_TO_RAD) / 2;
  const sy = Math.sin(halfYaw);
  const cy = Math.cos(halfYaw);
  const sx = Math.sin(halfPitch);
  const cx = Math.cos(halfPitch);
  // qY * qX in YXZ Euler order
  return {
    x: cy * sx,
    y: sy * cx,
    z: -sy * sx,
    w: cy * cx,
  };
}

/**
 * Computes world-space SpotLight emitter, bounce PointLight, and SpotLight target
 * positions from the camera position and orientation quaternion.
 */
export function computeFlashlightWorldPose(
  cameraPos: Vec3,
  cameraQuat: Quat,
  pitchOffsetRad: number = FLASHLIGHT_AIM_PITCH_OFFSET_RAD,
  targetDistance: number = FLASHLIGHT_TARGET_DISTANCE,
): FlashlightWorldPose {
  const localAim: Vec3 = {
    x: 0,
    y: Math.sin(pitchOffsetRad),
    z: -Math.cos(pitchOffsetRad),
  };
  const aimDirection = rotateVectorByQuat(localAim, cameraQuat);
  const spotOffsetWorld = rotateVectorByQuat(FLASHLIGHT_SPOT_LOCAL_OFFSET, cameraQuat);
  const bounceOffsetWorld = rotateVectorByQuat(FLASHLIGHT_BOUNCE_LOCAL_OFFSET, cameraQuat);

  return {
    spotPosition: {
      x: cameraPos.x + spotOffsetWorld.x,
      y: cameraPos.y + spotOffsetWorld.y,
      z: cameraPos.z + spotOffsetWorld.z,
    },
    bouncePosition: {
      x: cameraPos.x + bounceOffsetWorld.x,
      y: cameraPos.y + bounceOffsetWorld.y,
      z: cameraPos.z + bounceOffsetWorld.z,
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
 * Strictly zero across all axes when `reduceEffects === true`.
 */
export function computeFlashlightSway(
  timeS: number,
  moveWeight: number,
  lookVelX: number,
  lookVelY: number,
  reduceEffects: boolean,
): FlashlightSway {
  if (reduceEffects || !Number.isFinite(timeS)) return ZERO_SWAY;

  const move = clamp(moveWeight, 0, 1);
  const idleX = 0.0022 * Math.sin(timeS * 1.55);
  const idleY = 0.0026 * Math.cos(timeS * 1.15);

  const walkPhase = timeS * 7.8;
  const walkX = move * 0.011 * Math.sin(walkPhase);
  const walkY = move * 0.009 * Math.cos(walkPhase * 2);
  const walkZ = move * 0.004 * Math.sin(walkPhase);

  const lagRotY = clamp(-lookVelX * 0.00055, -0.045, 0.045);
  const lagRotX = clamp(-lookVelY * 0.00045, -0.035, 0.035);
  const walkRotZ = move * 0.022 * Math.sin(walkPhase);

  return {
    offsetX: idleX + walkX,
    offsetY: idleY + walkY,
    offsetZ: walkZ,
    rotX: lagRotX + move * 0.012 * Math.cos(walkPhase * 2),
    rotY: lagRotY,
    rotZ: walkRotZ,
  };
}

/**
 * Scales SpotLight, bounce PointLight, and lens emissive intensities by both
 * player toggle (`on`) and room light level (`0..1`, `0` during SCARE_05 dark cut).
 */
export function computeFlashlightIntensity(on: boolean, lightLevel: number): FlashlightIntensity {
  const level = on && Number.isFinite(lightLevel) ? clamp(lightLevel, 0, 1) : 0;
  return {
    spotIntensity: FLASHLIGHT_SPOT_INTENSITY * level,
    bounceIntensity: FLASHLIGHT_BOUNCE_INTENSITY * level,
    lensEmissive: level,
  };
}
