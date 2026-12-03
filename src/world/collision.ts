// Pure walk collision (design "Movement", R8.4, D-9). The body is a circle of
// PLAYER_RADIUS approximated as a square of the same half-extent, resolved one
// axis at a time. A component that would overlap a box or leave the Room moves
// only until the body touches the face it meets (clamp to contact), so the
// stop point does not depend on the frame rate (R8.2). A corner may still stop
// the Player when both components are blocked (D-9).
import { PLAYER_RADIUS, type Rect2 } from './room/layout';

export type Vec2 = { x: number; z: number };
export type CollisionSet = { bounds: Rect2; boxes: readonly Rect2[] };

// Floating-point slack: a body resting exactly on a face must still read as touching.
const EPS = 1e-9;

/** True when the body square at `p` overlaps `box` by more than touching. */
function overlaps(p: Vec2, r: number, box: Rect2): boolean {
  return (
    p.x + r > box.minX + EPS &&
    p.x - r < box.maxX - EPS &&
    p.z + r > box.minZ + EPS &&
    p.z - r < box.maxZ - EPS
  );
}

/** Move along one axis by `delta`, stopping at the first face met. */
function slideAxis(
  pos: Vec2,
  axis: 'x' | 'z',
  delta: number,
  r: number,
  set: CollisionSet,
): number {
  const lo = axis === 'x' ? 'minX' : 'minZ';
  const hi = axis === 'x' ? 'maxX' : 'maxZ';
  const cross = axis === 'x' ? 'z' : 'x';
  const crossLo = axis === 'x' ? 'minZ' : 'minX';
  const crossHi = axis === 'x' ? 'maxZ' : 'maxX';
  const start = pos[axis];
  let target = start + delta;

  // Room bounds: the body square stays inside.
  target = Math.min(Math.max(target, set.bounds[lo] + r), set.bounds[hi] - r);

  for (const box of set.boxes) {
    // A box only blocks this axis when the body overlaps it on the other axis.
    const crossOverlaps = pos[cross] + r > box[crossLo] + EPS && pos[cross] - r < box[crossHi] - EPS;
    if (!crossOverlaps) continue;
    if (delta > 0 && start + r <= box[lo] + EPS) target = Math.min(target, box[lo] - r);
    if (delta < 0 && start - r >= box[hi] - EPS) target = Math.max(target, box[hi] + r);
  }
  return target;
}

/**
 * The position after moving `position` by `displacement` (meters, X and Z) in
 * `set`. X is resolved first, then Z against the new X.
 */
export function resolveMove(
  position: Vec2,
  displacement: Vec2,
  set: CollisionSet,
  radius: number = PLAYER_RADIUS,
): Vec2 {
  const x = slideAxis(position, 'x', displacement.x, radius, set);
  const z = slideAxis({ x, z: position.z }, 'z', displacement.z, radius, set);
  const result = { x, z };
  // A position that started overlapping (a caller error) is returned unmoved on
  // the blocked axes; never report an overlapping result as a move.
  return set.boxes.some((box) => overlaps(result, radius, box)) ? { ...position } : result;
}
