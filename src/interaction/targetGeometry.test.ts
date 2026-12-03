import { describe, expect, test } from 'vitest';
import {
  distanceTo,
  forwardVector,
  hasLineOfSight,
  pickTarget,
  type Box3,
  type CameraPose,
  type Point3,
  type PointId,
} from './targetGeometry';

const at = (x: number, y: number, z: number): Point3 => ({ x, y, z });
const pose = (x: number, y: number, z: number, yawDeg: number, pitchDeg: number): CameraPose => ({
  x,
  y,
  z,
  yawDeg,
  pitchDeg,
});
const anchors = (entries: Partial<Record<PointId, Point3>>) =>
  entries as Readonly<Record<PointId, Point3>>;

const RANGE = 2;
const RADIUS = 0.4;

describe('forwardVector', () => {
  test('yaw 0 faces +Z, 180 faces -Z, 90 faces +X; pitch is positive up', () => {
    const near = (a: Point3, b: Point3) => {
      expect(a.x).toBeCloseTo(b.x, 9);
      expect(a.y).toBeCloseTo(b.y, 9);
      expect(a.z).toBeCloseTo(b.z, 9);
    };
    near(forwardVector(0, 0), at(0, 0, 1));
    near(forwardVector(180, 0), at(0, 0, -1));
    near(forwardVector(90, 0), at(1, 0, 0));
    near(forwardVector(0, 90), at(0, 1, 0));
    near(forwardVector(180, -38), at(0, -Math.sin((38 * Math.PI) / 180), -Math.cos((38 * Math.PI) / 180)));
  });
});

describe('distanceTo', () => {
  test('is measured to the nearest point of the hit sphere and never negative', () => {
    expect(distanceTo(at(0, 0, 0), at(0, 0, 3), 0.4)).toBeCloseTo(2.6, 9);
    expect(distanceTo(at(0, 0, 0), at(0, 0, 0.3), 0.4)).toBe(0);
  });

  test('a point just beyond range is out of range, a sphere that reaches it is in', () => {
    // 2.3 m to the centre: 1.9 m to the sphere, within the 2.0 m range.
    const p = pose(0, 0, 0, 0, 0);
    expect(pickTarget(p, anchors({ OBJ_01: at(0, 0, 2.3) }), ['OBJ_01'], [], RANGE, RADIUS)).toBe('OBJ_01');
    expect(pickTarget(p, anchors({ OBJ_01: at(0, 0, 2.5) }), ['OBJ_01'], [], RANGE, RADIUS)).toBeNull();
  });
});

describe('hasLineOfSight', () => {
  const wall: Box3 = { minX: -1, maxX: 1, minY: -1, maxY: 1, minZ: 1, maxZ: 1.2 };

  test('an occluder between the two points blocks', () => {
    expect(hasLineOfSight(at(0, 0, 0), at(0, 0, 3), [wall])).toBe(false);
  });

  test('an occluder beside the segment, behind it or past its end does not block', () => {
    expect(hasLineOfSight(at(2, 0, 0), at(2, 0, 3), [wall])).toBe(true);
    expect(hasLineOfSight(at(0, 0, 2), at(0, 0, 3), [wall])).toBe(true);
    expect(hasLineOfSight(at(0, 0, 0), at(0, 0, 0.9), [wall])).toBe(true);
  });

  test('a point resting on a box face is visible from above', () => {
    const slab: Box3 = { minX: -1, maxX: 1, minY: 0.7, maxY: 0.74, minZ: -1, maxZ: 1 };
    expect(hasLineOfSight(at(0, 1.6, 2), at(0, 0.74, 0), [slab])).toBe(true);
    expect(hasLineOfSight(at(0, 1.6, 2), at(0, 0.5, 0), [slab])).toBe(false);
  });
});

describe('pickTarget', () => {
  const eye = pose(0, 1.6, 0, 0, 0);

  test('the nearest of two qualifying points wins', () => {
    const a = anchors({ OBJ_01: at(0, 1.6, 1.8), OBJ_02: at(0, 1.6, 1.2) });
    expect(pickTarget(eye, a, ['OBJ_01', 'OBJ_02'], [], RANGE, RADIUS)).toBe('OBJ_02');
    expect(pickTarget(eye, a, ['OBJ_02', 'OBJ_01'], [], RANGE, RADIUS)).toBe('OBJ_02');
  });

  test('an occluder in front blocks every point behind it', () => {
    const wall: Box3 = { minX: -1, maxX: 1, minY: 0, maxY: 3, minZ: 0.5, maxZ: 0.6 };
    const a = anchors({ OBJ_01: at(0, 1.6, 1.8), OBJ_02: at(0, 1.6, 0.9) });
    expect(pickTarget(eye, a, ['OBJ_01', 'OBJ_02'], [wall], RANGE, RADIUS)).toBeNull();
  });

  test('only placed points are considered', () => {
    const a = anchors({ OBJ_01: at(0, 1.6, 1.2), OBJ_02: at(0, 1.6, 1.8) });
    expect(pickTarget(eye, a, ['OBJ_02'], [], RANGE, RADIUS)).toBe('OBJ_02');
    expect(pickTarget(eye, a, [], [], RANGE, RADIUS)).toBeNull();
  });

  test('a point behind the camera is never the Target', () => {
    expect(pickTarget(eye, anchors({ OBJ_01: at(0, 1.6, -1) }), ['OBJ_01'], [], RANGE, RADIUS)).toBeNull();
  });

  test('a point off the ray by more than the radius is missed, by less is hit', () => {
    expect(pickTarget(eye, anchors({ OBJ_01: at(0.45, 1.6, 1.5) }), ['OBJ_01'], [], RANGE, RADIUS)).toBeNull();
    expect(pickTarget(eye, anchors({ OBJ_01: at(0.35, 1.6, 1.5) }), ['OBJ_01'], [], RANGE, RADIUS)).toBe('OBJ_01');
  });

  test('OBJ_06 can be a Target even though it is not an engine ObjId', () => {
    expect(pickTarget(eye, anchors({ OBJ_06: at(0, 1.6, 1.5) }), ['OBJ_06'], [], RANGE, RADIUS)).toBe('OBJ_06');
  });
});
