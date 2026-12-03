import { describe, expect, test } from 'vitest';
import { forwardVector, pickTarget, type Box3, type Point3, type PointId } from '../../interaction/targetGeometry';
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
  PLACED_POINTS,
  PLAYER_RADIUS,
  POINT_IDS,
  ROOM_BOUNDS,
  SHELF_PARTS,
  SPAWN_POINT,
  WALK_SPEED,
} from './layout';
import { PRESENT_BLOCKS } from './roomBlocks';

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
    // The phone lies on the side shelf at the Desk's +X end (task 9.1 moved it from the +X wall).
    legs: [{ yawDeg: 90, meters: 1.6 }, { yawDeg: 180, meters: 2.8 }],
    end: { x: 0.5, z: -0.3 },
    aim: { yawDeg: 227, pitchDeg: -38.5 },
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
    expect(pick(walk(row.legs), { yawDeg: 227, pitchDeg: 0 })).toBeNull();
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

  test('the placed points are OBJ_01 to OBJ_05 (OBJ_06 joins in task 15.4)', () => {
    expect([...PLACED_POINTS]).toEqual(['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05']);
  });
  test('OBJ_05 lies at the Desk end, farther than the hit radius from the x = -1.1 walk line', () => {
    const phone = OBJ_ANCHORS.OBJ_05;
    expect(phone.x).toBeGreaterThan(DESK.box.maxX);
    expect(Math.abs(phone.x - SPAWN_POINT.x)).toBeGreaterThan(INTERACTION_RADIUS + 0.2);
    expect(Math.abs(phone.x - OBJ_ANCHORS.OBJ_04.x)).toBeGreaterThan(INTERACTION_RADIUS);
  });
  test('the side shelf stands against the Desk end, out of the Player body reach (it has no collider)', () => {
    const shelf = SHELF_PARTS.map((part) => part.box);
    expect(Math.min(...shelf.map((b) => b.minX))).toBeGreaterThanOrEqual(DESK.box.maxX);
    // The body centre stays at least PLAYER_RADIUS from the Desk box, so it never enters the shelf.
    expect(Math.max(...shelf.map((b) => b.maxX))).toBeLessThanOrEqual(DESK.box.maxX + PLAYER_RADIUS + 1e-9);
    expect(OBJ_ANCHORS.OBJ_05.x).toBeLessThan(Math.max(...shelf.map((b) => b.maxX)));
    for (const b of shelf) {
      expect(b.minZ).toBeGreaterThanOrEqual(DESK.box.minZ);
      expect(b.maxZ).toBeLessThanOrEqual(DESK.box.maxZ);
    }
  });
  test('R7.3: from the Spawn_Point the torn passbook, the red laptop screen and the phone are in view', () => {
    const f = forwardVector(SPAWN_POINT.yawDeg, SPAWN_POINT.pitchDeg);
    const rightLen = Math.hypot(f.z, f.x);
    const right = { x: f.z / rightLen, y: 0, z: -f.x / rightLen };
    const up = {
      x: right.y * f.z - right.z * f.y,
      y: right.z * f.x - right.x * f.z,
      z: right.x * f.y - right.y * f.x,
    };
    const tanV = Math.tan((FOV_VERTICAL_DEG / 2) * (Math.PI / 180));
    const tanH = tanV * ASPECT_16_9;
    const inView = (p: Point3) => {
      const d = { x: p.x - SPAWN_POINT.x, y: p.y - SPAWN_POINT.y, z: p.z - SPAWN_POINT.z };
      const depth = d.x * f.x + d.y * f.y + d.z * f.z;
      const side = d.x * right.x + d.y * right.y + d.z * right.z;
      const vert = d.x * up.x + d.y * up.y + d.z * up.z;
      // Keep 0.05 of the half-extent as a margin so a small FOV change cannot flip it silently.
      return depth > 0 && Math.abs(side / depth) <= tanH * 0.95 && Math.abs(vert / depth) <= tanV * 0.95;
    };
    for (const id of ['passbook-left', 'passbook-right', 'laptop-screen', 'phone-body']) {
      const block = PRESENT_BLOCKS.find((b) => b.id === id);
      expect(block, id).toBeDefined();
      const [x, y, z] = block!.position;
      expect(inView({ x, y, z }), id).toBe(true);
    }
    expect(inView(DESK_ANCHOR)).toBe(true);
  });
  test('the desk zones tile the Desk box in X', () => {
    expect(DESK.notebookZone.minX).toBe(DESK.box.minX);
    expect(DESK.notebookZone.maxX).toBe(DESK.laptopZone.minX);
    expect(DESK.laptopZone.maxX).toBe(DESK.box.maxX);
  });
});
