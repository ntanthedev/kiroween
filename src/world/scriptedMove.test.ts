import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { COLLISION_SET, DOOR, PLAYER_RADIUS, ROOM_BOUNDS, SPAWN_POINT } from './room/layout';
import { ENTRY_MOVE_MS, ENTRY_START, scriptedMove } from './scriptedMove';

const A = { x: 0, y: 1.6, z: 2.7, yawDeg: 180, pitchDeg: 0 };
const B = { x: -1.1, y: 1.6, z: 2.5, yawDeg: 180, pitchDeg: -38 };

describe('scriptedMove', () => {
  test('starts at from and ends exactly at to', () => {
    expect(scriptedMove(A, B, 1000, 0)).toEqual(A);
    expect(scriptedMove(A, B, 1000, 1000)).toEqual(B);
    expect(scriptedMove(A, B, 1000, 5000)).toEqual(B);
  });

  test('is before from and after to clamped, and a non-positive duration jumps to to', () => {
    expect(scriptedMove(A, B, 1000, -50)).toEqual(A);
    expect(scriptedMove(A, B, 0, 0)).toEqual(B);
    expect(scriptedMove(A, B, -10, 0)).toEqual(B);
  });

  test('is halfway at the middle of the move', () => {
    const mid = scriptedMove(A, B, 1000, 500);
    expect(mid.x).toBeCloseTo((A.x + B.x) / 2, 10);
    expect(mid.pitchDeg).toBeCloseTo((A.pitchDeg + B.pitchDeg) / 2, 10);
  });

  test('does not mutate its inputs and returns a new object at the end', () => {
    const to = { ...B };
    const result = scriptedMove(A, to, 1000, 2000);
    expect(result).not.toBe(to);
    expect(to).toEqual(B);
  });

  test('every coordinate stays between from and to and never moves backwards', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1, max: 5000, noNaN: true }),
        fc.array(fc.double({ min: -1000, max: 7000, noNaN: true }), { minLength: 2, maxLength: 12 }),
        (duration, times) => {
          const sorted = [...times].sort((a, b) => a - b);
          let previous = scriptedMove(A, B, duration, sorted[0] ?? 0);
          for (const elapsed of sorted) {
            const pose = scriptedMove(A, B, duration, elapsed);
            expect(pose.x).toBeLessThanOrEqual(A.x + 1e-9);
            expect(pose.x).toBeGreaterThanOrEqual(B.x - 1e-9);
            expect(pose.pitchDeg).toBeLessThanOrEqual(A.pitchDeg + 1e-9);
            expect(pose.pitchDeg).toBeGreaterThanOrEqual(B.pitchDeg - 1e-9);
            expect(pose.x).toBeLessThanOrEqual(previous.x + 1e-9);
            previous = pose;
          }
        },
      ),
    );
  });
});

describe('entry move (section 4)', () => {
  test('ends exactly at the Spawn_Point', () => {
    expect(scriptedMove(ENTRY_START, SPAWN_POINT, ENTRY_MOVE_MS, ENTRY_MOVE_MS)).toEqual(SPAWN_POINT);
  });

  test('starts just inside the door, inside the Room and clear of the Collision_Set', () => {
    expect(ENTRY_START.x).toBe(DOOR.x);
    expect(ENTRY_START.z).toBeLessThan(DOOR.z);
    expect(ENTRY_START.z + PLAYER_RADIUS).toBeLessThanOrEqual(ROOM_BOUNDS.maxZ);
    for (const box of COLLISION_SET.boxes) {
      const overlaps =
        ENTRY_START.x + PLAYER_RADIUS > box.minX &&
        ENTRY_START.x - PLAYER_RADIUS < box.maxX &&
        ENTRY_START.z + PLAYER_RADIUS > box.minZ &&
        ENTRY_START.z - PLAYER_RADIUS < box.maxZ;
      expect(overlaps).toBe(false);
    }
  });

  test('is a short move of one to three seconds', () => {
    expect(ENTRY_MOVE_MS).toBeGreaterThanOrEqual(1000);
    expect(ENTRY_MOVE_MS).toBeLessThanOrEqual(3000);
  });
});
