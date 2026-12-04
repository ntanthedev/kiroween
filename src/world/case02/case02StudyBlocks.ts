// Pure architectural shell and placeholder furnishing descriptors for Margaret's
// 7.6 m x 8.4 m x 3.05 m Ohio Craftsman Study-Parlor (design §4, R5.1-R5.8, DD-16).
// Zero React, Three, DOM, or locale imports: MargaretStudyRoom.tsx and Case02PresentScene.tsx
// turn these descriptors into raycast-disabled R3F meshes, and Node tests verify them directly.

import {
  CASE02_BAY_WINDOW,
  CASE02_DESK_ZONES,
  CASE02_DOOR,
  CASE02_OBJ_ANCHORS,
  CASE02_ROOM_BOUNDS,
  CASE02_ROOM_HEIGHT,
  CASE02_WALL_THICKNESS,
  DESK_CHAIR_BOX,
  FIREPLACE_HEARTH_BOX,
  FOYER_HALL_TREE_BOX,
  GRANDFATHER_CLOCK_BOX,
  NW_CREDENZA_BOX,
  SE_END_TABLE_BOX,
  SE_WINGBACK_CHAIR_BOX,
  STUDY_DESK_BOX,
  WEST_BOOKCASE_NORTH_BOX,
  WEST_BOOKCASE_SOUTH_BOX,
  type Rect2,
} from './case02Layout';
import type { Block, Vec3Tuple } from '../room/roomBlocks';

export type { Block, Vec3Tuple };

export type Case02SurfaceKind =
  | 'oakFloor'
  | 'walnutTrim'
  | 'sageWallpaper'
  | 'plasterCeiling'
  | 'redBrick'
  | 'stormGlass'
  | 'wovenRug'
  | 'mahoganyWood'
  | 'forestFabric'
  | 'brushedBrass'
  | 'corkSurface'
  | 'dossierPaper'
  | 'mattePolymer';

export type Case02ZoneId = 'shell' | 'foyer' | 'study' | 'parlor';

export type Case02StudyBlock = Block & {
  readonly surface: Case02SurfaceKind;
  readonly zone: Case02ZoneId;
  readonly opacity?: number;
};

const PALETTE = {
  oakFloor: '#543c28',
  walnutTrim: '#3c281b',
  sageWallpaper: '#4c594f',
  plasterCeiling: '#6e6a61',
  redBrick: '#6d352a',
  fireboxDark: '#1c1513',
  emberGlow: '#ff6d38',
  stormGlass: '#26384d',
  stormSkyGlow: '#526f96',
  wovenRugParlor: '#5c2c28',
  wovenRugBorder: '#826440',
  mahoganyWood: '#4a2b1d',
  forestFabric: '#254236',
  brushedBrass: '#b89452',
  corkSurface: '#9b744d',
  dossierPaper: '#ebe3cf',
  mattePolymer: '#1d222b',
  monitorScreen: '#2d4669',
  lampShadeGreen: '#264d3b',
  lampBulbWarm: '#ffd898',
  plannerCover: '#28495c',
} as const;

const toRad = (deg: number): number => (deg * Math.PI) / 180;

function makeBox(
  id: string,
  min: Vec3Tuple,
  max: Vec3Tuple,
  color: string,
  surface: Case02SurfaceKind,
  zone: Case02ZoneId,
  extra?: {
    readonly rotation?: Vec3Tuple;
    readonly emissive?: string;
    readonly emissiveIntensity?: number;
    readonly opacity?: number;
  },
): Case02StudyBlock {
  return {
    id,
    position: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2],
    size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
    color,
    surface,
    zone,
    ...(extra?.rotation !== undefined ? { rotation: extra.rotation } : {}),
    ...(extra?.emissive !== undefined ? { emissive: extra.emissive } : {}),
    ...(extra?.emissiveIntensity !== undefined ? { emissiveIntensity: extra.emissiveIntensity } : {}),
    ...(extra?.opacity !== undefined ? { opacity: extra.opacity } : {}),
  };
}

function fromFootprint(
  id: string,
  rect: Rect2,
  minY: number,
  maxY: number,
  color: string,
  surface: Case02SurfaceKind,
  zone: Case02ZoneId,
): Case02StudyBlock {
  return makeBox(id, [rect.minX, minY, rect.minZ], [rect.maxX, maxY, rect.maxZ], color, surface, zone);
}

const { minX, maxX, minZ, maxZ } = CASE02_ROOM_BOUNDS;
const H = CASE02_ROOM_HEIGHT;
const T = CASE02_WALL_THICKNESS;
const WAINSCOT_H = 1.02;
const RAIL_Y = 2.55;

const bayLeftX = CASE02_BAY_WINDOW.x - CASE02_BAY_WINDOW.width / 2;
const bayRightX = CASE02_BAY_WINDOW.x + CASE02_BAY_WINDOW.width / 2;
const baySillY = CASE02_BAY_WINDOW.y - CASE02_BAY_WINDOW.height / 2;
const bayHeadY = CASE02_BAY_WINDOW.y + CASE02_BAY_WINDOW.height / 2;
const bayOuterZ = CASE02_BAY_WINDOW.z - CASE02_BAY_WINDOW.recessDepth;

const doorLeftX = CASE02_DOOR.x - CASE02_DOOR.width / 2;
const doorRightX = CASE02_DOOR.x + CASE02_DOOR.width / 2;

/**
 * Static Craftsman 3-Zone architectural shell blocks mounted by `<MargaretStudyRoom />`
 * (persisted across ACT1-ACT4 with `raycast={noRaycast}`).
 */
export const CASE02_SHELL_BLOCKS: readonly Case02StudyBlock[] = [
  // Floor & ceiling slabs outside walkable [0, CASE02_ROOM_HEIGHT]
  makeBox('shell-floor-oak', [minX, -T, minZ], [maxX, 0, maxZ], PALETTE.oakFloor, 'oakFloor', 'shell'),
  makeBox('shell-ceiling-plaster', [minX, H, minZ], [maxX, H + T, maxZ], PALETTE.plasterCeiling, 'plasterCeiling', 'shell'),

  // West & East full-height walls
  makeBox('shell-wall-west', [minX - T, 0, minZ - T], [minX, H, maxZ + T], PALETTE.sageWallpaper, 'sageWallpaper', 'shell'),
  makeBox('shell-wall-east', [maxX, 0, minZ - T], [maxX + T, H, maxZ + T], PALETTE.sageWallpaper, 'sageWallpaper', 'shell'),

  // South wall framed around the South Foyer Doorway (CASE02_DOOR)
  makeBox('shell-wall-south-west', [minX, 0, maxZ], [doorLeftX, H, maxZ + T], PALETTE.sageWallpaper, 'sageWallpaper', 'foyer'),
  makeBox('shell-wall-south-east', [doorRightX, 0, maxZ], [maxX, H, maxZ + T], PALETTE.sageWallpaper, 'sageWallpaper', 'foyer'),
  makeBox('shell-wall-south-lintel', [doorLeftX, CASE02_DOOR.height, maxZ], [doorRightX, H, maxZ + T], PALETTE.sageWallpaper, 'sageWallpaper', 'foyer'),
  makeBox('foyer-door-leaf', [doorLeftX + 0.02, 0, maxZ - 0.045], [doorRightX - 0.02, CASE02_DOOR.height - 0.02, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'foyer'),
  makeBox('foyer-door-jamb-west', [doorLeftX - 0.07, 0, maxZ - 0.06], [doorLeftX + 0.02, CASE02_DOOR.height + 0.06, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'foyer'),
  makeBox('foyer-door-jamb-east', [doorRightX - 0.02, 0, maxZ - 0.06], [doorRightX + 0.07, CASE02_DOOR.height + 0.06, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'foyer'),
  makeBox('foyer-door-head-trim', [doorLeftX - 0.09, CASE02_DOOR.height, maxZ - 0.07], [doorRightX + 0.09, CASE02_DOOR.height + 0.09, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'foyer'),

  // North wall framed around the 3-panel recessed Storm Bay Alcove (CASE02_BAY_WINDOW)
  makeBox('shell-wall-north-west', [minX, 0, minZ - T], [bayLeftX, H, minZ], PALETTE.sageWallpaper, 'sageWallpaper', 'study'),
  makeBox('shell-wall-north-east', [bayRightX, 0, minZ - T], [maxX, H, minZ], PALETTE.sageWallpaper, 'sageWallpaper', 'study'),
  makeBox('shell-wall-north-apron', [bayLeftX, 0, minZ - T], [bayRightX, baySillY, minZ], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('shell-wall-north-header', [bayLeftX, bayHeadY, minZ - T], [bayRightX, H, minZ], PALETTE.sageWallpaper, 'sageWallpaper', 'study'),

  // Recessed North Bay Alcove (z in [-4.62, -4.20], strictly outside walkable room bounds)
  makeBox('study-bay-sill', [bayLeftX - 0.06, baySillY - 0.05, bayOuterZ], [bayRightX + 0.06, baySillY + 0.02, minZ + 0.04], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('study-bay-soffit', [bayLeftX - 0.04, bayHeadY - 0.02, bayOuterZ], [bayRightX + 0.04, bayHeadY + 0.06, minZ + 0.03], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('study-bay-cheek-west', [bayLeftX - 0.06, baySillY, bayOuterZ], [bayLeftX, bayHeadY, minZ + 0.02], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('study-bay-cheek-east', [bayRightX, baySillY, bayOuterZ], [bayRightX + 0.06, bayHeadY, minZ + 0.02], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('study-bay-mullion-west', [-0.47, baySillY + 0.02, bayOuterZ + 0.02], [-0.41, bayHeadY - 0.02, bayOuterZ + 0.08], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('study-bay-mullion-east', [0.41, baySillY + 0.02, bayOuterZ + 0.02], [0.47, bayHeadY - 0.02, bayOuterZ + 0.08], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('study-bay-pane-west', [bayLeftX + 0.02, baySillY + 0.03, bayOuterZ + 0.03], [-0.47, bayHeadY - 0.03, bayOuterZ + 0.05], PALETTE.stormGlass, 'stormGlass', 'study', {
    emissive: PALETTE.stormSkyGlow,
    emissiveIntensity: 0.22,
    opacity: 0.78,
  }),
  makeBox('study-bay-pane-center', [-0.41, baySillY + 0.03, bayOuterZ + 0.03], [0.41, bayHeadY - 0.03, bayOuterZ + 0.05], PALETTE.stormGlass, 'stormGlass', 'study', {
    emissive: PALETTE.stormSkyGlow,
    emissiveIntensity: 0.26,
    opacity: 0.78,
  }),
  makeBox('study-bay-pane-east', [0.47, baySillY + 0.03, bayOuterZ + 0.03], [bayRightX - 0.02, bayHeadY - 0.03, bayOuterZ + 0.05], PALETTE.stormGlass, 'stormGlass', 'study', {
    emissive: PALETTE.stormSkyGlow,
    emissiveIntensity: 0.22,
    opacity: 0.78,
  }),

  // Craftsman dark-walnut shaker wainscot & picture-rail moldings (thin 0.02 m relief)
  makeBox('trim-wainscot-west', [minX, 0, minZ], [minX + 0.02, WAINSCOT_H, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'shell'),
  makeBox('trim-wainscot-east-north', [maxX - 0.02, 0, minZ], [maxX, WAINSCOT_H, FIREPLACE_HEARTH_BOX.minZ], PALETTE.walnutTrim, 'walnutTrim', 'parlor'),
  makeBox('trim-wainscot-east-south', [maxX - 0.02, 0, FIREPLACE_HEARTH_BOX.maxZ], [maxX, WAINSCOT_H, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'parlor'),
  makeBox('trim-wainscot-north-west', [minX, 0, minZ], [bayLeftX, WAINSCOT_H, minZ + 0.02], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('trim-wainscot-north-east', [bayRightX, 0, minZ], [maxX, WAINSCOT_H, minZ + 0.02], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('trim-wainscot-south-west', [minX, 0, maxZ - 0.02], [doorLeftX, WAINSCOT_H, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'foyer'),
  makeBox('trim-wainscot-south-east', [doorRightX, 0, maxZ - 0.02], [maxX, WAINSCOT_H, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'foyer'),
  makeBox('trim-rail-west', [minX, RAIL_Y, minZ], [minX + 0.025, RAIL_Y + 0.04, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'shell'),
  makeBox('trim-rail-east', [maxX - 0.025, RAIL_Y, minZ], [maxX, RAIL_Y + 0.04, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'shell'),

  // Coffered oak ceiling beams (y in [2.93, 3.05], high above eye height)
  makeBox('ceiling-beam-ns-west', [-1.85, H - 0.12, minZ], [-1.71, H, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'shell'),
  makeBox('ceiling-beam-ns-east', [1.71, H - 0.12, minZ], [1.85, H, maxZ], PALETTE.walnutTrim, 'walnutTrim', 'shell'),
  makeBox('ceiling-beam-ew-north', [minX, H - 0.12, -1.65], [maxX, H, -1.51], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('ceiling-beam-ew-center', [minX, H - 0.12, 0.95], [maxX, H, 1.09], PALETTE.walnutTrim, 'walnutTrim', 'parlor'),
  makeBox('ceiling-beam-ew-south', [minX, H - 0.12, 3.05], [maxX, H, 3.19], PALETTE.walnutTrim, 'walnutTrim', 'foyer'),

  // East Masonry Fireplace Hearth, Brick Chimney Breast, Firebox, & Oak Mantel Shelf (matching CASE02_OCCLUDERS)
  makeBox('hearth-slab', [2.70, 0, -1.10], [3.28, 0.14, 0.50], PALETTE.redBrick, 'redBrick', 'parlor'),
  makeBox('hearth-chimney-north-pier', [3.28, 0, -1.10], [3.80, 1.05, -0.68], PALETTE.redBrick, 'redBrick', 'parlor'),
  makeBox('hearth-chimney-south-pier', [3.28, 0, 0.08], [3.80, 1.05, 0.50], PALETTE.redBrick, 'redBrick', 'parlor'),
  makeBox('hearth-chimney-upper', [3.28, 1.05, -1.10], [3.80, H, 0.50], PALETTE.redBrick, 'redBrick', 'parlor'),
  makeBox('hearth-firebox-back', [3.46, 0.14, -0.68], [3.80, 1.05, 0.08], PALETTE.fireboxDark, 'redBrick', 'parlor'),
  makeBox('hearth-embers-bed', [3.34, 0.14, -0.52], [3.48, 0.20, -0.08], PALETTE.emberGlow, 'redBrick', 'parlor', {
    emissive: PALETTE.emberGlow,
    emissiveIntensity: 0.75,
  }),
  makeBox('hearth-mantel-shelf', [3.04, 1.42, -1.16], [3.28, 1.50, 0.56], PALETTE.walnutTrim, 'walnutTrim', 'parlor'),
  makeBox('hearth-corbel-north', [3.12, 1.24, -1.04], [3.28, 1.42, -0.92], PALETTE.walnutTrim, 'walnutTrim', 'parlor'),
  makeBox('hearth-corbel-south', [3.12, 1.24, 0.32], [3.28, 1.42, 0.44], PALETTE.walnutTrim, 'walnutTrim', 'parlor'),

  // Woven floor rugs (y in [0, 0.008], decorative only)
  makeBox('rug-study-border', [-2.10, 0, -2.85], [0.95, 0.006, -0.45], PALETTE.wovenRugBorder, 'wovenRug', 'study'),
  makeBox('rug-study-field', [-1.98, 0.006, -2.73], [0.83, 0.009, -0.57], PALETTE.wovenRugParlor, 'wovenRug', 'study'),
  makeBox('rug-parlor-border', [0.75, 0, -0.85], [3.25, 0.006, 3.05], PALETTE.wovenRugBorder, 'wovenRug', 'parlor'),
  makeBox('rug-parlor-field', [0.88, 0.006, -0.72], [3.12, 0.009, 2.92], PALETTE.wovenRugParlor, 'wovenRug', 'parlor'),
];

const obj01 = CASE02_OBJ_ANCHORS.OBJ_01;
const obj02 = CASE02_OBJ_ANCHORS.OBJ_02;
const obj03 = CASE02_OBJ_ANCHORS.OBJ_03;
const obj04 = CASE02_OBJ_ANCHORS.OBJ_04;
const obj05 = CASE02_OBJ_ANCHORS.OBJ_05;
const obj06 = CASE02_OBJ_ANCHORS.OBJ_06;

/**
 * Present-night (`20:45`) furnishing & OBJ_01-OBJ_06 anchor silhouettes for `<Case02PresentScene />`
 * (aligned 1-to-1 with `CASE02_COLLISION_SET` and `CASE02_OBJ_ANCHORS`, `DD-16`).
 */
export const CASE02_PRESENT_PLACEHOLDER_BLOCKS: readonly Case02StudyBlock[] = [
  // Zone 1 (SW Foyer): Hall Tree & Grandfather Clock centered at (-3.48, 1.90)
  fromFootprint('prop-foyer-hall-tree-bench', FOYER_HALL_TREE_BOX, 0, 0.48, PALETTE.mahoganyWood, 'mahoganyWood', 'foyer'),
  makeBox('prop-foyer-hall-tree-back', [-3.80, 0.48, 3.20], [-3.58, 1.95, 4.00], PALETTE.mahoganyWood, 'mahoganyWood', 'foyer'),
  fromFootprint('prop-grandfather-clock-plinth', GRANDFATHER_CLOCK_BOX, 0, 0.56, PALETTE.mahoganyWood, 'mahoganyWood', 'foyer'),
  makeBox('prop-grandfather-clock-waist', [-3.76, 0.56, 1.63], [-3.22, 1.72, 2.17], PALETTE.mahoganyWood, 'mahoganyWood', 'foyer'),
  makeBox('prop-grandfather-clock-hood', [-3.79, 1.72, 1.57], [-3.17, 2.28, 2.23], PALETTE.mahoganyWood, 'mahoganyWood', 'foyer'),
  makeBox('prop-grandfather-clock-dial', [-3.18, 1.82, 1.74], [-3.16, 2.14, 2.06], PALETTE.brushedBrass, 'brushedBrass', 'foyer'),

  // West Wall: South & North Oak Bookcases + OBJ_06 Catenary-Yarn Corkboard
  fromFootprint('prop-bookcase-south', WEST_BOOKCASE_SOUTH_BOX, 0, 2.15, PALETTE.mahoganyWood, 'mahoganyWood', 'study'),
  fromFootprint('prop-bookcase-north', WEST_BOOKCASE_NORTH_BOX, 0, 2.15, PALETTE.mahoganyWood, 'mahoganyWood', 'study'),
  makeBox('prop-corkboard-frame', [-3.80, 1.05, -1.15], [-3.75, 1.98, 0.15], PALETTE.walnutTrim, 'walnutTrim', 'study'),
  makeBox('prop-corkboard-surface-obj06', [-3.75, 1.11, -1.09], [obj06.x, 1.92, 0.09], PALETTE.corkSurface, 'corkSurface', 'study'),

  // Zone 2 (North Study): NW Credenza + OBJ_02 Dossier, Study Desk + OBJ_01 Planner + OBJ_04 24" PC + Banker's Lamp, Pushed Chair
  fromFootprint('prop-nw-credenza', NW_CREDENZA_BOX, 0, 0.85, PALETTE.mahoganyWood, 'mahoganyWood', 'study'),
  makeBox('prop-obj02-invoice-folder', [obj02.x - 0.19, 0.85, obj02.z - 0.14], [obj02.x + 0.19, obj02.y + 0.015, obj02.z + 0.14], PALETTE.dossierPaper, 'dossierPaper', 'study', {
    rotation: [0, toRad(7), 0],
  }),

  makeBox('prop-study-desk-top', [STUDY_DESK_BOX.minX, 0.71, STUDY_DESK_BOX.minZ], [STUDY_DESK_BOX.maxX, 0.76, STUDY_DESK_BOX.maxZ], PALETTE.mahoganyWood, 'mahoganyWood', 'study'),
  makeBox('prop-study-desk-pedestal-west', [CASE02_DESK_ZONES.plannerZone.minX + 0.02, 0, -2.42], [-1.12, 0.71, -1.68], PALETTE.mahoganyWood, 'mahoganyWood', 'study'),
  makeBox('prop-study-desk-pedestal-east', [-0.03, 0, -2.42], [CASE02_DESK_ZONES.computerZone.maxX - 0.02, 0.71, -1.68], PALETTE.mahoganyWood, 'mahoganyWood', 'study'),
  makeBox('prop-bankers-lamp-base', [-0.69, 0.76, -2.03], [-0.55, 0.79, -1.89], PALETTE.brushedBrass, 'brushedBrass', 'study'),
  makeBox('prop-bankers-lamp-stem', [-0.635, 0.79, -1.975], [-0.605, 1.14, -1.945], PALETTE.brushedBrass, 'brushedBrass', 'study'),
  makeBox('prop-bankers-lamp-shade', [-0.73, 1.13, -2.04], [-0.51, 1.22, -1.88], PALETTE.lampShadeGreen, 'mattePolymer', 'study', {
    emissive: PALETTE.lampBulbWarm,
    emissiveIntensity: 0.45,
  }),
  makeBox('prop-obj01-spiral-planner', [obj01.x - 0.11, 0.76, obj01.z - 0.14], [obj01.x + 0.11, obj01.y + 0.01, obj01.z + 0.14], PALETTE.plannerCover, 'dossierPaper', 'study', {
    rotation: [0, toRad(5), 0],
  }),
  makeBox('prop-obj04-pc-stand', [obj04.x - 0.11, 0.76, obj04.z - 0.08], [obj04.x + 0.11, 0.90, obj04.z + 0.04], PALETTE.mattePolymer, 'mattePolymer', 'study'),
  makeBox('prop-obj04-pc-chassis', [obj04.x - 0.28, 0.88, obj04.z - 0.03], [obj04.x + 0.28, 1.22, obj04.z + 0.02], PALETTE.mattePolymer, 'mattePolymer', 'study'),
  makeBox('prop-obj04-pc-screen', [obj04.x - 0.26, 0.90, obj04.z + 0.021], [obj04.x + 0.26, 1.20, obj04.z + 0.026], PALETTE.monitorScreen, 'mattePolymer', 'study', {
    emissive: PALETTE.monitorScreen,
    emissiveIntensity: 0.55,
  }),

  fromFootprint('prop-desk-chair-seat', DESK_CHAIR_BOX, 0.42, 0.48, PALETTE.mahoganyWood, 'mahoganyWood', 'study'),
  makeBox('prop-desk-chair-pedestal', [0.81, 0, -1.29], [0.89, 0.42, -1.21], PALETTE.mattePolymer, 'mattePolymer', 'study'),
  makeBox('prop-desk-chair-back', [0.98, 0.48, -1.52], [1.15, 1.02, -0.98], PALETTE.mahoganyWood, 'mahoganyWood', 'study'),

  // Zone 3 (East Hearth & SE Reading Parlor): OBJ_03 Mantel Keepsakes, SE End-Table + OBJ_05 Phone Dock, SE Wingback Chair
  makeBox('prop-obj03-portrait-frame', [obj03.x - 0.02, 1.50, obj03.z - 0.24], [obj03.x + 0.02, 1.72, obj03.z - 0.04], PALETTE.brushedBrass, 'brushedBrass', 'parlor'),
  makeBox('prop-obj03-retirement-plaque', [obj03.x - 0.02, 1.50, obj03.z + 0.06], [obj03.x + 0.02, 1.68, obj03.z + 0.26], PALETTE.mahoganyWood, 'mahoganyWood', 'parlor'),
  fromFootprint('prop-se-end-table-top', SE_END_TABLE_BOX, 0.66, 0.71, PALETTE.mahoganyWood, 'mahoganyWood', 'parlor'),
  makeBox('prop-se-end-table-pedestal', [1.64, 0, 1.76], [1.76, 0.66, 1.88], PALETTE.mahoganyWood, 'mahoganyWood', 'parlor'),
  makeBox('prop-obj05-phone-dock', [obj05.x - 0.05, 0.71, obj05.z - 0.05], [obj05.x + 0.05, obj05.y + 0.06, obj05.z + 0.05], PALETTE.mattePolymer, 'mattePolymer', 'parlor', {
    emissive: PALETTE.monitorScreen,
    emissiveIntensity: 0.4,
  }),
  fromFootprint('prop-se-wingback-seat', SE_WINGBACK_CHAIR_BOX, 0, 0.52, PALETTE.forestFabric, 'forestFabric', 'parlor'),
  makeBox('prop-se-wingback-back', [2.85, 0.52, 1.95], [3.15, 1.16, 2.90], PALETTE.forestFabric, 'forestFabric', 'parlor'),
];
