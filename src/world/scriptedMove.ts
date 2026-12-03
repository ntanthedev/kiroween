// Scripted_Camera_Move (design "Movement", R6.4, R6.5, R8.7): a pure tween
// between two Camera poses. It drives the section 4 entry transition, from just
// inside the door to the Spawn_Point, and is reused nowhere else in IR-M1.
import { DOOR, EYE_HEIGHT, PLAYER_RADIUS, type CameraPose } from './room/layout';

/** The Camera pose a move starts from: just inside the door, level gaze, facing the Desk. */
export const ENTRY_START: CameraPose = {
  x: DOOR.x,
  y: EYE_HEIGHT,
  z: DOOR.z - PLAYER_RADIUS,
  yawDeg: 180,
  pitchDeg: 0,
};

/** How long the entry move takes, in milliseconds. The fade in `src/ui/effects/EntryFade.tsx` lasts as long. */
export const ENTRY_MOVE_MS = 1500;

/** Smoothstep: starts and ends at rest, so the Camera eases in and settles on the Spawn_Point. */
function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * The Camera pose `elapsedMs` into a move from `from` to `to` lasting
 * `durationMs`. At or before the start it is `from`; at or after the end, or
 * when `durationMs` is not positive, it is exactly `to`.
 */
export function scriptedMove(from: CameraPose, to: CameraPose, durationMs: number, elapsedMs: number): CameraPose {
  if (!(durationMs > 0) || elapsedMs >= durationMs) return { ...to };
  if (!(elapsedMs > 0)) return { ...from };
  const e = ease(elapsedMs / durationMs);
  const mix = (a: number, b: number) => a + (b - a) * e;
  return {
    x: mix(from.x, to.x),
    y: mix(from.y, to.y),
    z: mix(from.z, to.z),
    yawDeg: mix(from.yawDeg, to.yawDeg),
    pitchDeg: mix(from.pitchDeg, to.pitchDeg),
  };
}
