// The Flashback_State props as a pure list of blocks (design "src/world/flashback",
// `FlashbackProps.tsx`, R4.2, R4.3, R4.8, R4.9). Everything derives from the
// `layout.ts` anchors, so the render and the tests agree. No React or Three
// import. It holds no Present-only prop: no pushed-over chair, no torn
// passbook pieces, no phone face down on the side shelf.
import { DESK, DESK_ANCHOR, ROOM_BOUNDS, WINDOW } from '../room/layout';
import type { Block, Vec3Tuple } from '../room/roomBlocks';
import type { RoomLook } from './roomLook';

/** A block that can glow: the laptop screen and the phone screen. */
export type FlashbackBlock = Block & {
  readonly emissive?: string;
  readonly emissiveIntensity?: number;
};

const DARK_WOOD = '#4a3322';
const DESK_TOP = DESK.box.maxY;

// The chair stands upright in front of the Desk, on the +Z side, facing -Z.
// Ms. Lan's seat: every Seat_View eye sits above it (seatFraming.ts).
export const FLASHBACK_CHAIR = { x: DESK_ANCHOR.x + 0.2, z: DESK.box.maxZ + 0.35 };
const SEAT_SIZE = 0.45;
const SEAT_TOP = 0.45;
const SEAT_THICKNESS = 0.05;
const BACK_HEIGHT = 0.45;
const BACK_THICKNESS = 0.04;
const CHAIR_LEG = 0.04;

const chairBlock = (id: string, centre: Vec3Tuple, size: Vec3Tuple, color: string): FlashbackBlock => ({
  id,
  position: centre,
  size,
  color,
});

const half = SEAT_SIZE / 2;
const legCentreY = (SEAT_TOP - SEAT_THICKNESS) / 2;
const legAt = (id: string, sx: number, sz: number): FlashbackBlock =>
  chairBlock(
    id,
    [FLASHBACK_CHAIR.x + sx * (half - CHAIR_LEG / 2), legCentreY, FLASHBACK_CHAIR.z + sz * (half - CHAIR_LEG / 2)],
    [CHAIR_LEG, SEAT_TOP - SEAT_THICKNESS, CHAIR_LEG],
    DARK_WOOD,
  );

const chair: readonly FlashbackBlock[] = [
  chairBlock(
    'fb-chair-seat',
    [FLASHBACK_CHAIR.x, SEAT_TOP - SEAT_THICKNESS / 2, FLASHBACK_CHAIR.z],
    [SEAT_SIZE, SEAT_THICKNESS, SEAT_SIZE],
    DARK_WOOD,
  ),
  chairBlock(
    'fb-chair-back',
    [FLASHBACK_CHAIR.x, SEAT_TOP + BACK_HEIGHT / 2, FLASHBACK_CHAIR.z + half - BACK_THICKNESS / 2],
    [SEAT_SIZE, BACK_HEIGHT, BACK_THICKNESS],
    DARK_WOOD,
  ),
  legAt('fb-chair-leg-nw', -1, -1),
  legAt('fb-chair-leg-ne', 1, -1),
  legAt('fb-chair-leg-sw', -1, 1),
  legAt('fb-chair-leg-se', 1, 1),
];

// The laptop sits on the Laptop_Zone at OBJ_04's x. The screen leans back.
const LAPTOP_X = -0.65;
const LAPTOP_BASE: Vec3Tuple = [0.32, 0.02, 0.22];
const LAPTOP_BASE_Z = -1.01;
const SCREEN_SIZE: Vec3Tuple = [0.32, 0.24, 0.012];
const SCREEN_TILT = -0.26; // radians; the top leans away from the Player (-Z)

/** Colour and glow of the laptop screen for each `RoomLook.laptop` value. */
export const LAPTOP_SCREENS: Readonly<
  Record<RoomLook['laptop'], { color: string; emissive: string; emissiveIntensity: number }>
> = {
  redText: { color: '#6e1a1f', emissive: '#c42a35', emissiveIntensity: 0.8 },
  greenProfit: { color: '#1f8f4e', emissive: '#27c46a', emissiveIntensity: 0.9 },
  redFrozen: { color: '#8f1d24', emissive: '#ff3040', emissiveIntensity: 1 },
};

const laptopBlocks = (laptop: RoomLook['laptop']): readonly FlashbackBlock[] => {
  const screen = LAPTOP_SCREENS[laptop];
  const backEdgeZ = LAPTOP_BASE_Z - LAPTOP_BASE[2] / 2;
  const baseTop = DESK_TOP + LAPTOP_BASE[1];
  return [
    {
      id: 'fb-laptop-base',
      position: [LAPTOP_X, DESK_TOP + LAPTOP_BASE[1] / 2, LAPTOP_BASE_Z],
      size: LAPTOP_BASE,
      color: '#23252b',
    },
    {
      id: 'fb-laptop-screen',
      position: [LAPTOP_X, baseTop + (SCREEN_SIZE[1] / 2) * Math.cos(SCREEN_TILT), backEdgeZ],
      size: SCREEN_SIZE,
      rotation: [SCREEN_TILT, 0, 0],
      color: screen.color,
      emissive: screen.emissive,
      emissiveIntensity: screen.emissiveIntensity,
    },
  ];
};

// The savings passbook lies intact on the Desk, left of the keyboard (R4.8).
const PASSBOOK_AT = { x: DESK_ANCHOR.x + 0.17, z: -1.0 };
const passbook: FlashbackBlock = {
  id: 'fb-passbook',
  position: [PASSBOOK_AT.x, DESK_TOP + 0.006, PASSBOOK_AT.z],
  size: [0.14, 0.012, 0.1],
  color: '#a33b3b',
};

/**
 * The phone beside Ms. Lan's hand on the Desk top. These offsets from
 * `DESK_ANCHOR` are the point `seatFraming.ts` aims the `beat4` framing at.
 */
export const PHONE_OFFSET = { x: 0.5, z: 0.15 };
export const PHONE_AT = { x: DESK_ANCHOR.x + PHONE_OFFSET.x, z: DESK_ANCHOR.z + PHONE_OFFSET.z };
const PHONE_SIZE: Vec3Tuple = [0.075, 0.01, 0.15];

const phoneBlocks = (phone: RoomLook['phone']): readonly FlashbackBlock[] => {
  // `faceDownShelf` is a Present-only value; the Flashback never shows the shelf phone, so it reads as idle here.
  const off = phone === 'screenOff';
  return [
    {
      id: 'fb-phone-body',
      position: [PHONE_AT.x, DESK_TOP + PHONE_SIZE[1] / 2, PHONE_AT.z],
      size: PHONE_SIZE,
      color: '#1b1b22',
    },
    {
      id: 'fb-phone-screen',
      position: [PHONE_AT.x, DESK_TOP + PHONE_SIZE[1] + 0.001, PHONE_AT.z],
      size: [PHONE_SIZE[0] - 0.01, 0.002, PHONE_SIZE[2] - 0.02],
      color: off ? '#050507' : '#2b4a6e',
      ...(off ? {} : { emissive: '#4aa3ff', emissiveIntensity: 0.6 }),
    },
  ];
};

/** The window the heavy rain falls inside of, on the north wall behind the laptop (J-5). */
export const FLASHBACK_WINDOW = {
  x: WINDOW.x,
  y: WINDOW.y,
  width: WINDOW.width,
  height: WINDOW.height,
  /** Rain slot (+0.024 to +0.032 from minZ): in front of night backdrop (+0.0222) and behind glass (+0.034). */
  rainSlotMinZ: ROOM_BOUNDS.minZ + 0.024,
  rainSlotMaxZ: ROOM_BOUNDS.minZ + 0.032,
  rainZ: ROOM_BOUNDS.minZ + 0.03,
};

export type RainParams = {
  /** Number of streaks. */
  streaks: number;
  /** Fall speed, meters per second. */
  fallSpeed: number;
  /** Nominal streak length, meters. */
  streakLength: number;
  /** Minimum randomized streak length, meters. */
  minLength: number;
  /** Maximum randomized streak length, meters. */
  maxLength: number;
  /** Streak thickness, meters. */
  streakWidth: number;
  /** Wind slant angle around Z, radians. */
  tiltRad: number;
  color: string;
  opacity: number;
  /** The box the streaks fall through, meters. */
  area: { minX: number; maxX: number; minY: number; maxY: number; z: number };
};

/** Heavy rain (R4.2, J-5): dense, fast slanted storm streaks inside the north window rain slot (+0.024..+0.032 from minZ). */
export const HEAVY_RAIN: RainParams = {
  streaks: 240,
  fallSpeed: 9,
  streakLength: 0.18,
  minLength: 0.18,
  maxLength: 0.44,
  streakWidth: 0.0024,
  tiltRad: 0.14,
  color: '#a9c0e0',
  opacity: 0.55,
  area: {
    minX: FLASHBACK_WINDOW.x - FLASHBACK_WINDOW.width / 2 + 0.055,
    maxX: FLASHBACK_WINDOW.x + FLASHBACK_WINDOW.width / 2 - 0.055,
    minY: FLASHBACK_WINDOW.y - FLASHBACK_WINDOW.height / 2 + 0.1,
    maxY: FLASHBACK_WINDOW.y + FLASHBACK_WINDOW.height / 2 - 0.1,
    z: FLASHBACK_WINDOW.rainZ,
  },
};

export type CurtainParams = {
  /** Where the curtain hangs from (its top edge centre), meters. */
  anchor: Vec3Tuple;
  size: Vec3Tuple;
  color: string;
  /** Peak sway angle about the top edge, radians ("sways slightly", R4.2). */
  swayAmplitudeRad: number;
  /** One full sway, seconds. */
  swayPeriodS: number;
};

/** The curtain beside the window; the component swings it about `anchor`. */
export const CURTAIN: CurtainParams = {
  anchor: [FLASHBACK_WINDOW.x - FLASHBACK_WINDOW.width / 2 - 0.25, FLASHBACK_WINDOW.y + 0.9, ROOM_BOUNDS.minZ + 0.1],
  size: [0.5, 1.8, 0.03],
  color: '#6a3b42',
  swayAmplitudeRad: 0.05,
  swayPeriodS: 6,
};

/** The curtain's swing angle at `elapsedS`, radians. Pure, so it is tested without a renderer. */
export const curtainAngle = (elapsedS: number, curtain: CurtainParams = CURTAIN): number =>
  curtain.swayAmplitudeRad * Math.sin((2 * Math.PI * elapsedS) / curtain.swayPeriodS);

function hash01(seed: number): number {
  let x = (seed | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = (x ^ (x >>> 16)) >>> 0;
  return x / 4294967296;
}

/** Rain streak `index` of `count`: uncorrelated deterministic position, depth, length, speed, and fall phase in [0, 1). */
export function rainStreakSeed(
  index: number,
  area: RainParams['area'] = HEAVY_RAIN.area,
): { x: number; z: number; phase: number; length: number; speedScale: number } {
  return {
    x: area.minX + hash01(index * 5 + 3) * (area.maxX - area.minX),
    z: area.z - (index % 2 === 0 ? 0.004 : 0.0005),
    phase: hash01(index * 5 + 7),
    length: HEAVY_RAIN.minLength + hash01(index * 5 + 11) * (HEAVY_RAIN.maxLength - HEAVY_RAIN.minLength),
    speedScale: 0.9 + 0.2 * hash01(index * 5 + 17),
  };
}

/** The Flashback props for a look: the blocks, the heavy rain (or none) and the curtain. */
export type FlashbackScene = {
  blocks: readonly FlashbackBlock[];
  rain: RainParams | null;
  curtain: CurtainParams;
};

/** The static blocks of the Flashback_State for this look. The same list in every Beat and in the Consequence. */
export function flashbackBlocksFor(look: RoomLook): readonly FlashbackBlock[] {
  return [...chair, ...laptopBlocks(look.laptop), passbook, ...phoneBlocks(look.phone)];
}

export function flashbackSceneFor(look: RoomLook): FlashbackScene {
  return {
    blocks: flashbackBlocksFor(look),
    rain: look.rain === 'heavy' ? HEAVY_RAIN : null,
    curtain: CURTAIN,
  };
}
