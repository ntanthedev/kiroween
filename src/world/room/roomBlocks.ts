// The Room as a pure list of blocks (design "Room blockout"). Everything here
// derives from layout.ts, so the render, the Occluder_Set and the tests agree.
// No React or Three import: Room.tsx turns each block into a mesh.
import {
  CHAIR,
  DESK,
  DOOR,
  OBJ_ANCHORS,
  ROOM_BOUNDS,
  ROOM_HEIGHT,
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
};

/** Thickness of the wall, floor and ceiling slabs, all outside the walkable bounds. */
export const SHELL_THICKNESS = 0.1;

const WALL_COLOR = '#5b6475';
const FLOOR_COLOR = '#2e2a28';
const CEILING_COLOR = '#444b59';
const WOOD = '#6b4a32';
const DARK_WOOD = '#4a3322';
const DOOR_COLOR = '#3a2a1f';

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

/** The shared Room geometry, rendered in every Phase (never remounted, ACT1-ACT4). */
export const ROOM_BLOCKS: readonly Block[] = [...shell, door, ...desk];

// Present-state dressing (PresentProps): the toppled chair, and the torn
// passbook and the notebook resting on the Desk at OBJ_01.
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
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
    color: '#a33b3b',
  },
  {
    id: 'passbook-right',
    position: [passbookAt.x + 0.07, DESK_TOP + 0.005, passbookAt.z - 0.03],
    size: [0.14, 0.01, 0.1],
    rotation: [0, toRadians(-25), 0],
    color: '#a33b3b',
  },
  {
    id: 'notebook',
    position: [passbookAt.x - 0.02, DESK_TOP + 0.008, passbookAt.z + 0.2],
    size: [0.15, 0.016, 0.2],
    rotation: [0, toRadians(8), 0],
    color: '#d8d2bd',
  },
];

/** The IR-M1 Present dressing, rendered by PresentProps. */
export const PRESENT_BLOCKS: readonly Block[] = [...chair, ...papers];
