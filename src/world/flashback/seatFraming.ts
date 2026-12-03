// The Seat_View framings (design "src/world/flashback", `seatFraming.ts`, D-1).
// Meters, in the frame of `layout.ts`. Each framing is an eye position and a
// look-at point, both as offsets from DESK_ANCHOR (the Desk-top centre), so the
// numbers follow the Desk if the Room layout moves. Pure: no React or Three.
import { DESK_ANCHOR, type CameraPose, type Point3 } from '../room/layout';
import type { RoomLook } from './roomLook';

/** Eased move between two framings, in presentation time (design "One camera writer per frame"). */
export const FRAMING_EASE_MS = 800;

export type FramingId = RoomLook['framing'];

export type FramingOffsets = {
  /** The eye, relative to DESK_ANCHOR. */
  eye: Point3;
  /** The point looked at, relative to DESK_ANCHOR. */
  target: Point3;
};

// Eye height 1.2 m seated is DESK_ANCHOR.y (0.74) + 0.46. The laptop (OBJ_04)
// sits at +0.45 m in X from the anchor, so its screen is about (0.45, 0.22, -0.05).
// The chair is in front of the Desk on the +Z side. The Desk's front edge is at z
// offset +0.40 from the anchor, and every eye position sits beyond it.
const LAPTOP_SCREEN: Point3 = { x: 0.45, y: 0.22, z: -0.05 };
// Where Ms. Lan's hand and phone rest on the Desk top, toward the right edge.
const PHONE_BESIDE_HAND: Point3 = { x: 0.5, y: 0.04, z: 0.15 };

const BEAT1_FRAMING: FramingOffsets = { eye: { x: 0.2, y: 0.46, z: 0.8 }, target: LAPTOP_SCREEN };

/** Six framings keyed by `RoomLook.framing`. `spawn` is where the Flashback starts, the same as `beat1`. */
export const SEAT_FRAMINGS: Readonly<Record<FramingId, FramingOffsets>> = {
  spawn: BEAT1_FRAMING,
  // Laptop centered, the phone at the edge of the view.
  beat1: BEAT1_FRAMING,
  beat2: BEAT1_FRAMING,
  // Tighter on the laptop.
  beat3: { eye: { x: 0.3, y: 0.46, z: 0.55 }, target: LAPTOP_SCREEN },
  // Lower, turned toward the phone next to the hand.
  beat4: { eye: { x: 0.1, y: 0.36, z: 0.8 }, target: PHONE_BESIDE_HAND },
  // Wider: further back from the Desk, the whole Desk top in view.
  consequence: { eye: { x: 0, y: 0.46, z: 1.1 }, target: { x: 0.2, y: 0.15, z: -0.1 } },
};

const RAD = Math.PI / 180;

/** The world pose of a framing. Yaw and pitch follow the `layout.ts` convention. */
export function framingPose(id: FramingId): CameraPose {
  const { eye, target } = SEAT_FRAMINGS[id];
  const dx = target.x - eye.x;
  const dy = target.y - eye.y;
  const dz = target.z - eye.z;
  return {
    x: DESK_ANCHOR.x + eye.x,
    y: DESK_ANCHOR.y + eye.y,
    z: DESK_ANCHOR.z + eye.z,
    yawDeg: Math.atan2(dx, dz) / RAD,
    pitchDeg: Math.atan2(dy, Math.hypot(dx, dz)) / RAD,
  };
}

/** The pose the Camera moves to for this Room look. */
export function framingFor(look: RoomLook): CameraPose {
  return framingPose(look.framing);
}
