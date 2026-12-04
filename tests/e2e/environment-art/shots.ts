// Fixed Shot list, crop boxes, and magnifier lens points for `case-01-environment-art`
// (design "Shot list", R2.2, R3.1, R6.3, R11.1). Pure data + hitAreas read-only import.
import {
  EXPERT_AREAS,
  OFFICER_AREAS,
  type HitRect,
  type PhotoPoint,
} from '../../../src/ui/magnifier/hitAreas';

export const ART_VIEWPORTS = [
  { width: 1280, height: 720, key: '1280x720' },
  { width: 1920, height: 1080, key: '1920x1080' },
] as const;

export type ViewportSpec = (typeof ART_VIEWPORTS)[number];
export type ViewportKey = ViewportSpec['key'];

export type CropBox = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export type ShotId =
  | 'S-01'
  | 'S-02'
  | 'S-03'
  | 'S-04'
  | 'S-05'
  | 'S-06'
  | 'S-07'
  | 'S-08'
  | 'S-09'
  | 'S-10'
  | 'S-11'
  | 'S-12'
  | 'S-13'
  | 'S-14'
  | 'S-15'
  | 'S-16'
  | 'S-17'
  | 'S-18'
  | 'S-19';

export type ShotPose = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yawDeg: number;
  readonly pitchDeg: number;
};

export type ShotDef = {
  readonly id: ShotId;
  readonly name: string;
  readonly state: 'START_MENU' | 'ACT1' | 'ACT2_TO_ACT3' | 'ACT3';
  readonly language: 'EN';
  readonly reduceEffects: boolean;
  readonly checks: readonly string[];
  readonly pose?: ShotPose;
  readonly screen?: string;
  readonly perfTarget: boolean;
};

/** The 19 fixed Shots of `case-01-environment-art` design "Shot list". */
export const SHOTS: readonly ShotDef[] = [
  {
    id: 'S-01',
    name: 'Spawn',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R3.1', 'R3.3', 'R5.1', 'R5.4', 'R9.2'],
    pose: { x: -1.1, y: 1.6, z: 2.5, yawDeg: 180, pitchDeg: -38 },
    perfTarget: true,
  },
  {
    id: 'S-02',
    name: 'Desk stop',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R3.1', 'R3.2'],
    pose: { x: -1.1, y: 1.6, z: -0.25, yawDeg: 180, pitchDeg: -38 },
    perfTarget: true,
  },
  {
    id: 'S-03',
    name: 'OBJ_02',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R3.3'],
    pose: { x: -1.1, y: 1.6, z: 0.3, yawDeg: 180, pitchDeg: -55 },
    perfTarget: false,
  },
  {
    id: 'S-04',
    name: 'OBJ_04',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R5.1', 'R5.3'],
    pose: { x: -0.65, y: 1.6, z: 0.0, yawDeg: 180, pitchDeg: -33 },
    perfTarget: false,
  },
  {
    id: 'S-05',
    name: 'OBJ_05',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R5.4'],
    pose: { x: 0.5, y: 1.6, z: -0.3, yawDeg: 227, pitchDeg: -38.5 },
    perfTarget: false,
  },
  {
    id: 'S-06',
    name: 'Work_Corner and window',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R2.1', 'R3.4'],
    pose: { x: -1.1, y: 1.6, z: -0.25, yawDeg: 155, pitchDeg: -2 },
    perfTarget: true,
  },
  {
    id: 'S-07',
    name: 'Family_Corner',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R2.2', 'R2.4'],
    pose: { x: 1.0, y: 1.6, z: 0.1, yawDeg: 160, pitchDeg: -15 },
    perfTarget: true,
  },
  {
    id: 'S-08',
    name: 'Seat_View Beat 1',
    state: 'ACT3',
    language: 'EN',
    reduceEffects: false,
    checks: ['R4.1', 'R4.2', 'R4.3', 'R5.2'],
    screen: 'beat1',
    perfTarget: true,
  },
  {
    id: 'S-09',
    name: 'Seat_View Beat 3 frozen',
    state: 'ACT3',
    language: 'EN',
    reduceEffects: false,
    checks: ['R4.3', 'R5.2'],
    screen: 'beat3-frozen',
    perfTarget: true,
  },
  {
    id: 'S-10',
    name: 'Seat_View Beat 4 arrival',
    state: 'ACT3',
    language: 'EN',
    reduceEffects: false,
    checks: ['R5.5'],
    screen: 'beat4-officer',
    perfTarget: false,
  },
  {
    id: 'S-11',
    name: 'S-10 with Reduce effects',
    state: 'ACT3',
    language: 'EN',
    reduceEffects: true,
    checks: ['R5.6', 'R8.1'],
    screen: 'beat4-officer',
    perfTarget: false,
  },
  {
    id: 'S-12',
    name: 'Neutral Consequence',
    state: 'ACT3',
    language: 'EN',
    reduceEffects: false,
    checks: ['R4.5'],
    screen: 'consequence-neutral',
    perfTarget: false,
  },
  {
    id: 'S-13',
    name: '23:15 window',
    state: 'ACT3',
    language: 'EN',
    reduceEffects: false,
    checks: ['R4.4'],
    screen: 'beat1-window',
    perfTarget: false,
  },
  {
    id: 'S-14',
    name: 'Expert photo lens',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R6.1', 'R6.3', 'R6.4'],
    screen: 'laptop-tab2-magnifier',
    perfTarget: false,
  },
  {
    id: 'S-15',
    name: 'Officer photo lens',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R6.1', 'R6.3', 'R6.4', 'R6.5'],
    screen: 'phone-thread2-magnifier',
    perfTarget: false,
  },
  {
    id: 'S-16',
    name: 'Cabinet photo',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R6.6', 'R7.1'],
    screen: 'cabinet',
    perfTarget: false,
  },
  {
    id: 'S-17',
    name: 'OBJ_01 close-up HUD',
    state: 'ACT1',
    language: 'EN',
    reduceEffects: false,
    checks: ['R9.2'],
    screen: 'obj01-closeup',
    perfTarget: false,
  },
  {
    id: 'S-18',
    name: 'Start menu',
    state: 'START_MENU',
    language: 'EN',
    reduceEffects: false,
    checks: ['R9.2'],
    screen: 'start-menu',
    perfTarget: false,
  },
  {
    id: 'S-19',
    name: 'Light cut',
    state: 'ACT2_TO_ACT3',
    language: 'EN',
    reduceEffects: false,
    checks: ['R5.7'],
    screen: 'rewind-cut',
    perfTarget: false,
  },
];

export const PERF_SHOT_IDS: readonly ShotId[] = SHOTS.filter((s) => s.perfTarget).map((s) => s.id);

/**
 * R3.1 S-01 crop boxes at 1280x720 and 1920x1080:
 * `passbookPool` frames the torn passbook and its cold desk pool;
 * `laptopScreen` frames the 3D red frozen laptop screen at OBJ_04.
 */
export const S01_CROPS: Readonly<
  Record<ViewportKey, { readonly passbookPool: CropBox; readonly laptopScreen: CropBox }>
> = {
  '1280x720': {
    passbookPool: { x: 576, y: 50, width: 128, height: 56 },
    laptopScreen: { x: 696, y: 30, width: 62, height: 44 },
  },
  '1920x1080': {
    passbookPool: { x: 864, y: 75, width: 192, height: 84 },
    laptopScreen: { x: 1044, y: 45, width: 93, height: 66 },
  },
};

/**
 * R2.2 S-07 crop boxes at 1280x720 and 1920x1080:
 * `cabinetFront` frames the illuminated Family_Corner cabinet doors;
 * `adjacentWall` frames the adjacent darker north wall/wainscot immediately to its left.
 */
export const S07_CROPS: Readonly<
  Record<ViewportKey, { readonly cabinetFront: CropBox; readonly adjacentWall: CropBox }>
> = {
  '1280x720': {
    cabinetFront: { x: 640, y: 340, width: 76, height: 190 },
    adjacentWall: { x: 460, y: 350, width: 110, height: 140 },
  },
  '1920x1080': {
    cabinetFront: { x: 960, y: 510, width: 114, height: 285 },
    adjacentWall: { x: 690, y: 525, width: 165, height: 210 },
  },
};

const rectCentre = (rect: HitRect): PhotoPoint => ({
  x: Math.round(rect.x + rect.width / 2),
  y: Math.round(rect.y + rect.height / 2),
});

export const OUTSIDE_LENS_POINT: PhotoPoint = { x: 20, y: 20 };

/** Fixed S-14 lens centres derived directly from `EXPERT_AREAS` so before/after pairs match. */
export const S14_LENS_POINTS: ReadonlyArray<{ readonly id: string; readonly point: PhotoPoint }> = [
  { id: 'CERT_TEXT', point: rectCentre(EXPERT_AREAS.CERT_TEXT) },
  { id: 'SIX_FINGER', point: rectCentre(EXPERT_AREAS.SIX_FINGER) },
  { id: 'OUTSIDE', point: OUTSIDE_LENS_POINT },
];

/** Fixed S-15 lens centres derived directly from `OFFICER_AREAS` so before/after pairs match. */
export const S15_LENS_POINTS: ReadonlyArray<{ readonly id: string; readonly point: PhotoPoint }> = [
  { id: 'INSIGNIA', point: rectCentre(OFFICER_AREAS.INSIGNIA) },
  { id: 'NAMEPLATE', point: rectCentre(OFFICER_AREAS.NAMEPLATE) },
  { id: 'ACCOUNT', point: rectCentre(OFFICER_AREAS.ACCOUNT) },
  { id: 'OUTSIDE', point: OUTSIDE_LENS_POINT },
];
