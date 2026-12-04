// The Room as a pure list of blocks (design "Room blockout"). Everything here
// derives from layout.ts, so the render, the Occluder_Set and the tests agree.
// No React or Three import: Room.tsx turns each block into a mesh.
import {
  CABINET_BOX,
  CHAIR,
  DESK,
  DOOR,
  OBJ_ANCHORS,
  ROOM_BOUNDS,
  ROOM_HEIGHT,
  SHELF_PARTS,
  TUBE_LIGHT,
  WINDOW,
  type Box3,
  type Point3,
} from './layout';

export type Vec3Tuple = readonly [number, number, number];

export type Block = {
  readonly id: string;
  /** Center, meters. */
  readonly position: Vec3Tuple;
  /** Width (x), height (y), depth (z), meters. */
  readonly size: Vec3Tuple;
  /** Euler rotation in radians (x, y, z); omitted means axis aligned. */
  readonly rotation?: Vec3Tuple;
  readonly color: string;
  /** A glowing surface (the laptop screen, the phone's edges, the tube light). */
  readonly emissive?: string;
  readonly emissiveIntensity?: number;
};

/** Thickness of the wall, floor and ceiling slabs, all outside the walkable bounds. */
export const SHELL_THICKNESS = 0.1;

const WALL_COLOR = '#5b6475';
const FLOOR_COLOR = '#2e2a28';
const CEILING_COLOR = '#444b59';
const WOOD = '#6b4a32';
const DARK_WOOD = '#4a3322';
const DOOR_COLOR = '#3a2a1f';
const CABINET_COLOR = '#7a5538';
const SHELF_COLOR = '#8a6a4c';

const box = (
  id: string,
  min: Vec3Tuple,
  max: Vec3Tuple,
  color: string,
  rotation?: Vec3Tuple,
): Block => ({
  id,
  position: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2],
  size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
  color,
  ...(rotation === undefined ? {} : { rotation }),
});

const fromBox3 = (id: string, b: Box3, color: string): Block =>
  box(id, [b.minX, b.minY, b.minZ], [b.maxX, b.maxY, b.maxZ], color);

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

const { minX, maxX, minZ, maxZ } = ROOM_BOUNDS;
const T = SHELL_THICKNESS;

// Walls, floor and ceiling: slabs just outside the walkable bounds, so the
// inner faces sit exactly on the Room bounds.
const shell: Block[] = [
  box('wall-west', [minX - T, 0, minZ - T], [minX, ROOM_HEIGHT, maxZ + T], WALL_COLOR),
  box('wall-east', [maxX, 0, minZ - T], [maxX + T, ROOM_HEIGHT, maxZ + T], WALL_COLOR),
  box('wall-north', [minX, 0, minZ - T], [maxX, ROOM_HEIGHT, minZ], WALL_COLOR),
  box('wall-south', [minX, 0, maxZ], [maxX, ROOM_HEIGHT, maxZ + T], WALL_COLOR),
  box('floor', [minX, -T, minZ], [maxX, 0, maxZ], FLOOR_COLOR),
  box('ceiling', [minX, ROOM_HEIGHT, minZ], [maxX, ROOM_HEIGHT + T, maxZ], CEILING_COLOR),
];

// The door leaf on the +Z wall, standing just in front of it, behind the spawn.
const DOOR_HEIGHT = 2.05;
const door: Block = box(
  'door',
  [DOOR.x - DOOR.width / 2, 0, maxZ - 0.05],
  [DOOR.x + DOOR.width / 2, DOOR_HEIGHT, maxZ],
  DOOR_COLOR,
);

// The Desk: a 0.04 m top slab on four 0.06 m legs, all inside the Desk footprint.
const LEG = 0.06;
const SLAB_BOTTOM = 0.7;
const { box: deskBox } = DESK;
const desk: Block[] = [
  box('desk-top', [deskBox.minX, SLAB_BOTTOM, deskBox.minZ], [deskBox.maxX, deskBox.maxY, deskBox.maxZ], WOOD),
  box('desk-leg-nw', [deskBox.minX, 0, deskBox.minZ], [deskBox.minX + LEG, SLAB_BOTTOM, deskBox.minZ + LEG], DARK_WOOD),
  box('desk-leg-ne', [deskBox.maxX - LEG, 0, deskBox.minZ], [deskBox.maxX, SLAB_BOTTOM, deskBox.minZ + LEG], DARK_WOOD),
  box('desk-leg-sw', [deskBox.minX, 0, deskBox.maxZ - LEG], [deskBox.minX + LEG, SLAB_BOTTOM, deskBox.maxZ], DARK_WOOD),
  box('desk-leg-se', [deskBox.maxX - LEG, 0, deskBox.maxZ - LEG], [deskBox.maxX, SLAB_BOTTOM, deskBox.maxZ], DARK_WOOD),
];

// OBJ_02: the plastic wastebasket under the Desk, between the legs.
const wastebasketAt = OBJ_ANCHORS.OBJ_02;
const wastebasket: Block = {
  id: 'wastebasket',
  position: [wastebasketAt.x, 0.15, wastebasketAt.z],
  size: [0.26, 0.3, 0.26],
  color: '#3d434d',
};

// OBJ_03: the wooden cabinet with the family photo frame and the bills behind it.
const cabinetTop = CABINET_BOX.maxY;
const photoAt = OBJ_ANCHORS.OBJ_03;
const photoYaw = toRadians(-32); // the frame faces the middle of the Room
const PHOTO_FRAME: Vec3Tuple = [0.24, 0.2, 0.03];
const cabinet: Block[] = [
  fromBox3('cabinet', CABINET_BOX, CABINET_COLOR),
  {
    id: 'photo-frame',
    position: [photoAt.x, cabinetTop + PHOTO_FRAME[1] / 2, photoAt.z],
    size: PHOTO_FRAME,
    rotation: [0, photoYaw, 0],
    color: DARK_WOOD,
  },
  {
    id: 'photo-picture',
    position: [
      photoAt.x + 0.018 * Math.sin(photoYaw),
      cabinetTop + PHOTO_FRAME[1] / 2,
      photoAt.z + 0.018 * Math.cos(photoYaw),
    ],
    size: [0.19, 0.15, 0.006],
    rotation: [0, photoYaw, 0],
    color: '#c9bfa6',
  },
  {
    id: 'bills',
    position: [photoAt.x + 0.2, cabinetTop + 0.012, photoAt.z + 0.16],
    size: [0.16, 0.024, 0.12],
    rotation: [0, toRadians(18), 0],
    color: '#cfc6ae',
  },
];

// OBJ_05: the side shelf at the Desk's +X end. The phone lies on its top board.
const shelf: Block[] = SHELF_PARTS.map((part) => fromBox3(part.id, part.box, SHELF_COLOR));

// The window on the north wall: a dark pane on the wall face with a frame.
const WINDOW_FRAME = 0.06;
const WINDOW_DEPTH = 0.04;
const win = { x0: WINDOW.x - WINDOW.width / 2, x1: WINDOW.x + WINDOW.width / 2, y0: WINDOW.y - WINDOW.height / 2, y1: WINDOW.y + WINDOW.height / 2 };
const windowBlocks: Block[] = [
  box('window-pane', [win.x0, win.y0, minZ], [win.x1, win.y1, minZ + 0.02], '#0d1624'),
  box('window-frame-top', [win.x0 - WINDOW_FRAME, win.y1, minZ], [win.x1 + WINDOW_FRAME, win.y1 + WINDOW_FRAME, minZ + WINDOW_DEPTH], DARK_WOOD),
  box('window-frame-bottom', [win.x0 - WINDOW_FRAME, win.y0 - WINDOW_FRAME, minZ], [win.x1 + WINDOW_FRAME, win.y0, minZ + WINDOW_DEPTH], DARK_WOOD),
  box('window-frame-left', [win.x0 - WINDOW_FRAME, win.y0, minZ], [win.x0, win.y1, minZ + WINDOW_DEPTH], DARK_WOOD),
  box('window-frame-right', [win.x1, win.y0, minZ], [win.x1 + WINDOW_FRAME, win.y1, minZ + WINDOW_DEPTH], DARK_WOOD),
];

// OBJ_06: the photo pinboard on the -X wall (it opens the Deduction_Board, task 15.4).
const WALL_PHOTO_Y = OBJ_ANCHORS.OBJ_06.y;
const WALL_PHOTO_Z = OBJ_ANCHORS.OBJ_06.z;
const wallPhoto: Block[] = [
  box('wall-photo-frame', [minX, WALL_PHOTO_Y - 0.3, WALL_PHOTO_Z - 0.35], [minX + 0.04, WALL_PHOTO_Y + 0.3, WALL_PHOTO_Z + 0.35], DARK_WOOD),
  box('wall-photo', [minX + 0.04, WALL_PHOTO_Y - 0.23, WALL_PHOTO_Z - 0.28], [minX + 0.046, WALL_PHOTO_Y + 0.23, WALL_PHOTO_Z + 0.28], '#c9c2ae'),
];

/** The shared Room geometry, rendered in every Phase (never remounted, ACT1-ACT4). */
export const ROOM_BLOCKS: readonly Block[] = [
  ...shell,
  door,
  ...desk,
  wastebasket,
  ...cabinet,
  ...shelf,
  ...windowBlocks,
  ...wallPhoto,
];

// Present-state dressing (PresentProps): the toppled chair, the torn passbook
// and the notebook on the Desk at OBJ_01, the glowing laptop at OBJ_04, the
// face-down phone at OBJ_05, the paper in the wastebasket and the tube light.
const CHAIR_SEAT = 0.45;
const chairYaw = toRadians(CHAIR.facingDeg);
const chair: Block[] = [
  // Seat on its side, resting on the floor.
  {
    id: 'chair-seat',
    position: [CHAIR.x, 0.225, CHAIR.z],
    size: [CHAIR_SEAT, 0.05, CHAIR_SEAT],
    rotation: [0, chairYaw, Math.PI / 2],
    color: DARK_WOOD,
  },
  // Back rest lying on the floor next to it.
  {
    id: 'chair-back',
    position: [CHAIR.x + 0.3 * Math.cos(chairYaw), 0.03, CHAIR.z - 0.3 * Math.sin(chairYaw)],
    size: [CHAIR_SEAT, 0.05, 0.5],
    rotation: [0, chairYaw, 0],
    color: DARK_WOOD,
  },
];

const passbookAt: Point3 = OBJ_ANCHORS.OBJ_01;
const DESK_TOP = deskBox.maxY;
const papers: Block[] = [
  {
    id: 'passbook-left',
    position: [passbookAt.x - 0.09, DESK_TOP + 0.005, passbookAt.z + 0.02],
    size: [0.14, 0.01, 0.1],
    rotation: [0, toRadians(12), 0],
    color: '#7d1e26',
  },
  {
    id: 'passbook-right',
    position: [passbookAt.x + 0.07, DESK_TOP + 0.005, passbookAt.z - 0.03],
    size: [0.14, 0.01, 0.1],
    rotation: [0, toRadians(-25), 0],
    color: '#7d1e26',
  },
  {
    id: 'notebook',
    position: [passbookAt.x - 0.02, DESK_TOP + 0.008, passbookAt.z + 0.2],
    size: [0.15, 0.016, 0.2],
    rotation: [0, toRadians(8), 0],
    color: '#d8d2bd',
  },
];

// The leaflet and the loan note, crumpled in the wastebasket.
const trash: Block[] = [
  {
    id: 'leaflet-crumpled',
    position: [wastebasketAt.x - 0.04, 0.31, wastebasketAt.z + 0.02],
    size: [0.1, 0.06, 0.09],
    rotation: [0.3, toRadians(20), 0.2],
    color: '#d6d0bf',
  },
  {
    id: 'loan-note-crumpled',
    position: [wastebasketAt.x + 0.05, 0.3, wastebasketAt.z - 0.03],
    size: [0.07, 0.05, 0.07],
    rotation: [0.2, toRadians(-35), 0.4],
    color: '#c8c0a0',
  },
];

// The laptop on the Desk at OBJ_04 (Laptop_Zone): the screen leans back, away
// from the Player (-Z), and glows red with lines of text drawn as red bars (R2.5:
// World takes no text; the readable text is on the Laptop screen).
const laptopAt = OBJ_ANCHORS.OBJ_04;
const LAPTOP_BASE: Vec3Tuple = [0.32, 0.02, 0.22];
const LAPTOP_SCREEN: Vec3Tuple = [0.32, 0.22, 0.012];
const LAPTOP_TILT = -0.26; // radians about X; the top leans toward -Z
const laptopBaseTop = DESK_TOP + LAPTOP_BASE[1];
const laptopBackEdgeZ = laptopAt.z - LAPTOP_BASE[2] / 2;
const tiltUp = [0, Math.cos(LAPTOP_TILT), Math.sin(LAPTOP_TILT)] as const; // the screen's up axis
const tiltFacing = [0, -Math.sin(LAPTOP_TILT), Math.cos(LAPTOP_TILT)] as const; // the screen's normal, toward the Player
const laptopScreenCentre: Vec3Tuple = [
  laptopAt.x,
  laptopBaseTop + (LAPTOP_SCREEN[1] / 2) * tiltUp[1],
  laptopBackEdgeZ + (LAPTOP_SCREEN[1] / 2) * tiltUp[2],
];
/** Text lines on the screen: [height from the screen centre, width], meters. */
const LAPTOP_LINES: readonly (readonly [number, number])[] = [
  [0.075, 0.24],
  [0.045, 0.19],
  [0.015, 0.26],
  [-0.015, 0.14],
  [-0.045, 0.22],
  [-0.075, 0.11],
];
const LINE_LIFT = 0.008;
const laptop: Block[] = [
  {
    id: 'laptop-base',
    position: [laptopAt.x, DESK_TOP + LAPTOP_BASE[1] / 2, laptopAt.z],
    size: LAPTOP_BASE,
    color: '#23252b',
  },
  {
    id: 'laptop-screen',
    position: laptopScreenCentre,
    size: LAPTOP_SCREEN,
    rotation: [LAPTOP_TILT, 0, 0],
    color: '#3c0c11',
    emissive: '#b82530',
    emissiveIntensity: 0.62,
  },
  ...LAPTOP_LINES.map(
    ([v, width], index): Block => ({
      id: `laptop-line-${index}`,
      position: [
        laptopScreenCentre[0],
        laptopScreenCentre[1] + v * tiltUp[1] + LINE_LIFT * tiltFacing[1],
        laptopScreenCentre[2] + v * tiltUp[2] + LINE_LIFT * tiltFacing[2],
      ],
      size: [width, 0.014, 0.004],
      rotation: [LAPTOP_TILT, 0, 0],
      color: '#ff6a72',
      emissive: '#ff4d57',
      emissiveIntensity: 1.15,
    }),
  ),
];

// The phone lies face down on the side shelf at OBJ_05; a thin lit plate under it
// shows as light around its edges (OQ-4, R7.2), masked on 3 sides by PresentArtProps.
const phoneAt = OBJ_ANCHORS.OBJ_05;
const shelfTop = SHELF_PARTS[0]!.box.maxY;
const phoneYaw = toRadians(20);
const phone: Block[] = [
  {
    id: 'phone-glow',
    position: [phoneAt.x, shelfTop + 0.001, phoneAt.z],
    size: [0.078, 0.002, 0.153],
    rotation: [0, phoneYaw, 0],
    color: '#8fb0ff',
    emissive: '#8fb0ff',
    emissiveIntensity: 1.55,
  },
  {
    id: 'phone-body',
    position: [phoneAt.x, shelfTop + 0.009, phoneAt.z],
    size: [0.075, 0.01, 0.15],
    rotation: [0, phoneYaw, 0],
    color: '#101016',
  },
];

// The ceiling tube light that flickers (ambientLevels).
export const TUBE_LIGHT_AT: Vec3Tuple = [TUBE_LIGHT.x, TUBE_LIGHT.y, TUBE_LIGHT.z];
const tube: Block = {
  id: 'ceiling-tube',
  position: TUBE_LIGHT_AT,
  size: [1.0, 0.04, 0.1],
  color: '#9aa8c0',
  emissive: '#dfe9ff',
  emissiveIntensity: 1.2,
};

/** The Present dressing, rendered by PresentProps. */
export const PRESENT_BLOCKS: readonly Block[] = [...chair, ...papers, ...trash, ...laptop, ...phone, tube];

// ---------------------------------------------------------------------------
// Ambient lightning and light flicker (R23.6, R23.13), as pure functions of the
// time the Present dressing has been shown. They are ambient, not Scare_Effects
// (SCARE_01-SCARE_04 are task 9.2): a fixed cycle, no randomness.

/** One flash (a lightning flash, or a dip of the tube light) inside an event. */
export type Pulse = { readonly atS: number; readonly durationS: number };
export type AmbientEvent = { readonly startS: number; readonly pulses: readonly Pulse[] };

/** The ambient schedule repeats every this many seconds. */
export const AMBIENT_CYCLE_S = 10;
/** The tube light dips twice, 0.14 s apart. */
export const FLICKER_EVENT: AmbientEvent = {
  startS: 2,
  pulses: [
    { atS: 0, durationS: 0.06 },
    { atS: 0.14, durationS: 0.08 },
  ],
};
/** Lightning flashes twice, 0.2 s apart. */
export const LIGHTNING_EVENT: AmbientEvent = {
  startS: 6,
  pulses: [
    { atS: 0, durationS: 0.08 },
    { atS: 0.2, durationS: 0.1 },
  ],
};
/** With Reduce effects on, each event becomes one smooth swell of this length, starting at the same moment. */
export const REDUCED_SWELL_S = 1.2;
/** The tube light's brightness during a dip, and in the reduced swell at its lowest. */
export const TUBE_DIP = 0.35;
export const TUBE_REDUCED_DIP = 0.8;
/** The lightning level at the peak of the reduced swell (a full flash is 1). */
export const LIGHTNING_REDUCED_PEAK = 0.45;

export type AmbientLevels = {
  /** 0 (none) to 1 (a full flash): the light and the window glow lightning adds. */
  lightning: number;
  /** 1 (normal) down to the dip: the tube light's brightness multiplier. */
  tube: number;
};

const inPulse = (event: AmbientEvent, cycleS: number): boolean =>
  event.pulses.some((pulse) => {
    const local = cycleS - event.startS - pulse.atS;
    return local >= 0 && local < pulse.durationS;
  });

/** One smooth swell, 0 -> 1 -> 0 over REDUCED_SWELL_S from `event.startS`. */
const swell = (event: AmbientEvent, cycleS: number): number => {
  const x = (cycleS - event.startS) / REDUCED_SWELL_S;
  return x >= 0 && x < 1 ? Math.sin(Math.PI * x) ** 2 : 0;
};

/** The ambient levels `elapsedS` seconds after the Present dressing was shown. */
export function ambientLevels(elapsedS: number, reduceEffects: boolean): AmbientLevels {
  const cycleS = ((elapsedS % AMBIENT_CYCLE_S) + AMBIENT_CYCLE_S) % AMBIENT_CYCLE_S;
  if (reduceEffects) {
    return {
      lightning: LIGHTNING_REDUCED_PEAK * swell(LIGHTNING_EVENT, cycleS),
      tube: 1 - (1 - TUBE_REDUCED_DIP) * swell(FLICKER_EVENT, cycleS),
    };
  }
  return {
    lightning: inPulse(LIGHTNING_EVENT, cycleS) ? 1 : 0,
    tube: inPulse(FLICKER_EVENT, cycleS) ? TUBE_DIP : 1,
  };
}

/** `lighting: 'dark'` fades the Present lights over this long while Reduce effects is on. */
export const LIGHT_FADE_S = 0.6;

/**
 * The light level (1 lit, 0 dark) after a frame. `'present'` is full at once.
 * `'dark'` goes out in that frame, or, with Reduce effects on, fades over
 * LIGHT_FADE_S; the fade holds while the Pause_Menu is open.
 */
export function lightLevelStep(
  level: number,
  lit: boolean,
  deltaS: number,
  reduceEffects: boolean,
  paused: boolean,
): number {
  if (lit) return 1;
  if (!reduceEffects) return 0;
  if (paused) return level;
  return Math.max(0, level - deltaS / LIGHT_FADE_S);
}
