// Pure parametric curve, pendulum, clock-hand, catenary yarn, scare-dip, and dust-mote math
// for Case #02 environment art (`design.md` §2.1, R5.2-R5.8, R6.4-R6.5, R7.3, R8.4).
// Zero React, Three, or DOM imports so every invariant runs directly in Node Vitest.

export type Vec3Tuple = readonly [number, number, number];

/** Shared raycast no-op assigned to 100% of decorative Case #02 art meshes (`R3.2`, `Property 4`). */
export const noRaycast = (): void => undefined;

export type PendulumParams = {
  readonly elapsedSec: number;
  readonly pauseOpen: boolean;
  readonly reduceEffects: boolean;
  readonly rewindSpinActive: boolean;
};

const clamp01 = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/**
 * Grandfather Clock brass pendulum angle in radians (`R5.2`):
 * - `0` when `reduceEffects` is true (motionless vertical rest)
 * - `heldAngleRad` (`0` angular velocity) when `pauseOpen` is true
 * - rapid reverse angular sweep during `C2_SCARE_06` `dial_rewind` (`rewindSpinActive`)
 * - smooth 0.5 Hz sinusoidal swing (`±0.11 rad`) during normal play
 */
export function pendulumTheta(params: PendulumParams, heldAngleRad = 0): number {
  if (params.reduceEffects) return 0;
  if (params.pauseOpen) return Number.isFinite(heldAngleRad) ? heldAngleRad : 0;
  const t = Number.isFinite(params.elapsedSec) ? Math.max(0, params.elapsedSec) : 0;
  if (params.rewindSpinActive) {
    return -t * Math.PI * 5.0;
  }
  return 0.11 * Math.sin(t * Math.PI);
}

/**
 * Returns `[hourAngleRad, minuteAngleRad]` (clockwise radians from 12 o'clock)
 * for 12-hour analog clock faces (`20:45 = 1245` -> `19:12 = 1152`).
 */
export function clockHandAngles(totalMinutes: number): readonly [number, number] {
  const safeMin = Number.isFinite(totalMinutes) ? totalMinutes : 0;
  const wrapped12h = ((safeMin % 720) + 720) % 720;
  const minuteInHour = ((safeMin % 60) + 60) % 60;
  const hourAngleRad = -(wrapped12h / 720) * Math.PI * 2;
  const minuteAngleRad = -(minuteInHour / 60) * Math.PI * 2;
  return [hourAngleRad, minuteAngleRad];
}

/**
 * Computes `segments + 1` 3D points along a gravity-sagged catenary curve
 * between `from` and `to`: `y(t) = lerp(from.y, to.y, t) - sagMeters * 4 * t * (1 - t)` (`R5.7`).
 */
export function catenaryYarnPoints(
  from: Vec3Tuple,
  to: Vec3Tuple,
  sagMeters: number,
  segments = 10,
): readonly Vec3Tuple[] {
  const n = Math.max(2, Math.floor(segments));
  const sag = Number.isFinite(sagMeters) && sagMeters > 0 ? sagMeters : 0;
  const pts: Vec3Tuple[] = [];
  for (let k = 0; k <= n; k += 1) {
    if (k === 0) {
      pts.push([from[0], from[1], from[2]]);
      continue;
    }
    if (k === n) {
      pts.push([to[0], to[1], to[2]]);
      continue;
    }
    const t = k / n;
    const x = lerp(from[0], to[0], t);
    const y = lerp(from[1], to[1], t) - sag * 4 * t * (1 - t);
    const z = lerp(from[2], to[2], t);
    pts.push([x, y, z]);
  }
  return pts;
}

/**
 * Computes two disjoint, downward-drooping half-strands anchored at `from` and `to`
 * after `C2_SCARE_05` (*Echo Chamber Yarn Snap*) parts the single-source yarn bridge (`R5.7`).
 * Both `leftStrand[0]` (`from`) and `rightStrand[0]` (`to`) remain pinned while their free
 * ends (`leftStrand.at(-1)` and `rightStrand.at(-1)`) recoil apart and droop monotonically in `Y`.
 */
export function snappedYarnHalves(
  from: Vec3Tuple,
  to: Vec3Tuple,
  snapProgress01: number,
  segmentsPerHalf = 6,
): { readonly leftStrand: readonly Vec3Tuple[]; readonly rightStrand: readonly Vec3Tuple[] } {
  const p = clamp01(Number.isFinite(snapProgress01) ? snapProgress01 : 1);
  const n = Math.max(2, Math.floor(segmentsPerHalf));
  const span = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const halfLen = Math.max(0.04, span * 0.44);
  // As p grows in (0, 1], lateral reach pulls back toward each pin and gravity droop deepens monotonically.
  const reachFrac = lerp(0.46, 0.16, p);
  const dropMeters = (0.025 + halfLen * 0.85) * p;
  // Subtle outward curl off the corkboard face (+X) so threads never z-fight the board
  const peelX = 0.004 * p;

  const leftStrand: Vec3Tuple[] = [];
  const rightStrand: Vec3Tuple[] = [];

  for (let k = 0; k <= n; k += 1) {
    if (k === 0) {
      leftStrand.push([from[0], from[1], from[2]]);
      rightStrand.push([to[0], to[1], to[2]]);
      continue;
    }
    const u = k / n;
    const curveDrop = dropMeters * (u * u);
    const lx = lerp(from[0], to[0], reachFrac * u) + peelX * u;
    const ly = lerp(from[1], to[1], reachFrac * u) - curveDrop;
    const lz = lerp(from[2], to[2], reachFrac * u);
    leftStrand.push([lx, ly, lz]);

    const rx = lerp(to[0], from[0], reachFrac * u) + peelX * u;
    const ry = lerp(to[1], from[1], reachFrac * u) - curveDrop;
    const rz = lerp(to[2], from[2], reachFrac * u);
    rightStrand.push([rx, ry, rz]);
  }

  return { leftStrand, rightStrand };
}

/**
 * Banker's lamp brightness multiplier in `[0.22, 1.0]` during `C2_SCARE_02` brownout (`R5.3`, `R8.4`).
 * - Normal mode: two smooth brownout sags across `1,800 ms` (`<= 2` recoveries, never `> 3 Hz`).
 * - `reduceEffects`: single gentle `1,200 ms` cosine fade to `0.48` and back (`0` strobe flashes).
 */
export function bankersLampDipFactor(
  scareElapsedMs: number | null,
  reduceEffects: boolean,
): number {
  if (scareElapsedMs === null || !Number.isFinite(scareElapsedMs) || scareElapsedMs < 0) {
    return 1.0;
  }
  if (reduceEffects) {
    if (scareElapsedMs >= 1200) return 1.0;
    const phase = (scareElapsedMs / 1200) * Math.PI * 2;
    const swell = (1 - Math.cos(phase)) * 0.5; // 0 -> 1 -> 0 smoothly over 1.2 s
    return lerp(1.0, 0.48, swell);
  }
  if (scareElapsedMs >= 1600) return 1.0;
  // Sag 1: 0..520 ms down to 0.22; Sag 2: 640..1360 ms down to 0.34
  let dip = 0;
  if (scareElapsedMs < 520) {
    dip = Math.sin((scareElapsedMs / 520) * Math.PI) * 0.78;
  } else if (scareElapsedMs >= 640 && scareElapsedMs < 1360) {
    dip = Math.sin(((scareElapsedMs - 640) / 720) * Math.PI) * 0.66;
  }
  return clamp01(1.0 - dip);
}

/**
 * Top-bezel green webcam indicator LED intensity in `[0, 1]` during `C2_SCARE_01` (`R7.3`, `R8.4`).
 * - Normal mode: crisp double-blink (`80..240 ms` and `380..560 ms` -> `2` pulses `<= 3 Hz`).
 * - `reduceEffects`: single smooth `700 ms` raised-cosine glow (`<= 0.60` peak, `0` sharp strobe steps).
 */
export function webcamLedIntensity(
  scareElapsedMs: number | null,
  reduceEffects: boolean,
): number {
  if (scareElapsedMs === null || !Number.isFinite(scareElapsedMs) || scareElapsedMs < 0) {
    return 0;
  }
  if (reduceEffects) {
    if (scareElapsedMs >= 700) return 0;
    const swell = (1 - Math.cos((scareElapsedMs / 700) * Math.PI * 2)) * 0.5;
    return 0.6 * swell;
  }
  if (scareElapsedMs >= 700) return 0;
  if (scareElapsedMs >= 80 && scareElapsedMs <= 240) {
    const edgeIn = smoothstep(80, 105, scareElapsedMs);
    const edgeOut = 1 - smoothstep(215, 240, scareElapsedMs);
    return edgeIn * edgeOut;
  }
  if (scareElapsedMs >= 380 && scareElapsedMs <= 560) {
    const edgeIn = smoothstep(380, 405, scareElapsedMs);
    const edgeOut = 1 - smoothstep(535, 560, scareElapsedMs);
    return edgeIn * edgeOut;
  }
  return 0;
}

/**
 * Subtle storm-draft sheer curtain displacement in meters (`[-0.018, 0.018]`);
 * strictly `0` whenever `frozen` (`pauseOpen || reduceEffects`) is true (`R6.5`).
 */
export function curtainGustOffset(elapsedSec: number, frozen: boolean): number {
  if (frozen || !Number.isFinite(elapsedSec)) return 0;
  return 0.012 * Math.sin(elapsedSec * 1.35) + 0.006 * Math.sin(elapsedSec * 2.9 + 0.8);
}

/**
 * Deterministic 3D drift offset in meters for instanced dust mote `index` in `[0..63]`;
 * strictly `[0, 0, 0]` whenever `frozen` (`pauseOpen || reduceEffects`) is true (`R5.8`).
 */
export function dustMoteOffset(index: number, elapsedSec: number, frozen: boolean): Vec3Tuple {
  if (frozen || !Number.isFinite(elapsedSec)) return [0, 0, 0];
  const idx = Math.max(0, Math.floor(index));
  const phaseA = idx * 1.6180339;
  const phaseB = idx * 2.4142135;
  const speed = 0.32 + (idx % 7) * 0.045;
  const dx = 0.035 * Math.sin(elapsedSec * speed + phaseA);
  const dy = 0.028 * Math.cos(elapsedSec * (speed * 0.82) + phaseB);
  const dz = 0.035 * Math.sin(elapsedSec * (speed * 0.91) + phaseA + phaseB);
  return [dx, dy, dz];
}
