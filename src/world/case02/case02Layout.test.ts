// Unit tests for canonical Case #02 3-Zone Study-Parlor geometry, colliders,
// 23 targeting occluders, spawn vista frustum NDC, and ACT3 seat framings (R5.1-R5.7).

import { describe, expect, test } from 'vitest';
import {
  CASE02_BAY_WINDOW,
  CASE02_COLLISION_SET,
  CASE02_DESK_ANCHOR,
  CASE02_DESK_ZONES,
  CASE02_DOOR,
  CASE02_ENTRY_START,
  CASE02_EYE_HEIGHT,
  CASE02_INTERACTION_RADIUS,
  CASE02_INTERACTION_RANGE,
  CASE02_NAMED_COLLIDERS,
  CASE02_OBJ_ANCHORS,
  CASE02_OCCLUDERS,
  CASE02_PLACED_POINTS,
  CASE02_PLAYER_RADIUS,
  CASE02_POINT_IDS,
  CASE02_ROOM_BOUNDS,
  CASE02_ROOM_HEIGHT,
  CASE02_SEAT_FRAMINGS,
  CASE02_SEATED_EYE_HEIGHT,
  CASE02_SPAWN_POINT,
  CASE02_WALK_SPEED,
  DESK_CHAIR_BOX,
  FIREPLACE_HEARTH_BOX,
  FOYER_HALL_TREE_BOX,
  GRANDFATHER_CLOCK_BOX,
  NW_CREDENZA_BOX,
  projectCase02Ndc,
  SE_END_TABLE_BOX,
  SE_WINGBACK_CHAIR_BOX,
  STUDY_DESK_BOX,
  WEST_BOOKCASE_NORTH_BOX,
  WEST_BOOKCASE_SOUTH_BOX,
  type Box3,
  type Point3,
  type Rect2,
} from './case02Layout';

const EPS = 1e-9;

function rectGap(a: Rect2, b: Rect2): number {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dz = Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ);
  return Math.hypot(dx, dz);
}

function rectsOverlap(a: Rect2, b: Rect2): boolean {
  return (
    a.minX < b.maxX - EPS &&
    a.maxX > b.minX + EPS &&
    a.minZ < b.maxZ - EPS &&
    a.maxZ > b.minZ + EPS
  );
}

function pointOnOrInsideBox3(p: Point3, box: Box3): boolean {
  return (
    p.x >= box.minX - EPS &&
    p.x <= box.maxX + EPS &&
    p.y >= box.minY - EPS &&
    p.y <= box.maxY + EPS &&
    p.z >= box.minZ - EPS &&
    p.z <= box.maxZ + EPS
  );
}

function bodyClear(x: number, z: number, radius = CASE02_PLAYER_RADIUS): boolean {
  if (
    x - radius < CASE02_ROOM_BOUNDS.minX - EPS ||
    x + radius > CASE02_ROOM_BOUNDS.maxX + EPS ||
    z - radius < CASE02_ROOM_BOUNDS.minZ - EPS ||
    z + radius > CASE02_ROOM_BOUNDS.maxZ + EPS
  ) {
    return false;
  }
  return !CASE02_COLLISION_SET.boxes.some(
    (b) =>
      x + radius > b.minX + EPS &&
      x - radius < b.maxX - EPS &&
      z + radius > b.minZ + EPS &&
      z - radius < b.maxZ - EPS,
  );
}

describe('case02Layout canonical 7.6 m x 8.4 m x 3.05 m study geometry', () => {
  test('defines exact room dimensions, physics constants, door, and storm bay window (R5.1, R5.2)', () => {
    expect(CASE02_ROOM_BOUNDS.maxX - CASE02_ROOM_BOUNDS.minX).toBeCloseTo(7.6, 9);
    expect(CASE02_ROOM_BOUNDS.maxZ - CASE02_ROOM_BOUNDS.minZ).toBeCloseTo(8.4, 9);
    expect(CASE02_ROOM_HEIGHT).toBe(3.05);
    expect(CASE02_EYE_HEIGHT).toBe(1.6);
    expect(CASE02_SEATED_EYE_HEIGHT).toBe(1.18);
    expect(CASE02_PLAYER_RADIUS).toBe(0.3);
    expect(CASE02_WALK_SPEED).toBe(2.0);
    expect(CASE02_INTERACTION_RANGE).toBe(2.0);
    expect(CASE02_INTERACTION_RADIUS).toBe(0.4);
    expect(CASE02_DOOR).toEqual({ x: -1.1, z: 4.2, width: 1.04, height: 2.18 });
    expect(CASE02_BAY_WINDOW).toEqual({
      x: 0.0,
      y: 1.55,
      z: -4.2,
      width: 2.7,
      height: 1.68,
      recessDepth: 0.42,
    });
  });

  test('contains 10 pairwise-disjoint furniture colliders strictly inside CASE02_ROOM_BOUNDS (R5.3)', () => {
    expect(CASE02_COLLISION_SET.bounds).toBe(CASE02_ROOM_BOUNDS);
    expect(CASE02_COLLISION_SET.boxes).toHaveLength(10);
    expect(CASE02_NAMED_COLLIDERS).toHaveLength(10);

    for (const { name, box } of CASE02_NAMED_COLLIDERS) {
      expect(box.minX, `${name}.minX`).toBeGreaterThanOrEqual(CASE02_ROOM_BOUNDS.minX);
      expect(box.maxX, `${name}.maxX`).toBeLessThanOrEqual(CASE02_ROOM_BOUNDS.maxX);
      expect(box.minZ, `${name}.minZ`).toBeGreaterThanOrEqual(CASE02_ROOM_BOUNDS.minZ);
      expect(box.maxZ, `${name}.maxZ`).toBeLessThanOrEqual(CASE02_ROOM_BOUNDS.maxZ);
      expect(box.maxX - box.minX, `${name} width`).toBeGreaterThan(0.2);
      expect(box.maxZ - box.minZ, `${name} depth`).toBeGreaterThan(0.2);
    }

    for (let i = 0; i < CASE02_NAMED_COLLIDERS.length; i++) {
      for (let j = i + 1; j < CASE02_NAMED_COLLIDERS.length; j++) {
        const a = CASE02_NAMED_COLLIDERS[i]!;
        const b = CASE02_NAMED_COLLIDERS[j]!;
        expect(rectsOverlap(a.box, b.box), `${a.name} overlaps ${b.name}`).toBe(false);
      }
    }
  });

  test('preserves >= 1.25 m inter-zone walkways and clears ENTRY_START & SPAWN_POINT (R5.2, R5.3)', () => {
    expect(bodyClear(CASE02_ENTRY_START.x, CASE02_ENTRY_START.z)).toBe(true);
    expect(bodyClear(CASE02_SPAWN_POINT.x, CASE02_SPAWN_POINT.z)).toBe(true);

    // Inter-zone clearances between Foyer, West Wall, North Study, East Hearth, and SE Parlor
    expect(rectGap(FOYER_HALL_TREE_BOX, SE_END_TABLE_BOX)).toBeGreaterThanOrEqual(1.25);
    expect(rectGap(GRANDFATHER_CLOCK_BOX, SE_END_TABLE_BOX)).toBeGreaterThanOrEqual(1.25);
    expect(rectGap(WEST_BOOKCASE_SOUTH_BOX, STUDY_DESK_BOX)).toBeGreaterThanOrEqual(1.25);
    expect(rectGap(WEST_BOOKCASE_NORTH_BOX, STUDY_DESK_BOX)).toBeGreaterThanOrEqual(1.25);
    expect(rectGap(NW_CREDENZA_BOX, STUDY_DESK_BOX)).toBeGreaterThanOrEqual(1.25);
    expect(rectGap(DESK_CHAIR_BOX, FIREPLACE_HEARTH_BOX)).toBeGreaterThanOrEqual(1.25);
    expect(rectGap(STUDY_DESK_BOX, SE_END_TABLE_BOX)).toBeGreaterThanOrEqual(1.25);
    expect(rectGap(FIREPLACE_HEARTH_BOX, SE_END_TABLE_BOX)).toBeGreaterThanOrEqual(1.25);
    expect(rectGap(FIREPLACE_HEARTH_BOX, SE_WINGBACK_CHAIR_BOX)).toBeGreaterThanOrEqual(1.25);
    // West wall corkboard gap between North & South bookcases
    expect(WEST_BOOKCASE_SOUTH_BOX.minZ - WEST_BOOKCASE_NORTH_BOX.maxZ).toBeGreaterThanOrEqual(1.25);
  });

  test('places OBJ_01-OBJ_06 at canonical anchors strictly outside all 23 CASE02_OCCLUDERS (R5.4, R5.6)', () => {
    expect(CASE02_OCCLUDERS).toHaveLength(23);
    expect(CASE02_PLACED_POINTS).toEqual(CASE02_POINT_IDS);

    // Desk zones partition STUDY_DESK_BOX cleanly around OBJ_01 and OBJ_04
    expect(CASE02_DESK_ZONES.plannerZone.minX).toBe(STUDY_DESK_BOX.minX);
    expect(CASE02_DESK_ZONES.plannerZone.maxX).toBe(CASE02_DESK_ZONES.computerZone.minX);
    expect(CASE02_DESK_ZONES.computerZone.maxX).toBe(STUDY_DESK_BOX.maxX);
    expect(CASE02_OBJ_ANCHORS.OBJ_01.x).toBeGreaterThan(CASE02_DESK_ZONES.plannerZone.minX);
    expect(CASE02_OBJ_ANCHORS.OBJ_01.x).toBeLessThan(CASE02_DESK_ZONES.plannerZone.maxX);
    expect(CASE02_OBJ_ANCHORS.OBJ_04.x).toBeGreaterThan(CASE02_DESK_ZONES.computerZone.minX);
    expect(CASE02_OBJ_ANCHORS.OBJ_04.x).toBeLessThan(CASE02_DESK_ZONES.computerZone.maxX);

    for (const id of CASE02_POINT_IDS) {
      const anchor = CASE02_OBJ_ANCHORS[id];
      for (let i = 0; i < CASE02_OCCLUDERS.length; i++) {
        const occ = CASE02_OCCLUDERS[i]!;
        expect(
          pointOnOrInsideBox3(anchor, occ),
          `${id} intersects occluder #${i}`,
        ).toBe(false);
      }
    }
  });

  test('frames OBJ_01, OBJ_04, OBJ_06, and CASE02_BAY_WINDOW inside [-1, 1]^2 at CASE02_SPAWN_POINT (R5.5)', () => {
    const targets: readonly [string, Point3][] = [
      ['OBJ_01', CASE02_OBJ_ANCHORS.OBJ_01],
      ['OBJ_04', CASE02_OBJ_ANCHORS.OBJ_04],
      ['OBJ_06', CASE02_OBJ_ANCHORS.OBJ_06],
      ['CASE02_BAY_WINDOW', { x: CASE02_BAY_WINDOW.x, y: CASE02_BAY_WINDOW.y, z: CASE02_BAY_WINDOW.z }],
    ];

    for (const [label, pt] of targets) {
      const ndc = projectCase02Ndc(CASE02_SPAWN_POINT, pt);
      expect(ndc.depth, `${label} depth`).toBeGreaterThan(0);
      expect(Math.abs(ndc.ndcX), `${label} |ndcX|`).toBeLessThan(1);
      expect(Math.abs(ndc.ndcY), `${label} |ndcY|`).toBeLessThan(1);
    }

    // OBJ_01 lies dead-center horizontally on the spawn walk line
    expect(projectCase02Ndc(CASE02_SPAWN_POINT, CASE02_OBJ_ANCHORS.OBJ_01).ndcX).toBeCloseTo(0, 9);
  });

  test('exports CASE02_DESK_ANCHOR and all 7 CASE02_SEAT_FRAMINGS with seated eye height, collider clearance, and frustum visibility (R5.7)', () => {
    expect(CASE02_DESK_ANCHOR).toEqual({ x: -0.58, y: 0.76, z: -2.05 });
    const framingEntries = Object.entries(CASE02_SEAT_FRAMINGS);
    expect(framingEntries).toHaveLength(7);

    const plannerFramedKeys = new Set([
      'beat1',
      'beat2',
      'decision',
      'outcomeBookmark',
      'notebookDebrief',
    ]);

    for (const [key, pose] of framingEntries) {
      expect(pose.y, `${key}.y`).toBe(CASE02_SEATED_EYE_HEIGHT);
      expect(bodyClear(pose.x, pose.z), `${key} collider clearance`).toBe(true);

      // Every seated framing keeps the 24" PC monitor (OBJ_04) inside [-1, 1]^2
      const pcNdc = projectCase02Ndc(pose, CASE02_OBJ_ANCHORS.OBJ_04);
      expect(pcNdc.depth, `${key} OBJ_04 depth`).toBeGreaterThan(0.7);
      expect(Math.abs(pcNdc.ndcX), `${key} OBJ_04 |ndcX|`).toBeLessThan(1);
      expect(Math.abs(pcNdc.ndcY), `${key} OBJ_04 |ndcY|`).toBeLessThan(1);

      if (plannerFramedKeys.has(key)) {
        const plannerNdc = projectCase02Ndc(pose, CASE02_OBJ_ANCHORS.OBJ_01);
        expect(plannerNdc.depth, `${key} OBJ_01 depth`).toBeGreaterThan(0.7);
        expect(Math.abs(plannerNdc.ndcX), `${key} OBJ_01 |ndcX|`).toBeLessThan(1);
        expect(Math.abs(plannerNdc.ndcY), `${key} OBJ_01 |ndcY|`).toBeLessThan(1);
      }
    }
  });
});
