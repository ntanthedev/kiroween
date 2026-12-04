// Mathematically verified seated camera framings & pause-safe camera glide for
// Case #02 ACT3 (`19:12`–`19:14`) and ACT4 (*The Notebook*)
// (case-02-rewind-and-notebook/5.1; design §3.1, Property 10, R4.2, R4.3, R4.5, R5.3).
import {
  CASE02_ASPECT_16_9,
  CASE02_FOV_VERTICAL_DEG,
  CASE02_SEAT_FRAMINGS,
  CASE02_SEATED_EYE_HEIGHT,
  projectCase02Ndc,
  type CameraPose,
  type Case02SeatFramingId,
  type Point3,
} from './case02Layout';

export {
  CASE02_ASPECT_16_9,
  CASE02_FOV_VERTICAL_DEG,
  CASE02_SEAT_FRAMINGS,
  projectCase02Ndc,
  type CameraPose,
  type Case02SeatFramingId,
  type Point3,
};

/** Seated eye height in Margaret's North Study Desk chair (`1.18 m`). */
export const SEATED_EYE_HEIGHT = CASE02_SEATED_EYE_HEIGHT;

/** Duration of smooth seated camera glides between ACT3/ACT4 framings (`800 ms`). */
export const CASE02_FRAMING_EASE_MS = 800;

export type Case02SeatFramingSpec = {
  readonly id: Case02SeatFramingId;
  readonly eye: Point3;
  readonly lookAt: Point3;
  readonly yawDeg: number;
  readonly pitchDeg: number;
};

/** Canonical desk-top anchor coordinates verified inside the `16:9` `60 deg` frustum. */
export const CASE02_SEAT_DESK_ANCHORS = Object.freeze({
  OBJ_04: Object.freeze({ x: -0.15, y: 1.05, z: -2.10 }),
  OBJ_01: Object.freeze({ x: -1.10, y: 0.80, z: -2.05 }),
  PHONE: Object.freeze({ x: 0.26, y: 0.79, z: -1.90 }),
  CLOCK: Object.freeze({ x: -0.64, y: 0.82, z: -2.12 }),
});

export const CASE02_SEAT_FRAMING_IDS: readonly Case02SeatFramingId[] = Object.freeze([
  'beat1',
  'beat2',
  'decision',
  'outcomePopup',
  'outcomeBookmark',
  'outcomeEmily',
  'notebookDebrief',
]);

export const CASE02_SEAT_FRAMING_SPECS: Readonly<
  Record<Case02SeatFramingId, Case02SeatFramingSpec>
> = Object.freeze({
  beat1: {
    id: 'beat1',
    eye: { x: -0.45, y: SEATED_EYE_HEIGHT, z: -1.04 },
    lookAt: { x: -0.35, y: 0.98, z: -2.08 },
    yawDeg: CASE02_SEAT_FRAMINGS.beat1.yawDeg,
    pitchDeg: CASE02_SEAT_FRAMINGS.beat1.pitchDeg,
  },
  beat2: {
    id: 'beat2',
    eye: { x: -0.46, y: SEATED_EYE_HEIGHT, z: -0.98 },
    lookAt: { x: -0.42, y: 0.92, z: -2.05 },
    yawDeg: CASE02_SEAT_FRAMINGS.beat2.yawDeg,
    pitchDeg: CASE02_SEAT_FRAMINGS.beat2.pitchDeg,
  },
  decision: {
    id: 'decision',
    eye: { x: -0.42, y: SEATED_EYE_HEIGHT, z: -1.00 },
    lookAt: { x: -0.36, y: 0.92, z: -2.04 },
    yawDeg: CASE02_SEAT_FRAMINGS.decision.yawDeg,
    pitchDeg: CASE02_SEAT_FRAMINGS.decision.pitchDeg,
  },
  outcomePopup: {
    id: 'outcomePopup',
    eye: { x: -0.28, y: SEATED_EYE_HEIGHT, z: -1.18 },
    lookAt: { x: -0.15, y: 1.04, z: -2.10 },
    yawDeg: CASE02_SEAT_FRAMINGS.outcomePopup.yawDeg,
    pitchDeg: CASE02_SEAT_FRAMINGS.outcomePopup.pitchDeg,
  },
  outcomeBookmark: {
    id: 'outcomeBookmark',
    eye: { x: -0.38, y: SEATED_EYE_HEIGHT, z: -1.08 },
    lookAt: { x: -0.28, y: 0.98, z: -2.08 },
    yawDeg: CASE02_SEAT_FRAMINGS.outcomeBookmark.yawDeg,
    pitchDeg: CASE02_SEAT_FRAMINGS.outcomeBookmark.pitchDeg,
  },
  outcomeEmily: {
    id: 'outcomeEmily',
    eye: { x: -0.26, y: SEATED_EYE_HEIGHT, z: -1.06 },
    lookAt: { x: 0.08, y: 0.86, z: -1.94 },
    yawDeg: CASE02_SEAT_FRAMINGS.outcomeEmily.yawDeg,
    pitchDeg: CASE02_SEAT_FRAMINGS.outcomeEmily.pitchDeg,
  },
  notebookDebrief: {
    id: 'notebookDebrief',
    eye: { x: -0.58, y: SEATED_EYE_HEIGHT, z: -0.96 },
    lookAt: { x: -0.68, y: 0.88, z: -2.06 },
    yawDeg: CASE02_SEAT_FRAMINGS.notebookDebrief.yawDeg,
    pitchDeg: CASE02_SEAT_FRAMINGS.notebookDebrief.pitchDeg,
  },
});

export function case02PoseFromFraming(id: Case02SeatFramingId): CameraPose {
  return CASE02_SEAT_FRAMINGS[id];
}

function shortestAngleDeltaDeg(fromDeg: number, toDeg: number): number {
  let delta = ((toDeg - fromDeg + 180) % 360 + 360) % 360 - 180;
  if (delta === -180 && toDeg > fromDeg) delta = 180;
  return delta;
}

/**
 * Pause-safe seated camera glide helper. Holds exact pose when `pauseOpen` is `true`,
 * uses steady linear-capped interpolation under `reduceEffects` (zero oscillation),
 * and converges smoothly to `target` within `CASE02_FRAMING_EASE_MS`.
 */
export function stepCase02CameraGlide(
  current: CameraPose,
  target: CameraPose,
  deltaS: number,
  reduceEffects: boolean,
  pauseOpen: boolean,
): CameraPose {
  if (pauseOpen || !Number.isFinite(deltaS) || deltaS <= 0) {
    return current;
  }

  const dx = target.x - current.x;
  const dy = target.y - current.y;
  const dz = target.z - current.z;
  const dYaw = shortestAngleDeltaDeg(current.yawDeg, target.yawDeg);
  const dPitch = target.pitchDeg - current.pitchDeg;

  if (
    Math.abs(dx) < 1e-5 &&
    Math.abs(dy) < 1e-5 &&
    Math.abs(dz) < 1e-5 &&
    Math.abs(dYaw) < 1e-4 &&
    Math.abs(dPitch) < 1e-4
  ) {
    return target;
  }

  const easeSec = CASE02_FRAMING_EASE_MS / 1000;
  const alpha = reduceEffects
    ? Math.min(1, deltaS / easeSec)
    : Math.min(1, 1 - Math.exp((-deltaS * 4.5) / easeSec));

  if (alpha >= 0.999) return target;

  return {
    x: current.x + dx * alpha,
    y: current.y + dy * alpha,
    z: current.z + dz * alpha,
    yawDeg: current.yawDeg + dYaw * alpha,
    pitchDeg: current.pitchDeg + dPitch * alpha,
  };
}
