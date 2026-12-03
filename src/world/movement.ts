// The pure halves of PlayerRig (design "Movement", R8.1-R8.3): the walk
// displacement for the held keys and the mouse-look update.
import { WALK_SPEED } from './room/layout';
import type { Vec2 } from './collision';

export const PITCH_LIMIT_DEG = 85;

const KEY_W = 'KeyW';
const KEY_A = 'KeyA';
const KEY_S = 'KeyS';
const KEY_D = 'KeyD';

const RAD = Math.PI / 180;

/**
 * The horizontal displacement for the held keys over `deltaSec`. Keys are
 * `KeyboardEvent.code` values, so the layout does not matter (D-7). Diagonals
 * are normalized, so two keys are not faster than one (R8.2); opposite keys
 * cancel. The length is WALK_SPEED * deltaSec, or zero.
 */
export function walkDisplacement(
  held: ReadonlySet<string> | readonly string[],
  yawDeg: number,
  deltaSec: number,
): Vec2 {
  const has = (code: string) => (Array.isArray(held) ? held.includes(code) : (held as ReadonlySet<string>).has(code));
  const forward = (has(KEY_W) ? 1 : 0) - (has(KEY_S) ? 1 : 0);
  const strafe = (has(KEY_D) ? 1 : 0) - (has(KEY_A) ? 1 : 0);
  if ((forward === 0 && strafe === 0) || !(deltaSec > 0)) return { x: 0, z: 0 };

  const yaw = yawDeg * RAD;
  // Heading (sin psi, cos psi); right of the heading is (-cos psi, sin psi).
  const hx = Math.sin(yaw);
  const hz = Math.cos(yaw);
  const rx = -Math.cos(yaw);
  const rz = Math.sin(yaw);
  const dx = forward * hx + strafe * rx;
  const dz = forward * hz + strafe * rz;
  const length = Math.hypot(dx, dz);
  const step = WALK_SPEED * deltaSec;
  return { x: (dx / length) * step, z: (dz / length) * step };
}

export type Look = { yawDeg: number; pitchDeg: number };

/**
 * The new yaw and pitch after a mouse move of (`dx`, `dy`) pixels. Moving the
 * mouse right turns right (yaw decreases, as heading 90 is +X from 180 = -Z);
 * moving it down looks down. Yaw wraps into [0, 360); pitch is clamped to
 * +-85 degrees (R8.3).
 */
export function applyLook(
  yawDeg: number,
  pitchDeg: number,
  dx: number,
  dy: number,
  sensitivity: number,
): Look {
  const yaw = (((yawDeg - dx * sensitivity) % 360) + 360) % 360;
  const pitch = Math.min(PITCH_LIMIT_DEG, Math.max(-PITCH_LIMIT_DEG, pitchDeg - dy * sensitivity));
  return { yawDeg: yaw, pitchDeg: pitch };
}
