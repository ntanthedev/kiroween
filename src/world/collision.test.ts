import { describe, expect, test } from 'vitest';
import { resolveMove } from './collision';
import { COLLISION_SET, DESK, PLAYER_RADIUS, ROOM_BOUNDS } from './room/layout';

const R = PLAYER_RADIUS;

describe('resolveMove', () => {
  test('a free move is applied in full', () => {
    expect(resolveMove({ x: 0, z: 2 }, { x: 0.1, z: -0.2 }, COLLISION_SET)).toEqual({ x: 0.1, z: 1.8 });
  });

  test('a straight wall approach stops at contact, not short of it', () => {
    const pos = resolveMove({ x: 0, z: ROOM_BOUNDS.maxZ - R - 0.01 }, { x: 0, z: 0.5 }, COLLISION_SET);
    expect(pos.z).toBeCloseTo(ROOM_BOUNDS.maxZ - R, 9);
    expect(pos.x).toBe(0);
  });

  test('the Desk near face: a big step stops at contact (clamp to contact)', () => {
    const pos = resolveMove({ x: -1.1, z: 0.0 }, { x: 0, z: -1.0 }, COLLISION_SET);
    expect(pos.z).toBeCloseTo(DESK.box.maxZ + R, 9);
  });

  test('a body resting on the Desk face does not move into it and does not drift', () => {
    const rest = { x: -1.1, z: DESK.box.maxZ + R };
    for (let i = 0; i < 5; i++) {
      expect(resolveMove(rest, { x: 0, z: -0.03 }, COLLISION_SET)).toEqual(rest);
    }
  });

  test('a corner of the Desk: approaching its corner stops the Player on that axis', () => {
    // Moving diagonally into the Desk's front-left corner area: X is free, Z is blocked.
    const pos = resolveMove({ x: -1.9, z: -0.2 }, { x: 0.05, z: -0.2 }, COLLISION_SET);
    expect(pos.z).toBeCloseTo(DESK.box.maxZ + R, 9);
    expect(pos.x).toBeCloseTo(-1.85, 9);
  });

  test('sliding along one Desk face at an angle keeps the free component', () => {
    const start = { x: -1.1, z: DESK.box.maxZ + R };
    const pos = resolveMove(start, { x: 0.1, z: -0.1 }, COLLISION_SET);
    expect(pos.x).toBeCloseTo(-1.0, 9);
    expect(pos.z).toBeCloseTo(start.z, 9);
  });

  test('D-9: a move into a corner where both components are blocked stops the Player', () => {
    const corner = { x: ROOM_BOUNDS.minX + R, z: ROOM_BOUNDS.maxZ - R };
    expect(resolveMove(corner, { x: -0.1, z: 0.1 }, COLLISION_SET)).toEqual(corner);
  });

  test('the Room bounds hold on every side', () => {
    expect(resolveMove({ x: 0, z: 0 }, { x: 10, z: 0 }, COLLISION_SET).x).toBeCloseTo(ROOM_BOUNDS.maxX - R, 9);
    expect(resolveMove({ x: 0, z: 0 }, { x: -10, z: 0 }, COLLISION_SET).x).toBeCloseTo(ROOM_BOUNDS.minX + R, 9);
    expect(resolveMove({ x: 0, z: 0 }, { x: 0, z: 10 }, COLLISION_SET).z).toBeCloseTo(ROOM_BOUNDS.maxZ - R, 9);
    expect(resolveMove({ x: 0, z: 0 }, { x: 0, z: -10 }, COLLISION_SET).z).toBeCloseTo(ROOM_BOUNDS.minZ + R, 9);
  });

  test('the Desk blocks from behind and from the sides too', () => {
    expect(resolveMove({ x: -1.1, z: -2.0 }, { x: 0, z: 1.5 }, COLLISION_SET).z).toBeCloseTo(DESK.box.minZ - R, 9);
    expect(resolveMove({ x: 0.5, z: -0.95 }, { x: -1.5, z: 0 }, COLLISION_SET).x).toBeCloseTo(DESK.box.maxX + R, 9);
    expect(resolveMove({ x: -2.2, z: -0.95 }, { x: 1.5, z: 0 }, COLLISION_SET).x).toBeCloseTo(DESK.box.minX - R, 9);
  });
});
