import { describe, expect, test } from 'vitest';
import {
  CABINET_BOX,
  DESK,
  DOOR,
  OBJ_ANCHORS,
  OCCLUDERS,
  ROOM_BOUNDS,
  ROOM_HEIGHT,
  SHELF_PARTS,
  WINDOW,
  type Box3,
  type Point3,
} from './layout';
import {
  AMBIENT_CYCLE_S,
  FLICKER_EVENT,
  LIGHT_FADE_S,
  LIGHTNING_EVENT,
  PRESENT_BLOCKS,
  REDUCED_SWELL_S,
  ROOM_BLOCKS,
  SHELL_THICKNESS,
  ambientLevels,
  lightLevelStep,
  type Block,
} from './roomBlocks';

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

const inside = (p: Point3, b: Block) => {
  const e = extent(b);
  return p.x >= e.minX && p.x <= e.maxX && p.y >= e.minY && p.y <= e.maxY && p.z >= e.minZ && p.z <= e.maxZ;
};
const boxOf = (b: Block): Box3 => extent(b);

describe('the Present state objects (task 9.1)', () => {
  test('the shared Room adds the cabinet, the side shelf, the window and the wall photo frame', () => {
    const ids = ROOM_BLOCKS.map((b) => b.id);
    for (const id of ['cabinet', 'wastebasket', 'photo-frame', 'window-pane', 'window-frame-top', 'wall-photo-frame', ...SHELF_PARTS.map((p) => p.id)]) {
      expect(ids, id).toContain(id);
    }
  });

  test('the cabinet and the side shelf render exactly the boxes the Occluder_Set holds', () => {
    const same = (a: Box3, b: Box3) =>
      (['minX', 'maxX', 'minY', 'maxY', 'minZ', 'maxZ'] as const).every((k) => Math.abs(a[k] - b[k]) < EPS);
    const occluded = (box: Box3) => OCCLUDERS.some((o) => same(o, box));
    expect(same(boxOf(byId(ROOM_BLOCKS, 'cabinet')), CABINET_BOX)).toBe(true);
    expect(occluded(CABINET_BOX)).toBe(true);
    for (const part of SHELF_PARTS) {
      expect(same(boxOf(byId(ROOM_BLOCKS, part.id)), part.box), part.id).toBe(true);
      expect(occluded(part.box), part.id).toBe(true);
    }
  });

  test('each of OBJ_02 to OBJ_06 has its object at its anchor', () => {
    expect(inside(OBJ_ANCHORS.OBJ_02, byId(ROOM_BLOCKS, 'wastebasket'))).toBe(true);
    expect(inside(OBJ_ANCHORS.OBJ_03, byId(ROOM_BLOCKS, 'photo-frame'))).toBe(true);
    expect(inside(OBJ_ANCHORS.OBJ_06, byId(ROOM_BLOCKS, 'wall-photo-frame'))).toBe(true);
    // OBJ_04 and OBJ_05 sit just above the laptop base and the phone.
    const laptop = extent(byId(PRESENT_BLOCKS, 'laptop-base'));
    expect(OBJ_ANCHORS.OBJ_04.x).toBeGreaterThan(laptop.minX);
    expect(OBJ_ANCHORS.OBJ_04.x).toBeLessThan(laptop.maxX);
    expect(OBJ_ANCHORS.OBJ_04.y - laptop.maxY).toBeLessThan(0.1);
    const phone = byId(PRESENT_BLOCKS, 'phone-body');
    expect(Math.hypot(OBJ_ANCHORS.OBJ_05.x - phone.position[0], OBJ_ANCHORS.OBJ_05.z - phone.position[2])).toBeLessThan(0.05);
    expect(OBJ_ANCHORS.OBJ_05.y - extent(phone).maxY).toBeLessThan(0.1);
  });

  test('the laptop stands in the Laptop_Zone on the Desk top, its screen glowing red with red text lines', () => {
    const zone = DESK.laptopZone;
    const base = byId(PRESENT_BLOCKS, 'laptop-base');
    const e = extent(base);
    expect(e.minX).toBeGreaterThan(zone.minX);
    expect(e.maxX).toBeLessThan(zone.maxX);
    expect(e.minY).toBeCloseTo(DESK.box.maxY, 9);
    const screen = byId(PRESENT_BLOCKS, 'laptop-screen');
    expect(screen.emissive).toBeDefined();
    const lines = PRESENT_BLOCKS.filter((b) => b.id.startsWith('laptop-line-'));
    expect(lines.length).toBeGreaterThanOrEqual(4);
    for (const line of lines) {
      expect(line.emissive, line.id).toBe('#ff4d57');
      // Each line lies on the screen face, within its width and height.
      expect(Math.abs(line.position[0] - screen.position[0]) + line.size[0] / 2, line.id).toBeLessThanOrEqual(screen.size[0] / 2);
    }
  });

  test('the phone lies face down on the side shelf top with a lit plate that shows around its edges', () => {
    const top = SHELF_PARTS[0]!.box;
    const body = byId(PRESENT_BLOCKS, 'phone-body');
    const glow = byId(PRESENT_BLOCKS, 'phone-glow');
    expect(extent(glow).minY).toBeGreaterThanOrEqual(top.maxY - EPS);
    expect(extent(body).minY).toBeGreaterThanOrEqual(top.maxY - EPS);
    expect(body.emissive).toBeUndefined();
    expect(glow.emissive).toBeDefined();
    expect(glow.size[0]).toBeGreaterThan(body.size[0]);
    expect(glow.size[2]).toBeGreaterThan(body.size[2]);
    expect(body.position[0]).toBeGreaterThan(top.minX);
    expect(body.position[0]).toBeLessThan(top.maxX);
  });

  test('the window is on the north wall, behind and above the Desk end, over the wall face', () => {
    const pane = extent(byId(ROOM_BLOCKS, 'window-pane'));
    expect(pane.minZ).toBeCloseTo(ROOM_BOUNDS.minZ, 9);
    expect((pane.minX + pane.maxX) / 2).toBeCloseTo(WINDOW.x, 9);
    expect(pane.maxX - pane.minX).toBeCloseTo(WINDOW.width, 9);
    expect(pane.maxY - pane.minY).toBeCloseTo(WINDOW.height, 9);
  });
});

describe('ambient lightning and light flicker (R23.6, R23.13)', () => {
  const STEP = 0.001;
  const horizon = 3 * AMBIENT_CYCLE_S;
  const sample = (reduce: boolean) =>
    Array.from({ length: Math.round(horizon / STEP) }, (_, i) => ({ t: i * STEP, ...ambientLevels(i * STEP, reduce) }));

  test('the full effect has at most three flashes in any one second', () => {
    const samples = sample(false);
    const rises: number[] = [];
    let previous = false;
    for (const s of samples) {
      const active = s.lightning > 0.5 || s.tube < 0.75;
      if (active && !previous) rises.push(s.t);
      previous = active;
    }
    expect(rises.length).toBeGreaterThanOrEqual(3 * 4); // each cycle: two dips and two flashes
    for (const start of rises) {
      expect(rises.filter((t) => t >= start && t < start + 1).length).toBeLessThanOrEqual(3);
    }
  });

  test('the cycle repeats and a negative time wraps', () => {
    for (const reduce of [false, true]) {
      const base = ambientLevels(6.05, reduce);
      for (const other of [ambientLevels(6.05 + AMBIENT_CYCLE_S, reduce), ambientLevels(-3.95, reduce)]) {
        expect(other.lightning).toBeCloseTo(base.lightning, 9);
        expect(other.tube).toBeCloseTo(base.tube, 9);
      }
    }
  });

  test('with Reduce effects on each event is one gradual change that starts at the same moment', () => {
    const full = sample(false);
    const reduced = sample(true);
    for (const [event, level] of [
      [LIGHTNING_EVENT, (s: { lightning: number }) => s.lightning],
      [FLICKER_EVENT, (s: { tube: number }) => 1 - s.tube],
    ] as const) {
      const window = (list: typeof full) => list.filter((s) => s.t >= event.startS - 0.01 && s.t < event.startS + 2);
      const firstFull = window(full).find((s) => level(s) > 0)!;
      const firstReduced = window(reduced).find((s) => level(s) > 0)!;
      expect(Math.abs(firstReduced.t - firstFull.t)).toBeLessThanOrEqual(0.01);
      const swell = window(reduced);
      const peak = Math.max(...swell.map(level));
      const peakAt = swell.find((s) => level(s) === peak)!.t;
      expect(peakAt - event.startS).toBeGreaterThanOrEqual(0.5);
      const end = swell.filter((s) => level(s) > 0).at(-1)!.t;
      expect(end - peakAt).toBeGreaterThanOrEqual(0.5);
      expect(REDUCED_SWELL_S).toBeGreaterThanOrEqual(1);
      // No jump: the level moves by less than a quarter of its peak in 50 ms.
      for (let i = 50; i < swell.length; i++) {
        expect(Math.abs(level(swell[i]!) - level(swell[i - 50]!))).toBeLessThanOrEqual(peak / 4);
      }
    }
  });

  test('levels stay in range in both modes', () => {
    for (const reduce of [false, true]) {
      for (const s of sample(reduce)) {
        expect(s.lightning).toBeGreaterThanOrEqual(0);
        expect(s.lightning).toBeLessThanOrEqual(1);
        expect(s.tube).toBeGreaterThan(0);
        expect(s.tube).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('lighting dark fade', () => {
  test('without Reduce effects the lights go out in that frame', () => {
    expect(lightLevelStep(1, false, 0.016, false, false)).toBe(0);
  });

  test('with Reduce effects the lights fade over 600 ms and the fade holds while paused', () => {
    expect(LIGHT_FADE_S).toBeGreaterThanOrEqual(0.5);
    let level = 1;
    let elapsed = 0;
    while (level > 0) {
      level = lightLevelStep(level, false, 0.05, true, false);
      elapsed += 0.05;
      expect(elapsed).toBeLessThan(2);
    }
    expect(elapsed).toBeCloseTo(0.6, 1);
    expect(lightLevelStep(0.5, false, 0.3, true, true)).toBe(0.5);
  });

  test("'present' is full at once, even from a partial fade", () => {
    expect(lightLevelStep(0.2, true, 0.016, true, false)).toBe(1);
    expect(lightLevelStep(0, true, 0.016, false, false)).toBe(1);
  });
});
