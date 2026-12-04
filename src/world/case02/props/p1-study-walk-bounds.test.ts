// Feature: case-02-investigation-study, Property 1: Movement never leaves the `7.6 m × 8.4 m` Study-Parlor or enters any of the 10 Furniture Colliders
//
// **Validates: Requirements 5.1, 5.3, 6.3, 6.4**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { resolveMove } from '../../collision';
import { walkDisplacement } from '../../movement';
import {
  CASE02_COLLISION_SET,
  CASE02_NAMED_COLLIDERS,
  CASE02_PLAYER_RADIUS,
  CASE02_ROOM_BOUNDS,
  CASE02_WALK_SPEED,
} from '../case02Layout';

const R = CASE02_PLAYER_RADIUS;
const EPS = 1e-9;
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'] as const;

function overlapsAnyCollider(x: number, z: number): string | null {
  for (const { name, box } of CASE02_NAMED_COLLIDERS) {
    if (
      x + R > box.minX + EPS &&
      x - R < box.maxX - EPS &&
      z + R > box.minZ + EPS &&
      z - R < box.maxZ - EPS
    ) {
      return name;
    }
  }
  return null;
}

const legalStartArb = fc
  .record({
    x: fc.double({ min: CASE02_ROOM_BOUNDS.minX + R, max: CASE02_ROOM_BOUNDS.maxX - R, noNaN: true }),
    z: fc.double({ min: CASE02_ROOM_BOUNDS.minZ + R, max: CASE02_ROOM_BOUNDS.maxZ - R, noNaN: true }),
  })
  .filter(({ x, z }) => overlapsAnyCollider(x, z) === null);

const frameArb = fc.record({
  keys: fc.subarray([...KEYS]),
  yawDeg: fc.double({ min: 0, max: 360, noNaN: true }),
  deltaSec: fc.double({ min: 0.001, max: 0.1, noNaN: true }),
});

describe('Property 1: Case #02 Study-Parlor movement bounds and 10-collider exclusion', () => {
  test.prop([legalStartArb, fc.array(frameArb, { minLength: 1, maxLength: 120 })], { numRuns: 150 })(
    'keeps player strictly inside 7.6 m x 8.4 m bounds and outside all 10 furniture colliders',
    (start, frames) => {
      let pos = { ...start };
      for (const frame of frames) {
        const step = walkDisplacement(frame.keys, frame.yawDeg, frame.deltaSec);
        const next = resolveMove(pos, step, CASE02_COLLISION_SET, R);

        expect(next.x).toBeGreaterThanOrEqual(CASE02_ROOM_BOUNDS.minX + R - EPS);
        expect(next.x).toBeLessThanOrEqual(CASE02_ROOM_BOUNDS.maxX - R + EPS);
        expect(next.z).toBeGreaterThanOrEqual(CASE02_ROOM_BOUNDS.minZ + R - EPS);
        expect(next.z).toBeLessThanOrEqual(CASE02_ROOM_BOUNDS.maxZ - R + EPS);
        expect(overlapsAnyCollider(next.x, next.z)).toBeNull();
        expect(Math.hypot(next.x - pos.x, next.z - pos.z)).toBeLessThanOrEqual(
          CASE02_WALK_SPEED * frame.deltaSec + EPS,
        );
        pos = next;
      }
    },
  );

  test.prop([legalStartArb, fc.double({ min: 0, max: 360, noNaN: true })], { numRuns: 100 })(
    'a sustained straight walk in any direction remains inside room bounds and clear of all 10 colliders',
    (start, yawDeg) => {
      let pos = { ...start };
      for (let i = 0; i < 450; i++) {
        pos = resolveMove(pos, walkDisplacement(['KeyW'], yawDeg, 1 / 60), CASE02_COLLISION_SET, R);
      }
      expect(pos.x).toBeGreaterThanOrEqual(CASE02_ROOM_BOUNDS.minX + R - EPS);
      expect(pos.x).toBeLessThanOrEqual(CASE02_ROOM_BOUNDS.maxX - R + EPS);
      expect(pos.z).toBeGreaterThanOrEqual(CASE02_ROOM_BOUNDS.minZ + R - EPS);
      expect(pos.z).toBeLessThanOrEqual(CASE02_ROOM_BOUNDS.maxZ - R + EPS);
      expect(overlapsAnyCollider(pos.x, pos.z)).toBeNull();
    },
  );
});
