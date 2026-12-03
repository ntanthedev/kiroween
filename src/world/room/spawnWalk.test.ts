import { describe, expect, test } from 'vitest';
import { pickTarget, type PointId } from '../../interaction/targetGeometry';
import { resolveMove } from '../collision';
import { walkDisplacement } from '../movement';
import {
  ASPECT_16_9,
  COLLISION_SET,
  DESK,
  DESK_ANCHOR,
  FOV_VERTICAL_DEG,
  INTERACTION_RADIUS,
  INTERACTION_RANGE,
  OBJ_ANCHORS,
  OCCLUDERS,
  POINT_IDS,
  SPAWN_POINT,
  WALK_SPEED,
} from './layout';
import { forwardVector } from '../../interaction/targetGeometry';

// R10.6 / R27.2: from the Spawn_Point, holding only W with no look change, the
// Player stops at the Desk with the centre ray on OBJ_01, at any frame rate.
type Frame = { x: number; z: number; target: PointId | null };

function walkForward(frameSec: number): Frame[] {
  const frames: Frame[] = [];
  let pos = { x: SPAWN_POINT.x, z: SPAWN_POINT.z };
  for (let i = 0; i < 100_000; i++) {
    const next = resolveMove(pos, walkDisplacement(['KeyW'], SPAWN_POINT.yawDeg, frameSec), COLLISION_SET);
    const target = pickTarget(
      { ...SPAWN_POINT, x: next.x, z: next.z },
      OBJ_ANCHORS,
      POINT_IDS,
      OCCLUDERS,
      INTERACTION_RANGE,
      INTERACTION_RADIUS,
    );
    frames.push({ x: next.x, z: next.z, target });
    if (next.x === pos.x && next.z === pos.z) return frames;
    pos = next;
  }
  throw new Error('the walk never stopped');
}

describe('the R10.6 spawn walk', () => {
  test.each([
    ['1/60 s', 1 / 60],
    ['1/30 s', 1 / 30],
    ['1/144 s', 1 / 144],
  ])('holding W at %s frames stops at the Desk, z = -0.25', (_name, frameSec) => {
    const frames = walkForward(frameSec);
    const last = frames[frames.length - 1]!;
    expect(last.x).toBeCloseTo(-1.1, 6);
    expect(last.z).toBeCloseTo(-0.25, 6);
    expect(last.target).toBe('OBJ_01');
  });

  test('the stop point does not depend on the frame rate', () => {
    const stops = [1 / 144, 1 / 60, 1 / 30, 1 / 10].map((dt) => walkForward(dt).at(-1)!);
    for (const stop of stops) expect(stop.z).toBeCloseTo(-0.25, 6);
  });

  test('on the way the Target is only null, OBJ_02 (under the desk) or OBJ_01', () => {
    for (const dt of [1 / 60, 1 / 30]) {
      for (const frame of walkForward(dt)) {
        expect([null, 'OBJ_02', 'OBJ_01']).toContain(frame.target);
      }
    }
  });

  test('OBJ_02 is the Target while the ray passes under the desk (z from 0.93 down to 0.50)', () => {
    const frames = walkForward(1 / 60).filter((f) => f.target === 'OBJ_02');
    expect(frames.length).toBeGreaterThan(0);
    for (const f of frames) {
      expect(f.z).toBeLessThanOrEqual(0.93 + 0.02);
      expect(f.z).toBeGreaterThanOrEqual(0.5 - 0.02);
    }
  });

  test('walking speed along the walk is WALK_SPEED', () => {
    const first = walkForward(1 / 60)[0]!;
    expect(SPAWN_POINT.z - first.z).toBeCloseTo(WALK_SPEED / 60, 9);
  });

  test('at the spawn pose the Desk and OBJ_01 lie inside the 60 degree by 16:9 view', () => {
    const f = forwardVector(SPAWN_POINT.yawDeg, SPAWN_POINT.pitchDeg);
    // Camera basis: right = f x up normalized, up = right x f.
    const rightLen = Math.hypot(f.z, f.x);
    const right = { x: f.z / rightLen, y: 0, z: -f.x / rightLen };
    const up = {
      x: right.y * f.z - right.z * f.y,
      y: right.z * f.x - right.x * f.z,
      z: right.x * f.y - right.y * f.x,
    };
    const tanV = Math.tan((FOV_VERTICAL_DEG / 2) * (Math.PI / 180));
    const tanH = tanV * ASPECT_16_9;
    const inView = (p: { x: number; y: number; z: number }) => {
      const d = { x: p.x - SPAWN_POINT.x, y: p.y - SPAWN_POINT.y, z: p.z - SPAWN_POINT.z };
      const depth = d.x * f.x + d.y * f.y + d.z * f.z;
      const side = d.x * right.x + d.y * right.y + d.z * right.z;
      const vert = d.x * up.x + d.y * up.y + d.z * up.z;
      return depth > 0 && Math.abs(side / depth) <= tanH && Math.abs(vert / depth) <= tanV;
    };
    expect(inView(OBJ_ANCHORS.OBJ_01)).toBe(true);
    expect(inView(DESK_ANCHOR)).toBe(true);
    expect(inView({ x: DESK.box.minX, y: DESK.box.maxY, z: DESK.box.maxZ })).toBe(true);
    expect(inView({ x: DESK.box.maxX, y: DESK.box.maxY, z: DESK.box.maxZ })).toBe(true);
  });
});
