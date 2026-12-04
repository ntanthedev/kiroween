// Shared architectural surface skins & period details for Case #01 (mounted inside <Room />).
// Keeps ROOM_BLOCKS untouched for roomBlocks.test.ts and OCCLUDERS agreement,
// offsetting inner visual skins by 0.001-0.002 m inside ROOM_BOUNDS.
// Every mesh sets raycast={noRaycast} so pointer raycasting skips decorative geometry.
import '@react-three/fiber';
import { DoubleSide } from 'three';
import {
  CABINET_BOX,
  DESK,
  DOOR,
  OBJ_ANCHORS,
  ROOM_BOUNDS,
  ROOM_HEIGHT,
  SHELF_PARTS,
  WINDOW,
} from '../room/layout';
import { cobwebCornerTexture } from './cobwebGeometry';
import {
  ceilingRotDecalTexture,
  contactShadowTexture,
  corkboardDossierTexture,
  cupRingDecalTexture,
  dampStainDecalTexture,
  encausticTileTexture,
  exposedBrickDecalTexture,
  familyPortraitTexture,
  meanderFriezeTexture,
  peelingDoorTexture,
  plasterWallTexture,
  rainyNightBackdropTexture,
  withRepeat,
  woodVeneerTexture,
} from './proceduralTextures';
import {
  coldPoolShadeTexture,
  contactCoreTexture,
  glassStreakTexture,
  withOffset,
} from './lightPools';

const noRaycast = (): void => undefined;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

/** Shared desk tea-cup coordinate used in both 23:40 Present and 23:15 Flashback. */
export const TEA_CUP_AT = {
  x: -1.38,
  y: DESK.box.maxY,
  z: -0.84,
} as const;

const { minX, maxX, minZ, maxZ } = ROOM_BOUNDS;
const ROOM_W = maxX - minX; // 5.0 m
const ROOM_D = maxZ - minZ; // 6.0 m
const WAINSCOT_H = 0.82;
const SKIRT_H = 0.11;
const DOOR_H = 2.05;
const FRIEZE_H = 0.24;
const CROWN_H = 0.035;
const FRIEZE_Y = ROOM_HEIGHT - CROWN_H - FRIEZE_H / 2;

type DecalPlacement = {
  readonly id: string;
  readonly pos: readonly [number, number, number];
  readonly rot?: readonly [number, number, number];
  readonly size: readonly [number, number];
  readonly opacity?: number;
};

const CEILING_ROT_PANELS: readonly DecalPlacement[] = [
  {
    id: 'art-ceiling-rot-ne',
    pos: [1.55, ROOM_HEIGHT - 0.0035, -2.05],
    rot: [Math.PI / 2, 0, toRad(18)],
    size: [1.65, 1.4],
    opacity: 0.92,
  },
  {
    id: 'art-ceiling-rot-nw',
    pos: [-1.52, ROOM_HEIGHT - 0.0035, -1.96],
    rot: [Math.PI / 2, 0, toRad(-24)],
    size: [1.4, 1.2],
    opacity: 0.88,
  },
  {
    id: 'art-ceiling-rot-center',
    pos: [0.18, ROOM_HEIGHT - 0.0035, -1.45],
    rot: [Math.PI / 2, 0, toRad(42)],
    size: [1.3, 1.1],
    opacity: 0.82,
  },
  {
    id: 'art-ceiling-rot-se',
    pos: [1.36, ROOM_HEIGHT - 0.0035, 1.72],
    rot: [Math.PI / 2, 0, toRad(-35)],
    size: [1.35, 1.18],
    opacity: 0.86,
  },
];

const WALL_DAMP_STAINS: readonly DecalPlacement[] = [
  {
    id: 'art-wall-ne-leak-north',
    pos: [1.68, 2.08, minZ + 0.0045],
    size: [1.22, 0.96],
    opacity: 0.86,
  },
  {
    id: 'art-wall-ne-leak-east',
    pos: [maxX - 0.0045, 2.1, -2.18],
    rot: [0, -Math.PI / 2, 0],
    size: [1.15, 0.94],
    opacity: 0.84,
  },
  {
    id: 'art-wall-nw-leak-north',
    pos: [-1.96, 2.12, minZ + 0.0045],
    size: [1.05, 0.88],
    opacity: 0.8,
  },
  {
    id: 'art-wall-west-leak',
    pos: [minX + 0.0045, 2.12, -0.82],
    rot: [0, Math.PI / 2, 0],
    size: [1.12, 0.88],
    opacity: 0.78,
  },
  {
    id: 'art-wall-south-leak',
    pos: [1.42, 2.1, maxZ - 0.0045],
    rot: [0, Math.PI, 0],
    size: [1.06, 0.88],
    opacity: 0.8,
  },
];

const EXPOSED_BRICK_CAVITIES: readonly DecalPlacement[] = [
  {
    id: 'art-exposed-brick-north-nw',
    pos: [-2.04, 1.56, minZ + 0.006],
    size: [0.88, 1.12],
  },
  {
    id: 'art-exposed-brick-north-ne',
    pos: [1.76, 1.66, minZ + 0.006],
    size: [1.14, 0.96],
  },
  {
    id: 'art-exposed-brick-west-south',
    pos: [minX + 0.006, 1.54, 0.56],
    rot: [0, Math.PI / 2, 0],
    size: [1.28, 0.98],
  },
  {
    id: 'art-exposed-brick-west-north',
    pos: [minX + 0.006, 1.6, -2.16],
    rot: [0, Math.PI / 2, 0],
    size: [1.04, 0.92],
  },
  {
    id: 'art-exposed-brick-east',
    pos: [maxX - 0.006, 1.58, -0.3],
    rot: [0, -Math.PI / 2, 0],
    size: [1.32, 1.02],
  },
  {
    id: 'art-exposed-brick-south',
    pos: [1.48, 1.52, maxZ - 0.006],
    rot: [0, Math.PI, 0],
    size: [1.08, 0.96],
  },
];

const COBWEB_SHEETS: readonly DecalPlacement[] = [
  // NE ceiling corner (multi-angle intersecting sheets)
  {
    id: 'art-cobweb-ne-a',
    pos: [maxX - 0.24, ROOM_HEIGHT - 0.2, minZ + 0.24],
    rot: [toRad(-28), toRad(-45), 0],
    size: [0.62, 0.55],
    opacity: 0.84,
  },
  {
    id: 'art-cobweb-ne-b',
    pos: [maxX - 0.26, ROOM_HEIGHT - 0.14, minZ + 0.19],
    rot: [toRad(54), toRad(-22), toRad(15)],
    size: [0.56, 0.48],
    opacity: 0.76,
  },
  // NW ceiling corner
  {
    id: 'art-cobweb-nw-a',
    pos: [minX + 0.23, ROOM_HEIGHT - 0.19, minZ + 0.23],
    rot: [toRad(-28), toRad(45), 0],
    size: [0.58, 0.52],
    opacity: 0.82,
  },
  {
    id: 'art-cobweb-nw-b',
    pos: [minX + 0.25, ROOM_HEIGHT - 0.13, minZ + 0.18],
    rot: [toRad(52), toRad(22), toRad(-15)],
    size: [0.52, 0.46],
    opacity: 0.74,
  },
  // West ceiling frieze cobweb span framing the NW-to-West upper wall
  {
    id: 'art-cobweb-west-frieze',
    pos: [minX + 0.16, ROOM_HEIGHT - 0.18, -1.78],
    rot: [toRad(-38), toRad(84), toRad(10)],
    size: [0.48, 0.42],
    opacity: 0.78,
  },
  // SE ceiling corner
  {
    id: 'art-cobweb-se-a',
    pos: [maxX - 0.23, ROOM_HEIGHT - 0.19, maxZ - 0.23],
    rot: [toRad(28), toRad(45), 0],
    size: [0.58, 0.52],
    opacity: 0.78,
  },
  {
    id: 'art-cobweb-se-b',
    pos: [maxX - 0.25, ROOM_HEIGHT - 0.13, maxZ - 0.18],
    rot: [toRad(-52), toRad(22), toRad(-15)],
    size: [0.5, 0.44],
    opacity: 0.72,
  },
  // SW ceiling corner
  {
    id: 'art-cobweb-sw-a',
    pos: [minX + 0.23, ROOM_HEIGHT - 0.19, maxZ - 0.23],
    rot: [toRad(28), toRad(-45), 0],
    size: [0.58, 0.52],
    opacity: 0.78,
  },
  {
    id: 'art-cobweb-sw-b',
    pos: [minX + 0.25, ROOM_HEIGHT - 0.13, maxZ - 0.18],
    rot: [toRad(-52), toRad(-22), toRad(15)],
    size: [0.5, 0.44],
    opacity: 0.72,
  },
  // Upper corner above OBJ_06 Wall Pinboard frame
  {
    id: 'art-cobweb-pinboard-a',
    pos: [minX + 0.14, 1.84, -1.24],
    rot: [toRad(-14), toRad(62), toRad(8)],
    size: [0.42, 0.38],
    opacity: 0.78,
  },
  {
    id: 'art-cobweb-pinboard-b',
    pos: [minX + 0.09, 1.88, -1.16],
    rot: [toRad(26), toRad(78), toRad(-10)],
    size: [0.36, 0.32],
    opacity: 0.72,
  },
  // Door corner architrave
  {
    id: 'art-cobweb-door-a',
    pos: [DOOR.x - 0.46, DOOR_H - 0.06, maxZ - 0.13],
    rot: [toRad(18), toRad(-32), toRad(10)],
    size: [0.42, 0.38],
    opacity: 0.78,
  },
  {
    id: 'art-cobweb-door-b',
    pos: [DOOR.x - 0.4, DOOR_H + 0.02, maxZ - 0.11],
    rot: [toRad(-38), toRad(-16), toRad(-8)],
    size: [0.38, 0.34],
    opacity: 0.72,
  },
  // Under-desk & side-shelf corners
  {
    id: 'art-cobweb-underdesk',
    pos: [-0.49, 0.61, -1.25],
    rot: [toRad(-26), toRad(-42), 0],
    size: [0.28, 0.24],
    opacity: 0.76,
  },
  {
    id: 'art-cobweb-sideshelf',
    pos: [-0.25, 0.32, -1.09],
    rot: [toRad(-32), toRad(-24), 0],
    size: [0.28, 0.24],
    opacity: 0.74,
  },
];

export function RoomArchitectureArt() {
  const tileColor = withRepeat(encausticTileTexture(), 10, 12);
  const wallNS = withRepeat(plasterWallTexture(), 4, 2);
  const wallEW = withRepeat(plasterWallTexture(), 4.8, 2);
  const ceilingPlaster = withRepeat(plasterWallTexture(), 4, 4.8);
  const friezeNS = withRepeat(meanderFriezeTexture(), 5, 1);
  const friezeEW = withRepeat(meanderFriezeTexture(), 6, 1);
  const deskVeneer = woodVeneerTexture();
  const wainscotWood = withRepeat(woodVeneerTexture(), 6, 1);
  const cabinetWood = withRepeat(woodVeneerTexture(), 1.5, 1.5);
  const doorTex = peelingDoorTexture();
  const dampStain = dampStainDecalTexture();
  const ceilingRot = ceilingRotDecalTexture();
  const brickDecal = exposedBrickDecalTexture();
  const cobwebTex = cobwebCornerTexture();
  const nightTex = rainyNightBackdropTexture();
  const corkTex = corkboardDossierTexture();
  const shadowTex = contactShadowTexture();
  const contactCoreTex = contactCoreTexture();
  const floorPoolShade = withOffset(coldPoolShadeTexture(), 0.14, -0.067);
  const glassTex = glassStreakTexture();
  const cupRingTex = cupRingDecalTexture();
  const portraitTex = familyPortraitTexture();

  const { box: desk } = DESK;
  const deskW = desk.maxX - desk.minX;
  const deskD = desk.maxZ - desk.minZ;
  const deskCenterX = (desk.minX + desk.maxX) / 2;
  const deskCenterZ = (desk.minZ + desk.maxZ) / 2;

  const winLeft = WINDOW.x - WINDOW.width / 2;
  const winRight = WINDOW.x + WINDOW.width / 2;
  const winBottom = WINDOW.y - WINDOW.height / 2;
  const winTop = WINDOW.y + WINDOW.height / 2;

  const photoAt = OBJ_ANCHORS.OBJ_03;
  const photoYaw = toRad(-32);
  const wallPhotoAt = OBJ_ANCHORS.OBJ_06;
  const binAt = OBJ_ANCHORS.OBJ_02;
  const shelfTop = SHELF_PARTS[0].box;
  const shelfMid = SHELF_PARTS[1].box;

  return (
    <group name="room-architecture-art">
      {/* 1. Encaustic cement tile floor skin (gach bong co dien) + reduced cold tube pool shade decal */}
      <mesh
        name="art-floor-tiles"
        position={[0, 0.0014, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshLambertMaterial map={tileColor} color="#e8e2d2" />
      </mesh>
      <mesh
        name="art-floor-tube-pool-shade"
        position={[0, 0.0018, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_W - 0.004, ROOM_D - 0.004]} />
        <meshBasicMaterial map={floorPoolShade} transparent opacity={0.22} depthWrite={false} />
      </mesh>

      {/* 2. Aged ochre-olive lime-wash plaster walls, colonial crown molding, meander frieze & damp rotted ceiling */}
      <mesh name="art-wall-north" position={[0, ROOM_HEIGHT / 2, minZ + 0.0015]} raycast={noRaycast}>
        <planeGeometry args={[ROOM_W, ROOM_HEIGHT]} />
        <meshLambertMaterial map={wallNS} color="#d8d0b8" />
      </mesh>
      <mesh
        name="art-wall-south"
        position={[0, ROOM_HEIGHT / 2, maxZ - 0.0015]}
        rotation={[0, Math.PI, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_W, ROOM_HEIGHT]} />
        <meshLambertMaterial map={wallNS} color="#d8d0b8" />
      </mesh>
      <mesh
        name="art-wall-west"
        position={[minX + 0.0015, ROOM_HEIGHT / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_D, ROOM_HEIGHT]} />
        <meshLambertMaterial map={wallEW} color="#d8d0b8" />
      </mesh>
      <mesh
        name="art-wall-east"
        position={[maxX - 0.0015, ROOM_HEIGHT / 2, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_D, ROOM_HEIGHT]} />
        <meshLambertMaterial map={wallEW} color="#d8d0b8" />
      </mesh>
      <mesh
        name="art-ceiling-plaster"
        position={[0, ROOM_HEIGHT - 0.0015, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshLambertMaterial map={ceilingPlaster} color="#6c6452" />
      </mesh>

      {/* Colonial dark wood crown molding bars & Indochine Greek-key meander frieze */}
      <mesh name="art-crown-north" position={[0, ROOM_HEIGHT - CROWN_H / 2, minZ + 0.011]} raycast={noRaycast}>
        <boxGeometry args={[ROOM_W, CROWN_H, 0.022]} />
        <meshLambertMaterial color="#241b13" />
      </mesh>
      <mesh name="art-crown-south" position={[0, ROOM_HEIGHT - CROWN_H / 2, maxZ - 0.011]} raycast={noRaycast}>
        <boxGeometry args={[ROOM_W, CROWN_H, 0.022]} />
        <meshLambertMaterial color="#241b13" />
      </mesh>
      <mesh name="art-crown-west" position={[minX + 0.011, ROOM_HEIGHT - CROWN_H / 2, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.022, CROWN_H, ROOM_D]} />
        <meshLambertMaterial color="#241b13" />
      </mesh>
      <mesh name="art-crown-east" position={[maxX - 0.011, ROOM_HEIGHT - CROWN_H / 2, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.022, CROWN_H, ROOM_D]} />
        <meshLambertMaterial color="#241b13" />
      </mesh>

      <mesh name="art-frieze-north" position={[0, FRIEZE_Y, minZ + 0.003]} raycast={noRaycast}>
        <planeGeometry args={[ROOM_W - 0.004, FRIEZE_H]} />
        <meshLambertMaterial map={friezeNS} color="#ffffff" />
      </mesh>
      <mesh
        name="art-frieze-south"
        position={[0, FRIEZE_Y, maxZ - 0.003]}
        rotation={[0, Math.PI, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_W - 0.004, FRIEZE_H]} />
        <meshLambertMaterial map={friezeNS} color="#ffffff" />
      </mesh>
      <mesh
        name="art-frieze-west"
        position={[minX + 0.003, FRIEZE_Y, 0]}
        rotation={[0, Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_D - 0.004, FRIEZE_H]} />
        <meshLambertMaterial map={friezeEW} color="#ffffff" />
      </mesh>
      <mesh
        name="art-frieze-east"
        position={[maxX - 0.003, FRIEZE_Y, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_D - 0.004, FRIEZE_H]} />
        <meshLambertMaterial map={friezeEW} color="#ffffff" />
      </mesh>

      {/* Ceiling water-rot & crack panels + NE leak stain */}
      {CEILING_ROT_PANELS.map((panel) => (
        <mesh
          key={panel.id}
          name={panel.id}
          position={[...panel.pos]}
          rotation={panel.rot === undefined ? undefined : [...panel.rot]}
          raycast={noRaycast}
        >
          <planeGeometry args={[...panel.size]} />
          <meshLambertMaterial
            map={ceilingRot}
            color="#ffffff"
            transparent
            alphaTest={0.02}
            opacity={panel.opacity ?? 0.88}
            depthWrite={false}
          />
        </mesh>
      ))}
      <mesh
        name="art-ceiling-leak-stain"
        position={[1.72, ROOM_HEIGHT - 0.005, -2.18]}
        rotation={[Math.PI / 2, 0, 0.25]}
        raycast={noRaycast}
      >
        <planeGeometry args={[1.45, 1.25]} />
        <meshLambertMaterial
          map={dampStain}
          color="#ffffff"
          transparent
          alphaTest={0.02}
          opacity={0.82}
          depthWrite={false}
        />
      </mesh>

      {/* Upper-wall water-seepage & black mold stains */}
      {WALL_DAMP_STAINS.map((stain) => (
        <mesh
          key={stain.id}
          name={stain.id}
          position={[...stain.pos]}
          rotation={stain.rot === undefined ? undefined : [...stain.rot]}
          raycast={noRaycast}
        >
          <planeGeometry args={[...stain.size]} />
          <meshLambertMaterial
            map={dampStain}
            color="#ffffff"
            transparent
            alphaTest={0.02}
            opacity={stain.opacity ?? 0.82}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* 6 dramatic ragged exposed terracotta-red brick cavities flanking desk, cabinet, door & pinboard */}
      {EXPOSED_BRICK_CAVITIES.map((cavity) => (
        <mesh
          key={cavity.id}
          name={cavity.id}
          position={[...cavity.pos]}
          rotation={cavity.rot === undefined ? undefined : [...cavity.rot]}
          raycast={noRaycast}
        >
          <planeGeometry args={[...cavity.size]} />
          <meshLambertMaterial
            map={brickDecal}
            color="#ffffff"
            transparent
            alphaTest={0.02}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Multi-angle 3D corner cobwebs (ceiling corners, pinboard, door architrave, under-desk/side shelf) */}
      {COBWEB_SHEETS.map((web) => (
        <mesh
          key={web.id}
          name={web.id}
          position={[...web.pos]}
          rotation={web.rot === undefined ? undefined : [...web.rot]}
          raycast={noRaycast}
        >
          <planeGeometry args={[...web.size]} />
          <meshLambertMaterial
            map={cobwebTex}
            color="#eef3f6"
            transparent
            alphaTest={0.02}
            opacity={web.opacity ?? 0.78}
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* 3. Dark wood lower wainscot, chair-rail molding & skirting with minor wear */}
      {/* North wainscot & skirting */}
      <mesh position={[0, WAINSCOT_H / 2, minZ + 0.004]} raycast={noRaycast}>
        <planeGeometry args={[ROOM_W - 0.01, WAINSCOT_H]} />
        <meshLambertMaterial map={wainscotWood} color="#583d2b" />
      </mesh>
      <mesh position={[0, WAINSCOT_H + 0.014, minZ + 0.01]} raycast={noRaycast}>
        <boxGeometry args={[ROOM_W - 0.01, 0.028, 0.018]} />
        <meshLambertMaterial color="#3d281b" />
      </mesh>
      <mesh position={[0, SKIRT_H / 2, minZ + 0.009]} raycast={noRaycast}>
        <boxGeometry args={[ROOM_W - 0.01, SKIRT_H, 0.016]} />
        <meshLambertMaterial color="#2c1d13" />
      </mesh>

      {/* West wainscot & skirting */}
      <mesh
        position={[minX + 0.004, WAINSCOT_H / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_D - 0.01, WAINSCOT_H]} />
        <meshLambertMaterial map={wainscotWood} color="#553b29" />
      </mesh>
      <mesh position={[minX + 0.01, WAINSCOT_H + 0.014, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.018, 0.028, ROOM_D - 0.01]} />
        <meshLambertMaterial color="#3d281b" />
      </mesh>
      <mesh position={[minX + 0.009, SKIRT_H / 2, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.016, SKIRT_H, ROOM_D - 0.01]} />
        <meshLambertMaterial color="#2c1d13" />
      </mesh>

      {/* East wainscot & skirting */}
      <mesh
        position={[maxX - 0.004, WAINSCOT_H / 2, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_D - 0.01, WAINSCOT_H]} />
        <meshLambertMaterial map={wainscotWood} color="#553b29" />
      </mesh>
      <mesh position={[maxX - 0.01, WAINSCOT_H + 0.014, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.018, 0.028, ROOM_D - 0.01]} />
        <meshLambertMaterial color="#3d281b" />
      </mesh>
      <mesh position={[maxX - 0.009, SKIRT_H / 2, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.016, SKIRT_H, ROOM_D - 0.01]} />
        <meshLambertMaterial color="#2c1d13" />
      </mesh>

      {/* South wainscot & skirting split cleanly either side of DOOR (x in [-0.55, +0.55]) */}
      {([-1.525, 1.525] as const).map((segX) => (
        <group key={segX}>
          <mesh
            position={[segX, WAINSCOT_H / 2, maxZ - 0.004]}
            rotation={[0, Math.PI, 0]}
            raycast={noRaycast}
          >
            <planeGeometry args={[1.93, WAINSCOT_H]} />
            <meshLambertMaterial map={wainscotWood} color="#523827" />
          </mesh>
          <mesh position={[segX, WAINSCOT_H + 0.014, maxZ - 0.01]} raycast={noRaycast}>
            <boxGeometry args={[1.93, 0.028, 0.018]} />
            <meshLambertMaterial color="#3d281b" />
          </mesh>
          <mesh position={[segX, SKIRT_H / 2, maxZ - 0.009]} raycast={noRaycast}>
            <boxGeometry args={[1.93, SKIRT_H, 0.016]} />
            <meshLambertMaterial color="#2c1d13" />
          </mesh>
        </group>
      ))}

      {/* 4. Weathered Lau Chu Hoa paneled door + casing + tarnished brass lockset */}
      <group name="art-door">
        {/* Door casing architrave */}
        <mesh position={[DOOR.x - DOOR.width / 2 - 0.035, DOOR_H / 2, maxZ - 0.03]} raycast={noRaycast}>
          <boxGeometry args={[0.07, DOOR_H + 0.06, 0.06]} />
          <meshLambertMaterial color="#332218" />
        </mesh>
        <mesh position={[DOOR.x + DOOR.width / 2 + 0.035, DOOR_H / 2, maxZ - 0.03]} raycast={noRaycast}>
          <boxGeometry args={[0.07, DOOR_H + 0.06, 0.06]} />
          <meshLambertMaterial color="#332218" />
        </mesh>
        <mesh position={[DOOR.x, DOOR_H + 0.04, maxZ - 0.032]} raycast={noRaycast}>
          <boxGeometry args={[DOOR.width + 0.16, 0.08, 0.065]} />
          <meshLambertMaterial color="#332218" />
        </mesh>

        {/* Peeling celadon-green / exposed warm timber door leaf skin */}
        <mesh
          position={[DOOR.x, DOOR_H / 2, maxZ - 0.052]}
          rotation={[0, Math.PI, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[DOOR.width - 0.008, DOOR_H - 0.008]} />
          <meshLambertMaterial map={doorTex} color="#ffffff" />
        </mesh>

        {/* 4 recessed molded colonial door panel trims (solid celadon + dark bevel outline so only leaf carries doorTex) */}
        {(
          [
            [-0.22, 1.46, 0.32, 0.78],
            [0.22, 1.46, 0.32, 0.78],
            [-0.22, 0.52, 0.32, 0.64],
            [0.22, 0.52, 0.32, 0.64],
          ] as const
        ).map(([px, py, pw, ph], idx) => (
          <group key={idx}>
            <mesh position={[DOOR.x + px, py, maxZ - 0.0545]} raycast={noRaycast}>
              <boxGeometry args={[pw + 0.014, ph + 0.014, 0.005]} />
              <meshLambertMaterial color="#223832" />
            </mesh>
            <mesh position={[DOOR.x + px, py, maxZ - 0.056]} raycast={noRaycast}>
              <boxGeometry args={[pw, ph, 0.008]} />
              <meshLambertMaterial color="#2d4c45" />
            </mesh>
          </group>
        ))}

        {/* Brass lock escutcheon plate, lever handle & hinges */}
        <mesh position={[DOOR.x - 0.39, 0.98, maxZ - 0.058]} raycast={noRaycast}>
          <boxGeometry args={[0.042, 0.17, 0.008]} />
          <meshLambertMaterial color="#9c7e4c" emissive="#221a0d" emissiveIntensity={0.16} />
        </mesh>
        <mesh position={[DOOR.x - 0.39, 1.01, maxZ - 0.072]} raycast={noRaycast}>
          <boxGeometry args={[0.018, 0.018, 0.032]} />
          <meshLambertMaterial color="#a88954" emissive="#221a0d" emissiveIntensity={0.16} />
        </mesh>
        <mesh position={[DOOR.x - 0.34, 1.01, maxZ - 0.086]} raycast={noRaycast}>
          <boxGeometry args={[0.115, 0.02, 0.014]} />
          <meshLambertMaterial color="#b4955e" emissive="#221a0d" emissiveIntensity={0.16} />
        </mesh>
        {([0.32, 1.02, 1.74] as const).map((hy) => (
          <mesh key={hy} position={[DOOR.x + 0.485, hy, maxZ - 0.055]} raycast={noRaycast}>
            <boxGeometry args={[0.016, 0.075, 0.014]} />
            <meshLambertMaterial color="#7d653e" emissive="#221a0d" emissiveIntensity={0.16} />
          </mesh>
        ))}
      </group>

      {/* 5. Desk wood veneer skin, beveled trim, chipped corner, shallow drawer apron & shared cup ring */}
      <group name="art-desk">
        <mesh
          name="art-desk-veneer"
          position={[deskCenterX, desk.maxY + 0.0012, deskCenterZ]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[deskW - 0.006, deskD - 0.006]} />
          <meshLambertMaterial map={deskVeneer} />
        </mesh>

        {/* Beveled edge molding strips */}
        <mesh position={[deskCenterX, desk.maxY - 0.02, desk.maxZ + 0.003]} raycast={noRaycast}>
          <boxGeometry args={[deskW + 0.01, 0.042, 0.008]} />
          <meshLambertMaterial color="#4c3322" />
        </mesh>
        <mesh position={[deskCenterX, desk.maxY - 0.02, desk.minZ - 0.003]} raycast={noRaycast}>
          <boxGeometry args={[deskW + 0.01, 0.042, 0.008]} />
          <meshLambertMaterial color="#462f1f" />
        </mesh>
        <mesh position={[desk.minX - 0.003, desk.maxY - 0.02, deskCenterZ]} raycast={noRaycast}>
          <boxGeometry args={[0.008, 0.042, deskD + 0.006]} />
          <meshLambertMaterial color="#483020" />
        </mesh>
        <mesh position={[desk.maxX + 0.003, desk.maxY - 0.02, deskCenterZ]} raycast={noRaycast}>
          <boxGeometry args={[0.008, 0.042, deskD + 0.006]} />
          <meshLambertMaterial color="#483020" />
        </mesh>

        {/* Chipped veneer corner exposing pale raw wood on front-left edge */}
        <mesh
          name="art-desk-chip"
          position={[desk.minX + 0.036, desk.maxY + 0.0018, desk.maxZ - 0.022]}
          rotation={[-Math.PI / 2, 0, toRad(19)]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.052, 0.024]} />
          <meshLambertMaterial color="#bfa074" />
        </mesh>

        {/* Shallow under-desk drawer apron (y = 0.625..0.70, keeping OBJ_02 under-desk sightline wide open) */}
        <mesh position={[deskCenterX, 0.662, desk.maxZ - 0.035]} raycast={noRaycast}>
          <boxGeometry args={[deskW - 0.12, 0.072, 0.02]} />
          <meshLambertMaterial map={deskVeneer} color="#583c28" />
        </mesh>
        {/* Two recessed drawer fronts + worn brass pulls */}
        {([-1.42, -0.78] as const).map((dx) => (
          <group key={dx}>
            <mesh position={[dx, 0.662, desk.maxZ - 0.022]} raycast={noRaycast}>
              <boxGeometry args={[0.54, 0.056, 0.008]} />
              <meshLambertMaterial map={deskVeneer} color="#63442e" />
            </mesh>
            <mesh position={[dx, 0.662, desk.maxZ - 0.012]} raycast={noRaycast}>
              <boxGeometry args={[0.075, 0.012, 0.014]} />
              <meshLambertMaterial color="#9e804d" emissive="#221a0d" emissiveIntensity={0.16} />
            </mesh>
          </group>
        ))}

        {/* Shared faint dried tea cup ring decal (seen in both 23:40 and 23:15) */}
        <mesh
          name="art-desk-cup-ring"
          position={[TEA_CUP_AT.x + 0.018, desk.maxY + 0.0018, TEA_CUP_AT.z + 0.012]}
          rotation={[-Math.PI / 2, 0, toRad(34)]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.105, 0.105]} />
          <meshBasicMaterial map={cupRingTex} color="#583c26" transparent opacity={0.78} depthWrite={false} />
        </mesh>

        {/* Soft under-desk & 4-leg floor contact shadows */}
        <mesh
          position={[deskCenterX, 0.002, deskCenterZ]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[deskW + 0.22, deskD + 0.22]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.48} depthWrite={false} />
        </mesh>
        {(
          [
            [desk.minX + 0.03, desk.minZ + 0.03],
            [desk.maxX - 0.03, desk.minZ + 0.03],
            [desk.minX + 0.03, desk.maxZ - 0.03],
            [desk.maxX - 0.03, desk.maxZ - 0.03],
          ] as const
        ).map(([lx, lz], idx) => (
          <group key={idx}>
            <mesh position={[lx, 0.0026, lz]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
              <planeGeometry args={[0.18, 0.18]} />
              <meshBasicMaterial map={shadowTex} transparent opacity={0.68} depthWrite={false} />
            </mesh>
            <mesh
              name={`art-desk-leg-core-${idx}`}
              position={[lx, 0.003, lz]}
              rotation={[-Math.PI / 2, 0, 0]}
              raycast={noRaycast}
            >
              <planeGeometry args={[0.11, 0.11]} />
              <meshBasicMaterial map={contactCoreTex} transparent opacity={0.88} depthWrite={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 6. Side shelf wood veneer skins & quiet lower-shelf lived-in props */}
      <group name="art-shelf">
        <mesh
          position={[(shelfTop.minX + shelfTop.maxX) / 2, shelfTop.maxY + 0.001, (shelfTop.minZ + shelfTop.maxZ) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[shelfTop.maxX - shelfTop.minX - 0.004, shelfTop.maxZ - shelfTop.minZ - 0.004]} />
          <meshLambertMaterial map={deskVeneer} color="#7c5b40" />
        </mesh>
        <mesh
          position={[(shelfMid.minX + shelfMid.maxX) / 2, shelfMid.maxY + 0.001, (shelfMid.minZ + shelfMid.maxZ) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[shelfMid.maxX - shelfMid.minX - 0.004, shelfMid.maxZ - shelfMid.minZ - 0.004]} />
          <meshLambertMaterial map={deskVeneer} color="#72533a" />
        </mesh>
        {/* Old cloth-bound book on lower shelf */}
        <mesh
          position={[-0.25, shelfMid.maxY + 0.018, -0.96]}
          rotation={[0, toRad(9), 0]}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.17, 0.034, 0.23]} />
          <meshLambertMaterial color="#3c4b47" />
        </mesh>
      </group>

      {/* 7. Cabinet doors, center seam, worn brass handles, folded cloth & tied papers (A-2 contrast) */}
      <group name="art-cabinet">
        <mesh
          position={[(CABINET_BOX.minX + CABINET_BOX.maxX) / 2, 0.0022, (CABINET_BOX.minZ + CABINET_BOX.maxZ) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.78, 1.08]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>
        <mesh
          name="art-cabinet-contact-core"
          position={[(CABINET_BOX.minX + CABINET_BOX.maxX) / 2, 0.0026, (CABINET_BOX.minZ + CABINET_BOX.maxZ) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.66, 0.96]} />
          <meshBasicMaterial map={contactCoreTex} transparent opacity={0.78} depthWrite={false} />
        </mesh>
        {/* Top veneer & light front bevel lip so cabinet outline reads against the dark NE corner */}
        <mesh
          position={[(CABINET_BOX.minX + CABINET_BOX.maxX) / 2, CABINET_BOX.maxY + 0.0012, (CABINET_BOX.minZ + CABINET_BOX.maxZ) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.596, 0.896]} />
          <meshLambertMaterial color="#9e7a54" />
        </mesh>
        <mesh
          position={[CABINET_BOX.minX - 0.004, CABINET_BOX.maxY - 0.012, (CABINET_BOX.minZ + CABINET_BOX.maxZ) / 2]}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.014, 0.024, 0.91]} />
          <meshLambertMaterial color="#cfa87c" />
        </mesh>
        {/* South side (+Z) veneer skin facing toward the center of the room */}
        <mesh
          position={[(CABINET_BOX.minX + CABINET_BOX.maxX) / 2, CABINET_BOX.maxY / 2, CABINET_BOX.maxZ + 0.002]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.596, CABINET_BOX.maxY - 0.008]} />
          <meshLambertMaterial map={cabinetWood} color="#c89e72" />
        </mesh>
        {/* Two recessed front doors facing -X (x = 1.7) in warm camphor wood + lighter edge rails so S-07 meets >=1.5:1 contrast while NE corner stays dark */}
        {([-2.51, -2.09] as const).map((dz) => (
          <group key={dz}>
            <mesh position={[CABINET_BOX.minX - 0.004, 0.46, dz]} raycast={noRaycast}>
              <boxGeometry args={[0.008, 0.76, 0.38]} />
              <meshLambertMaterial color="#ad8860" />
            </mesh>
            {/* Subtle recessed inner wood-grain panel + pale-wood door edge molding */}
            <mesh position={[CABINET_BOX.minX - 0.009, 0.46, dz]} raycast={noRaycast}>
              <boxGeometry args={[0.003, 0.58, 0.25]} />
              <meshLambertMaterial map={cabinetWood} color="#e2be94" />
            </mesh>
            <mesh position={[CABINET_BOX.minX - 0.009, 0.828, dz]} raycast={noRaycast}>
              <boxGeometry args={[0.004, 0.016, 0.368]} />
              <meshLambertMaterial color="#d4ae82" />
            </mesh>
            <mesh position={[CABINET_BOX.minX - 0.009, 0.092, dz]} raycast={noRaycast}>
              <boxGeometry args={[0.004, 0.016, 0.368]} />
              <meshLambertMaterial color="#c49d72" />
            </mesh>
            <mesh position={[CABINET_BOX.minX - 0.009, 0.46, dz - 0.176]} raycast={noRaycast}>
              <boxGeometry args={[0.004, 0.752, 0.016]} />
              <meshLambertMaterial color="#d0a97e" />
            </mesh>
            <mesh position={[CABINET_BOX.minX - 0.009, 0.46, dz + 0.176]} raycast={noRaycast}>
              <boxGeometry args={[0.004, 0.752, 0.016]} />
              <meshLambertMaterial color="#d0a97e" />
            </mesh>
          </group>
        ))}
        <mesh position={[CABINET_BOX.minX - 0.006, 0.46, -2.3]} raycast={noRaycast}>
          <boxGeometry args={[0.011, 0.78, 0.012]} />
          <meshLambertMaterial color="#23160e" />
        </mesh>
        {/* Worn brass cabinet handles (pure Lambert so SCARE_05 darkens them completely) */}
        {([-2.345, -2.255] as const).map((hz) => (
          <mesh key={hz} position={[CABINET_BOX.minX - 0.016, 0.54, hz]} raycast={noRaycast}>
            <boxGeometry args={[0.016, 0.092, 0.016]} />
            <meshLambertMaterial color="#e0c07e" />
          </mesh>
        ))}
        {/* Folded linen cloth runner & twine-tied paper stack on cabinet top (clear of OBJ_03) */}
        <mesh
          position={[1.95, CABINET_BOX.maxY + 0.006, -2.57]}
          rotation={[0, toRad(-7), 0]}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.26, 0.012, 0.22]} />
          <meshLambertMaterial color="#49575a" />
        </mesh>
        <mesh
          position={[1.93, CABINET_BOX.maxY + 0.015, -2.55]}
          rotation={[0, toRad(-5), 0]}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.22, 0.008, 0.14]} />
          <meshLambertMaterial color="#556568" />
        </mesh>
        {/* Tied bundle of old receipts/notices */}
        <group position={[2.13, CABINET_BOX.maxY + 0.019, -2.53]} rotation={[0, toRad(14), 0]}>
          <mesh raycast={noRaycast}>
            <boxGeometry args={[0.17, 0.034, 0.12]} />
            <meshLambertMaterial color="#cdc3a8" />
          </mesh>
          <mesh raycast={noRaycast}>
            <boxGeometry args={[0.174, 0.037, 0.008]} />
            <meshLambertMaterial color="#7b5f3f" />
          </mesh>
          <mesh raycast={noRaycast}>
            <boxGeometry args={[0.008, 0.037, 0.124]} />
            <meshLambertMaterial color="#7b5f3f" />
          </mesh>
        </group>
      </group>

      {/* 8. Wastebasket molded rim/ribs + 2 distinct crumpled paper shapes + 1 small scrap by desk leg */}
      <group name="art-wastebasket">
        <mesh position={[binAt.x, 0.0022, binAt.z]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.38, 0.38]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>
        <mesh
          name="art-wastebasket-contact-core"
          position={[binAt.x, 0.0028, binAt.z]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.31, 0.31]} />
          <meshBasicMaterial map={contactCoreTex} transparent opacity={0.9} depthWrite={false} />
        </mesh>
        {/* Top rolled plastic lip collar (4 sides) + dark interior mouth */}
        <mesh position={[binAt.x, 0.302, binAt.z - 0.132]} raycast={noRaycast}>
          <boxGeometry args={[0.284, 0.018, 0.018]} />
          <meshLambertMaterial color="#4b525e" />
        </mesh>
        <mesh position={[binAt.x, 0.302, binAt.z + 0.132]} raycast={noRaycast}>
          <boxGeometry args={[0.284, 0.018, 0.018]} />
          <meshLambertMaterial color="#4b525e" />
        </mesh>
        <mesh position={[binAt.x - 0.132, 0.302, binAt.z]} raycast={noRaycast}>
          <boxGeometry args={[0.018, 0.018, 0.25]} />
          <meshLambertMaterial color="#4b525e" />
        </mesh>
        <mesh position={[binAt.x + 0.132, 0.302, binAt.z]} raycast={noRaycast}>
          <boxGeometry args={[0.018, 0.018, 0.25]} />
          <meshLambertMaterial color="#4b525e" />
        </mesh>
        <mesh
          position={[binAt.x, 0.3015, binAt.z]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.244, 0.244]} />
          <meshLambertMaterial color="#161920" />
        </mesh>
        {/* Vertical structural ribs */}
        {([-0.075, 0, 0.075] as const).map((offset) => (
          <group key={offset}>
            <mesh position={[binAt.x + offset, 0.15, binAt.z + 0.132]} raycast={noRaycast}>
              <boxGeometry args={[0.01, 0.28, 0.006]} />
              <meshLambertMaterial color="#343a44" />
            </mesh>
            <mesh position={[binAt.x + offset, 0.15, binAt.z - 0.132]} raycast={noRaycast}>
              <boxGeometry args={[0.01, 0.28, 0.006]} />
              <meshLambertMaterial color="#343a44" />
            </mesh>
          </group>
        ))}

        {/* Crumpled shape 1: folded Ward Police leaflet with red header accent */}
        <group position={[binAt.x - 0.045, 0.325, binAt.z + 0.025]} rotation={[0.38, toRad(24), -0.22]}>
          <mesh raycast={noRaycast}>
            <dodecahedronGeometry args={[0.052, 0]} />
            <meshLambertMaterial color="#ded8c8" />
          </mesh>
          <mesh position={[0, 0.036, 0.018]} rotation={[-0.4, 0.1, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.068, 0.002, 0.014]} />
            <meshLambertMaterial color="#8d3d35" />
          </mesh>
        </group>
        {/* Crumpled shape 2: tightly wadded cream 20M loan note */}
        <mesh
          position={[binAt.x + 0.052, 0.315, binAt.z - 0.032]}
          rotation={[-0.25, toRad(-38), 0.44]}
          raycast={noRaycast}
        >
          <icosahedronGeometry args={[0.041, 0]} />
          <meshLambertMaterial color="#cfc4a0" />
        </mesh>

        {/* Single tiny paper scrap tucked right beside SW desk leg (never scattered on walk floor) */}
        <mesh
          name="art-desk-leg-scrap"
          position={[desk.minX + 0.085, 0.003, desk.maxZ - 0.08]}
          rotation={[-Math.PI / 2, 0, toRad(41)]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.046, 0.032]} />
          <meshLambertMaterial color="#d5ccb4" />
        </mesh>
      </group>

      {/* 9. Dusty matte-glass photo frames (OBJ_03 cabinet portrait & OBJ_06 wall pinboard) */}
      <group
        name="art-obj03-portrait"
        position={[photoAt.x, CABINET_BOX.maxY + 0.1, photoAt.z]}
        rotation={[0, photoYaw, 0]}
      >
        {/* Brass inner liner & light frame edge bevel (A-2 Family_Corner readability) */}
        <mesh position={[0, 0, 0.016]} raycast={noRaycast}>
          <planeGeometry args={[0.214, 0.174]} />
          <meshLambertMaterial color="#caa86c" />
        </mesh>
        {/* Warm stylized portrait of Ms. Lan & Minh */}
        <mesh position={[0, 0, 0.022]} raycast={noRaycast}>
          <planeGeometry args={[0.188, 0.148]} />
          <meshLambertMaterial map={portraitTex} />
        </mesh>
        {/* Dusty matte glass reflection sheet */}
        <mesh position={[0, 0, 0.0235]} raycast={noRaycast}>
          <planeGeometry args={[0.194, 0.154]} />
          <meshBasicMaterial color="#9eb0bd" transparent opacity={0.1} depthWrite={false} />
        </mesh>
        {/* Rear easel stand strut */}
        <mesh position={[0, -0.025, -0.045]} rotation={[toRad(24), 0, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.05, 0.14, 0.01]} />
          <meshLambertMaterial color="#382518" />
        </mesh>
      </group>

      {/* OBJ_06 wall frame details on -X wall (dark aged corkboard at minX + 0.047, leaving minX + 0.050 clear for PresentArtProps clue slips) */}
      <group name="art-obj06-wall-frame">
        {/* Hanging nail + wire */}
        <mesh position={[minX + 0.018, wallPhotoAt.y + 0.36, wallPhotoAt.z]} raycast={noRaycast}>
          <boxGeometry args={[0.026, 0.012, 0.012]} />
          <meshLambertMaterial color="#7d6742" emissive="#221a0d" emissiveIntensity={0.16} />
        </mesh>
        <mesh
          position={[minX + 0.015, wallPhotoAt.y + 0.325, wallPhotoAt.z - 0.09]}
          rotation={[toRad(-22), 0, 0]}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.004, 0.004, 0.19]} />
          <meshLambertMaterial color="#6e7275" emissive="#221a0d" emissiveIntensity={0.16} />
        </mesh>
        <mesh
          position={[minX + 0.015, wallPhotoAt.y + 0.325, wallPhotoAt.z + 0.09]}
          rotation={[toRad(22), 0, 0]}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.004, 0.004, 0.19]} />
          <meshLambertMaterial color="#6e7275" emissive="#221a0d" emissiveIntensity={0.16} />
        </mesh>

        <group position={[minX + 0.047, wallPhotoAt.y, wallPhotoAt.z]} rotation={[0, Math.PI / 2, 0]}>
          {/* Full 0.56 x 0.46 m dark aged corkboard with baked dossier slips & yarn lines */}
          <mesh name="art-obj06-corkboard" position={[0, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.56, 0.46]} />
            <meshLambertMaterial map={corkTex} color="#ffffff" />
          </mesh>

          {/* Pinned Ms. Lan & Minh family portrait right at center-top (0.22 x 0.17 m) */}
          <group position={[0, 0.11, 0.0012]} rotation={[0, 0, toRad(2)]}>
            <mesh position={[0, 0, 0]} raycast={noRaycast}>
              <planeGeometry args={[0.234, 0.184]} />
              <meshLambertMaterial color="#dfd6be" />
            </mesh>
            <mesh name="art-obj06-portrait" position={[0, 0, 0.0005]} raycast={noRaycast}>
              <planeGeometry args={[0.22, 0.17]} />
              <meshLambertMaterial map={portraitTex} color="#ffffff" />
            </mesh>
          </group>

          {/* Red & brass pushpin cylinder caps */}
          {(
            [
              [0, 0.192, '#b8292f'],
              [-0.14, 0.128, '#b8292f'],
              [0.1, 0.142, '#b8292f'],
              [-0.112, -0.05, '#c9a24d'],
              [0.123, -0.032, '#b8292f'],
            ] as const
          ).map(([px, py, pinColor], idx) => (
            <mesh
              key={idx}
              position={[px, py, 0.002]}
              rotation={[Math.PI / 2, 0, 0]}
              raycast={noRaycast}
            >
              <cylinderGeometry args={[0.007, 0.0085, 0.0024, 10]} />
              <meshLambertMaterial color={pinColor} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 10. Three-layer North Window: outer rainy night backdrop, middle barred wood frame & latch, inner pleated curtains */}
      <group name="art-window-3layer">
        {/* Outer layer: moody stormy Saigon night & bare wet tree branch silhouettes */}
        <mesh name="art-window-backdrop" position={[WINDOW.x, WINDOW.y, minZ + 0.0215]} raycast={noRaycast}>
          <planeGeometry args={[WINDOW.width - 0.01, WINDOW.height - 0.01]} />
          <meshBasicMaterial map={nightTex} color="#c5d6ee" />
        </mesh>

        {/* Window glass pane at minZ + 0.034 (A-4): renderOrder=2 draws over rain slot (+0.024..+0.032) and window-glow (+0.025) */}
        <mesh
          name="art-window-glass"
          position={[WINDOW.x, WINDOW.y, minZ + 0.034]}
          renderOrder={2}
          raycast={noRaycast}
        >
          <planeGeometry args={[WINDOW.width - 0.01, WINDOW.height - 0.01]} />
          <meshLambertMaterial map={glassTex} color="#d6e7fa" transparent opacity={0.38} depthWrite={false} />
        </mesh>

        {/* Middle layer: thick wood sill, casement mullions, iron security bars & metal latch */}
        <mesh position={[WINDOW.x, winBottom - 0.045, minZ + 0.045]} raycast={noRaycast}>
          <boxGeometry args={[WINDOW.width + 0.2, 0.032, 0.09]} />
          <meshLambertMaterial map={deskVeneer} color="#473020" />
        </mesh>
        {/* Center vertical casement mullion + horizontal transom (in front of rain at minZ + 0.03) */}
        <mesh position={[WINDOW.x, WINDOW.y, minZ + 0.044]} raycast={noRaycast}>
          <boxGeometry args={[0.036, WINDOW.height, 0.024]} />
          <meshLambertMaterial color="#3e2a1c" />
        </mesh>
        <mesh position={[WINDOW.x, WINDOW.y + 0.04, minZ + 0.042]} raycast={noRaycast}>
          <boxGeometry args={[WINDOW.width, 0.024, 0.02]} />
          <meshLambertMaterial color="#3e2a1c" />
        </mesh>
        {/* Vietnamese iron security bars (song sat) silhouetted in front of rain & lightning glow */}
        {([-0.42, -0.22, 0.22, 0.42] as const).map((bx) => (
          <mesh key={bx} position={[WINDOW.x + bx, WINDOW.y, minZ + 0.037]} raycast={noRaycast}>
            <boxGeometry args={[0.012, WINDOW.height - 0.02, 0.012]} />
            <meshLambertMaterial color="#252c33" />
          </mesh>
        ))}
        {/* Metal casement latch / cremone handle on center mullion */}
        <mesh position={[WINDOW.x, WINDOW.y - 0.04, minZ + 0.06]} raycast={noRaycast}>
          <boxGeometry args={[0.022, 0.085, 0.014]} />
          <meshLambertMaterial color="#858e96" emissive="#221a0d" emissiveIntensity={0.16} />
        </mesh>
        <mesh
          position={[WINDOW.x + 0.018, WINDOW.y - 0.055, minZ + 0.07]}
          rotation={[0, 0, toRad(-28)]}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.012, 0.065, 0.01]} />
          <meshLambertMaterial color="#9aa3ab" emissive="#221a0d" emissiveIntensity={0.16} />
        </mesh>

        {/* Inner layer: wooden curtain rod + pleated curtain panels framed left & right */}
        <mesh position={[WINDOW.x, winTop + 0.1, minZ + 0.075]} raycast={noRaycast}>
          <boxGeometry args={[WINDOW.width + 0.42, 0.024, 0.024]} />
          <meshLambertMaterial color="#3c281b" />
        </mesh>
        {([-1, 1] as const).map((side) => {
          const baseX = side < 0 ? winLeft - 0.03 : winRight + 0.03;
          return (
            <group key={side} name={side < 0 ? 'art-curtain-left' : 'art-curtain-right'}>
              {/* Finial */}
              <mesh
                position={[WINDOW.x + side * (WINDOW.width / 2 + 0.22), winTop + 0.1, minZ + 0.075]}
                raycast={noRaycast}
              >
                <sphereGeometry args={[0.024, 10, 8]} />
                <meshLambertMaterial color="#6e5636" />
              </mesh>
              {/* 5 angled vertical fabric pleats */}
              {([-2, -1, 0, 1, 2] as const).map((pleat) => (
                <mesh
                  key={pleat}
                  position={[
                    baseX + pleat * 0.046 - side * 0.03,
                    WINDOW.y - 0.05,
                    minZ + 0.078 + (pleat % 2 === 0 ? 0.012 : -0.008),
                  ]}
                  rotation={[0, toRad(pleat * 14), toRad(-side * 1.5)]}
                  raycast={noRaycast}
                >
                  <boxGeometry args={[0.062, 1.32, 0.012]} />
                  <meshLambertMaterial color={pleat % 2 === 0 ? '#57363d' : '#462b31'} />
                </mesh>
              ))}
              {/* Fabric tie-back band */}
              <mesh
                position={[baseX - side * 0.02, WINDOW.y - 0.24, minZ + 0.088]}
                raycast={noRaycast}
              >
                <boxGeometry args={[0.25, 0.034, 0.026]} />
                <meshLambertMaterial color="#69434b" />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* 11. Horror Storytelling Props on North & East Walls (pure Lambert, zero text) */}
      {/* Colonial dark-wood wall clock frozen at 23:40 on North wall above desk */}
      <group name="art-colonial-wall-clock" position={[-1.22, 1.9, minZ + 0.024]}>
        {/* Dark teak outer case + arched pediment + lower pendulum box */}
        <mesh position={[0, 0, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.26, 0.36, 0.042]} />
          <meshLambertMaterial color="#2a1c13" />
        </mesh>
        <mesh position={[0, 0.195, 0.002]} raycast={noRaycast}>
          <boxGeometry args={[0.21, 0.035, 0.046]} />
          <meshLambertMaterial color="#362419" />
        </mesh>
        <mesh position={[0, -0.195, 0.002]} raycast={noRaycast}>
          <boxGeometry args={[0.23, 0.03, 0.046]} />
          <meshLambertMaterial color="#362419" />
        </mesh>
        {/* Lower recessed pendulum compartment & tarnished brass pendulum */}
        <mesh position={[0, -0.095, 0.019]} raycast={noRaycast}>
          <boxGeometry args={[0.17, 0.125, 0.008]} />
          <meshLambertMaterial color="#160f0a" />
        </mesh>
        <mesh position={[0.006, -0.085, 0.025]} rotation={[0, 0, toRad(6)]} raycast={noRaycast}>
          <boxGeometry args={[0.006, 0.088, 0.004]} />
          <meshLambertMaterial color="#a6864c" />
        </mesh>
        <mesh position={[0.011, -0.132, 0.026]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.021, 0.021, 0.006, 14]} />
          <meshLambertMaterial color="#b59457" />
        </mesh>
        {/* Aged cream dial face + brass bezel rim + 12 dark hour tick marks */}
        <mesh position={[0, 0.075, 0.021]} raycast={noRaycast}>
          <boxGeometry args={[0.2, 0.175, 0.006]} />
          <meshLambertMaterial color="#3b281c" />
        </mesh>
        <mesh position={[0, 0.075, 0.025]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.076, 0.076, 0.004, 24]} />
          <meshLambertMaterial color="#cfc4a8" />
        </mesh>
        {Array.from({ length: 12 }, (_, idx) => {
          const angle = (idx / 12) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[Math.sin(angle) * 0.062, 0.075 + Math.cos(angle) * 0.062, 0.028]}
              rotation={[0, 0, -angle]}
              raycast={noRaycast}
            >
              <boxGeometry args={[idx % 3 === 0 ? 0.005 : 0.003, idx % 3 === 0 ? 0.012 : 0.008, 0.002]} />
              <meshLambertMaterial color="#241c16" />
            </mesh>
          );
        })}
        {/* Frozen 23:40 hands (hour ~11:40 = +10 deg, minute 40 = +120 deg) + center pin */}
        <group position={[0, 0.075, 0.03]} rotation={[0, 0, toRad(10)]}>
          <mesh position={[0, 0.016, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.006, 0.038, 0.002]} />
            <meshLambertMaterial color="#1c1510" />
          </mesh>
        </group>
        <group position={[0, 0.075, 0.031]} rotation={[0, 0, toRad(120)]}>
          <mesh position={[0, 0.024, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.004, 0.056, 0.002]} />
            <meshLambertMaterial color="#1c1510" />
          </mesh>
        </group>
        <mesh position={[0, 0.075, 0.032]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.005, 0.005, 0.003, 10]} />
          <meshLambertMaterial color="#9e7f47" />
        </mesh>
      </group>

      {/* Weathered red/cream October calendar sheet on East wall */}
      <group
        name="art-october-calendar"
        position={[maxX - 0.009, 1.54, -1.48]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        {/* Top wooden dowel rod & hanging nail */}
        <mesh position={[0, 0.165, 0.004]} raycast={noRaycast}>
          <boxGeometry args={[0.25, 0.012, 0.012]} />
          <meshLambertMaterial color="#2f1f14" />
        </mesh>
        <mesh position={[0, 0.195, 0.003]} raycast={noRaycast}>
          <boxGeometry args={[0.008, 0.008, 0.012]} />
          <meshLambertMaterial color="#6e5a3b" />
        </mesh>
        {/* Aged cream tear-off paper pad + red October header band */}
        <mesh position={[0, 0.02, 0.002]} raycast={noRaycast}>
          <boxGeometry args={[0.22, 0.27, 0.006]} />
          <meshLambertMaterial color="#d2c6aa" />
        </mesh>
        <mesh position={[0, 0.125, 0.0055]} raycast={noRaycast}>
          <planeGeometry args={[0.22, 0.06]} />
          <meshLambertMaterial color="#8b2323" />
        </mesh>
        {/* Gold decorative rule & subtle calendar week rows (no text) */}
        <mesh position={[0, 0.1, 0.006]} raycast={noRaycast}>
          <planeGeometry args={[0.19, 0.004]} />
          <meshLambertMaterial color="#c4a259" />
        </mesh>
        {([-0.01, -0.04, -0.07, -0.1] as const).map((ry) => (
          <mesh key={ry} position={[0, ry + 0.06, 0.0056]} raycast={noRaycast}>
            <planeGeometry args={[0.18, 0.003]} />
            <meshLambertMaterial color="#8f836c" />
          </mesh>
        ))}
        {/* Prominent red date block mark */}
        <mesh position={[0.042, 0.01, 0.0062]} raycast={noRaycast}>
          <planeGeometry args={[0.032, 0.028]} />
          <meshLambertMaterial color="#9e2525" />
        </mesh>
        {/* Slightly curled bottom-right corner flap */}
        <mesh
          position={[0.088, -0.1, 0.008]}
          rotation={[toRad(-18), toRad(-14), toRad(6)]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.044, 0.036]} />
          <meshLambertMaterial color="#c2b597" side={DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}
