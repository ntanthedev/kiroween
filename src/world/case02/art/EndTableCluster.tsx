// SE Reading Parlor End-Table Cluster (`C2-A09`, R5.4, R7.5, R7.6):
// - LatheGeometry walnut pedestal end table (`[1.70, 0, 1.82]`, top at `y = 0.71 m`)
// - Spun-brass floor lamp (`[2.46, 0, 1.66]`) with pleated cream linen conical shade
// - Ceramic chamomile tea mug on saucer + subtle steam alpha card (static under `pauseOpen || reduceEffects`)
// - Angled honey-oak smartphone charging dock (`OBJ_05` at `[1.78, 0.74, 1.82]`) with `PhoneDockGlow`
import '@react-three/fiber';
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { LatheGeometry, Mesh, type MeshBasicMaterial, type Object3D, Vector2 } from 'three';
import { CASE02_OBJ_ANCHORS } from '../case02Layout';
import {
  case02ScreenFollowFactor,
  honeyOakAlbedoTexture,
  phoneDockEdgeGlowTexture,
  quarterSawnWalnutTexture,
  studyContactShadowTexture,
} from '../case02Textures';
import { noRaycast } from './case02ArtMath';

const PHONE_DOCK_BASE_INTENSITY = 0.4;

let cachedPedestalGeo: LatheGeometry | null = null;
let cachedFloorShadeGeo: LatheGeometry | null = null;

/** Turned walnut baluster pedestal column (`LatheGeometry`, 16 segments, `0.66 m` tall). */
export function getEndTablePedestalGeometry(): LatheGeometry {
  if (cachedPedestalGeo !== null) return cachedPedestalGeo;
  const pts = [
    new Vector2(0, 0),
    new Vector2(0.22, 0),
    new Vector2(0.2, 0.035),
    new Vector2(0.085, 0.08),
    new Vector2(0.062, 0.24),
    new Vector2(0.095, 0.36),
    new Vector2(0.058, 0.52),
    new Vector2(0.11, 0.66),
    new Vector2(0, 0.66),
  ];
  cachedPedestalGeo = new LatheGeometry(pts, 16);
  return cachedPedestalGeo;
}

/** Flared pleated cream linen floor-lamp shade (`LatheGeometry`, 18 segments). */
export function getPleatedLampShadeGeometry(): LatheGeometry {
  if (cachedFloorShadeGeo !== null) return cachedFloorShadeGeo;
  const pts = [
    new Vector2(0.21, 0),
    new Vector2(0.215, 0.02),
    new Vector2(0.13, 0.25),
    new Vector2(0.125, 0.26),
  ];
  cachedFloorShadeGeo = new LatheGeometry(pts, 18);
  return cachedFloorShadeGeo;
}

export type EndTableClusterProps = {
  readonly pauseOpen?: boolean;
  readonly reduceEffects?: boolean;
  readonly followDockBlockName?: string;
  readonly blackout?: boolean;
};

export function EndTableCluster({
  pauseOpen = false,
  reduceEffects = false,
  followDockBlockName = 'prop-obj05-phone-dock',
  blackout = false,
}: EndTableClusterProps) {
  const { scene } = useThree();
  const walnutTex = quarterSawnWalnutTexture();
  const oakTex = honeyOakAlbedoTexture();
  const shadowTex = studyContactShadowTexture();
  const dockGlowTex = phoneDockEdgeGlowTexture();
  const pedestalGeo = getEndTablePedestalGeometry();
  const shadeGeo = getPleatedLampShadeGeometry();

  const dockBlockRef = useRef<Object3D | undefined>(undefined);
  const dockHaloRef = useRef<MeshBasicMaterial>(null);
  const dockEdgeRef = useRef<MeshBasicMaterial>(null);
  const steamRef = useRef<Mesh>(null);
  const elapsedRef = useRef(0);

  const obj05 = CASE02_OBJ_ANCHORS.OBJ_05;
  const tableTopY = 0.712;
  const frozen = pauseOpen || reduceEffects;

  useFrame((_, delta) => {
    if (!frozen) {
      elapsedRef.current += Math.min(delta, 0.05);
    }
    if (dockBlockRef.current === undefined || dockBlockRef.current.parent === null) {
      dockBlockRef.current = scene.getObjectByName(followDockBlockName);
    }
    const target = dockBlockRef.current;
    const mat = target instanceof Mesh ? target.material : undefined;
    const baseFollow = blackout ? 0 : case02ScreenFollowFactor(mat, PHONE_DOCK_BASE_INTENSITY);
    const pulse = frozen ? 0.85 : 0.72 + 0.28 * Math.sin(elapsedRef.current * 2.1);

    if (dockHaloRef.current !== null) dockHaloRef.current.opacity = 0.52 * baseFollow * pulse;
    if (dockEdgeRef.current !== null) dockEdgeRef.current.opacity = 0.82 * baseFollow * pulse;
    if (steamRef.current !== null) {
      steamRef.current.position.y = tableTopY + 0.1 + (frozen ? 0 : 0.008 * Math.sin(elapsedRef.current * 1.4));
    }
  });

  return (
    <group name="art-c2-end-table-cluster">
      {/* 1. LatheGeometry Walnut Pedestal End Table (`[1.70, 0, 1.82]`) */}
      <group name="art-c2-pedestal-table" position={[1.7, 0, 1.82]}>
        <mesh geometry={pedestalGeo} raycast={noRaycast}>
          <meshLambertMaterial map={walnutTex} />
        </mesh>
        <mesh position={[0, 0.686, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.3, 0.285, 0.048, 22]} />
          <meshLambertMaterial map={walnutTex} />
        </mesh>
      </group>

      {/* 2. Ceramic Chamomile Tea Mug, Saucer & Subtle Rising Steam Card (`R2.5`, `R5.4`) */}
      <group name="art-c2-chamomile-mug" position={[1.56, tableTopY, 1.72]}>
        <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.14, 0.14]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.54} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.005, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.056, 0.04, 0.008, 16]} />
          <meshLambertMaterial color="#e8e1cf" />
        </mesh>
        <mesh position={[0, 0.038, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.036, 0.03, 0.062, 16]} />
          <meshLambertMaterial color="#f0e9d8" />
        </mesh>
        <mesh position={[0, 0.068, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.032, 0.032, 0.002, 14]} />
          <meshLambertMaterial color="#c8942e" />
        </mesh>
        <mesh position={[-0.038, 0.038, 0]} rotation={[0, 0, Math.PI / 2]} raycast={noRaycast}>
          <torusGeometry args={[0.015, 0.0036, 8, 12, Math.PI]} />
          <meshLambertMaterial color="#ebe3d0" />
        </mesh>
        {/* Subtle translucent chamomile steam wisp (frozen under reduceEffects) */}
        <mesh
          ref={steamRef}
          name="art-c2-tea-steam"
          position={[0, tableTopY + 0.1, 0]}
          rotation={[0, -0.6, 0]}
          renderOrder={2}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.048, 0.068]} />
          <meshBasicMaterial
            map={dockGlowTex}
            color="#f5efe2"
            transparent
            opacity={blackout ? 0 : 0.18}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* 3. Angled Wooden Smartphone Charging Dock (`OBJ_05` at `[1.78, 0.712, 1.82]`, `68°` cradle) */}
      <group name="art-c2-phone-dock-obj05" position={[obj05.x, tableTopY, obj05.z]} rotation={[0, -0.78, 0]}>
        <mesh position={[0, 0.0018, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.18, 0.18]} />
          <meshBasicMaterial
            ref={dockHaloRef}
            map={dockGlowTex}
            color="#8bc4ff"
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {/* Angled Honey-Oak Dock Wedge & Front Ledge */}
        <mesh position={[0, 0.018, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.092, 0.036, 0.086]} />
          <meshLambertMaterial map={oakTex} />
        </mesh>
        <mesh position={[0, 0.026, 0.038]} raycast={noRaycast}>
          <boxGeometry args={[0.094, 0.016, 0.014]} />
          <meshLambertMaterial map={oakTex} />
        </mesh>
        {/* Portrait Smartphone Body & Lit Charging Edge Sliver */}
        <group position={[0, 0.072, 0.008]} rotation={[-0.38, 0, 0]}>
          <mesh raycast={noRaycast}>
            <boxGeometry args={[0.074, 0.148, 0.009]} />
            <meshLambertMaterial color="#151922" />
          </mesh>
          <mesh position={[0, 0, 0.0052]} raycast={noRaycast}>
            <planeGeometry args={[0.066, 0.138]} />
            <meshBasicMaterial
              ref={dockEdgeRef}
              color="#7cb8ff"
              transparent
              opacity={0}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>

      {/* 4. Spun-Brass Floor Lamp with Pleated Cream Linen Shade (`[2.46, 0, 1.66]`) */}
      <group name="art-c2-parlor-floor-lamp" position={[2.46, 0, 1.66]}>
        <mesh position={[0, 0.018, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.15, 0.17, 0.036, 18]} />
          <meshLambertMaterial color="#b89246" />
        </mesh>
        <mesh position={[0, 0.78, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.014, 0.018, 1.52, 10]} />
          <meshLambertMaterial color="#c9a458" />
        </mesh>
        <mesh geometry={shadeGeo} position={[0, 1.44, 0]} raycast={noRaycast}>
          <meshLambertMaterial
            color="#efe4c8"
            emissive="#ffcf86"
            emissiveIntensity={blackout ? 0 : 0.28}
          />
        </mesh>
      </group>
    </group>
  );
}
