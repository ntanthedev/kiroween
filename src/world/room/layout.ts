// The Room's fixed numbers (design "Room blockout", DD-15). Meters, Y-up, origin
// at the Room's floor center. Pure data: no React or Three import, so the pure
// geometry tests and rewind-and-debrief's Seat_View math can import it.
//
// Conventions. +X right, +Y up, -Z toward the Desk; the door is on the +Z wall.
// Yaw psi is rotation about +Y with heading (sin psi, 0, cos psi): 0 faces +Z
// (the door), 180 faces -Z (the Desk), 90 faces +X. Pitch is the angle above
// horizontal, positive up. Forward = (cos p * sin psi, sin p, cos p * cos psi).

import type { Box3, CameraPose, PointId, Point3 } from '../../interaction/targetGeometry';

export type { Box3, CameraPose, PointId, Point3 };

/** Axis-aligned footprint on the floor plane. */
export type Rect2 = { minX: number; maxX: number; minZ: number; maxZ: number };

/** The six Interaction_Points, in order. OBJ_06 (the wall photo) is not an engine ObjId. */
export const POINT_IDS: readonly PointId[] = ['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05', 'OBJ_06'];

export const ROOM_BOUNDS: Rect2 = { minX: -2.5, maxX: 2.5, minZ: -3.0, maxZ: 3.0 }; // 5 m x 6 m
export const ROOM_HEIGHT = 2.6;
export const EYE_HEIGHT = 1.6;
export const FOV_VERTICAL_DEG = 60;
export const ASPECT_16_9 = 16 / 9; // the 1280x720 viewport (R24.1, R27.1)

export const DOOR = { x: 0, z: 3.0, width: 1.0 }; // on the +Z wall, behind the spawn

export const DESK = {
  // One collision box; two zones split along X; OBJ_02 underneath. 1.4 m wide, 0.8 m deep, 0.74 m tall.
  box: { minX: -1.8, maxX: -0.4, minZ: -1.35, maxZ: -0.55, minY: 0, maxY: 0.74 } as Box3,
  /** "Main desk" / "Mặt bàn chính" (holds OBJ_01). */
  notebookZone: { minX: -1.8, maxX: -1.0, minZ: -1.35, maxZ: -0.55 } as Rect2,
  /** "Work desk" / "Bàn làm việc" (holds OBJ_04). */
  laptopZone: { minX: -1.0, maxX: -0.4, minZ: -1.35, maxZ: -0.55 } as Rect2,
};
/** Desk-top centre over the walk line; exported for rewind-and-debrief (DD-13). */
export const DESK_ANCHOR: Point3 = { x: -1.1, y: 0.74, z: -0.95 };

export const CHAIR = { x: -0.5, z: -0.1, facingDeg: 160 }; // toppled to one side in the Present state (not a collider)
export const CABINET = { x: 1.9, z: -2.3 };
export const SHELF = { x: 2.2, z: 0.4 }; // the phone's side shelf on the +X wall
export const WALL_PHOTO: Point3 = { x: -2.5, y: 1.5, z: -1.0 }; // OBJ_06, on the -X wall

/** Just inside the door, aligned in X with OBJ_01 so a straight -Z walk aims at it (R10.6). */
export const SPAWN_POINT: CameraPose = { x: -1.1, y: EYE_HEIGHT, z: 2.5, yawDeg: 180, pitchDeg: -38 };

export const OBJ_ANCHORS: Readonly<Record<PointId, Point3>> = {
  OBJ_01: { x: -1.1, y: 0.82, z: -1.15 }, // Notebook_Zone, on the desk top, on the x = -1.1 walk line
  OBJ_02: { x: -1.1, y: 0.12, z: -0.95 }, // under the Desk
  OBJ_03: { x: 1.9, y: 1.0, z: -2.26 }, // on the cabinet
  OBJ_04: { x: -0.65, y: 0.8, z: -0.95 }, // Laptop_Zone, 0.45 m off the walk line (not targeted en route)
  OBJ_05: { x: 2.16, y: 1.05, z: 0.4 }, // side shelf
  OBJ_06: { x: -2.48, y: 1.5, z: -1.0 }, // -X wall
};

export const WALK_SPEED = 2.0; // m/s, within [1.5, 2.5]
export const INTERACTION_RANGE = 2.0; // m, to the nearest point of a hit volume
export const INTERACTION_RADIUS = 0.4; // m, per-point hit sphere
export const PLAYER_RADIUS = 0.3; // m, body circle for the walk Collision_Set

/** What stops the walk: the Room bounds and the one Desk box (tech.md). */
export const COLLISION_SET: { bounds: Rect2; boxes: readonly Rect2[] } = {
  bounds: ROOM_BOUNDS,
  boxes: [DESK.box],
};

// The targeting Occluder_Set is the render meshes, kept apart from the walk
// Collision_Set so a ray can reach OBJ_02 under the desk between the legs (DD-15).
const WALL = 0.1; // wall thickness, outside the Room bounds
const LEG = 0.06;
const SLAB = { minY: 0.7, maxY: 0.74 };
const LEG_HEIGHT = SLAB.minY;
const { box: desk } = DESK;

export const OCCLUDERS: readonly Box3[] = [
  // Wall planes (the Room bounds, a thickness outside them), floor and ceiling.
  { minX: ROOM_BOUNDS.minX - WALL, maxX: ROOM_BOUNDS.minX, minZ: ROOM_BOUNDS.minZ - WALL, maxZ: ROOM_BOUNDS.maxZ + WALL, minY: 0, maxY: ROOM_HEIGHT },
  { minX: ROOM_BOUNDS.maxX, maxX: ROOM_BOUNDS.maxX + WALL, minZ: ROOM_BOUNDS.minZ - WALL, maxZ: ROOM_BOUNDS.maxZ + WALL, minY: 0, maxY: ROOM_HEIGHT },
  { minX: ROOM_BOUNDS.minX, maxX: ROOM_BOUNDS.maxX, minZ: ROOM_BOUNDS.minZ - WALL, maxZ: ROOM_BOUNDS.minZ, minY: 0, maxY: ROOM_HEIGHT },
  { minX: ROOM_BOUNDS.minX, maxX: ROOM_BOUNDS.maxX, minZ: ROOM_BOUNDS.maxZ, maxZ: ROOM_BOUNDS.maxZ + WALL, minY: 0, maxY: ROOM_HEIGHT },
  { ...ROOM_BOUNDS, minY: -WALL, maxY: 0 },
  { ...ROOM_BOUNDS, minY: ROOM_HEIGHT, maxY: ROOM_HEIGHT + WALL },
  // Desk top slab and the four legs (not the single Desk box).
  { minX: desk.minX, maxX: desk.maxX, minZ: desk.minZ, maxZ: desk.maxZ, ...SLAB },
  { minX: desk.minX, maxX: desk.minX + LEG, minZ: desk.minZ, maxZ: desk.minZ + LEG, minY: 0, maxY: LEG_HEIGHT },
  { minX: desk.maxX - LEG, maxX: desk.maxX, minZ: desk.minZ, maxZ: desk.minZ + LEG, minY: 0, maxY: LEG_HEIGHT },
  { minX: desk.minX, maxX: desk.minX + LEG, minZ: desk.maxZ - LEG, maxZ: desk.maxZ, minY: 0, maxY: LEG_HEIGHT },
  { minX: desk.maxX - LEG, maxX: desk.maxX, minZ: desk.maxZ - LEG, maxZ: desk.maxZ, minY: 0, maxY: LEG_HEIGHT },
  // Cabinet (OBJ_03 rests on its top) and the side shelf slab (OBJ_05 rests on it).
  { minX: CABINET.x - 0.2, maxX: CABINET.x + 0.4, minZ: CABINET.z - 0.45, maxZ: CABINET.z + 0.45, minY: 0, maxY: 0.9 },
  { minX: 1.9, maxX: ROOM_BOUNDS.maxX, minZ: SHELF.z - 0.4, maxZ: SHELF.z + 0.4, minY: 0.95, maxY: 1.0 },
];

/** The Interaction_Points the Room renders and Targeting considers. IR-M2 and IR-M3 extend it. */
export const PLACED_POINTS: readonly PointId[] = ['OBJ_01'];
