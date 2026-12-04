// 3-Faceted Recessed North Storm Bay Window Alcove (`C2-A02`, R6.1-R6.5):
// - Exterior utility power-pole transformer silhouette flashing cyan-white on `C2_SCARE_04`
// - 3 bare autumn sugar-maple tree silhouettes & warm amber suburban streetlamp
// - `110` instanced diagonal storm rain streaks (`InstancedMesh`, `renderOrder={0}`)
// - 3 wet leaf-clung glass facets (`bayWindowStreakLeafTexture`, `renderOrder={2}`, `depthWrite={false}`)
// - Sloped honey-oak window seat/sill, Colonial mullions, and parted cream sheer curtains
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  Shape,
} from 'three';
import { CASE02_BAY_WINDOW } from '../case02Layout';
import {
  bayWindowStreakLeafTexture,
  createCase02Prng,
  honeyOakAlbedoTexture,
  shakerWainscotCreamTexture,
} from '../case02Textures';
import { curtainGustOffset, noRaycast } from './case02ArtMath';

export const BAY_RAIN_STREAK_COUNT = 110;

export type RainStreakSeed = {
  readonly x: number;
  readonly baseY: number;
  readonly z: number;
  readonly speed: number;
  readonly lengthScale: number;
};

/** Deterministic seed descriptors for all 110 storm rain streaks inside the North Bay slot (`z in [-4.44, -4.30]`). */
export function buildBayRainSeeds(): readonly RainStreakSeed[] {
  const rand = createCase02Prng(0xc2064a19);
  const halfW = CASE02_BAY_WINDOW.width * 0.46;
  const minY = CASE02_BAY_WINDOW.y - CASE02_BAY_WINDOW.height * 0.46;
  const spanY = CASE02_BAY_WINDOW.height * 0.92;
  return Array.from({ length: BAY_RAIN_STREAK_COUNT }, () => ({
    x: CASE02_BAY_WINDOW.x + (rand() * 2 - 1) * halfW,
    baseY: minY + rand() * spanY,
    z: -4.44 + rand() * 0.14,
    speed: 2.2 + rand() * 1.4,
    lengthScale: 0.8 + rand() * 0.55,
  }));
}

let cachedCurtainPleatGeo: ExtrudeGeometry | null = null;

/** Extruded wave-pleated sheer curtain drape geometry (`height = 1.76 m`). */
export function getSheerCurtainGeometry(): ExtrudeGeometry {
  if (cachedCurtainPleatGeo !== null) return cachedCurtainPleatGeo;
  const shape = new Shape();
  const folds = 5;
  const width = 0.44;
  shape.moveTo(-width * 0.5, -0.018);
  for (let i = 0; i <= folds * 4; i += 1) {
    const t = i / (folds * 4);
    const x = -width * 0.5 + t * width;
    const z = Math.sin(t * folds * Math.PI * 2) * 0.022;
    shape.lineTo(x, z);
  }
  for (let i = folds * 4; i >= 0; i -= 1) {
    const t = i / (folds * 4);
    const x = -width * 0.5 + t * width;
    const z = Math.sin(t * folds * Math.PI * 2) * 0.022 - 0.012;
    shape.lineTo(x, z);
  }
  shape.closePath();
  const geo = new ExtrudeGeometry(shape, {
    depth: 1.76,
    bevelEnabled: false,
    curveSegments: 6,
  });
  geo.rotateX(Math.PI / 2);
  cachedCurtainPleatGeo = geo;
  return geo;
}

/** Computes cyan-white transformer arc flash intensity in `[0, 1]` during `C2_SCARE_04` (`R6.4`). */
export function transformerArcFactor(
  scare04ElapsedMs: number | null,
  reduceEffects: boolean,
): number {
  if (scare04ElapsedMs === null || !Number.isFinite(scare04ElapsedMs) || scare04ElapsedMs < 0) {
    return 0;
  }
  if (reduceEffects) {
    if (scare04ElapsedMs >= 750) return 0;
    return 0.45 * (1 - Math.cos((scare04ElapsedMs / 750) * Math.PI * 2)) * 0.5;
  }
  if (scare04ElapsedMs >= 580) return 0;
  if (scare04ElapsedMs < 140) return Math.sin((scare04ElapsedMs / 140) * Math.PI);
  if (scare04ElapsedMs >= 230 && scare04ElapsedMs < 460) {
    return 0.85 * Math.sin(((scare04ElapsedMs - 230) / 230) * Math.PI);
  }
  return 0;
}

export type BayWindowAlcoveProps = {
  readonly pauseOpen?: boolean;
  readonly reduceEffects?: boolean;
  readonly scare04ElapsedMs?: number | null;
  readonly blackout?: boolean;
};

export function BayWindowAlcove({
  pauseOpen = false,
  reduceEffects = false,
  scare04ElapsedMs = null,
  blackout = false,
}: BayWindowAlcoveProps) {
  const frozen = pauseOpen || reduceEffects;
  const glassTex = bayWindowStreakLeafTexture();
  const oakTex = honeyOakAlbedoTexture();
  const trimTex = shakerWainscotCreamTexture();
  const curtainGeo = getSheerCurtainGeometry();
  const rainSeeds = useMemo(() => buildBayRainSeeds(), []);

  const rainRef = useRef<InstancedMesh>(null);
  const leftCurtainRef = useRef<Group>(null);
  const rightCurtainRef = useRef<Group>(null);
  const mapleGroupRef = useRef<Group>(null);
  const arcGlowRef = useRef<MeshBasicMaterial>(null);
  const elapsedRef = useRef(0);
  const dummy = useMemo(() => new Object3D(), []);

  const sillY = CASE02_BAY_WINDOW.y - CASE02_BAY_WINDOW.height * 0.5;
  const headY = CASE02_BAY_WINDOW.y + CASE02_BAY_WINDOW.height * 0.5;
  const spanY = CASE02_BAY_WINDOW.height * 0.92;

  useFrame((_, delta) => {
    if (!frozen) {
      elapsedRef.current += Math.min(delta, 0.05);
    }
    const t = elapsedRef.current;
    const gust = curtainGustOffset(t, frozen);

    if (leftCurtainRef.current !== null) leftCurtainRef.current.position.x = -1.06 + gust;
    if (rightCurtainRef.current !== null) rightCurtainRef.current.position.x = 1.06 - gust;
    if (mapleGroupRef.current !== null) {
      mapleGroupRef.current.rotation.z = frozen ? 0 : 0.022 * Math.sin(t * 1.6);
    }

    if (arcGlowRef.current !== null) {
      const arc = blackout ? 0 : transformerArcFactor(scare04ElapsedMs, reduceEffects);
      arcGlowRef.current.opacity = arc * 0.78;
    }

    const inst = rainRef.current;
    if (inst !== null) {
      for (let i = 0; i < rainSeeds.length; i += 1) {
        const s = rainSeeds[i]!;
        const fall = frozen ? 0 : (t * s.speed) % spanY;
        let y = s.baseY - fall;
        if (y < sillY + 0.06) y += spanY;
        const windDriftX = frozen ? 0 : -fall * 0.16;
        dummy.position.set(s.x + windDriftX, y, s.z);
        dummy.rotation.set(0, 0, 0.16);
        dummy.scale.set(1, s.lengthScale, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="art-c2-bay-window-alcove">
      {/* 1. Exterior Power-Pole Transformer Silhouette & Cyan-White Arc Flash (`z = -4.55`, R6.4) */}
      <group name="art-c2-exterior-transformer" position={[0.78, 1.55, -4.55]}>
        <mesh position={[0, 0, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.032, 0.04, 1.55, 8]} />
          <meshBasicMaterial color="#0b1018" />
        </mesh>
        <mesh position={[0, 0.52, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.42, 0.032, 0.032]} />
          <meshBasicMaterial color="#0b1018" />
        </mesh>
        <mesh position={[-0.09, 0.34, 0.02]} raycast={noRaycast}>
          <cylinderGeometry args={[0.068, 0.068, 0.24, 10]} />
          <meshBasicMaterial color="#101824" />
        </mesh>
        <mesh position={[0, 0.38, 0.04]} raycast={noRaycast}>
          <planeGeometry args={[2.3, 1.5]} />
          <meshBasicMaterial
            ref={arcGlowRef}
            color="#b8f2ff"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* 2. Exterior Wet Porch Soffit, Amber Streetlamp & 3 Bare Sugar-Maple Silhouettes (`z in [-4.53, -4.48]`) */}
      <mesh name="art-c2-porch-soffit" position={[0, headY - 0.04, -4.48]} raycast={noRaycast}>
        <boxGeometry args={[2.62, 0.06, 0.22]} />
        <meshLambertMaterial color="#1b2430" />
      </mesh>
      {blackout ? null : (
        <mesh name="art-c2-streetlamp-globe" position={[0.56, 1.84, -4.52]} raycast={noRaycast}>
          <circleGeometry args={[0.055, 14]} />
          <meshBasicMaterial color="#ffd48a" transparent opacity={0.72} depthWrite={false} />
        </mesh>
      )}
      <group ref={mapleGroupRef} name="art-c2-exterior-maples" position={[0, sillY + 0.1, -4.5]}>
        {(
          [
            [-0.86, 0.62, 0.055, 1.28, -0.14],
            [-0.18, 0.72, 0.062, 1.42, 0.08],
            [0.92, 0.58, 0.05, 1.22, 0.18],
          ] as const
        ).map(([tx, ty, r, h, tilt], idx) => (
          <group key={idx} position={[tx, ty, 0]} rotation={[0, 0, tilt]}>
            <mesh raycast={noRaycast}>
              <cylinderGeometry args={[r * 0.6, r, h, 7]} />
              <meshBasicMaterial color="#0d131c" />
            </mesh>
            <mesh position={[-0.16, h * 0.28, 0]} rotation={[0, 0, 0.58]} raycast={noRaycast}>
              <cylinderGeometry args={[0.012, 0.024, 0.52, 6]} />
              <meshBasicMaterial color="#0d131c" />
            </mesh>
            <mesh position={[0.17, h * 0.22, 0]} rotation={[0, 0, -0.52]} raycast={noRaycast}>
              <cylinderGeometry args={[0.012, 0.022, 0.48, 6]} />
              <meshBasicMaterial color="#0d131c" />
            </mesh>
          </group>
        ))}
      </group>

      {/* 3. Storm Rain Slot (`110` diagonal streaks in `z in [-4.44, -4.30]`, `renderOrder={0}`) */}
      <instancedMesh
        ref={rainRef}
        name="art-c2-bay-rain-instanced"
        args={[undefined, undefined, BAY_RAIN_STREAK_COUNT]}
        renderOrder={0}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.0055, 0.24]} />
        <meshBasicMaterial
          color="#9ebad8"
          transparent
          opacity={blackout ? 0 : 0.46}
          depthWrite={false}
        />
      </instancedMesh>

      {/* 4. Three-Faceted Wet Leaf-Clung Bay Glass (`z = -4.25`, `renderOrder={2}`, `depthWrite={false}`, R6.3) */}
      {(
        [
          ['west', -0.89, 0.82],
          ['center', 0, 0.82],
          ['east', 0.89, 0.82],
        ] as const
      ).map(([facet, fx, fw]) => (
        <mesh
          key={facet}
          name={`art-c2-bay-glass-${facet}`}
          position={[fx, CASE02_BAY_WINDOW.y, -4.25]}
          renderOrder={2}
          raycast={noRaycast}
        >
          <planeGeometry args={[fw, CASE02_BAY_WINDOW.height - 0.06]} />
          <meshLambertMaterial
            map={glassTex}
            transparent
            opacity={blackout ? 0.08 : 0.92}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* 5. Sloped Honey-Oak Window Seat/Sill & Interior Colonial Mullions (`z in [-4.22, -4.18]`) */}
      <mesh
        name="art-c2-bay-oak-seat"
        position={[0, sillY + 0.025, -4.21]}
        rotation={[0.035, 0, 0]}
        raycast={noRaycast}
      >
        <boxGeometry args={[CASE02_BAY_WINDOW.width + 0.1, 0.042, 0.24]} />
        <meshLambertMaterial map={oakTex} />
      </mesh>
      {([-0.44, 0.44] as const).map((mx, idx) => (
        <mesh
          key={idx}
          name={`art-c2-bay-interior-mullion-${idx}`}
          position={[mx, CASE02_BAY_WINDOW.y, -4.21]}
          raycast={noRaycast}
        >
          <boxGeometry args={[0.052, CASE02_BAY_WINDOW.height, 0.04]} />
          <meshLambertMaterial map={trimTex} />
        </mesh>
      ))}
      <mesh
        name="art-c2-bay-interior-transom"
        position={[0, CASE02_BAY_WINDOW.y + 0.34, -4.21]}
        raycast={noRaycast}
      >
        <boxGeometry args={[CASE02_BAY_WINDOW.width, 0.036, 0.038]} />
        <meshLambertMaterial map={trimTex} />
      </mesh>

      {/* 6. Brass Curtain Rod & Parted Cream Sheer Curtains (`z = -4.14`, sway frozen under reduceEffects) */}
      <mesh
        name="art-c2-bay-curtain-rod"
        position={[0, headY + 0.05, -4.14]}
        rotation={[0, 0, Math.PI / 2]}
        raycast={noRaycast}
      >
        <cylinderGeometry args={[0.012, 0.012, CASE02_BAY_WINDOW.width + 0.28, 10]} />
        <meshLambertMaterial color="#b89448" />
      </mesh>
      <group ref={leftCurtainRef} name="art-c2-bay-curtain-left" position={[-1.06, headY + 0.04, -4.14]}>
        <mesh geometry={curtainGeo} raycast={noRaycast}>
          <meshLambertMaterial color="#ebe3d1" transparent opacity={0.88} />
        </mesh>
      </group>
      <group ref={rightCurtainRef} name="art-c2-bay-curtain-right" position={[1.06, headY + 0.04, -4.14]}>
        <mesh geometry={curtainGeo} raycast={noRaycast}>
          <meshLambertMaterial color="#ebe3d1" transparent opacity={0.88} />
        </mesh>
      </group>
    </group>
  );
}
