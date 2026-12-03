import { describe, expect, test } from 'vitest';
import { pickTarget, type Box3, type PointId } from '../../interaction/targetGeometry';
import { resolveMove } from '../collision';
import { walkDisplacement } from '../movement';
import {
  COLLISION_SET,
  DESK,
  INTERACTION_RADIUS,
  INTERACTION_RANGE,
  OBJ_ANCHORS,
  OCCLUDERS,
  POINT_IDS,
  ROOM_BOUNDS,
  SPAWN_POINT,
  WALK_SPEED,
} from './layout';

// The design's pose table ("Collision_Set vs Occluder_Set"). Every pose is
// reached by walking the legs from SPAWN_POINT through walkDisplacement and
// resolveMove, never by placing the Camera at the listed position.
type Leg = { yawDeg: number; meters?: number }; // no `meters`: hold W until the Desk stops the Player
type Row = {
  id: PointId;
  legs: Leg[];
  end: { x: number; z: number };
  aim: { yawDeg: number; pitchDeg: number };
};

const ROWS: Row[] = [
  { id: 'OBJ_01', legs: [{ yawDeg: 180 }], end: { x: -1.1, z: -0.25 }, aim: { yawDeg: 180, pitchDeg: -38 } },
  { id: 'OBJ_02', legs: [{ yawDeg: 180, meters: 2.2 }], end: { x: -1.1, z: 0.3 }, aim: { yawDeg: 180, pitchDeg: -55 } },
  {
    id: 'OBJ_03',
    legs: [{ yawDeg: 90, meters: 2.1 }, { yawDeg: 180, meters: 4.8 }],
    end: { x: 1.0, z: -2.3 },
    aim: { yawDeg: 90, pitchDeg: -34 },
  },
  {
    id: 'OBJ_04',
    legs: [{ yawDeg: 90, meters: 0.45 }, { yawDeg: 180, meters: 2.5 }],
    end: { x: -0.65, z: 0.0 },
    aim: { yawDeg: 180, pitchDeg: -33 },
  },
  {
    id: 'OBJ_05',
    legs: [{ yawDeg: 90, meters: 2.6 }, { yawDeg: 180, meters: 2.1 }],
    end: { x: 1.5, z: 0.4 },
    aim: { yawDeg: 90, pitchDeg: -40 },
  },
  { id: 'OBJ_06', legs: [{ yawDeg: 180 }], end: { x: -1.1, z: -0.25 }, aim: { yawDeg: 241.5, pitchDeg: -3.6 } },
];

const FRAME = 1 / 60;

/** Walk the legs from the Spawn_Point; a leg without `meters` ends at the Desk. */
function walk(legs: Leg[]): { x: number; z: number } {
  let pos = { x: SPAWN_POINT.x, z: SPAWN_POINT.z };
  for (const leg of legs) {
    if (leg.meters === undefined) {
      for (let i = 0; i < 10_000; i++) {
        const next = resolveMove(pos, walkDisplacement(['KeyW'], leg.yawDeg, FRAME), COLLISION_SET);
        const stopped = next.x === pos.x && next.z === pos.z;
        pos = next;
        if (stopped) break;
      }
    } else {
      let remaining = leg.meters;
      while (remaining > 1e-12) {
        const dt = Math.min(FRAME, remaining / WALK_SPEED);
        pos = resolveMove(pos, walkDisplacement(['KeyW'], leg.yawDeg, dt), COLLISION_SET);
        remaining -= dt * WALK_SPEED;
      }
    }
  }
  return pos;
}

const pick = (pos: { x: number; z: number }, aim: Row['aim'], occluders: readonly Box3[] = OCCLUDERS) =>
  pickTarget(
    { x: pos.x, y: SPAWN_POINT.y, z: pos.z, ...aim },
    OBJ_ANCHORS,
    POINT_IDS,
    occluders,
    INTERACTION_RANGE,
    INTERACTION_RADIUS,
  );

describe('Room layout and the six reachable poses', () => {
  test.each(ROWS)('$id: walking the legs ends at the table position and aims at that point', (row) => {
    const pos = walk(row.legs);
    expect(pos.x).toBeCloseTo(row.end.x, 6);
    expect(pos.z).toBeCloseTo(row.end.z, 6);
    expect(pick(pos, row.aim)).toBe(row.id);
  });

  test('every walked leg stays out of the Collision_Set (the walk never needs a shortcut)', () => {
    for (const row of ROWS) {
      const { x, z } = walk(row.legs);
      expect(x).toBeGreaterThanOrEqual(ROOM_BOUNDS.minX + 0.3 - 1e-9);
      expect(x).toBeLessThanOrEqual(ROOM_BOUNDS.maxX - 0.3 + 1e-9);
      expect(z).toBeGreaterThanOrEqual(ROOM_BOUNDS.minZ + 0.3 - 1e-9);
      expect(z).toBeLessThanOrEqual(ROOM_BOUNDS.maxZ - 0.3 + 1e-9);
    }
  });

  test('at the OBJ_05 pose a level look returns null', () => {
    const row = ROWS.find((r) => r.id === 'OBJ_05')!;
    expect(pick(walk(row.legs), { yawDeg: 90, pitchDeg: 0 })).toBeNull();
  });

  test('at the OBJ_03 pose a pitch above -12 degrees misses', () => {
    const row = ROWS.find((r) => r.id === 'OBJ_03')!;
    expect(pick(walk(row.legs), { yawDeg: 90, pitchDeg: -8 })).toBeNull();
  });

  test('adding the full Desk box to the occluders makes the OBJ_02 pose return null', () => {
    const row = ROWS.find((r) => r.id === 'OBJ_02')!;
    expect(pick(walk(row.legs), row.aim, [...OCCLUDERS, DESK.box])).toBeNull();
  });

  test('no anchor lies inside an OCCLUDERS box', () => {
    for (const id of POINT_IDS) {
      const a = OBJ_ANCHORS[id];
      for (const box of OCCLUDERS) {
        const inside =
          a.x > box.minX && a.x < box.maxX && a.y > box.minY && a.y < box.maxY && a.z > box.minZ && a.z < box.maxZ;
        expect(inside, `${id} inside an occluder`).toBe(false);
      }
    }
  });

  test('WALK_SPEED lies in [1.5, 2.5] and the Room is 5 m by 6 m', () => {
    expect(WALK_SPEED).toBeGreaterThanOrEqual(1.5);
    expect(WALK_SPEED).toBeLessThanOrEqual(2.5);
    expect(ROOM_BOUNDS.maxX - ROOM_BOUNDS.minX).toBe(5);
    expect(ROOM_BOUNDS.maxZ - ROOM_BOUNDS.minZ).toBe(6);
  });

  test('the desk zones tile the Desk box in X', () => {
    expect(DESK.notebookZone.minX).toBe(DESK.box.minX);
    expect(DESK.notebookZone.maxX).toBe(DESK.laptopZone.minX);
    expect(DESK.laptopZone.maxX).toBe(DESK.box.maxX);
  });
});
