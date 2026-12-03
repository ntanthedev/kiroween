import { describe, expect, test } from 'vitest';
import { DESK, DOOR, ROOM_BOUNDS, ROOM_HEIGHT } from './layout';
import { PRESENT_BLOCKS, ROOM_BLOCKS, SHELL_THICKNESS, type Block } from './roomBlocks';

const EPS = 1e-9;
const extent = (b: Block) => ({
  minX: b.position[0] - b.size[0] / 2,
  maxX: b.position[0] + b.size[0] / 2,
  minY: b.position[1] - b.size[1] / 2,
  maxY: b.position[1] + b.size[1] / 2,
  minZ: b.position[2] - b.size[2] / 2,
  maxZ: b.position[2] + b.size[2] / 2,
});
const byId = (blocks: readonly Block[], id: string) => {
  const found = blocks.find((b) => b.id === id);
  if (!found) throw new Error(`no block ${id}`);
  return found;
};

describe('roomBlocks', () => {
  test('block ids are unique and every size is positive', () => {
    const ids = [...ROOM_BLOCKS, ...PRESENT_BLOCKS].map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const b of [...ROOM_BLOCKS, ...PRESENT_BLOCKS]) {
      for (const s of b.size) expect(s, b.id).toBeGreaterThan(0);
    }
  });

  test('every block lies inside the Room shell (the bounds plus the wall thickness)', () => {
    for (const b of ROOM_BLOCKS) {
      const e = extent(b);
      expect(e.minX, b.id).toBeGreaterThanOrEqual(ROOM_BOUNDS.minX - SHELL_THICKNESS - EPS);
      expect(e.maxX, b.id).toBeLessThanOrEqual(ROOM_BOUNDS.maxX + SHELL_THICKNESS + EPS);
      expect(e.minZ, b.id).toBeGreaterThanOrEqual(ROOM_BOUNDS.minZ - SHELL_THICKNESS - EPS);
      expect(e.maxZ, b.id).toBeLessThanOrEqual(ROOM_BOUNDS.maxZ + SHELL_THICKNESS + EPS);
      expect(e.minY, b.id).toBeGreaterThanOrEqual(-SHELL_THICKNESS - EPS);
      expect(e.maxY, b.id).toBeLessThanOrEqual(ROOM_HEIGHT + SHELL_THICKNESS + EPS);
    }
  });

  test('the inner faces of the walls sit exactly on the Room bounds', () => {
    expect(extent(byId(ROOM_BLOCKS, 'wall-west')).maxX).toBeCloseTo(ROOM_BOUNDS.minX, 9);
    expect(extent(byId(ROOM_BLOCKS, 'wall-east')).minX).toBeCloseTo(ROOM_BOUNDS.maxX, 9);
    expect(extent(byId(ROOM_BLOCKS, 'wall-north')).maxZ).toBeCloseTo(ROOM_BOUNDS.minZ, 9);
    expect(extent(byId(ROOM_BLOCKS, 'wall-south')).minZ).toBeCloseTo(ROOM_BOUNDS.maxZ, 9);
    expect(extent(byId(ROOM_BLOCKS, 'floor')).maxY).toBeCloseTo(0, 9);
    expect(extent(byId(ROOM_BLOCKS, 'ceiling')).minY).toBeCloseTo(ROOM_HEIGHT, 9);
  });

  test('the door is on the +Z wall, centered on DOOR.x with DOOR.width', () => {
    const e = extent(byId(ROOM_BLOCKS, 'door'));
    expect(e.maxZ).toBeCloseTo(ROOM_BOUNDS.maxZ, 9);
    expect((e.minX + e.maxX) / 2).toBeCloseTo(DOOR.x, 9);
    expect(e.maxX - e.minX).toBeCloseTo(DOOR.width, 9);
    expect(e.minY).toBe(0);
  });

  test('the four desk legs stand inside the Desk footprint, under the top slab', () => {
    const top = extent(byId(ROOM_BLOCKS, 'desk-top'));
    expect(top.maxY).toBeCloseTo(DESK.box.maxY, 9);
    expect(top.minX).toBeCloseTo(DESK.box.minX, 9);
    expect(top.maxX).toBeCloseTo(DESK.box.maxX, 9);
    const legs = ROOM_BLOCKS.filter((b) => b.id.startsWith('desk-leg-'));
    expect(legs).toHaveLength(4);
    for (const leg of legs) {
      const e = extent(leg);
      expect(e.minX, leg.id).toBeGreaterThanOrEqual(DESK.box.minX - EPS);
      expect(e.maxX, leg.id).toBeLessThanOrEqual(DESK.box.maxX + EPS);
      expect(e.minZ, leg.id).toBeGreaterThanOrEqual(DESK.box.minZ - EPS);
      expect(e.maxZ, leg.id).toBeLessThanOrEqual(DESK.box.maxZ + EPS);
      expect(e.minY, leg.id).toBe(0);
      expect(e.maxY, leg.id).toBeLessThanOrEqual(top.minY + EPS);
    }
  });

  test('the torn passbook and the notebook rest on the Desk inside the Notebook_Zone', () => {
    const zone = DESK.notebookZone;
    for (const id of ['passbook-left', 'passbook-right', 'notebook']) {
      const b = byId(PRESENT_BLOCKS, id);
      expect(b.position[0], id).toBeGreaterThan(zone.minX);
      expect(b.position[0], id).toBeLessThan(zone.maxX);
      expect(b.position[2], id).toBeGreaterThan(zone.minZ);
      expect(b.position[2], id).toBeLessThan(zone.maxZ);
      expect(extent(b).minY, id).toBeGreaterThanOrEqual(DESK.box.maxY - EPS);
    }
  });

  test('the toppled chair is not on the Desk', () => {
    for (const id of ['chair-seat', 'chair-back']) {
      const b = byId(PRESENT_BLOCKS, id);
      const e = extent(b);
      const onDesk =
        b.position[0] > DESK.box.minX &&
        b.position[0] < DESK.box.maxX &&
        b.position[2] > DESK.box.minZ &&
        b.position[2] < DESK.box.maxZ;
      expect(onDesk, id).toBe(false);
      expect(e.minY, id).toBeGreaterThanOrEqual(-EPS);
    }
  });
});
