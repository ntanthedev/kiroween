// Canonical 3-Zone Craftsman Study-Parlor layout for Case #02: The Other End
// (design §1 "Canonical 3-Zone Room Layout", R5.1-R5.7, DD-2, DD-3).
// Pure TypeScript data & math: zero React, Three, DOM, or Case02Engine imports so
// Node geometry/walk/frustum tests and Wave 1 parallel builds run cleanly.
//
// Coordinate conventions (matching src/world/room/layout.ts & src/interaction/targetGeometry.ts):
// Meters, Y-up, origin at room floor center. +X East (Fireplace), -X West (Bookcases/Corkboard),
// -Z North (Study Desk & Storm Bay Window), +Z South (Foyer Entry Door).
// Yaw 0 faces +Z, 90 faces +X, 180 faces -Z, 270 faces -X; pitch positive looks up.

import type { Box3, CameraPose, Point3, PointId } from '../../interaction/targetGeometry';
import { resolveMove, type CollisionSet, type Vec2 } from '../collision';
import { walkDisplacement } from '../movement';
import type { Rect2 } from '../room/layout';

export type { Box3, CameraPose, CollisionSet, Point3, PointId, Rect2, Vec2 };

export const CASE02_POINT_IDS: readonly PointId[] = [
  'OBJ_01',
  'OBJ_02',
  'OBJ_03',
  'OBJ_04',
  'OBJ_05',
  'OBJ_06',
];

export const CASE02_ROOM_BOUNDS: Rect2 = {
  minX: -3.80,
  maxX: 3.80,
  minZ: -4.20,
  maxZ: 4.20,
}; // 7.60 m (X) x 8.40 m (Z)

export const CASE02_ROOM_HEIGHT = 3.05;
export const CASE02_EYE_HEIGHT = 1.60;
export const CASE02_SEATED_EYE_HEIGHT = 1.18;
export const CASE02_FOV_VERTICAL_DEG = 60;
export const CASE02_ASPECT_16_9 = 16 / 9;

export const CASE02_WALK_SPEED = 2.0; // m/s, inside [1.5, 2.5]
export const CASE02_PLAYER_RADIUS = 0.30; // m, body half-extent
export const CASE02_INTERACTION_RANGE = 2.0; // m, nearest point on sphere
export const CASE02_INTERACTION_RADIUS = 0.40; // m, per-anchor sphere radius
export const CASE02_ENTRY_MOVE_MS = 1500; // ms, threshold-to-spawn glide
export const CASE02_WALL_THICKNESS = 0.12; // m, exterior wall/floor/ceiling slab thickness

export const CASE02_DOOR = { x: -1.10, z: 4.20, width: 1.04, height: 2.18 } as const;

export const CASE02_BAY_WINDOW = {
  x: 0.00,
  y: 1.55,
  z: -4.20,
  width: 2.70,
  height: 1.68,
  recessDepth: 0.42,
} as const;

export const CASE02_ENTRY_START: CameraPose = {
  x: -1.10,
  y: CASE02_EYE_HEIGHT,
  z: 3.75,
  yawDeg: 180,
  pitchDeg: -18,
};

export const CASE02_SPAWN_POINT: CameraPose = {
  x: -1.10,
  y: CASE02_EYE_HEIGHT,
  z: 2.75,
  yawDeg: 180,
  pitchDeg: -22,
};

// 10 pairwise-disjoint furniture AABBs (inter-zone walkways >= 1.25 m)
export const FOYER_HALL_TREE_BOX: Rect2 = { minX: -3.80, maxX: -3.15, minZ: 3.15, maxZ: 4.05 };
export const GRANDFATHER_CLOCK_BOX: Rect2 = { minX: -3.80, maxX: -3.16, minZ: 1.55, maxZ: 2.25 }; // center (-3.48, 1.90)
export const WEST_BOOKCASE_SOUTH_BOX: Rect2 = { minX: -3.80, maxX: -3.42, minZ: 0.25, maxZ: 1.35 };
export const WEST_BOOKCASE_NORTH_BOX: Rect2 = { minX: -3.80, maxX: -3.42, minZ: -2.35, maxZ: -1.25 };
export const NW_CREDENZA_BOX: Rect2 = { minX: -3.75, maxX: -2.55, minZ: -4.12, maxZ: -3.15 };
export const STUDY_DESK_BOX: Rect2 = { minX: -1.50, maxX: 0.35, minZ: -2.45, maxZ: -1.65 };
export const DESK_CHAIR_BOX: Rect2 = { minX: 0.55, maxX: 1.15, minZ: -1.55, maxZ: -0.95 };
export const FIREPLACE_HEARTH_BOX: Rect2 = { minX: 2.70, maxX: 3.80, minZ: -1.10, maxZ: 0.50 };
export const SE_END_TABLE_BOX: Rect2 = { minX: 1.40, maxX: 2.00, minZ: 1.54, maxZ: 2.10 };
export const SE_WINGBACK_CHAIR_BOX: Rect2 = { minX: 2.20, maxX: 3.15, minZ: 1.95, maxZ: 2.90 };

export const CASE02_NAMED_COLLIDERS: readonly { readonly name: string; readonly box: Rect2 }[] = [
  { name: 'FOYER_HALL_TREE_BOX', box: FOYER_HALL_TREE_BOX },
  { name: 'GRANDFATHER_CLOCK_BOX', box: GRANDFATHER_CLOCK_BOX },
  { name: 'WEST_BOOKCASE_SOUTH_BOX', box: WEST_BOOKCASE_SOUTH_BOX },
  { name: 'WEST_BOOKCASE_NORTH_BOX', box: WEST_BOOKCASE_NORTH_BOX },
  { name: 'NW_CREDENZA_BOX', box: NW_CREDENZA_BOX },
  { name: 'STUDY_DESK_BOX', box: STUDY_DESK_BOX },
  { name: 'DESK_CHAIR_BOX', box: DESK_CHAIR_BOX },
  { name: 'FIREPLACE_HEARTH_BOX', box: FIREPLACE_HEARTH_BOX },
  { name: 'SE_END_TABLE_BOX', box: SE_END_TABLE_BOX },
  { name: 'SE_WINGBACK_CHAIR_BOX', box: SE_WINGBACK_CHAIR_BOX },
];

export const CASE02_DESK_ZONES = {
  plannerZone: { minX: -1.50, maxX: -0.62, minZ: -2.45, maxZ: -1.65 } as Rect2, // holds OBJ_01
  computerZone: { minX: -0.62, maxX: 0.35, minZ: -2.45, maxZ: -1.65 } as Rect2, // holds OBJ_04
} as const;

/** Shared desk & ACT3 seated framings consumed by case-02-rewind-and-notebook (aligned 1-to-1 with case02SeatFraming.ts). */
export const CASE02_DESK_ANCHOR: Point3 = { x: -0.58, y: 0.76, z: -2.05 };

export const CASE02_SEAT_FRAMINGS = {
  beat1: { x: -0.45, y: CASE02_SEATED_EYE_HEIGHT, z: -1.04, yawDeg: 174.51, pitchDeg: -10.84 },
  beat2: { x: -0.46, y: CASE02_SEATED_EYE_HEIGHT, z: -0.98, yawDeg: 177.86, pitchDeg: -13.65 },
  decision: { x: -0.42, y: CASE02_SEATED_EYE_HEIGHT, z: -1.00, yawDeg: 176.70, pitchDeg: -14.01 },
  outcomePopup: { x: -0.28, y: CASE02_SEATED_EYE_HEIGHT, z: -1.18, yawDeg: 171.96, pitchDeg: -8.57 },
  outcomeBookmark: { x: -0.38, y: CASE02_SEATED_EYE_HEIGHT, z: -1.08, yawDeg: 174.29, pitchDeg: -11.26 },
  outcomeEmily: { x: -0.26, y: CASE02_SEATED_EYE_HEIGHT, z: -1.06, yawDeg: 158.88, pitchDeg: -18.74 },
  notebookDebrief: { x: -0.58, y: CASE02_SEATED_EYE_HEIGHT, z: -0.96, yawDeg: 185.19, pitchDeg: -15.20 },
} as const satisfies Readonly<Record<string, CameraPose>>;

export type Case02SeatFramingId = keyof typeof CASE02_SEAT_FRAMINGS;

export const CASE02_COLLISION_SET: CollisionSet = {
  bounds: CASE02_ROOM_BOUNDS,
  boxes: [
    FOYER_HALL_TREE_BOX,
    GRANDFATHER_CLOCK_BOX,
    WEST_BOOKCASE_SOUTH_BOX,
    WEST_BOOKCASE_NORTH_BOX,
    NW_CREDENZA_BOX,
    STUDY_DESK_BOX,
    DESK_CHAIR_BOX,
    FIREPLACE_HEARTH_BOX,
    SE_END_TABLE_BOX,
    SE_WINGBACK_CHAIR_BOX,
  ],
};

export const CASE02_OBJ_ANCHORS: Readonly<Record<PointId, Point3>> = {
  OBJ_01: { x: -1.10, y: 0.80, z: -2.05 }, // Spiral Teacher's Planner on Study Desk (West)
  OBJ_02: { x: -3.05, y: 0.88, z: -3.60 }, // Redacted Wires & Invoice on NW Credenza
  OBJ_03: { x: 3.18, y: 1.56, z: -0.30 }, // Portrait & 34-Yr Plaque on East Hearth Mantel
  OBJ_04: { x: -0.15, y: 1.05, z: -2.10 }, // 24" All-in-One Desktop PC on Study Desk (East)
  OBJ_05: { x: 1.78, y: 0.74, z: 1.82 }, // Unlocked Portrait Smartphone on SE End-Table Dock
  OBJ_06: { x: -3.72, y: 1.52, z: -0.50 }, // West Wall 3D Catenary-Yarn Corkboard
};

const WALL = CASE02_WALL_THICKNESS;

/** 23 3D targeting occluders: 6 outer boundary slabs + 17 furniture/mantel/frame boxes (R5.6). */
export const CASE02_OCCLUDERS: readonly Box3[] = [
  // 6 boundary slabs (West, East, North, South walls; Floor; Ceiling)
  { minX: -3.80 - WALL, maxX: -3.80, minZ: -4.20 - WALL, maxZ: 4.20 + WALL, minY: 0, maxY: CASE02_ROOM_HEIGHT },
  { minX: 3.80, maxX: 3.80 + WALL, minZ: -4.20 - WALL, maxZ: 4.20 + WALL, minY: 0, maxY: CASE02_ROOM_HEIGHT },
  { minX: -3.80, maxX: 3.80, minZ: -4.20 - WALL, maxZ: -4.20, minY: 0, maxY: CASE02_ROOM_HEIGHT },
  { minX: -3.80, maxX: 3.80, minZ: 4.20, maxZ: 4.20 + WALL, minY: 0, maxY: CASE02_ROOM_HEIGHT },
  { minX: -3.80, maxX: 3.80, minZ: -4.20, maxZ: 4.20, minY: -WALL, maxY: 0 },
  { minX: -3.80, maxX: 3.80, minZ: -4.20, maxZ: 4.20, minY: CASE02_ROOM_HEIGHT, maxY: CASE02_ROOM_HEIGHT + WALL },
  // Foyer Hall Tree & Grandfather Clock
  { ...FOYER_HALL_TREE_BOX, minY: 0, maxY: 1.95 },
  { ...GRANDFATHER_CLOCK_BOX, minY: 0, maxY: 2.28 },
  // West South & North Oak Bookcases
  { ...WEST_BOOKCASE_SOUTH_BOX, minY: 0, maxY: 2.15 },
  { ...WEST_BOOKCASE_NORTH_BOX, minY: 0, maxY: 2.15 },
  // NW Credenza body (top at y = 0.85 < OBJ_02.y = 0.88)
  { ...NW_CREDENZA_BOX, minY: 0, maxY: 0.85 },
  // Study Desk top slab (y in [0.71, 0.76] < OBJ_01.y = 0.80 & OBJ_04.y = 1.05) + 2 pedestals
  { minX: -1.50, maxX: 0.35, minZ: -2.45, maxZ: -1.65, minY: 0.71, maxY: 0.76 },
  { minX: -1.48, maxX: -1.12, minZ: -2.42, maxZ: -1.68, minY: 0, maxY: 0.71 },
  { minX: -0.03, maxX: 0.33, minZ: -2.42, maxZ: -1.68, minY: 0, maxY: 0.71 },
  // Pushed-aside Swivel Desk Chair (seat + backrest)
  { minX: 0.55, maxX: 1.15, minZ: -1.55, maxZ: -0.95, minY: 0, maxY: 0.48 },
  { minX: 0.98, maxX: 1.15, minZ: -1.52, maxZ: -0.98, minY: 0.48, maxY: 1.02 },
  // East Fireplace: raised brick hearth, chimney breast (minX = 3.28 > OBJ_03.x = 3.18), mantel shelf (maxY = 1.50 < 1.56)
  { minX: 2.70, maxX: 3.28, minZ: -1.10, maxZ: 0.50, minY: 0, maxY: 0.14 },
  { minX: 3.28, maxX: 3.80, minZ: -1.10, maxZ: 0.50, minY: 0, maxY: CASE02_ROOM_HEIGHT },
  { minX: 3.04, maxX: 3.28, minZ: -1.16, maxZ: 0.56, minY: 1.42, maxY: 1.50 },
  // SE End-Table (maxY = 0.71 < OBJ_05.y = 0.74) & SE Wingback Chair (seat + high back)
  { ...SE_END_TABLE_BOX, minY: 0, maxY: 0.71 },
  { minX: 2.20, maxX: 3.15, minZ: 1.95, maxZ: 2.90, minY: 0, maxY: 0.52 },
  { minX: 2.85, maxX: 3.15, minZ: 1.95, maxZ: 2.90, minY: 0.52, maxY: 1.16 },
  // West Corkboard oak backing frame (maxX = -3.75 < OBJ_06.x = -3.72)
  { minX: -3.80, maxX: -3.75, minZ: -1.15, maxZ: 0.15, minY: 1.05, maxY: 1.98 },
];

export const CASE02_PLACED_POINTS: readonly PointId[] = CASE02_POINT_IDS;

export type Case02WalkLeg =
  | { readonly yawDeg: number; readonly untilStop: true }
  | { readonly yawDeg: number; readonly distanceM: number; readonly untilStop?: false };

export type Case02WalkPlan = {
  readonly id: PointId;
  readonly pose: CameraPose;
  readonly legs: readonly Case02WalkLeg[];
};

/** Canonical frame-rate-independent walked poses from CASE02_SPAWN_POINT (-1.10, 2.75) (R5.6, R7.8). */
export const CASE02_WALKED_POSES: Readonly<Record<PointId, Case02WalkPlan>> = {
  OBJ_01: {
    id: 'OBJ_01',
    pose: { x: -1.10, y: CASE02_EYE_HEIGHT, z: -1.35, yawDeg: 180, pitchDeg: -48 },
    legs: [{ yawDeg: 180, untilStop: true }],
  },
  OBJ_02: {
    id: 'OBJ_02',
    pose: { x: -3.05, y: CASE02_EYE_HEIGHT, z: -2.85, yawDeg: 180, pitchDeg: -44 },
    legs: [
      { yawDeg: 270, distanceM: 1.10 },
      { yawDeg: 180, distanceM: 5.50 },
      { yawDeg: 270, distanceM: 0.85 },
      { yawDeg: 180, untilStop: true },
    ],
  },
  OBJ_03: {
    id: 'OBJ_03',
    pose: { x: 2.40, y: CASE02_EYE_HEIGHT, z: -0.30, yawDeg: 90, pitchDeg: -3 },
    legs: [
      { yawDeg: 180, distanceM: 3.05 },
      { yawDeg: 90, untilStop: true },
    ],
  },
  OBJ_04: {
    id: 'OBJ_04',
    pose: { x: -0.15, y: CASE02_EYE_HEIGHT, z: -1.35, yawDeg: 180, pitchDeg: -36 },
    legs: [
      { yawDeg: 90, distanceM: 0.95 },
      { yawDeg: 180, untilStop: true },
    ],
  },
  OBJ_05: {
    id: 'OBJ_05',
    pose: { x: 1.10, y: CASE02_EYE_HEIGHT, z: 1.82, yawDeg: 90, pitchDeg: -52 },
    legs: [
      { yawDeg: 180, distanceM: 0.93 },
      { yawDeg: 90, untilStop: true },
    ],
  },
  OBJ_06: {
    id: 'OBJ_06',
    pose: { x: -2.85, y: CASE02_EYE_HEIGHT, z: -0.50, yawDeg: 270, pitchDeg: -5 },
    legs: [
      { yawDeg: 180, distanceM: 3.25 },
      { yawDeg: 270, distanceM: 1.75 },
    ],
  },
};

const DEG_TO_RAD = Math.PI / 180;

/**
 * Projects a 3D world point into camera Normalized Device Coordinates (`[-1, 1]^2` when on-screen)
 * using Three.js `'YXZ'` Euler convention (`yawDeg = 180` faces `-Z`, `pitchDeg` positive looks up).
 */
export function projectCase02Ndc(
  cameraPose: CameraPose,
  worldPoint: Point3,
  fovVerticalDeg: number = CASE02_FOV_VERTICAL_DEG,
  aspect: number = CASE02_ASPECT_16_9,
): { readonly ndcX: number; readonly ndcY: number; readonly depth: number } {
  const yaw = (cameraPose.yawDeg - 180) * DEG_TO_RAD;
  const pitch = cameraPose.pitchDeg * DEG_TO_RAD;
  const dx = worldPoint.x - cameraPose.x;
  const dy = worldPoint.y - cameraPose.y;
  const dz = worldPoint.z - cameraPose.z;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x1 = dx * cy - dz * sy;
  const y1 = dy;
  const z1 = dx * sy + dz * cy;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const xCam = x1;
  const yCam = y1 * cp + z1 * sp;
  const zCam = -y1 * sp + z1 * cp;
  const depth = -zCam;
  const tanHalfV = Math.tan((fovVerticalDeg / 2) * DEG_TO_RAD);
  const tanHalfH = tanHalfV * aspect;
  return {
    ndcX: xCam / (depth * tanHalfH),
    ndcY: yCam / (depth * tanHalfV),
    depth,
  };
}

/**
 * Executes a `Case02WalkPlan` from `CASE02_SPAWN_POINT` at frame rate `hz` using the production
 * `walkDisplacement` + `resolveMove` pipeline.
 */
export function stepCase02WalkPlan(plan: Case02WalkPlan, hz: number): Vec2 {
  const dt = Math.min(0.1, 1 / hz);
  let pos: Vec2 = { x: CASE02_SPAWN_POINT.x, z: CASE02_SPAWN_POINT.z };
  for (const leg of plan.legs) {
    if (leg.untilStop === true) {
      for (let step = 0; step < 4000; step++) {
        const disp = walkDisplacement(['KeyW'], leg.yawDeg, dt);
        const next = resolveMove(pos, disp, CASE02_COLLISION_SET, CASE02_PLAYER_RADIUS);
        if (Math.hypot(next.x - pos.x, next.z - pos.z) < 1e-12) break;
        pos = next;
      }
    } else {
      let remaining = leg.distanceM;
      while (remaining > 1e-12) {
        const stepSec = Math.min(dt, remaining / CASE02_WALK_SPEED);
        const disp = walkDisplacement(['KeyW'], leg.yawDeg, stepSec);
        pos = resolveMove(pos, disp, CASE02_COLLISION_SET, CASE02_PLAYER_RADIUS);
        remaining -= CASE02_WALK_SPEED * stepSec;
      }
    }
  }
  return pos;
}
