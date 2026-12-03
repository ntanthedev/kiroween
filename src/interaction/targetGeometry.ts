// Pure targeting math shared by src/world/Targeting.tsx and its tests (design
// "targetGeometry.ts", DD-15, R10.1). Plain TypeScript with no Canvas, so the
// geometry example test and the layout test run in Node. It takes the layout
// values as arguments; the numbers live in src/world/room/layout.ts.
//
// Conventions (design "Room blockout"): +X right, +Y up, -Z toward the Desk.
// Yaw 0 faces +Z, 180 faces -Z, 90 faces +X. Pitch is positive up.
import type { ObjId } from '../engine';

/**
 * The six Interaction_Points. The engine's ObjId covers OBJ_01-OBJ_05 (the
 * points that can hold a clue); OBJ_06, the wall photo that opens the
 * Deduction_Board, holds no clue and is not an ObjId (engine R1.3).
 */
export type PointId = ObjId | 'OBJ_06';

export type Point3 = { x: number; y: number; z: number };
export type CameraPose = Point3 & { yawDeg: number; pitchDeg: number };
export type Box3 = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
};

const RAD = Math.PI / 180;
// Slack for a segment that only touches a box face, or ends on one.
const EPS = 1e-9;

/** The camera's forward unit vector: (cos p sin psi, sin p, cos p cos psi). */
export function forwardVector(yawDeg: number, pitchDeg: number): Point3 {
  const yaw = yawDeg * RAD;
  const pitch = pitchDeg * RAD;
  return {
    x: Math.cos(pitch) * Math.sin(yaw),
    y: Math.sin(pitch),
    z: Math.cos(pitch) * Math.cos(yaw),
  };
}

/**
 * The distance from `from` to the nearest point of the sphere of `radius`
 * around `point` (0 when `from` is inside it).
 */
export function distanceTo(from: Point3, point: Point3, radius = 0): number {
  const d = Math.hypot(point.x - from.x, point.y - from.y, point.z - from.z);
  return Math.max(0, d - radius);
}

/** True when the open segment from `a` to `b` crosses the interior of `box`. */
function segmentCrossesBox(a: Point3, b: Point3, box: Box3): boolean {
  let tEnter = 0;
  let tExit = 1;
  const axes = [
    [a.x, b.x - a.x, box.minX, box.maxX],
    [a.y, b.y - a.y, box.minY, box.maxY],
    [a.z, b.z - a.z, box.minZ, box.maxZ],
  ] as const;
  for (const [origin, delta, lo, hi] of axes) {
    if (Math.abs(delta) < 1e-12) {
      // Parallel to this slab: inside it or never.
      if (origin <= lo + EPS || origin >= hi - EPS) return false;
      continue;
    }
    const t1 = (lo - origin) / delta;
    const t2 = (hi - origin) / delta;
    tEnter = Math.max(tEnter, Math.min(t1, t2));
    tExit = Math.min(tExit, Math.max(t1, t2));
    if (tExit - tEnter <= EPS) return false;
  }
  return tExit - tEnter > EPS;
}

/** True when no occluder lies between `origin` and `point`. */
export function hasLineOfSight(origin: Point3, point: Point3, occluders: readonly Box3[]): boolean {
  return !occluders.some((box) => segmentCrossesBox(origin, point, box));
}

/**
 * The Target (R10.1): the nearest placed Interaction_Point whose sphere of
 * `radius` is hit by the centre ray (perpendicular distance at most `radius`,
 * point ahead of the camera), whose nearest sphere point is within `range`,
 * and with a clear line of sight to the point. `null` when none qualifies.
 */
export function pickTarget(
  pose: CameraPose,
  anchors: Readonly<Record<PointId, Point3>>,
  placed: readonly PointId[],
  occluders: readonly Box3[],
  range: number,
  radius: number,
): PointId | null {
  const forward = forwardVector(pose.yawDeg, pose.pitchDeg);
  let best: PointId | null = null;
  let bestDistance = Infinity;
  for (const id of placed) {
    const point = anchors[id];
    const toX = point.x - pose.x;
    const toY = point.y - pose.y;
    const toZ = point.z - pose.z;
    const along = toX * forward.x + toY * forward.y + toZ * forward.z;
    const distance = distanceTo(pose, point, radius);
    const inside = Math.hypot(toX, toY, toZ) <= radius;
    if (!inside && along <= 0) continue;
    const perpendicular = Math.hypot(
      toX - along * forward.x,
      toY - along * forward.y,
      toZ - along * forward.z,
    );
    if (!inside && perpendicular > radius) continue;
    if (distance > range) continue;
    if (!hasLineOfSight(pose, point, occluders)) continue;
    if (distance < bestDistance) {
      best = id;
      bestDistance = distance;
    }
  }
  return best;
}
