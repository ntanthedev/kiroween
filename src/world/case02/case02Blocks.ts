// Pure geometry, layout, lighting, and Seat_View / attention-ease math for Case #02:
// The Other End. Zero React or Three imports so it runs directly in Node tests.
import type {
  Case02Act3Step,
  Case02LifecyclePhase,
  Case02PovChoice,
} from '../../engine/case02';
import { easePose } from '../flashback/cameraRigMath';
import {
  FRAMING_EASE_MS,
  framingPose,
  type FramingId,
} from '../flashback/seatFraming';
import type { CameraPose, Point3 } from '../room/layout';
import {
  CABINET_BOX,
  DESK,
  DESK_ANCHOR,
  OBJ_ANCHORS,
  ROOM_BOUNDS,
  SHELF_PARTS,
  TUBE_LIGHT,
  WINDOW,
} from '../room/layout';
import type { Block, Vec3Tuple } from '../room/roomBlocks';

export const CASE02_MAX_POINT_LIGHTS = 4;
export const CASE02_MAX_SPOT_LIGHTS = 0;

export const CASE02_ATTENTION_EASE_S = 0.85;
export const CASE02_ATTENTION_EASE_REDUCED_S = 1.0;
export const CASE02_LIGHT_FADE_S = 0.6;

const DESK_TOP = DESK.box.maxY;
const SHELF_TOP = SHELF_PARTS[0]!.box.maxY;
const CABINET_TOP = CABINET_BOX.maxY;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

const PALETTE = {
  notebookCover: '#28495c',
  notebookPages: '#efe9d8',
  spiralWire: '#9ea8b4',
  penBody: '#1e3f6e',
  penTrim: '#c9a86a',
  manilaFolder: '#c9b382',
  invoicePaper: '#eee8d6',
  invoiceStamp: '#a6362b',
  trayWire: '#373e47',
  woodChair: '#5c402c',
  chairCushion: '#3c4a57',
  brass: '#b89452',
  lampShade: '#274d3b',
  lampBulb: '#ffd898',
  monitorChassis: '#1d2129',
  monitorScreenAlertBg: '#3a110e',
  monitorPopupAmber: '#ff5a2a',
  monitorPopupBorder: '#ff8a3d',
  monitorAlertBar: '#ffd1a6',
  phoneBody: '#151821',
  phoneScreen: '#3e69a8',
  phoneScreenBar: '#a8cdfa',
  corkBoard: '#9e7852',
  pinboardFrame: '#452e1e',
  pinCard: '#efe8d5',
  pinThread: '#b84232',
  clockBody: '#1e222a',
  clockFace: '#8fb4db',
} as const;

/** Desk study lamp placement on the back-left of the desk (inside notebookZone, clear of OBJ_01). */
export const CASE02_STUDY_LAMP_AT: Point3 = { x: -1.58, y: DESK_TOP, z: -1.2 };

/** Upright desk chair placement in Present (ACT1/ACT2), clear of DESK.box and the x = -1.1 walk line. */
export const CASE02_PRESENT_CHAIR = { x: -0.76, z: -0.18, facingDeg: 164 } as const;

/** Upright desk chair placement in Flashback (ACT3/ACT4), centered below Seat_View eyes. */
export const CASE02_FLASHBACK_CHAIR = { x: DESK_ANCHOR.x + 0.2, z: DESK.box.maxZ + 0.35 } as const;

/** Phone position on the desk beside Margaret's hand in Flashback (matches seatFraming beat4 target). */
export const CASE02_FB_PHONE_AT: Point3 = {
  x: DESK_ANCHOR.x + 0.5,
  y: DESK_TOP,
  z: DESK_ANCHOR.z + 0.15,
};

/** Desk clock position in Flashback, tucked between notebook and monitor. */
export const CASE02_FB_CLOCK_AT: Point3 = { x: -1.32, y: DESK_TOP, z: -1.18 };

function uprightChairBlocks(
  prefix: string,
  cx: number,
  cz: number,
  yawDeg: number,
): readonly Block[] {
  const yaw = toRad(yawDeg);
  const seatSize = 0.44;
  const seatTop = 0.45;
  const seatThickness = 0.048;
  const backHeight = 0.43;
  const backThickness = 0.04;
  const legSize = 0.038;
  const half = seatSize / 2;
  const legHeight = seatTop - seatThickness;
  const legCentreY = legHeight / 2;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);

  const rotateXZ = (lx: number, lz: number): readonly [number, number] => [
    cx + lx * cos + lz * sin,
    cz - lx * sin + lz * cos,
  ];

  const backOffset = half - backThickness / 2;
  const [backX, backZ] = rotateXZ(0, -backOffset);

  const legOffsets: readonly (readonly [string, number, number])[] = [
    ['nw', -1, -1],
    ['ne', 1, -1],
    ['sw', -1, 1],
    ['se', 1, 1],
  ];

  return [
    {
      id: `${prefix}-chair-seat`,
      position: [cx, seatTop - seatThickness / 2, cz],
      size: [seatSize, seatThickness, seatSize],
      rotation: [0, yaw, 0],
      color: PALETTE.woodChair,
    },
    {
      id: `${prefix}-chair-cushion`,
      position: [cx, seatTop + 0.009, cz],
      size: [seatSize - 0.05, 0.018, seatSize - 0.05],
      rotation: [0, yaw, 0],
      color: PALETTE.chairCushion,
    },
    {
      id: `${prefix}-chair-back`,
      position: [backX, seatTop + backHeight / 2, backZ],
      size: [seatSize, backHeight, backThickness],
      rotation: [0, yaw, 0],
      color: PALETTE.woodChair,
    },
    ...legOffsets.map(([tag, sx, sz]): Block => {
      const [lx, lz] = rotateXZ(sx * (half - legSize / 2), sz * (half - legSize / 2));
      return {
        id: `${prefix}-chair-leg-${tag}`,
        position: [lx, legCentreY, lz],
        size: [legSize, legHeight, legSize],
        rotation: [0, yaw, 0],
        color: PALETTE.woodChair,
      };
    }),
  ];
}

function studyLampBlocks(prefix: string): readonly Block[] {
  const { x, y, z } = CASE02_STUDY_LAMP_AT;
  return [
    {
      id: `${prefix}-lamp-base`,
      position: [x, y + 0.012, z],
      size: [0.14, 0.024, 0.14],
      color: PALETTE.brass,
    },
    {
      id: `${prefix}-lamp-stem`,
      position: [x, y + 0.21, z - 0.02],
      size: [0.02, 0.38, 0.02],
      rotation: [toRad(10), 0, 0],
      color: PALETTE.brass,
    },
    {
      id: `${prefix}-lamp-shade`,
      position: [x + 0.04, y + 0.38, z + 0.04],
      size: [0.18, 0.085, 0.14],
      rotation: [toRad(16), toRad(-18), 0],
      color: PALETTE.lampShade,
    },
    {
      id: `${prefix}-lamp-bulb`,
      position: [x + 0.04, y + 0.34, z + 0.04],
      size: [0.06, 0.03, 0.06],
      color: PALETTE.lampBulb,
      emissive: PALETTE.lampBulb,
      emissiveIntensity: 1.4,
    },
  ];
}

function spiralNotebookBlocks(prefix: string): readonly Block[] {
  const at = OBJ_ANCHORS.OBJ_01;
  return [
    {
      id: `${prefix}-notebook-cover`,
      position: [at.x, DESK_TOP + 0.009, at.z],
      size: [0.19, 0.014, 0.24],
      rotation: [0, toRad(6), 0],
      color: PALETTE.notebookCover,
    },
    {
      id: `${prefix}-notebook-pages`,
      position: [at.x + 0.005, DESK_TOP + 0.019, at.z],
      size: [0.172, 0.008, 0.224],
      rotation: [0, toRad(6), 0],
      color: PALETTE.notebookPages,
    },
    {
      id: `${prefix}-notebook-spiral`,
      position: [at.x - 0.088, DESK_TOP + 0.016, at.z + 0.008],
      size: [0.014, 0.014, 0.232],
      rotation: [0, toRad(6), 0],
      color: PALETTE.spiralWire,
    },
    {
      id: `${prefix}-notebook-pen`,
      position: [at.x - 0.135, DESK_TOP + 0.006, at.z + 0.01],
      size: [0.01, 0.01, 0.145],
      rotation: [0, toRad(-14), 0],
      color: PALETTE.penBody,
    },
    {
      id: `${prefix}-notebook-pen-clip`,
      position: [at.x - 0.135, DESK_TOP + 0.012, at.z - 0.04],
      size: [0.006, 0.004, 0.032],
      rotation: [0, toRad(-14), 0],
      color: PALETTE.penTrim,
    },
  ];
}

const MONITOR_AT = OBJ_ANCHORS.OBJ_04;
const MONITOR_BASE_SIZE: Vec3Tuple = [0.34, 0.02, 0.23];
const MONITOR_SCREEN_SIZE: Vec3Tuple = [0.34, 0.23, 0.012];
const MONITOR_TILT = -0.24;
const MONITOR_BASE_TOP = DESK_TOP + MONITOR_BASE_SIZE[1];
const MONITOR_BACK_Z = MONITOR_AT.z - MONITOR_BASE_SIZE[2] / 2;
const MONITOR_UP_Y = Math.cos(MONITOR_TILT);
const MONITOR_UP_Z = Math.sin(MONITOR_TILT);

export const CASE02_MONITOR_SCREEN_CENTRE: Vec3Tuple = [
  MONITOR_AT.x,
  MONITOR_BASE_TOP + (MONITOR_SCREEN_SIZE[1] / 2) * MONITOR_UP_Y,
  MONITOR_BACK_Z + (MONITOR_SCREEN_SIZE[1] / 2) * MONITOR_UP_Z,
];

function monitorBlocks(prefix: string): readonly Block[] {
  return [
    {
      id: `${prefix}-monitor-base`,
      position: [MONITOR_AT.x, DESK_TOP + MONITOR_BASE_SIZE[1] / 2, MONITOR_AT.z],
      size: MONITOR_BASE_SIZE,
      color: PALETTE.monitorChassis,
    },
    {
      id: `${prefix}-monitor-screen`,
      position: CASE02_MONITOR_SCREEN_CENTRE,
      size: MONITOR_SCREEN_SIZE,
      rotation: [MONITOR_TILT, 0, 0],
      color: PALETTE.monitorScreenAlertBg,
      emissive: PALETTE.monitorPopupAmber,
      emissiveIntensity: 0.72,
    },
    {
      id: `${prefix}-monitor-popup`,
      position: [
        CASE02_MONITOR_SCREEN_CENTRE[0],
        CASE02_MONITOR_SCREEN_CENTRE[1] + 0.008 * MONITOR_UP_Y,
        CASE02_MONITOR_SCREEN_CENTRE[2] + 0.008 * MONITOR_UP_Z + 0.008,
      ],
      size: [0.23, 0.14, 0.004],
      rotation: [MONITOR_TILT, 0, 0],
      color: PALETTE.monitorPopupBorder,
      emissive: PALETTE.monitorPopupAmber,
      emissiveIntensity: 1.05,
    },
    {
      id: `${prefix}-monitor-alert-bar`,
      position: [
        CASE02_MONITOR_SCREEN_CENTRE[0],
        CASE02_MONITOR_SCREEN_CENTRE[1] + 0.042 * MONITOR_UP_Y,
        CASE02_MONITOR_SCREEN_CENTRE[2] + 0.042 * MONITOR_UP_Z + 0.011,
      ],
      size: [0.18, 0.016, 0.003],
      rotation: [MONITOR_TILT, 0, 0],
      color: PALETTE.monitorAlertBar,
      emissive: PALETTE.monitorAlertBar,
      emissiveIntensity: 0.85,
    },
  ];
}

/** OBJ_02: stack & basket of $48,500 invoices and bank statements under the desk. */
export const CASE02_RECEIPTS_BLOCKS: readonly Block[] = (() => {
  const at = OBJ_ANCHORS.OBJ_02;
  return [
    {
      id: 'c2-receipt-tray',
      position: [at.x, 0.015, at.z + 0.14],
      size: [0.3, 0.03, 0.24],
      color: PALETTE.trayWire,
    },
    {
      id: 'c2-invoice-stack-lower',
      position: [at.x - 0.02, 0.052, at.z + 0.14],
      size: [0.24, 0.044, 0.19],
      rotation: [0, toRad(5), 0],
      color: PALETTE.invoicePaper,
    },
    {
      id: 'c2-invoice-stack-upper',
      position: [at.x + 0.01, 0.088, at.z + 0.13],
      size: [0.22, 0.028, 0.17],
      rotation: [0, toRad(-7), 0],
      color: PALETTE.manilaFolder,
    },
    {
      id: 'c2-invoice-stamp-sheet',
      position: [at.x + 0.01, 0.104, at.z + 0.13],
      size: [0.19, 0.004, 0.14],
      rotation: [0, toRad(-4), 0],
      color: PALETTE.invoiceStamp,
    },
    {
      id: 'c2-basket-statement-a',
      position: [at.x - 0.03, 0.305, at.z + 0.02],
      size: [0.14, 0.04, 0.18],
      rotation: [toRad(14), toRad(10), toRad(-8)],
      color: PALETTE.invoicePaper,
    },
    {
      id: 'c2-basket-statement-b',
      position: [at.x + 0.04, 0.312, at.z - 0.02],
      size: [0.13, 0.036, 0.16],
      rotation: [toRad(-10), toRad(-16), toRad(6)],
      color: PALETTE.manilaFolder,
    },
  ];
})();

/** OBJ_03: decorative Margaret & Emily photo + teacher books + session log folder on cabinet. */
const cabinetBlocks: readonly Block[] = (() => {
  const photoAt = OBJ_ANCHORS.OBJ_03;
  return [
    {
      id: 'c2-cabinet-book-bottom',
      position: [photoAt.x - 0.06, CABINET_TOP + 0.018, photoAt.z - 0.28],
      size: [0.24, 0.036, 0.18],
      rotation: [0, toRad(8), 0],
      color: '#344f66',
    },
    {
      id: 'c2-cabinet-book-middle',
      position: [photoAt.x - 0.055, CABINET_TOP + 0.052, photoAt.z - 0.275],
      size: [0.22, 0.032, 0.16],
      rotation: [0, toRad(-5), 0],
      color: '#6b332e',
    },
    {
      id: 'c2-cabinet-book-top',
      position: [photoAt.x - 0.06, CABINET_TOP + 0.082, photoAt.z - 0.28],
      size: [0.2, 0.028, 0.15],
      rotation: [0, toRad(3), 0],
      color: '#465e46',
    },
    {
      id: 'c2-cabinet-session-folder',
      position: [photoAt.x + 0.16, CABINET_TOP + 0.01, photoAt.z + 0.18],
      size: [0.2, 0.018, 0.16],
      rotation: [0, toRad(-14), 0],
      color: PALETTE.manilaFolder,
    },
    {
      id: 'c2-cabinet-session-sheet',
      position: [photoAt.x + 0.16, CABINET_TOP + 0.021, photoAt.z + 0.18],
      size: [0.17, 0.004, 0.13],
      rotation: [0, toRad(-14), 0],
      color: PALETTE.invoicePaper,
    },
  ];
})();

/** OBJ_05: unlocked face-up smartphone on the side shelf (Present). */
const presentPhoneBlocks: readonly Block[] = (() => {
  const at = OBJ_ANCHORS.OBJ_05;
  const yaw = toRad(14);
  return [
    {
      id: 'c2-phone-body',
      position: [at.x, SHELF_TOP + 0.006, at.z],
      size: [0.076, 0.01, 0.15],
      rotation: [0, yaw, 0],
      color: PALETTE.phoneBody,
    },
    {
      id: 'c2-phone-screen',
      position: [at.x, SHELF_TOP + 0.012, at.z],
      size: [0.066, 0.002, 0.134],
      rotation: [0, yaw, 0],
      color: PALETTE.phoneScreen,
      emissive: PALETTE.phoneScreen,
      emissiveIntensity: 0.75,
    },
    {
      id: 'c2-phone-call-bar',
      position: [at.x, SHELF_TOP + 0.0135, at.z - 0.018],
      size: [0.05, 0.001, 0.022],
      rotation: [0, yaw, 0],
      color: PALETTE.phoneScreenBar,
      emissive: PALETTE.phoneScreenBar,
      emissiveIntensity: 0.9,
    },
  ];
})();

/** OBJ_06: Evidence & Hypotheses pinboard on west wall (WALL_PHOTO). */
const pinboardBlocks: readonly Block[] = (() => {
  const at = OBJ_ANCHORS.OBJ_06;
  const x = ROOM_BOUNDS.minX + 0.054;
  return [
    {
      id: 'c2-pinboard-frame',
      position: [x - 0.004, at.y, at.z],
      size: [0.012, 0.56, 0.66],
      color: PALETTE.pinboardFrame,
    },
    {
      id: 'c2-pinboard-cork',
      position: [x + 0.004, at.y, at.z],
      size: [0.008, 0.5, 0.6],
      color: PALETTE.corkBoard,
    },
    {
      id: 'c2-pinboard-card-h1',
      position: [x + 0.01, at.y + 0.11, at.z - 0.16],
      size: [0.004, 0.14, 0.18],
      rotation: [toRad(3), 0, 0],
      color: PALETTE.pinCard,
    },
    {
      id: 'c2-pinboard-card-h2',
      position: [x + 0.01, at.y + 0.1, at.z + 0.14],
      size: [0.004, 0.14, 0.18],
      rotation: [toRad(-4), 0, 0],
      color: PALETTE.pinCard,
    },
    {
      id: 'c2-pinboard-card-h3',
      position: [x + 0.01, at.y - 0.11, at.z],
      size: [0.004, 0.14, 0.2],
      rotation: [toRad(2), 0, 0],
      color: PALETTE.pinCard,
    },
    {
      id: 'c2-pinboard-thread',
      position: [x + 0.012, at.y + 0.01, at.z - 0.01],
      size: [0.002, 0.006, 0.32],
      rotation: [toRad(-18), 0, 0],
      color: PALETTE.pinThread,
    },
  ];
})();

/** Present-state dressing blocks for Case #02 ACT1/ACT2 (excluding receipts which are toggled separately). */
export const CASE02_PRESENT_BLOCKS: readonly Block[] = [
  ...uprightChairBlocks('c2-present', CASE02_PRESENT_CHAIR.x, CASE02_PRESENT_CHAIR.z, CASE02_PRESENT_CHAIR.facingDeg),
  ...studyLampBlocks('c2-present'),
  ...spiralNotebookBlocks('c2-present'),
  ...monitorBlocks('c2-present'),
  ...cabinetBlocks,
  ...presentPhoneBlocks,
  ...pinboardBlocks,
];

/** Flashback desk phone + pre-19:14 clock + upright chair + notebook + monitor for ACT3/ACT4. */
export const CASE02_FLASHBACK_BLOCKS: readonly Block[] = [
  ...uprightChairBlocks('c2-fb', CASE02_FLASHBACK_CHAIR.x, CASE02_FLASHBACK_CHAIR.z, 180),
  ...studyLampBlocks('c2-fb'),
  ...spiralNotebookBlocks('c2-fb'),
  ...monitorBlocks('c2-fb'),
  {
    id: 'c2-fb-clock-body',
    position: [CASE02_FB_CLOCK_AT.x, DESK_TOP + 0.032, CASE02_FB_CLOCK_AT.z],
    size: [0.11, 0.064, 0.044],
    rotation: [0, toRad(16), 0],
    color: PALETTE.clockBody,
  },
  {
    id: 'c2-fb-clock-face',
    position: [CASE02_FB_CLOCK_AT.x + 0.004, DESK_TOP + 0.034, CASE02_FB_CLOCK_AT.z + 0.023],
    size: [0.086, 0.038, 0.004],
    rotation: [0, toRad(16), 0],
    color: PALETTE.clockFace,
    emissive: PALETTE.clockFace,
    emissiveIntensity: 0.7,
  },
  {
    id: 'c2-fb-phone-body',
    position: [CASE02_FB_PHONE_AT.x, DESK_TOP + 0.005, CASE02_FB_PHONE_AT.z],
    size: [0.076, 0.01, 0.15],
    rotation: [0, toRad(-10), 0],
    color: PALETTE.phoneBody,
  },
  {
    id: 'c2-fb-phone-screen',
    position: [CASE02_FB_PHONE_AT.x, DESK_TOP + 0.011, CASE02_FB_PHONE_AT.z],
    size: [0.066, 0.002, 0.134],
    rotation: [0, toRad(-10), 0],
    color: PALETTE.phoneScreen,
    emissive: PALETTE.phoneScreen,
    emissiveIntensity: 0.75,
  },
];

// ---------------------------------------------------------------------------
// Evening rain outside the north window

export type Case02RainArea = {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly z: number;
};

export const CASE02_RAIN = {
  streaks: 90,
  fallSpeed: 3.4,
  streakLength: 0.16,
  streakWidth: 0.005,
  color: '#9fb6d8',
  opacity: 0.48,
  area: {
    minX: WINDOW.x - WINDOW.width / 2 + 0.04,
    maxX: WINDOW.x + WINDOW.width / 2 - 0.04,
    minY: WINDOW.y - WINDOW.height / 2 + 0.1,
    maxY: WINDOW.y + WINDOW.height / 2 - 0.1,
    z: ROOM_BOUNDS.minZ + 0.03,
  } satisfies Case02RainArea,
} as const;

const fract = (value: number): number => value - Math.floor(value);

export function case02RainSeed(
  index: number,
  area: Case02RainArea = CASE02_RAIN.area,
): { x: number; z: number; phase: number } {
  const golden = 0.6180339887498949;
  return {
    x: area.minX + fract(index * golden) * (area.maxX - area.minX),
    z: area.z - fract(index * 0.7548776662466927) * 0.004,
    phase: fract(index * 0.5698402909980532 + 0.31),
  };
}

// ---------------------------------------------------------------------------
// Lighting & attention-ease math

function clamp01(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

export function lerpHexColor(fromHex: string, toHex: string, t: number): string {
  const clamped = clamp01(t);
  if (clamped <= 0) return fromHex;
  if (clamped >= 1) return toHex;
  const byteAt = (hex: string, offset: number) => parseInt(hex.slice(offset, offset + 2), 16);
  const channel = (offset: number) =>
    Math.round(lerp(byteAt(fromHex, offset), byteAt(toHex, offset), clamped))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

export type Case02PresentLightState = {
  readonly ambientColor: string;
  readonly ambientIntensity: number;
  readonly studyLampColor: string;
  readonly studyLampIntensity: number;
  readonly overheadColor: string;
  readonly overheadIntensity: number;
  readonly monitorLightColor: string;
  readonly monitorLightIntensity: number;
  readonly windowLightColor: string;
  readonly windowLightIntensity: number;
  readonly windowGlowOpacity: number;
  readonly monitorEmissiveIntensity: number;
};

export function case02PresentLevelStep(
  level: number,
  lit: boolean,
  deltaS: number,
  reduceEffects: boolean,
  paused: boolean,
): number {
  if (lit) return 1;
  if (!reduceEffects) return 0;
  if (paused) return level;
  const safeDelta = Number.isFinite(deltaS) && deltaS > 0 ? deltaS : 0;
  return Math.max(0, level - safeDelta / CASE02_LIGHT_FADE_S);
}

export function case02PresentLighting(
  elapsedS: number,
  level: number,
  reduceEffects: boolean,
): Case02PresentLightState {
  const safeLevel = clamp01(level);
  const pulse = reduceEffects ? 1 : 1 + 0.06 * Math.sin(elapsedS * Math.PI * 1.4);
  return {
    ambientColor: '#8a857e',
    ambientIntensity: 0.38 * safeLevel,
    studyLampColor: '#ffca80',
    studyLampIntensity: 3.4 * safeLevel,
    overheadColor: '#d9ccb8',
    overheadIntensity: 4.4 * safeLevel,
    monitorLightColor: '#ff5a2a',
    monitorLightIntensity: 0.9 * pulse * safeLevel,
    windowLightColor: '#7fa0cc',
    windowLightIntensity: 1.35 * safeLevel,
    windowGlowOpacity: 0.14 * safeLevel,
    monitorEmissiveIntensity: 0.92 * pulse * safeLevel,
  };
}

/** True only while in ACT3 with attentionActive === true. */
export function isCase02AttentionAlertActive(
  phase: Case02LifecyclePhase,
  attentionActive: boolean,
): boolean {
  return phase === 'ACT3' && attentionActive;
}

/** Smoothly steps normalized alert mix [0..1] toward targetActive; freezes when paused. */
export function stepAttentionEase(
  current: number,
  targetActive: boolean,
  deltaS: number,
  reduceEffects: boolean,
  paused: boolean,
): number {
  const clamped = clamp01(current);
  if (paused) return clamped;
  const safeDelta = Number.isFinite(deltaS) && deltaS > 0 ? deltaS : 0;
  const duration = reduceEffects ? CASE02_ATTENTION_EASE_REDUCED_S : CASE02_ATTENTION_EASE_S;
  const step = safeDelta / duration;
  if (targetActive) return Math.min(1, clamped + step);
  return Math.max(0, clamped - step);
}

export type Case02FlashbackLightState = {
  readonly alertMix: number;
  readonly ambientColor: string;
  readonly ambientIntensity: number;
  readonly studyLampColor: string;
  readonly studyLampIntensity: number;
  readonly monitorLightColor: string;
  readonly monitorLightIntensity: number;
  readonly roomFillColor: string;
  readonly roomFillIntensity: number;
  readonly windowLightColor: string;
  readonly windowLightIntensity: number;
  readonly monitorScreenColor: string;
  readonly monitorEmissiveColor: string;
  readonly monitorEmissiveIntensity: number;
  readonly popupEmissiveColor: string;
  readonly popupEmissiveIntensity: number;
  readonly fogColor: string;
};

/**
 * Interpolates all flashback lights & monitor glow from calm cool-blue (alertMix = 0)
 * to amber-red alert (alertMix = 1). Pulse is completely steady under reduceEffects.
 */
export function case02FlashbackLighting(
  alertMix: number,
  elapsedS: number,
  reduceEffects: boolean,
): Case02FlashbackLightState {
  const mix = clamp01(alertMix);
  const pulse = reduceEffects ? 1 : 1 + 0.12 * mix * Math.sin(elapsedS * Math.PI * 1.6);

  return {
    alertMix: mix,
    ambientColor: lerpHexColor('#6d88b0', '#966862', mix),
    ambientIntensity: lerp(0.42, 0.36, mix),
    studyLampColor: '#ffca80',
    studyLampIntensity: lerp(2.7, 2.1, mix),
    monitorLightColor: lerpHexColor('#5da8ff', '#ff5a2a', mix),
    monitorLightIntensity: lerp(0.55, 1.15, mix) * pulse,
    roomFillColor: lerpHexColor('#86a6d4', '#b88276', mix),
    roomFillIntensity: lerp(2.4, 1.9, mix),
    windowLightColor: '#7fa0cc',
    windowLightIntensity: lerp(1.15, 0.9, mix),
    monitorScreenColor: lerpHexColor('#244f82', '#4a1510', mix),
    monitorEmissiveColor: lerpHexColor('#4a98e8', '#ff5424', mix),
    monitorEmissiveIntensity: lerp(0.68, 0.98, mix) * pulse,
    popupEmissiveColor: lerpHexColor('#6bb5ff', '#ff642e', mix),
    popupEmissiveIntensity: lerp(0.45, 1.15, mix) * pulse,
    fogColor: lerpHexColor('#08101c', '#14090a', mix),
  };
}

// ---------------------------------------------------------------------------
// Seat_View framing & camera easing math (reuses seatFraming + DESK_ANCHOR)

export function case02SeatFramingFor(
  phase: Case02LifecyclePhase,
  step: Case02Act3Step | null,
  chosenPov: Case02PovChoice | null,
): FramingId {
  if (phase === 'ACT4') return 'consequence';
  switch (step) {
    case 'BEAT_1':
      return 'beat1';
    case 'BEAT_2':
      return 'beat2';
    case 'DECISION':
      return 'beat3';
    case 'OUTCOME':
      return chosenPov === 'CALL_EMILY' ? 'beat4' : 'beat1';
    case null:
      return 'spawn';
  }
}

export function case02SeatPoseFor(
  phase: Case02LifecyclePhase,
  step: Case02Act3Step | null,
  chosenPov: Case02PovChoice | null,
): CameraPose {
  return framingPose(case02SeatFramingFor(phase, step, chosenPov));
}

export type Case02CameraEaseState = {
  readonly framing: FramingId;
  readonly from: CameraPose | null;
  readonly elapsedMs: number;
};

export function stepCase02CameraEase(
  prev: Case02CameraEaseState | null,
  framing: FramingId,
  heldPose: CameraPose,
  deltaMs: number,
): Case02CameraEaseState {
  if (prev === null) {
    return { framing, from: null, elapsedMs: FRAMING_EASE_MS };
  }
  if (prev.framing !== framing) {
    return { framing, from: { ...heldPose }, elapsedMs: 0 };
  }
  const safeDelta = Number.isFinite(deltaMs) && deltaMs > 0 ? deltaMs : 0;
  return {
    framing,
    from: prev.from,
    elapsedMs: Math.min(FRAMING_EASE_MS, prev.elapsedMs + safeDelta),
  };
}

export function case02CameraPoseAt(easeState: Case02CameraEaseState): CameraPose {
  const target = framingPose(easeState.framing);
  if (easeState.from === null) return target;
  return easePose(easeState.from, target, easeState.elapsedMs);
}

/** Shared point-light positions (<= 4 PointLights, 0 SpotLights). */
export const CASE02_LIGHT_POSITIONS = {
  studyLamp: [CASE02_STUDY_LAMP_AT.x + 0.06, DESK_TOP + 0.34, CASE02_STUDY_LAMP_AT.z + 0.06] as Vec3Tuple,
  overhead: [TUBE_LIGHT.x, TUBE_LIGHT.y - 0.14, TUBE_LIGHT.z] as Vec3Tuple,
  monitorGlow: [MONITOR_AT.x + 0.04, DESK_TOP + 0.18, MONITOR_AT.z + 0.14] as Vec3Tuple,
  windowRain: [WINDOW.x, WINDOW.y, ROOM_BOUNDS.minZ + 0.48] as Vec3Tuple,
} as const;
