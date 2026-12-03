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
/** The side shelf at the desk's +X end (script section 6, "Side shelf / desk end"): the phone lies on it, inside the spawn view (R7.3). */
export const SHELF = { x: -0.25, z: -0.95 };
/** The wall window on the north wall, behind the Desk; rain falls outside it. */
export const WINDOW = { x: 0.2, y: 1.5, width: 1.2, height: 1.0, z: ROOM_BOUNDS.minZ };
/** The one ceiling tube light: the Present dressing draws it and SCARE_01 dims it (R23.1). */
export const TUBE_LIGHT: Point3 = { x: -0.7, y: ROOM_HEIGHT - 0.06, z: -0.4 };
export const WALL_PHOTO: Point3 = { x: -2.5, y: 1.5, z: -1.0 }; // OBJ_06, on the -X wall

/** Just inside the door, aligned in X with OBJ_01 so a straight -Z walk aims at it (R10.6). */
export const SPAWN_POINT: CameraPose = { x: -1.1, y: EYE_HEIGHT, z: 2.5, yawDeg: 180, pitchDeg: -38 };

export const OBJ_ANCHORS: Readonly<Record<PointId, Point3>> = {
  OBJ_01: { x: -1.1, y: 0.82, z: -1.15 }, // Notebook_Zone, on the desk top, on the x = -1.1 walk line
  OBJ_02: { x: -1.1, y: 0.12, z: -0.95 }, // under the Desk
  OBJ_03: { x: 1.9, y: 1.0, z: -2.26 }, // on the cabinet
  OBJ_04: { x: -0.65, y: 0.8, z: -0.95 }, // Laptop_Zone, 0.45 m off the walk line (not targeted en route)
  OBJ_05: { x: -0.2, y: 0.84, z: -0.95 }, // side shelf at the desk end, 0.4+ m off the x = -1.1 walk line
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
/** The wooden cabinet: OBJ_03 rests on its top. */
export const CABINET_BOX: Box3 = {
  minX: CABINET.x - 0.2,
  maxX: CABINET.x + 0.4,
  minZ: CABINET.z - 0.45,
  maxZ: CABINET.z + 0.45,
  minY: 0,
  maxY: 0.9,
};
/**
 * The side shelf: a top board, a lower board and two end panels, 0.3 m wide
 * (X) and 0.5 m deep (Z). It stands against the Desk's +X end, so the Desk
 * box keeps the Player's body at least 0.1 m from it and the shelf needs no
 * collider of its own.
 */
const SHELF_BOX = { minX: -0.4, maxX: -0.1, minZ: SHELF.z - 0.25, maxZ: SHELF.z + 0.25 };
const SHELF_PANEL = 0.03;
export const SHELF_PARTS: readonly { id: string; box: Box3 }[] = [
  { id: 'shelf-top', box: { ...SHELF_BOX, minY: 0.78, maxY: 0.8 } },
  { id: 'shelf-board', box: { ...SHELF_BOX, minY: 0.4, maxY: 0.42 } },
  { id: 'shelf-panel-near', box: { ...SHELF_BOX, minZ: SHELF_BOX.maxZ - SHELF_PANEL, minY: 0, maxY: 0.78 } },
  { id: 'shelf-panel-far', box: { ...SHELF_BOX, maxZ: SHELF_BOX.minZ + SHELF_PANEL, minY: 0, maxY: 0.78 } },
];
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
  // Cabinet (OBJ_03 rests on its top) and the side shelf (OBJ_05 rests on its top board).
  CABINET_BOX,
  ...SHELF_PARTS.map((part) => part.box),
];

/** The Interaction_Points the Room renders and Targeting considers. OBJ_06 joins in task 15.4. */
export const PLACED_POINTS: readonly PointId[] = ['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05'];
