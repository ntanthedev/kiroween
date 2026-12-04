// East Masonry Fireplace Hearth, Corbelled Oak Mantel, Portrait, 34-Year Plaque & Tambour Clock
// (`OBJ_03` at `[3.18, 1.56, -0.30]`, `C2-A08`, R2.4, R2.5, R5.6, R8.2):
// Achieves >= 1.6:1 relative-luminance contrast against adjacent sage wallpaper in `C2-S05`.
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { ExtrudeGeometry, LatheGeometry, type MeshBasicMaterial, Shape, Vector2 } from 'three';
import { CASE02_OBJ_ANCHORS } from '../case02Layout';
import {
  fireplaceBrickAlbedoTexture,
  fireplaceMortarReliefTexture,
  hearthEmberMaskTexture,
  honeyOakAlbedoTexture,
  quarterSawnWalnutTexture,
  withCase02Repeat,
} from '../case02Textures';
import { clockHandAngles, noRaycast } from './case02ArtMath';

let cachedOgeeCorbelGeo: ExtrudeGeometry | null = null;
let cachedTambourBezelGeo: LatheGeometry | null = null;

/** Ogee-profiled Craftsman oak mantel corbel (`ExtrudeGeometry`). */
export function getMantelCorbelGeometry(): ExtrudeGeometry {
  if (cachedOgeeCorbelGeo !== null) return cachedOgeeCorbelGeo;
  const s = new Shape();
  s.moveTo(0, 0);
  s.lineTo(0.16, 0);
  s.quadraticCurveTo(0.15, -0.08, 0.07, -0.11);
  s.quadraticCurveTo(0.02, -0.14, 0, -0.18);
  s.closePath();
  cachedOgeeCorbelGeo = new ExtrudeGeometry(s, {
    depth: 0.1,
    bevelEnabled: false,
    curveSegments: 8,
  });
  return cachedOgeeCorbelGeo;
}

/** Spun-brass tambour mantel clock bezel ring (`LatheGeometry`, 16 segments). */
export function getTambourBezelGeometry(): LatheGeometry {
  if (cachedTambourBezelGeo !== null) return cachedTambourBezelGeo;
  const pts = [
    new Vector2(0.044, 0),
    new Vector2(0.052, 0.004),
    new Vector2(0.052, 0.012),
    new Vector2(0.046, 0.016),
  ];
  cachedTambourBezelGeo = new LatheGeometry(pts, 16);
  return cachedTambourBezelGeo;
}

export type HearthMantelArtProps = {
  readonly clockMinutes?: number;
  readonly pauseOpen?: boolean;
  readonly reduceEffects?: boolean;
  readonly blackout?: boolean;
};

export function HearthMantelArt({
  clockMinutes = 20 * 60 + 45,
  pauseOpen = false,
  reduceEffects = false,
  blackout = false,
}: HearthMantelArtProps) {
  const brickAlbedo = withCase02Repeat(fireplaceBrickAlbedoTexture(), 2.2, 3.2);
  const brickRelief = withCase02Repeat(fireplaceMortarReliefTexture(), 2.2, 3.2);
  const emberTex = hearthEmberMaskTexture();
  const oakTex = honeyOakAlbedoTexture();
  const walnutTex = quarterSawnWalnutTexture();
  const corbelGeo = getMantelCorbelGeometry();
  const bezelGeo = getTambourBezelGeometry();

  const emberMatRef = useRef<MeshBasicMaterial>(null);
  const elapsedRef = useRef(0);
  const frozen = pauseOpen || reduceEffects;
  const [hourAngle, minuteAngle] = clockHandAngles(clockMinutes);
  const obj03 = CASE02_OBJ_ANCHORS.OBJ_03;
  const mantelTopY = 1.502;

  useFrame((_, delta) => {
    if (!frozen) {
      elapsedRef.current += Math.min(delta, 0.05);
    }
    if (emberMatRef.current !== null) {
      const breath = frozen ? 0.84 : 0.72 + 0.22 * Math.sin(elapsedRef.current * 1.9);
      emberMatRef.current.opacity = blackout ? 0 : breath;
    }
  });

  return (
    <group name="art-c2-hearth-mantel">
      {/* 1. Weathered Ohio Red Masonry Brick Skins & Raised Hearth Top (`T-09` + `T-10`) */}
      <mesh
        name="art-c2-chimney-front-brick"
        position={[3.277, 2.04, -0.3]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[1.58, 1.98]} />
        <meshStandardMaterial
          map={brickAlbedo}
          roughnessMap={brickRelief}
          bumpMap={brickRelief}
          bumpScale={0.012}
          roughness={0.86}
        />
      </mesh>
      <mesh
        name="art-c2-hearth-slab-top"
        position={[2.99, 0.142, -0.3]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.56, 1.58]} />
        <meshStandardMaterial map={brickAlbedo} roughnessMap={brickRelief} roughness={0.88} />
      </mesh>

      {/* 2. Breathing Charcoal Ember Mask & Arched Brass Mesh Fire Screen (`y = 0.14..0.92`) */}
      <mesh
        name="art-c2-hearth-ember-mask"
        position={[3.38, 0.205, -0.3]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.28, 0.56]} />
        <meshBasicMaterial
          ref={emberMatRef}
          map={emberTex}
          transparent
          opacity={0.84}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh name="art-c2-fire-screen-panel" position={[3.24, 0.52, -0.3]} rotation={[0, -Math.PI / 2, 0]} raycast={noRaycast}>
        <planeGeometry args={[0.78, 0.72]} />
        <meshLambertMaterial color="#231c16" transparent opacity={0.58} />
      </mesh>
      <mesh name="art-c2-fire-screen-brass-top" position={[3.238, 0.88, -0.3]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.008, 0.008, 0.8, 10]} />
        <meshLambertMaterial color="#cfa854" />
      </mesh>

      {/* 3. High-Contrast Honey-Oak Mantel Shelf & Extruded Ogee Corbels (`>= 1.6:1` in `C2-S05`, R2.4) */}
      <mesh name="art-c2-mantel-crown-trim" position={[3.155, 1.465, -0.3]} raycast={noRaycast}>
        <boxGeometry args={[0.25, 0.082, 1.74]} />
        <meshLambertMaterial map={oakTex} color="#e2c396" />
      </mesh>
      <mesh
        geometry={corbelGeo}
        position={[3.28, 1.42, -0.94]}
        rotation={[0, Math.PI, 0]}
        raycast={noRaycast}
      >
        <meshLambertMaterial map={oakTex} color="#d4b180" />
      </mesh>
      <mesh
        geometry={corbelGeo}
        position={[3.28, 1.42, 0.42]}
        rotation={[0, Math.PI, 0]}
        raycast={noRaycast}
      >
        <meshLambertMaterial map={oakTex} color="#d4b180" />
      </mesh>

      {/* 4. Framed Margaret & Emily Autumn Portrait Silhouette (`z = -0.14`, facing `-X`) */}
      <group
        name="art-c2-mantel-portrait"
        position={[obj03.x - 0.01, mantelTopY + 0.115, obj03.z - 0.14]}
        rotation={[0, -Math.PI / 2, -0.09]}
      >
        <mesh raycast={noRaycast}>
          <boxGeometry args={[0.23, 0.22, 0.022]} />
          <meshLambertMaterial color="#b8844c" />
        </mesh>
        <mesh position={[0, 0, 0.012]} raycast={noRaycast}>
          <planeGeometry args={[0.19, 0.18]} />
          <meshLambertMaterial color="#f2ead8" />
        </mesh>
        <mesh position={[0, 0, 0.013]} raycast={noRaycast}>
          <planeGeometry args={[0.16, 0.15]} />
          <meshLambertMaterial color="#dfac6a" />
        </mesh>
      </group>

      {/* 5. Beveled Walnut-and-Brushed-Brass 34-Year Retirement Plaque (`z = +0.16`, facing `-X`) */}
      <group
        name="art-c2-mantel-plaque"
        position={[obj03.x - 0.01, mantelTopY + 0.095, obj03.z + 0.16]}
        rotation={[0, -Math.PI / 2, -0.12]}
      >
        <mesh raycast={noRaycast}>
          <boxGeometry args={[0.24, 0.18, 0.024]} />
          <meshLambertMaterial map={walnutTex} />
        </mesh>
        <mesh position={[0, 0, 0.013]} raycast={noRaycast}>
          <planeGeometry args={[0.195, 0.138]} />
          <meshLambertMaterial color="#e8c978" />
        </mesh>
      </group>

      {/* 6. Ticking Tambour Mantel Clock (`z = -0.52`, hands synchronized to `clockMinutes`) */}
      <group
        name="art-c2-mantel-tambour-clock"
        position={[obj03.x - 0.02, mantelTopY, obj03.z - 0.52]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <mesh position={[0, 0.048, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.22, 0.096, 0.075]} />
          <meshLambertMaterial map={walnutTex} />
        </mesh>
        <mesh position={[0, 0.072, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.068, 0.068, 0.076, 16]} />
          <meshLambertMaterial map={walnutTex} />
        </mesh>
        <mesh
          geometry={bezelGeo}
          position={[0, 0.072, 0.036]}
          rotation={[Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <meshLambertMaterial color="#dfc070" />
        </mesh>
        <mesh position={[0, 0.072, 0.042]} raycast={noRaycast}>
          <circleGeometry args={[0.045, 18]} />
          <meshLambertMaterial color="#f5ebd2" />
        </mesh>
        <group position={[0, 0.072, 0.044]} rotation={[0, 0, hourAngle]}>
          <mesh position={[0, 0.012, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.004, 0.024, 0.001]} />
            <meshLambertMaterial color="#21160d" />
          </mesh>
        </group>
        <group position={[0, 0.072, 0.045]} rotation={[0, 0, minuteAngle]}>
          <mesh position={[0, 0.017, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.003, 0.034, 0.001]} />
            <meshLambertMaterial color="#21160d" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
