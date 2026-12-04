// Fixed 20-Shot verification list, viewports, crop boxes, and WebGL budget ceilings
// for `case-02-environment-art` (design §4, §4.1, §5.2; task 4.1; R2.4, R3.1, R12.1-R12.4).
// Pure TypeScript data module with zero runtime DOM or WebGL side effects.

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

export type Case02ShotId =
  | 'C2-S01'
  | 'C2-S02'
  | 'C2-S03'
  | 'C2-S04'
  | 'C2-S05'
  | 'C2-S06'
  | 'C2-S07'
  | 'C2-S08'
  | 'C2-S09'
  | 'C2-S10'
  | 'C2-S11'
  | 'C2-S12'
  | 'C2-S13'
  | 'C2-S14'
  | 'C2-S15'
  | 'C2-S16'
  | 'C2-S17'
  | 'C2-S18'
  | 'C2-S19'
  | 'C2-S20';

export type Case02ShotState =
  | 'BRIEFING_OR_ACT2'
  | 'ACT1'
  | 'ACT1_OR_ACT2'
  | 'ACT2_TO_ACT3'
  | 'ACT3';

export type Case02ShotPose = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yawDeg: number;
  readonly pitchDeg: number;
};

export type Case02ShotDef = {
  readonly id: Case02ShotId;
  readonly name: string;
  readonly state: Case02ShotState;
  readonly languages: readonly ('EN' | 'VI')[];
  readonly reduceEffects: boolean;
  readonly perfTarget: boolean;
  readonly checks: readonly string[];
  readonly pose?: Case02ShotPose;
  readonly screen?: string;
};

/**
 * Canonical 3-Zone Study-Parlor geometry constants mirrored for standalone Shot verification
 * (`case-02-investigation-study` design §1; cross-checked against `case02Layout.ts` in Wave 4).
 */
export const CASE02_SHOT_ROOM_BOUNDS = {
  minX: -3.80,
  maxX: 3.80,
  minZ: -4.20,
  maxZ: 4.20,
} as const;

export const CASE02_SHOT_EYE_HEIGHT = 1.60;
export const CASE02_SHOT_SEATED_EYE_HEIGHT = 1.18;
export const CASE02_SHOT_PLAYER_RADIUS = 0.30;
export const CASE02_SHOT_FOV_VERTICAL_DEG = 60;

export type ShotRect2 = {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
};

/** Canonical 10 pairwise-disjoint furniture colliders inside Margaret's study (`case02Layout.ts`). */
export const CASE02_SHOT_COLLIDERS: Readonly<Record<string, ShotRect2>> = {
  FOYER_HALL_TREE_BOX: { minX: -3.80, maxX: -3.15, minZ: 3.15, maxZ: 4.05 },
  GRANDFATHER_CLOCK_BOX: { minX: -3.80, maxX: -3.16, minZ: 1.55, maxZ: 2.25 },
  WEST_BOOKCASE_SOUTH_BOX: { minX: -3.80, maxX: -3.42, minZ: 0.25, maxZ: 1.35 },
  WEST_BOOKCASE_NORTH_BOX: { minX: -3.80, maxX: -3.42, minZ: -2.35, maxZ: -1.25 },
  NW_CREDENZA_BOX: { minX: -3.75, maxX: -2.55, minZ: -4.12, maxZ: -3.15 },
  STUDY_DESK_BOX: { minX: -1.50, maxX: 0.35, minZ: -2.45, maxZ: -1.65 },
  DESK_CHAIR_BOX: { minX: 0.55, maxX: 1.15, minZ: -1.55, maxZ: -0.95 },
  FIREPLACE_HEARTH_BOX: { minX: 2.70, maxX: 3.80, minZ: -1.10, maxZ: 0.50 },
  SE_END_TABLE_BOX: { minX: 1.40, maxX: 2.00, minZ: 1.54, maxZ: 2.10 },
  SE_WINGBACK_CHAIR_BOX: { minX: 2.20, maxX: 3.15, minZ: 1.95, maxZ: 2.90 },
};

/** Canonical 3D anchor points projected in `C2-S01` and `C2-S05` crop checks. */
export const CASE02_SHOT_ANCHORS = {
  OBJ_01: { x: -1.10, y: 0.80, z: -2.05 },
  OBJ_02: { x: -3.05, y: 0.88, z: -3.60 },
  OBJ_03: { x: 3.18, y: 1.56, z: -0.30 },
  OBJ_04: { x: -0.15, y: 1.05, z: -2.10 },
  OBJ_05: { x: 1.78, y: 0.74, z: 1.82 },
  OBJ_06: { x: -3.72, y: 1.52, z: -0.50 },
} as const;

/** The 20 fixed Shots of `case-02-environment-art` design §4 (`C2-S01`..`C2-S20`). */
export const CASE02_SHOTS: readonly Case02ShotDef[] = [
  {
    id: 'C2-S01',
    name: 'Spawn Focal Hierarchy',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: true,
    pose: { x: -1.10, y: 1.60, z: 2.75, yawDeg: 180, pitchDeg: -22 },
    checks: ['R3.1', 'R2.1', 'R3.3', 'R10.4'],
  },
  {
    id: 'C2-S02',
    name: 'Straight KeyW Desk Stop (OBJ_01)',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: true,
    pose: { x: -1.10, y: 1.60, z: -1.35, yawDeg: 180, pitchDeg: -49 },
    checks: ['R3.2', 'R5.3', 'R5.5'],
  },
  {
    id: 'C2-S03',
    name: 'NW Credenza Dossiers (OBJ_02)',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: false,
    pose: { x: -3.05, y: 1.60, z: -2.85, yawDeg: 180, pitchDeg: -44 },
    checks: ['R3.3', 'R4.3', 'R5.6'],
  },
  {
    id: 'C2-S04',
    name: '24" All-in-One Monitor (OBJ_04)',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: true,
    pose: { x: -0.15, y: 1.60, z: -1.35, yawDeg: 180, pitchDeg: -36 },
    checks: ['R4.5', 'R7.1', 'R7.2'],
  },
  {
    id: 'C2-S05',
    name: 'East Hearth Mantel (OBJ_03)',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: true,
    pose: { x: 1.60, y: 1.60, z: -0.30, yawDeg: 90, pitchDeg: -3 },
    checks: ['R2.4', 'R2.5', 'R5.6'],
  },
  {
    id: 'C2-S06',
    name: 'West 3D Catenary Pinboard (OBJ_06)',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: true,
    pose: { x: -2.85, y: 1.60, z: -0.50, yawDeg: 270, pitchDeg: -5 },
    checks: ['R4.3', 'R5.7'],
  },
  {
    id: 'C2-S07',
    name: 'SE Reading Parlor & Wingback',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: true,
    pose: { x: 0.35, y: 1.60, z: 0.80, yawDeg: 54.5, pitchDeg: -22 },
    checks: ['R2.1', 'R2.6', 'R3.3', 'R5.4'],
  },
  {
    id: 'C2-S08',
    name: 'North Storm Bay Window Alcove',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: true,
    pose: { x: 0.00, y: 1.60, z: -1.30, yawDeg: 180, pitchDeg: -2 },
    checks: ['R2.3', 'R6.1', 'R6.2', 'R6.3'],
  },
  {
    id: 'C2-S09',
    name: 'SW Foyer GrandfatherClock3D',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: false,
    pose: { x: -2.15, y: 1.60, z: 1.90, yawDeg: 270, pitchDeg: -12 },
    checks: ['R5.2'],
  },
  {
    id: 'C2-S10',
    name: 'SE Smartphone Dock Close (OBJ_05)',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: false,
    pose: { x: 1.10, y: 1.60, z: 1.82, yawDeg: 90, pitchDeg: -52 },
    checks: ['R7.5'],
  },
  {
    id: 'C2-S11',
    name: 'Scare States (C2_SCARE_01 / 02 / 05)',
    state: 'ACT1_OR_ACT2',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: false,
    screen: 'scare-states',
    checks: ['R5.3', 'R5.7', 'R7.2', 'R7.3'],
  },
  {
    id: 'C2-S12',
    name: 'InvestigatorPenlight (KeyF) + Motes',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: true,
    pose: { x: -1.10, y: 1.60, z: 0.60, yawDeg: 180, pitchDeg: -18 },
    checks: ['R3.4', 'R3.5', 'R5.8'],
  },
  {
    id: 'C2-S13',
    name: 'C2_SCARE_06 Rewind cut Blackout',
    state: 'ACT2_TO_ACT3',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: false,
    screen: 'rewind-cut',
    checks: ['R7.6', 'R8.2'],
  },
  {
    id: 'C2-S14',
    name: 'ACT3 Beat 1 19:12 Seated POV',
    state: 'ACT3',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: true,
    pose: { x: -0.45, y: 1.18, z: -1.04, yawDeg: 174.51, pitchDeg: -10.84 },
    screen: 'beat1',
    checks: ['R7.4', 'R8.1', 'R8.2'],
  },
  {
    id: 'C2-S15',
    name: 'ACT3 Beat 4 CALL_POPUP Outcome',
    state: 'ACT3',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: false,
    pose: { x: -0.28, y: 1.18, z: -1.18, yawDeg: 171.96, pitchDeg: -8.57 },
    screen: 'outcome-popup',
    checks: ['R7.4'],
  },
  {
    id: 'C2-S16',
    name: 'ACT3 Beat 4 Eased + Reduce_Effects',
    state: 'ACT3',
    languages: ['EN'],
    reduceEffects: true,
    perfTarget: true,
    pose: { x: -0.38, y: 1.18, z: -1.08, yawDeg: 174.29, pitchDeg: -11.26 },
    screen: 'outcome-bookmark',
    checks: ['R7.4', 'R8.3', 'R8.4'],
  },
  {
    id: 'C2-S17',
    name: 'OBJ_04 Browser & E4 SVG Schematics',
    state: 'ACT1',
    languages: ['EN', 'VI'],
    reduceEffects: false,
    perfTarget: false,
    screen: 'computer-svg-schematics',
    checks: ['R9.1', 'R9.2', 'R9.3', 'R9.4', 'R9.5', 'R10.1', 'R10.2', 'R10.3'],
  },
  {
    id: 'C2-S18',
    name: 'OBJ_03 Mantel Portrait & Plaque SVGs',
    state: 'ACT1',
    languages: ['EN', 'VI'],
    reduceEffects: false,
    perfTarget: false,
    screen: 'mantel-keepsake-svg',
    checks: ['R9.1', 'R9.2', 'R9.3', 'R9.4', 'R10.1', 'R10.2'],
  },
  {
    id: 'C2-S19',
    name: 'Briefing & Board OhioHouseMapArt',
    state: 'BRIEFING_OR_ACT2',
    languages: ['EN', 'VI'],
    reduceEffects: false,
    perfTarget: false,
    screen: 'house-map-headers',
    checks: ['R9.1', 'R9.2', 'R10.2'],
  },
  {
    id: 'C2-S20',
    name: 'OBJ_01 Close-Up + Case02Hud Compact',
    state: 'ACT1',
    languages: ['EN'],
    reduceEffects: false,
    perfTarget: false,
    screen: 'obj01-compact-hud',
    checks: ['R10.4'],
  },
];

/** The 10 settled 3D Shots sampled by `perfProbe` (`design.md` §5.2). */
export const CASE02_PERF_SHOT_IDS: readonly Case02ShotId[] = CASE02_SHOTS.filter(
  (shot) => shot.perfTarget,
).map((shot) => shot.id);

/**
 * R3.1 `C2-S01` luminance crop boxes at `1280x720` and `1920x1080` (`design.md` §4.1):
 * - `plannerPool` centers on `(640, 221)` @ 720p (`OBJ_01` + Banker's Lamp pool);
 * - `monitorScreen` centers on `(766, 187)` @ 720p (`OBJ_04` 24" screen face).
 */
export const C2_S01_CROPS: Readonly<
  Record<ViewportKey, { readonly plannerPool: CropBox; readonly monitorScreen: CropBox }>
> = {
  '1280x720': {
    plannerPool: { x: 576, y: 188, width: 128, height: 68 },
    monitorScreen: { x: 726, y: 152, width: 82, height: 68 },
  },
  '1920x1080': {
    plannerPool: { x: 864, y: 282, width: 192, height: 102 },
    monitorScreen: { x: 1089, y: 228, width: 123, height: 102 },
  },
} as const;

/**
 * R2.4 `C2-S05` contrast crop boxes at `1280x720` and `1920x1080` (`design.md` §4.1):
 * - `mantelFront` frames the oak mantel, portrait, and brass plaque (`x = 640, y = 343` @ 720p);
 * - `adjacentWallpaper` frames the unoccluded sage wallpaper left of the chimney edge (`x < 344` @ 720p).
 */
export const C2_S05_CROPS: Readonly<
  Record<ViewportKey, { readonly mantelFront: CropBox; readonly adjacentWallpaper: CropBox }>
> = {
  '1280x720': {
    mantelFront: { x: 560, y: 300, width: 160, height: 130 },
    adjacentWallpaper: { x: 160, y: 290, width: 140, height: 150 },
  },
  '1920x1080': {
    mantelFront: { x: 840, y: 450, width: 240, height: 195 },
    adjacentWallpaper: { x: 240, y: 435, width: 210, height: 225 },
  },
} as const;

/** WebGL frame, light, bundle, and pixel thresholds (`design.md` §5.2, Property 3, Property 10). */
export const CASE02_PERF_CEILINGS = {
  maxDrawCalls: 165,
  maxTriangles: 45_000,
  maxProgramsLinked: 28,
  maxPointLights: 4,
  maxAmbientLights: 1,
  maxSpotLights: 1,
  maxHardwareP95Ms: 18.4,
  maxBlackoutLuma: 0.005,
  minMantelContrast: 1.6,
  maxBundleGzipDeltaKb: 35,
} as const;
