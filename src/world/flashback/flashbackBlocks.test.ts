import { describe, expect, it } from 'vitest';
import { PRESENT_BLOCKS } from '../room/roomBlocks';
import { DESK, DESK_ANCHOR, ROOM_BOUNDS, ROOM_HEIGHT, SHELF } from '../room/layout';
import {
  CURTAIN,
  FLASHBACK_CHAIR,
  FLASHBACK_WINDOW,
  HEAVY_RAIN,
  LAPTOP_SCREENS,
  PHONE_AT,
  curtainAngle,
  flashbackBlocksFor,
  flashbackSceneFor,
  rainStreakSeed,
  type FlashbackBlock,
} from './flashbackBlocks';
import { roomLookFor, type RoomLook } from './roomLook';
import { SEAT_FRAMINGS } from './seatFraming';

const EPS = 1e-9;
const extent = (b: FlashbackBlock) => ({
  minX: b.position[0] - b.size[0] / 2,
  maxX: b.position[0] + b.size[0] / 2,
  minY: b.position[1] - b.size[1] / 2,
  maxY: b.position[1] + b.size[1] / 2,
  minZ: b.position[2] - b.size[2] / 2,
  maxZ: b.position[2] + b.size[2] / 2,
});
const byId = (blocks: readonly FlashbackBlock[], id: string): FlashbackBlock => {
  const found = blocks.find((b) => b.id === id);
  if (!found) throw new Error(`no block ${id}`);
  return found;
};

const FLASHBACK_LOOK: RoomLook = {
  variant: 'flashback',
  lights: 'warmDim',
  laptop: 'greenProfit',
  phone: 'onDeskIdle',
  rain: 'heavy',
  framing: 'beat1',
};
const blocks = flashbackBlocksFor(FLASHBACK_LOOK);

// Every Flashback look the real function can give, over ACT3 and ACT4.
const allFlashbackLooks = (): RoomLook[] => {
  const looks: RoomLook[] = [];
  for (const phase of ['ACT3', 'ACT4'] as const) {
    for (const beat of [1, 2, 3, 4] as const) {
      for (const outcome of [null, 'bad', 'neutral', 'best'] as const) {
        for (const rewindStep of [null, 'cut', 'switch', 'relight', 'done'] as const) {
          for (const beat3Step of [null, 'intro', 'frozen', 'gone', 'explanation'] as const) {
            const look = roomLookFor({ phase, beat, outcome, rewindStep, beat3Step });
            if (look.variant === 'flashback') looks.push(look);
          }
        }
      }
    }
  }
  return looks;
};

describe('flashbackBlocksFor: the chair', () => {
  it('stands in front of the Desk, on the +Z side, and clear of the Desk box', () => {
    const seat = extent(byId(blocks, 'fb-chair-seat'));
    expect(DESK.box.maxZ).toBe(-0.55);
    expect(seat.minZ).toBeGreaterThan(DESK.box.maxZ);
    expect(seat.minZ - DESK.box.maxZ).toBeLessThan(0.5);
    expect(seat.minX).toBeGreaterThanOrEqual(DESK.box.minX);
    expect(seat.maxX).toBeLessThanOrEqual(DESK.box.maxX);
    expect(FLASHBACK_CHAIR.x).toBeCloseTo(-0.9, 9);
    expect(FLASHBACK_CHAIR.z).toBeCloseTo(-0.2, 9);
  });

  it('is upright: no rotation, a level seat at 0.45 m, legs on the floor, the back above and behind the seat', () => {
    const chairBlocks = blocks.filter((b) => b.id.startsWith('fb-chair-'));
    expect(chairBlocks.map((b) => b.id).sort()).toEqual([
      'fb-chair-back',
      'fb-chair-leg-ne',
      'fb-chair-leg-nw',
      'fb-chair-leg-se',
      'fb-chair-leg-sw',
      'fb-chair-seat',
    ]);
    for (const b of chairBlocks) expect(b.rotation, b.id).toBeUndefined();
    const seat = extent(byId(blocks, 'fb-chair-seat'));
    expect(seat.maxY).toBeCloseTo(0.45, 9);
    expect(seat.maxY - seat.minY).toBeLessThan(0.1);
    for (const id of ['fb-chair-leg-ne', 'fb-chair-leg-nw', 'fb-chair-leg-se', 'fb-chair-leg-sw']) {
      expect(extent(byId(blocks, id)).minY, id).toBeCloseTo(0, 9);
    }
    const back = extent(byId(blocks, 'fb-chair-back'));
    expect(back.minY).toBeGreaterThanOrEqual(seat.maxY - EPS);
    expect(back.maxY).toBeLessThan(1.0);
    expect((back.minZ + back.maxZ) / 2).toBeGreaterThan((seat.minZ + seat.maxZ) / 2);
  });
});

describe('flashbackBlocksFor: the passbook', () => {
  it('is one intact block lying on the Desk top, inside the Desk footprint', () => {
    expect(blocks.filter((b) => b.id.includes('passbook')).map((b) => b.id)).toEqual(['fb-passbook']);
    const book = extent(byId(blocks, 'fb-passbook'));
    expect(book.minX).toBeGreaterThanOrEqual(DESK.box.minX);
    expect(book.maxX).toBeLessThanOrEqual(DESK.box.maxX);
    expect(book.minZ).toBeGreaterThanOrEqual(DESK.box.minZ);
    expect(book.maxZ).toBeLessThanOrEqual(DESK.box.maxZ);
    expect(book.minY).toBeCloseTo(0.74, 9);
    expect(byId(blocks, 'fb-passbook').rotation).toBeUndefined();
  });

  it('sits next to the keyboard without overlapping it', () => {
    const book = extent(byId(blocks, 'fb-passbook'));
    const base = extent(byId(blocks, 'fb-laptop-base'));
    expect(book.maxX).toBeLessThan(base.minX);
    expect(base.minX - book.maxX).toBeLessThan(0.15);
  });
});

describe('flashbackBlocksFor: the phone', () => {
  it('lies on the Desk top beside the hand, at the point the beat4 framing aims at', () => {
    expect(PHONE_AT.x).toBeCloseTo(-0.6, 9);
    expect(PHONE_AT.z).toBeCloseTo(-0.8, 9);
    const body = extent(byId(blocks, 'fb-phone-body'));
    expect(body.minY).toBeCloseTo(0.74, 9);
    expect(body.minX).toBeGreaterThanOrEqual(DESK.box.minX);
    expect(body.maxX).toBeLessThanOrEqual(DESK.box.maxX);
    expect(body.minZ).toBeGreaterThanOrEqual(DESK.box.minZ);
    expect(body.maxZ).toBeLessThanOrEqual(DESK.box.maxZ);
    const aim = SEAT_FRAMINGS.beat4.target;
    expect(DESK_ANCHOR.x + aim.x).toBeCloseTo(PHONE_AT.x, 9);
    expect(DESK_ANCHOR.z + aim.z).toBeCloseTo(PHONE_AT.z, 9);
  });

  it('is within an arm of the seat', () => {
    const reach = Math.hypot(PHONE_AT.x - FLASHBACK_CHAIR.x, PHONE_AT.z - FLASHBACK_CHAIR.z);
    expect(reach).toBeLessThan(0.8);
  });

  it('does not overlap the laptop', () => {
    const body = extent(byId(blocks, 'fb-phone-body'));
    const base = extent(byId(blocks, 'fb-laptop-base'));
    const overlapX = body.minX < base.maxX && body.maxX > base.minX;
    const overlapZ = body.minZ < base.maxZ && body.maxZ > base.minZ;
    expect(overlapX && overlapZ).toBe(false);
  });

  it('has a dark screen when look.phone is screenOff and a lit one otherwise', () => {
    const screenOf = (phone: RoomLook['phone']) =>
      byId(flashbackBlocksFor({ ...FLASHBACK_LOOK, phone }), 'fb-phone-screen');
    expect(screenOf('screenOff').emissive).toBeUndefined();
    expect(screenOf('screenOff').emissiveIntensity).toBeUndefined();
    expect(screenOf('onDeskIdle').emissive).toBe('#4aa3ff');
    expect(screenOf('onDeskIdle').emissiveIntensity).toBe(0.6);
  });

  it('never puts the phone on the side shelf, whatever the look says', () => {
    for (const phone of ['faceDownShelf', 'onDeskIdle', 'screenOff'] as const) {
      const list = flashbackBlocksFor({ ...FLASHBACK_LOOK, phone });
      for (const b of list.filter((x) => x.id.startsWith('fb-phone'))) {
        expect(b.position[0], `${phone} ${b.id}`).toBeLessThan(0);
        expect(b.rotation, `${phone} ${b.id}`).toBeUndefined();
      }
    }
  });
});

describe('flashbackBlocksFor: the laptop', () => {
  it('rests on the Desk top and takes its screen from look.laptop', () => {
    expect(extent(byId(blocks, 'fb-laptop-base')).minY).toBeCloseTo(0.74, 9);
    const colors = (['redText', 'greenProfit', 'redFrozen'] as const).map((laptop) => {
      const screen = byId(flashbackBlocksFor({ ...FLASHBACK_LOOK, laptop }), 'fb-laptop-screen');
      expect(screen.emissive, laptop).toBe(LAPTOP_SCREENS[laptop].emissive);
      return screen.emissive;
    });
    expect(new Set(colors).size).toBe(3);
    expect(LAPTOP_SCREENS.greenProfit.emissive).toBe('#27c46a');
    expect(LAPTOP_SCREENS.redFrozen.emissive).toBe('#ff3040');
  });
});

describe('flashbackBlocksFor: no Present aftermath', () => {
  it('shares no block id with the Present dressing', () => {
    const present = new Set(PRESENT_BLOCKS.map((b) => b.id));
    for (const look of allFlashbackLooks()) {
      for (const b of flashbackBlocksFor(look)) expect(present.has(b.id), b.id).toBe(false);
    }
  });

  it('has no pushed-over chair, torn passbook piece or notebook, for every Flashback look', () => {
    for (const look of allFlashbackLooks()) {
      const list = flashbackBlocksFor(look);
      for (const b of list) {
        expect(b.id, b.id).not.toMatch(/left|right|notebook|toppled|torn/);
        // Only the laptop screen is tilted, about X; nothing lies on its side.
        if (b.rotation !== undefined) {
          expect(b.id).toBe('fb-laptop-screen');
          expect(b.rotation[1]).toBe(0);
          expect(b.rotation[2]).toBe(0);
        }
      }
      expect(list.filter((b) => b.id === 'fb-passbook')).toHaveLength(1);
      expect(list.filter((b) => b.id === 'fb-chair-seat')).toHaveLength(1);
    }
  });

  it('puts nothing on the side shelf', () => {
    for (const b of blocks) {
      const e = extent(b);
      const onShelf = e.maxX > SHELF.x - 0.4 && e.minZ < SHELF.z + 0.4 && e.maxZ > SHELF.z - 0.4 && e.minY > 0.9;
      expect(onShelf, b.id).toBe(false);
    }
  });

  it('keeps the passbook intact and the chair upright in every Beat and the Consequence', () => {
    const looks = allFlashbackLooks();
    expect(looks.length).toBeGreaterThan(20);
    const reference = JSON.stringify(blocks.filter((b) => /passbook|chair/.test(b.id)));
    for (const look of looks) {
      expect(JSON.stringify(flashbackBlocksFor(look).filter((b) => /passbook|chair/.test(b.id)))).toBe(reference);
    }
  });
});

describe('flashbackBlocksFor: geometry', () => {
  it('has unique ids, positive sizes, and every block inside the Room bounds and height', () => {
    expect(new Set(blocks.map((b) => b.id)).size).toBe(blocks.length);
    for (const b of blocks) {
      for (const s of b.size) expect(s, b.id).toBeGreaterThan(0);
      const e = extent(b);
      expect(e.minX, b.id).toBeGreaterThanOrEqual(ROOM_BOUNDS.minX);
      expect(e.maxX, b.id).toBeLessThanOrEqual(ROOM_BOUNDS.maxX);
      expect(e.minZ, b.id).toBeGreaterThanOrEqual(ROOM_BOUNDS.minZ);
      expect(e.maxZ, b.id).toBeLessThanOrEqual(ROOM_BOUNDS.maxZ);
      expect(e.minY, b.id).toBeGreaterThanOrEqual(-EPS);
      expect(e.maxY, b.id).toBeLessThanOrEqual(ROOM_HEIGHT);
    }
  });

  it('leaves every Seat_View eye clear of every block', () => {
    for (const [id, framing] of Object.entries(SEAT_FRAMINGS)) {
      const eye = {
        x: DESK_ANCHOR.x + framing.eye.x,
        y: DESK_ANCHOR.y + framing.eye.y,
        z: DESK_ANCHOR.z + framing.eye.z,
      };
      for (const b of blocks) {
        const e = extent(b);
        const inside =
          eye.x > e.minX && eye.x < e.maxX && eye.y > e.minY && eye.y < e.maxY && eye.z > e.minZ && eye.z < e.maxZ;
        expect(inside, `${id} eye in ${b.id}`).toBe(false);
      }
    }
  });
});

describe('flashbackSceneFor: rain and curtain', () => {
  it('gives heavy rain for look.rain heavy and none otherwise', () => {
    expect(flashbackSceneFor(FLASHBACK_LOOK).rain).toBe(HEAVY_RAIN);
    expect(flashbackSceneFor({ ...FLASHBACK_LOOK, rain: 'present' }).rain).toBeNull();
    for (const look of allFlashbackLooks()) expect(flashbackSceneFor(look).rain).toBe(HEAVY_RAIN);
  });

  it('describes dense, fast rain inside the north window rain slot (+0.024 to +0.032 from minZ, J-5)', () => {
    expect(HEAVY_RAIN.streaks).toBe(240);
    expect(HEAVY_RAIN.fallSpeed).toBe(9);
    expect(FLASHBACK_WINDOW.rainSlotMinZ).toBeCloseTo(ROOM_BOUNDS.minZ + 0.024, 9);
    expect(FLASHBACK_WINDOW.rainSlotMaxZ).toBeCloseTo(ROOM_BOUNDS.minZ + 0.032, 9);
    expect(HEAVY_RAIN.area.z).toBeGreaterThanOrEqual(FLASHBACK_WINDOW.rainSlotMinZ);
    expect(HEAVY_RAIN.area.z).toBeLessThanOrEqual(FLASHBACK_WINDOW.rainSlotMaxZ);
    const winMinX = FLASHBACK_WINDOW.x - FLASHBACK_WINDOW.width / 2;
    const winMaxX = FLASHBACK_WINDOW.x + FLASHBACK_WINDOW.width / 2;
    const winMinY = FLASHBACK_WINDOW.y - FLASHBACK_WINDOW.height / 2;
    const winMaxY = FLASHBACK_WINDOW.y + FLASHBACK_WINDOW.height / 2;
    expect(HEAVY_RAIN.area.minX - HEAVY_RAIN.streakWidth / 2).toBeGreaterThan(winMinX);
    expect(HEAVY_RAIN.area.maxX + HEAVY_RAIN.streakWidth / 2).toBeLessThan(winMaxX);
    expect(HEAVY_RAIN.area.minY - HEAVY_RAIN.streakLength / 2).toBeGreaterThan(winMinY);
    expect(HEAVY_RAIN.area.maxY + HEAVY_RAIN.streakLength / 2).toBeLessThan(winMaxY);
  });

  it('places every rain streak seed inside the window rain slot (+0.024..+0.032 from minZ), deterministically and distinctly', () => {
    const seen = new Set<string>();
    const halfDepth = HEAVY_RAIN.streakWidth / 2;
    for (let i = 0; i < HEAVY_RAIN.streaks; i += 1) {
      const seed = rainStreakSeed(i);
      expect(seed).toEqual(rainStreakSeed(i));
      expect(seed.x).toBeGreaterThanOrEqual(HEAVY_RAIN.area.minX);
      expect(seed.x).toBeLessThanOrEqual(HEAVY_RAIN.area.maxX);
      expect(seed.z).toBeLessThanOrEqual(HEAVY_RAIN.area.z);
      expect(seed.z - halfDepth).toBeGreaterThanOrEqual(FLASHBACK_WINDOW.rainSlotMinZ - EPS);
      expect(seed.z + halfDepth).toBeLessThanOrEqual(FLASHBACK_WINDOW.rainSlotMaxZ + EPS);
      expect(seed.phase).toBeGreaterThanOrEqual(0);
      expect(seed.phase).toBeLessThan(1);
      seen.add(`${seed.x.toFixed(6)},${seed.phase.toFixed(6)}`);
    }
    expect(seen.size).toBe(HEAVY_RAIN.streaks);
  });

  it('sways the curtain slightly about its top edge', () => {
    expect(CURTAIN.swayAmplitudeRad).toBeLessThanOrEqual(0.1);
    expect(curtainAngle(0)).toBeCloseTo(0, 12);
    expect(curtainAngle(CURTAIN.swayPeriodS / 4)).toBeCloseTo(CURTAIN.swayAmplitudeRad, 12);
    expect(curtainAngle((3 * CURTAIN.swayPeriodS) / 4)).toBeCloseTo(-CURTAIN.swayAmplitudeRad, 12);
    for (let t = 0; t < 30; t += 0.37) expect(Math.abs(curtainAngle(t))).toBeLessThanOrEqual(CURTAIN.swayAmplitudeRad + EPS);
    expect(CURTAIN.anchor[1]).toBeLessThanOrEqual(ROOM_HEIGHT);
    expect(CURTAIN.anchor[1] - CURTAIN.size[1]).toBeGreaterThanOrEqual(0);
  });
});
