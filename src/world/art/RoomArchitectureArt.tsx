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
import {
  contactShadowTexture,
  cupRingDecalTexture,
  dampStainDecalTexture,
  encausticTileTexture,
  exposedBrickDecalTexture,
  familyPortraitTexture,
  peelingDoorTexture,
  plasterWallTexture,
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

export function RoomArchitectureArt() {
  const tileColor = withRepeat(encausticTileTexture(), 10, 12);
  const wallNS = withRepeat(plasterWallTexture(), 4, 2);
  const wallEW = withRepeat(plasterWallTexture(), 4.8, 2);
  const ceilingPlaster = withRepeat(plasterWallTexture(), 4, 4.8);
  const deskVeneer = woodVeneerTexture();
  const wainscotWood = withRepeat(woodVeneerTexture(), 6, 1);
  const cabinetWood = withRepeat(woodVeneerTexture(), 1.5, 1.5);
  const doorTex = peelingDoorTexture();
  const dampStain = dampStainDecalTexture();
  const brickDecal = exposedBrickDecalTexture();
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
      {/* 1. Encaustic cement tile floor skin (gach bong co dien) + cold tube pool shade decal (A-2) */}
      <mesh
        name="art-floor-tiles"
        position={[0, 0.0014, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshLambertMaterial map={tileColor} color="#c4c1b8" />
      </mesh>
      <mesh
        name="art-floor-tube-pool-shade"
        position={[0, 0.0018, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_W - 0.004, ROOM_D - 0.004]} />
        <meshBasicMaterial map={floorPoolShade} transparent opacity={0.46} depthWrite={false} />
      </mesh>

      {/* 2. Aged ivory-grey lime-wash plaster walls + damp ceiling */}
      <mesh name="art-wall-north" position={[0, ROOM_HEIGHT / 2, minZ + 0.0015]} raycast={noRaycast}>
        <planeGeometry args={[ROOM_W, ROOM_HEIGHT]} />
        <meshLambertMaterial map={wallNS} color="#9fa6a4" />
      </mesh>
      <mesh
        name="art-wall-south"
        position={[0, ROOM_HEIGHT / 2, maxZ - 0.0015]}
        rotation={[0, Math.PI, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_W, ROOM_HEIGHT]} />
        <meshLambertMaterial map={wallNS} color="#989f9d" />
      </mesh>
      <mesh
        name="art-wall-west"
        position={[minX + 0.0015, ROOM_HEIGHT / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_D, ROOM_HEIGHT]} />
        <meshLambertMaterial map={wallEW} color="#9ca3a1" />
      </mesh>
      <mesh
        name="art-wall-east"
        position={[maxX - 0.0015, ROOM_HEIGHT / 2, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_D, ROOM_HEIGHT]} />
        <meshLambertMaterial map={wallEW} color="#9ca3a1" />
      </mesh>
      <mesh
        name="art-ceiling-plaster"
        position={[0, ROOM_HEIGHT - 0.0015, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshLambertMaterial map={ceilingPlaster} color="#7c8388" />
      </mesh>

      {/* Ceiling & NE wall water-leak stains (echoing OBJ_03 roof-repair notice; meshBasicMaterial for instant ANGLE compile) */}
      <mesh
        name="art-ceiling-leak-stain"
        position={[1.72, ROOM_HEIGHT - 0.003, -2.18]}
        rotation={[Math.PI / 2, 0, 0.25]}
        raycast={noRaycast}
      >
        <planeGeometry args={[1.45, 1.25]} />
        <meshBasicMaterial map={dampStain} color="#24292b" transparent opacity={0.78} depthWrite={false} />
      </mesh>
      <mesh
        name="art-wall-ne-leak-north"
        position={[1.68, 2.08, minZ + 0.0032]}
        raycast={noRaycast}
      >
        <planeGeometry args={[1.15, 0.95]} />
        <meshBasicMaterial map={dampStain} color="#2a3033" transparent opacity={0.74} depthWrite={false} />
      </mesh>
      <mesh
        name="art-wall-ne-leak-east"
        position={[maxX - 0.0032, 2.1, -2.18]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[1.1, 0.9]} />
        <meshBasicMaterial map={dampStain} color="#2a3033" transparent opacity={0.72} depthWrite={false} />
      </mesh>

      {/* Restrained lower-wall peeling plaster decals tucked near skirting (chan tuong)
          so the eye-level wall behind the desk stays calm and hero props stand out */}
      <mesh
        name="art-exposed-brick-north"
        position={[-2.14, 0.2, minZ + 0.0055]}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.28, 0.2]} />
        <meshBasicMaterial map={brickDecal} color="#454d56" transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh
        name="art-exposed-brick-east"
        position={[maxX - 0.0055, 0.19, -0.58]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.26, 0.18]} />
        <meshBasicMaterial map={brickDecal} color="#404851" transparent opacity={0.56} depthWrite={false} />
      </mesh>

      {/* Subtle damp-corner cobwebs in upper NE & NW ceiling corners */}
      <mesh
        name="art-cobweb-ne"
        position={[maxX - 0.16, ROOM_HEIGHT - 0.12, minZ + 0.16]}
        rotation={[toRad(32), toRad(-45), 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.34, 0.24]} />
        <meshBasicMaterial color="#b8c2c8" transparent opacity={0.12} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh
        name="art-cobweb-nw"
        position={[minX + 0.15, ROOM_HEIGHT - 0.11, minZ + 0.15]}
        rotation={[toRad(32), toRad(45), 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.28, 0.2]} />
        <meshBasicMaterial color="#b8c2c8" transparent opacity={0.1} side={DoubleSide} depthWrite={false} />
      </mesh>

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

        {/* Peeling green-teal / wood door leaf skin */}
        <mesh
          position={[DOOR.x, DOOR_H / 2, maxZ - 0.052]}
          rotation={[0, Math.PI, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[DOOR.width - 0.008, DOOR_H - 0.008]} />
          <meshLambertMaterial map={doorTex} />
        </mesh>

        {/* 4 recessed molded colonial door panel trims */}
        {(
          [
            [-0.22, 1.46, 0.32, 0.78],
            [0.22, 1.46, 0.32, 0.78],
            [-0.22, 0.52, 0.32, 0.64],
            [0.22, 0.52, 0.32, 0.64],
          ] as const
        ).map(([px, py, pw, ph], idx) => (
          <mesh key={idx} position={[DOOR.x + px, py, maxZ - 0.056]} raycast={noRaycast}>
            <boxGeometry args={[pw, ph, 0.008]} />
            <meshLambertMaterial map={doorTex} color="#8ba39e" />
          </mesh>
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

      {/* OBJ_06 wall frame details on -X wall */}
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
        {/* Pinned blank/photo index cards & brass pins inside frame */}
        <mesh
          position={[minX + 0.047, wallPhotoAt.y + 0.05, wallPhotoAt.z - 0.1]}
          rotation={[toRad(4), Math.PI / 2, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.2, 0.16]} />
          <meshLambertMaterial map={portraitTex} />
        </mesh>
        <mesh
          position={[minX + 0.047, wallPhotoAt.y - 0.06, wallPhotoAt.z + 0.11]}
          rotation={[toRad(-5), Math.PI / 2, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.18, 0.14]} />
          <meshLambertMaterial color="#dfd4b9" />
        </mesh>
        {/* Dusty matte glass front */}
        <mesh
          position={[minX + 0.0485, wallPhotoAt.y, wallPhotoAt.z]}
          rotation={[0, Math.PI / 2, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.56, 0.46]} />
          <meshBasicMaterial color="#96a8b5" transparent opacity={0.09} depthWrite={false} />
        </mesh>
      </group>

      {/* 10. Three-layer North Window: outer rainy night backdrop, middle barred wood frame & latch, inner pleated curtains */}
      <group name="art-window-3layer">
        {/* Outer layer: dark rainy urban night silhouette backdrop just inside window-pane */}
        <mesh position={[WINDOW.x, WINDOW.y, minZ + 0.0215]} raycast={noRaycast}>
          <planeGeometry args={[WINDOW.width - 0.01, WINDOW.height - 0.01]} />
          <meshBasicMaterial color="#08111e" />
        </mesh>
        {/* Distant wet apartment roof silhouettes */}
        <mesh position={[WINDOW.x - 0.28, winBottom + 0.18, minZ + 0.0222]} raycast={noRaycast}>
          <planeGeometry args={[0.42, 0.34]} />
          <meshBasicMaterial color="#050911" />
        </mesh>
        <mesh position={[WINDOW.x + 0.26, winBottom + 0.24, minZ + 0.0222]} raycast={noRaycast}>
          <planeGeometry args={[0.46, 0.46]} />
          <meshBasicMaterial color="#050a13" />
        </mesh>

        {/* Window glass pane at minZ + 0.034 (A-4): renderOrder=2 draws over rain slot (+0.024..+0.032) and window-glow (+0.025) */}
        <mesh
          name="art-window-glass"
          position={[WINDOW.x, WINDOW.y, minZ + 0.034]}
          renderOrder={2}
          raycast={noRaycast}
        >
          <planeGeometry args={[WINDOW.width - 0.01, WINDOW.height - 0.01]} />
          <meshLambertMaterial map={glassTex} color="#c8dcf2" transparent opacity={0.78} depthWrite={false} />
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
    </group>
  );
}
