// Feature: investigation-room, Property 1: Movement never leaves the Room or enters the Desk
//
// **Validates: Requirements 8.1, 8.2, 8.4, 8.5**
//
// For generated held-key sets, yaws, start positions outside the Collision_Set
// and frame deltas in (0, 100] ms, applied through `walkDisplacement` and
// `resolveMove`: the body stays inside the Room bounds, never overlaps the
// Desk box, and never moves further in one frame than WALK_SPEED * delta.
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { resolveMove } from '../collision';
import { walkDisplacement } from '../movement';
import { COLLISION_SET, DESK, PLAYER_RADIUS, ROOM_BOUNDS, WALK_SPEED } from '../room/layout';

const R = PLAYER_RADIUS;
const EPS = 1e-9;
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'] as const;

const overlapsDesk = (x: number, z: number) =>
  x + R > DESK.box.minX + EPS &&
  x - R < DESK.box.maxX - EPS &&
  z + R > DESK.box.minZ + EPS &&
  z - R < DESK.box.maxZ - EPS;

// A start the Player can legally stand on: inside the Room by the body radius, clear of the Desk.
const startArb = fc
  .record({
    x: fc.double({ min: ROOM_BOUNDS.minX + R, max: ROOM_BOUNDS.maxX - R, noNaN: true }),
    z: fc.double({ min: ROOM_BOUNDS.minZ + R, max: ROOM_BOUNDS.maxZ - R, noNaN: true }),
  })
  .filter(({ x, z }) => !overlapsDesk(x, z));

const frameArb = fc.record({
  keys: fc.subarray([...KEYS]),
  yawDeg: fc.double({ min: 0, max: 360, noNaN: true }),
  deltaSec: fc.double({ min: 0.001, max: 0.1, noNaN: true }),
});

describe('Property 1: movement bounds', () => {
  test.prop([startArb, fc.array(frameArb, { minLength: 1, maxLength: 150 })], { numRuns: 200 })(
    'never leaves the Room, never enters the Desk, never moves faster than WALK_SPEED',
    (start, frames) => {
      let pos = { ...start };
      for (const frame of frames) {
        const next = resolveMove(pos, walkDisplacement(frame.keys, frame.yawDeg, frame.deltaSec), COLLISION_SET);
        expect(next.x).toBeGreaterThanOrEqual(ROOM_BOUNDS.minX + R - EPS);
        expect(next.x).toBeLessThanOrEqual(ROOM_BOUNDS.maxX - R + EPS);
        expect(next.z).toBeGreaterThanOrEqual(ROOM_BOUNDS.minZ + R - EPS);
        expect(next.z).toBeLessThanOrEqual(ROOM_BOUNDS.maxZ - R + EPS);
        expect(overlapsDesk(next.x, next.z), `inside the Desk at (${next.x}, ${next.z})`).toBe(false);
        expect(Math.hypot(next.x - pos.x, next.z - pos.z)).toBeLessThanOrEqual(WALK_SPEED * frame.deltaSec + 1e-9);
        pos = next;
      }
    },
  );

  test.prop([startArb, fc.double({ min: 0, max: 360, noNaN: true })], { numRuns: 100 })(
    'a long straight walk in any direction ends inside the Room and outside the Desk',
    (start, yawDeg) => {
      let pos = { ...start };
      for (let i = 0; i < 600; i++) {
        pos = resolveMove(pos, walkDisplacement(['KeyW'], yawDeg, 1 / 60), COLLISION_SET);
      }
      expect(pos.x).toBeGreaterThanOrEqual(ROOM_BOUNDS.minX + R - EPS);
      expect(pos.x).toBeLessThanOrEqual(ROOM_BOUNDS.maxX - R + EPS);
      expect(pos.z).toBeGreaterThanOrEqual(ROOM_BOUNDS.minZ + R - EPS);
      expect(pos.z).toBeLessThanOrEqual(ROOM_BOUNDS.maxZ - R + EPS);
      expect(overlapsDesk(pos.x, pos.z)).toBe(false);
    },
  );
});
