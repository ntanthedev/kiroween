// 1920s Ohio Craftsman 3-Zone Study-Parlor architectural surface skins, coffered walnut beams,
// Kashan carpet, localized North storm wallpaper peel, shade pools, and dual-layer contact shadows
// (`C2-A01`, R2.1-R2.3, R3.2-R3.4). Zero Case #01 or Case02Engine imports; 100% raycast={noRaycast}.
import '@react-three/fiber';
import {
  CASE02_BAY_WINDOW,
  CASE02_DOOR,
  CASE02_ROOM_BOUNDS,
  CASE02_ROOM_HEIGHT,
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
} from '../case02Layout';
import {
  bankersLampPoolTexture,
  floorLampPoolTexture,
  honeyOakAlbedoTexture,
  honeyOakRoughnessTexture,
  kashanCarpetAlbedoTexture,
  kashanCarpetRoughnessTexture,
  quarterSawnWalnutTexture,
  redMahoganySatinTexture,
  shakerWainscotCreamTexture,
  studyContactCoreTexture,
  studyContactShadowTexture,
  williamMorrisWallpaperTexture,
  withCase02Repeat,
} from '../case02Textures';
import { noRaycast, type Vec3Tuple } from './case02ArtMath';

export type StaticArtBoxSpec = {
  readonly id: string;
  readonly pos: Vec3Tuple;
  readonly size: Vec3Tuple;
  readonly rot?: Vec3Tuple;
};

const { minX, maxX, minZ, maxZ } = CASE02_ROOM_BOUNDS;
const ROOM_W = maxX - minX; // 7.60 m
const ROOM_D = maxZ - minZ; // 8.40 m
const H = CASE02_ROOM_HEIGHT; // 3.05 m
const WAINSCOT_H = 0.92;
const WALLPAPER_MIN_Y = WAINSCOT_H;
const WALLPAPER_MAX_Y = 2.81;
const WALLPAPER_H = WALLPAPER_MAX_Y - WALLPAPER_MIN_Y;

const bayLeftX = CASE02_BAY_WINDOW.x - CASE02_BAY_WINDOW.width / 2;
const bayRightX = CASE02_BAY_WINDOW.x + CASE02_BAY_WINDOW.width / 2;
const doorLeftX = CASE02_DOOR.x - CASE02_DOOR.width / 2;
const doorRightX = CASE02_DOOR.x + CASE02_DOOR.width / 2;

const rectCenter = (r: Rect2): readonly [number, number] => [
  (r.minX + r.maxX) * 0.5,
  (r.minZ + r.maxZ) * 0.5,
];
const rectSize = (r: Rect2): readonly [number, number] => [r.maxX - r.minX, r.maxZ - r.minZ];

/**
 * Coffered quarter-sawn walnut ceiling beam segments (`y in [2.91, 3.048]`),
 * arranged around the central chandelier bay so zero elevated meshes cross the
 * `x in [-1.40, -0.80]`, `z in [-1.35, 2.75]` walk strip (`Property 4`).
 */
export const CRAFTSMAN_BEAM_SPECS: readonly StaticArtBoxSpec[] = [
  { id: 'art-c2-beam-ns-west', pos: [-1.78, H - 0.065, 0], size: [0.145, 0.125, ROOM_D - 0.02] },
  { id: 'art-c2-beam-ns-east', pos: [1.78, H - 0.065, 0], size: [0.145, 0.125, ROOM_D - 0.02] },
  { id: 'art-c2-beam-ew-north', pos: [0, H - 0.065, -1.58], size: [ROOM_W - 0.02, 0.125, 0.145] },
  { id: 'art-c2-beam-ew-south', pos: [0, H - 0.065, 3.12], size: [ROOM_W - 0.02, 0.125, 0.145] },
  { id: 'art-c2-beam-ew-mid-west', pos: [-2.79, H - 0.065, 1.02], size: [1.98, 0.125, 0.145] },
  { id: 'art-c2-beam-ew-mid-east', pos: [1.52, H - 0.065, 1.02], size: [4.52, 0.125, 0.145] },
];

/** Elementary-school keepsake books shelved inside the North & South West Oak Bookcases. */
export const BOOKCASE_ROW_SPECS: readonly (StaticArtBoxSpec & { readonly color: string })[] = [
  { id: 'art-c2-books-north-top', pos: [-3.58, 1.66, -1.80], size: [0.22, 0.24, 0.86], color: '#7d2f2b' },
  { id: 'art-c2-books-north-mid', pos: [-3.58, 1.18, -1.76], size: [0.22, 0.25, 0.78], color: '#2f5244' },
  { id: 'art-c2-books-north-low', pos: [-3.58, 0.68, -1.82], size: [0.22, 0.26, 0.84], color: '#394f6b' },
  { id: 'art-c2-books-south-top', pos: [-3.58, 1.66, 0.80], size: [0.22, 0.24, 0.84], color: '#8f6532' },
  { id: 'art-c2-books-south-mid', pos: [-3.58, 1.18, 0.78], size: [0.22, 0.25, 0.82], color: '#6b3238' },
  { id: 'art-c2-books-south-low', pos: [-3.58, 0.68, 0.82], size: [0.22, 0.26, 0.80], color: '#3d5849' },
];

const CONTACT_SHADOW_FOOTPRINTS: readonly {
  readonly id: string;
  readonly box: Rect2;
  readonly pad: number;
  readonly hasCore: boolean;
}[] = [
  { id: 'desk', box: STUDY_DESK_BOX, pad: 0.16, hasCore: true },
  { id: 'desk-chair', box: DESK_CHAIR_BOX, pad: 0.12, hasCore: true },
  { id: 'credenza', box: NW_CREDENZA_BOX, pad: 0.14, hasCore: false },
  { id: 'clock', box: GRANDFATHER_CLOCK_BOX, pad: 0.14, hasCore: true },
  { id: 'hall-tree', box: FOYER_HALL_TREE_BOX, pad: 0.12, hasCore: false },
  { id: 'bookcase-n', box: WEST_BOOKCASE_NORTH_BOX, pad: 0.1, hasCore: false },
  { id: 'bookcase-s', box: WEST_BOOKCASE_SOUTH_BOX, pad: 0.1, hasCore: false },
  { id: 'wingback', box: SE_WINGBACK_CHAIR_BOX, pad: 0.16, hasCore: true },
  { id: 'end-table', box: SE_END_TABLE_BOX, pad: 0.14, hasCore: true },
];

export type CraftsmanRoomArtProps = {
  /** Multiplier in [0, 1] dimming shade/pool decals cleanly during blackout if needed. */
  readonly blackout?: boolean;
};

export function CraftsmanRoomArt({ blackout = false }: CraftsmanRoomArtProps) {
  const oakAlbedo = withCase02Repeat(honeyOakAlbedoTexture(), 8, 9);
  const oakRough = withCase02Repeat(honeyOakRoughnessTexture(), 8, 9);
  const walnutTex = withCase02Repeat(quarterSawnWalnutTexture(), 4, 1);
  const mahoganyTex = withCase02Repeat(redMahoganySatinTexture(), 2, 2);
  const rugAlbedo = kashanCarpetAlbedoTexture();
  const rugRough = kashanCarpetRoughnessTexture();
  const wallCleanEW = withCase02Repeat(williamMorrisWallpaperTexture('clean'), 6, 2);
  const wallCleanSub = withCase02Repeat(williamMorrisWallpaperTexture('clean'), 2.5, 2);
  const wallNorthPeel = withCase02Repeat(williamMorrisWallpaperTexture('northRainLine'), 2.5, 2);
  const wainscotEW = withCase02Repeat(shakerWainscotCreamTexture(), 8, 1);
  const wainscotSub = withCase02Repeat(shakerWainscotCreamTexture(), 3, 1);
  const softShadowTex = studyContactShadowTexture();
  const coreShadowTex = studyContactCoreTexture();
  const deskPoolTex = bankersLampPoolTexture();
  const parlorPoolTex = floorLampPoolTexture();

  return (
    <group name="art-c2-craftsman-room">
      {/* 1. Quartered Honey-Oak Plank Floor Skin (y = 0.0014 m <= 0.005 m) */}
      <mesh
        name="art-c2-oak-floor"
        position={[0, 0.0014, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_W - 0.004, ROOM_D - 0.004]} />
        <meshStandardMaterial
          map={oakAlbedo}
          roughnessMap={oakRough}
          roughness={0.78}
          metalness={0.04}
        />
      </mesh>

      {/* 2. Crimson & Gold Kashan Woven Study & Parlor Rugs (y <= 0.0046 m <= 0.005 m) */}
      <mesh
        name="art-c2-kashan-rug-study"
        position={[-0.58, 0.0042, -1.65]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[2.95, 2.28]} />
        <meshStandardMaterial
          map={rugAlbedo}
          roughnessMap={rugRough}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>
      <mesh
        name="art-c2-kashan-rug-parlor"
        position={[2.0, 0.0044, 1.1]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[2.42, 3.76]} />
        <meshStandardMaterial
          map={rugAlbedo}
          roughnessMap={rugRough}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>

      {/* 3. Sage-Botanical William Morris Wallpaper (clean everywhere; subtle storm rain-line peel ONLY flanking North Bay, R2.3) */}
      <mesh
        name="art-c2-wallpaper-west"
        position={[minX + 0.003, WALLPAPER_MIN_Y + WALLPAPER_H * 0.5, 0]}
        rotation={[0, Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_D - 0.01, WALLPAPER_H]} />
        <meshLambertMaterial map={wallCleanEW} />
      </mesh>
      <mesh
        name="art-c2-wallpaper-east-north"
        position={[maxX - 0.003, WALLPAPER_MIN_Y + WALLPAPER_H * 0.5, (minZ + FIREPLACE_HEARTH_BOX.minZ) * 0.5]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[FIREPLACE_HEARTH_BOX.minZ - minZ, WALLPAPER_H]} />
        <meshLambertMaterial map={wallCleanSub} />
      </mesh>
      <mesh
        name="art-c2-wallpaper-east-south"
        position={[maxX - 0.003, WALLPAPER_MIN_Y + WALLPAPER_H * 0.5, (FIREPLACE_HEARTH_BOX.maxZ + maxZ) * 0.5]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[maxZ - FIREPLACE_HEARTH_BOX.maxZ, WALLPAPER_H]} />
        <meshLambertMaterial map={wallCleanSub} />
      </mesh>
      {/* North Bay flanks carry the localized storm rain-line peel */}
      <mesh
        name="art-c2-wallpaper-north-west-peel"
        position={[(minX + bayLeftX) * 0.5, WALLPAPER_MIN_Y + WALLPAPER_H * 0.5, minZ + 0.003]}
        raycast={noRaycast}
      >
        <planeGeometry args={[bayLeftX - minX, WALLPAPER_H]} />
        <meshLambertMaterial map={wallNorthPeel} />
      </mesh>
      <mesh
        name="art-c2-wallpaper-north-east-peel"
        position={[(bayRightX + maxX) * 0.5, WALLPAPER_MIN_Y + WALLPAPER_H * 0.5, minZ + 0.003]}
        raycast={noRaycast}
      >
        <planeGeometry args={[maxX - bayRightX, WALLPAPER_H]} />
        <meshLambertMaterial map={wallNorthPeel} />
      </mesh>
      <mesh
        name="art-c2-wallpaper-south-west"
        position={[(minX + doorLeftX) * 0.5, WALLPAPER_MIN_Y + WALLPAPER_H * 0.5, maxZ - 0.003]}
        rotation={[0, Math.PI, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[doorLeftX - minX, WALLPAPER_H]} />
        <meshLambertMaterial map={wallCleanSub} />
      </mesh>
      <mesh
        name="art-c2-wallpaper-south-east"
        position={[(doorRightX + maxX) * 0.5, WALLPAPER_MIN_Y + WALLPAPER_H * 0.5, maxZ - 0.003]}
        rotation={[0, Math.PI, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[maxX - doorRightX, WALLPAPER_H]} />
        <meshLambertMaterial map={wallCleanSub} />
      </mesh>

      {/* 4. Warm Cream Painted Shaker Wainscot Panels (y in [0, 0.92 m]) */}
      <mesh
        name="art-c2-wainscot-west"
        position={[minX + 0.022, WAINSCOT_H * 0.5, 0]}
        rotation={[0, Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[ROOM_D - 0.02, WAINSCOT_H]} />
        <meshLambertMaterial map={wainscotEW} />
      </mesh>
      <mesh
        name="art-c2-wainscot-east-north"
        position={[maxX - 0.022, WAINSCOT_H * 0.5, (minZ + FIREPLACE_HEARTH_BOX.minZ) * 0.5]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[FIREPLACE_HEARTH_BOX.minZ - minZ, WAINSCOT_H]} />
        <meshLambertMaterial map={wainscotSub} />
      </mesh>
      <mesh
        name="art-c2-wainscot-east-south"
        position={[maxX - 0.022, WAINSCOT_H * 0.5, (FIREPLACE_HEARTH_BOX.maxZ + maxZ) * 0.5]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[maxZ - FIREPLACE_HEARTH_BOX.maxZ, WAINSCOT_H]} />
        <meshLambertMaterial map={wainscotSub} />
      </mesh>
      <mesh
        name="art-c2-wainscot-north-west"
        position={[(minX + bayLeftX) * 0.5, WAINSCOT_H * 0.5, minZ + 0.022]}
        raycast={noRaycast}
      >
        <planeGeometry args={[bayLeftX - minX, WAINSCOT_H]} />
        <meshLambertMaterial map={wainscotSub} />
      </mesh>
      <mesh
        name="art-c2-wainscot-north-east"
        position={[(bayRightX + maxX) * 0.5, WAINSCOT_H * 0.5, minZ + 0.022]}
        raycast={noRaycast}
      >
        <planeGeometry args={[maxX - bayRightX, WAINSCOT_H]} />
        <meshLambertMaterial map={wainscotSub} />
      </mesh>

      {/* 5. Coffered Quarter-Sawn Walnut Ceiling Beams */}
      {CRAFTSMAN_BEAM_SPECS.map((beam) => (
        <mesh key={beam.id} name={beam.id} position={beam.pos} raycast={noRaycast}>
          <boxGeometry args={beam.size} />
          <meshLambertMaterial map={walnutTex} />
        </mesh>
      ))}

      {/* 6. Honey-Oak Study Desk Veneer Top & West Bookcase Keepsake Spines */}
      <mesh
        name="art-c2-desk-top-veneer"
        position={[
          (STUDY_DESK_BOX.minX + STUDY_DESK_BOX.maxX) * 0.5,
          0.7615,
          (STUDY_DESK_BOX.minZ + STUDY_DESK_BOX.maxZ) * 0.5,
        ]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry
          args={[
            STUDY_DESK_BOX.maxX - STUDY_DESK_BOX.minX - 0.01,
            STUDY_DESK_BOX.maxZ - STUDY_DESK_BOX.minZ - 0.01,
          ]}
        />
        <meshStandardMaterial
          map={honeyOakAlbedoTexture()}
          roughnessMap={honeyOakRoughnessTexture()}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      {/* SW Foyer Craftsman Entry Door Brass Lockset & Hall Tree Coat Pegs */}
      <mesh
        name="art-c2-foyer-door-panel"
        position={[CASE02_DOOR.x, 1.08, maxZ - 0.048]}
        rotation={[0, Math.PI, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[CASE02_DOOR.width - 0.08, 2.08]} />
        <meshLambertMaterial map={mahoganyTex} />
      </mesh>
      <mesh
        name="art-c2-foyer-door-knob"
        position={[doorRightX - 0.14, 0.98, maxZ - 0.075]}
        raycast={noRaycast}
      >
        <sphereGeometry args={[0.028, 12, 10]} />
        <meshLambertMaterial color="#c9a456" />
      </mesh>
      {BOOKCASE_ROW_SPECS.map((row) => (
        <mesh key={row.id} name={row.id} position={row.pos} raycast={noRaycast}>
          <boxGeometry args={row.size} />
          <meshLambertMaterial color={row.color} />
        </mesh>
      ))}

      {/* 7. Non-Emissive Shade-Pool Decals (Desk Banker's Pool & SE Parlor Floor Lamp Pool, R3.4) */}
      {blackout ? null : (
        <>
          <mesh
            name="art-c2-desk-shade-pool"
            position={[-0.92, 0.7622, -2.05]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={noRaycast}
          >
            <planeGeometry args={[1.12, 0.74]} />
            <meshBasicMaterial map={deskPoolTex} transparent opacity={0.68} depthWrite={false} />
          </mesh>
          <mesh
            name="art-c2-parlor-shade-pool"
            position={[2.18, 0.0048, 1.92]}
            rotation={[-Math.PI / 2, 0, 0]}
            raycast={noRaycast}
          >
            <planeGeometry args={[2.1, 2.1]} />
            <meshBasicMaterial map={parlorPoolTex} transparent opacity={0.58} depthWrite={false} />
          </mesh>
        </>
      )}

      {/* 8. Dual-Layer Furniture Contact Shadows (Soft Penumbra + Crisp Plinth/Leg Core, y <= 0.0038 m, R3.3) */}
      {CONTACT_SHADOW_FOOTPRINTS.map(({ id, box, pad, hasCore }) => {
        const [cx, cz] = rectCenter(box);
        const [sx, sz] = rectSize(box);
        return (
          <group key={id} name={`art-c2-shadow-${id}`}>
            <mesh position={[cx, 0.0024, cz]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
              <planeGeometry args={[sx + pad * 2, sz + pad * 2]} />
              <meshBasicMaterial map={softShadowTex} transparent opacity={0.64} depthWrite={false} />
            </mesh>
            {hasCore ? (
              <mesh position={[cx, 0.0032, cz]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
                <planeGeometry args={[sx + pad * 0.45, sz + pad * 0.45]} />
                <meshBasicMaterial map={coreShadowTex} transparent opacity={0.82} depthWrite={false} />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </group>
  );
}
