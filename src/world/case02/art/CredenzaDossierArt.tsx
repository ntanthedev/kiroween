// NW Mahogany Credenza Dossiers & Sealed County Bank Wire Envelopes (`OBJ_02` at `[-3.05, 0.85, -3.60]`, `C2-A07`, R5.6):
// - Satin red-mahogany cabinet door panels & brass pulls
// - ExtrudeGeometry gusseted Kraft accordion legal folders & sealed ivory wire envelopes
// - Spun-brass desk blotter lamp
import '@react-three/fiber';
import { ExtrudeGeometry, Shape } from 'three';
import { CASE02_OBJ_ANCHORS, NW_CREDENZA_BOX } from '../case02Layout';
import { redMahoganySatinTexture, studyContactShadowTexture } from '../case02Textures';
import { noRaycast } from './case02ArtMath';

let cachedAccordionGeo: ExtrudeGeometry | null = null;

/** Gusseted Kraft accordion legal dossier folder (`ExtrudeGeometry`). */
export function getAccordionFolderGeometry(): ExtrudeGeometry {
  if (cachedAccordionGeo !== null) return cachedAccordionGeo;
  const s = new Shape();
  s.moveTo(-0.17, 0);
  s.lineTo(0.17, 0);
  s.lineTo(0.16, 0.038);
  s.lineTo(-0.16, 0.032);
  s.closePath();
  cachedAccordionGeo = new ExtrudeGeometry(s, {
    depth: 0.25,
    bevelEnabled: false,
    curveSegments: 4,
  });
  return cachedAccordionGeo;
}

export function CredenzaDossierArt({ blackout = false }: { readonly blackout?: boolean }) {
  const mahoganyTex = redMahoganySatinTexture();
  const shadowTex = studyContactShadowTexture();
  const folderGeo = getAccordionFolderGeometry();
  const obj02 = CASE02_OBJ_ANCHORS.OBJ_02;
  const topY = 0.8515;
  const frontZ = NW_CREDENZA_BOX.maxZ + 0.002;
  const midX = (NW_CREDENZA_BOX.minX + NW_CREDENZA_BOX.maxX) * 0.5;

  return (
    <group name="art-c2-credenza-dossier-obj02">
      {/* Credenza Satin Red-Mahogany Front Doors & Brass Pulls */}
      <mesh position={[midX - 0.28, 0.44, frontZ]} raycast={noRaycast}>
        <planeGeometry args={[0.52, 0.72]} />
        <meshLambertMaterial map={mahoganyTex} />
      </mesh>
      <mesh position={[midX + 0.28, 0.44, frontZ]} raycast={noRaycast}>
        <planeGeometry args={[0.52, 0.72]} />
        <meshLambertMaterial map={mahoganyTex} />
      </mesh>
      {([-0.05, 0.05] as const).map((dx, idx) => (
        <mesh key={idx} position={[midX + dx, 0.48, frontZ + 0.01]} raycast={noRaycast}>
          <sphereGeometry args={[0.014, 10, 8]} />
          <meshLambertMaterial color="#d4ae58" />
        </mesh>
      ))}

      {/* Dossier Cluster on Credenza Top (`OBJ_02` at `[-3.05, 0.85, -3.60]`) */}
      <group position={[obj02.x, topY, obj02.z]} rotation={[0, 0.12, 0]}>
        <mesh position={[0, 0.0018, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.46, 0.36]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
        </mesh>
        <mesh geometry={folderGeo} position={[0, 0.002, -0.125]} raycast={noRaycast}>
          <meshLambertMaterial color="#b58d5c" />
        </mesh>
        <mesh
          geometry={folderGeo}
          position={[-0.08, 0.04, -0.11]}
          rotation={[0, -0.16, 0]}
          scale={[0.88, 0.75, 0.88]}
          raycast={noRaycast}
        >
          <meshLambertMaterial color="#a47c4c" />
        </mesh>
        {/* Two Sealed Ivory County Bank Wire Envelopes ($24,000 + $24,500 = $48,500, zero 3D glyphs) */}
        <mesh position={[0.09, 0.042, 0.02]} rotation={[0, -0.18, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.22, 0.006, 0.11]} />
          <meshLambertMaterial color="#f2ead8" />
        </mesh>
        <mesh position={[0.11, 0.048, 0.045]} rotation={[0, -0.06, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.22, 0.006, 0.11]} />
          <meshLambertMaterial color="#f6efe0" />
        </mesh>
        <mesh position={[0.11, 0.052, 0.01]} rotation={[-Math.PI / 2, 0, -0.06]} raycast={noRaycast}>
          <planeGeometry args={[0.18, 0.016]} />
          <meshLambertMaterial color="#a83236" />
        </mesh>
      </group>

      {/* Spun-Brass Credenza Blotter Lamp */}
      <group position={[-3.48, topY, -3.72]}>
        <mesh position={[0, 0.012, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.068, 0.078, 0.024, 14]} />
          <meshLambertMaterial color="#c49e4c" />
        </mesh>
        <mesh position={[0, 0.14, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.01, 0.012, 0.25, 8]} />
          <meshLambertMaterial color="#cfa854" />
        </mesh>
        <mesh position={[0, 0.26, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.07, 0.12, 0.095, 16]} />
          <meshLambertMaterial
            color="#e8dcc0"
            emissive="#ffd48c"
            emissiveIntensity={blackout ? 0 : 0.24}
          />
        </mesh>
      </group>
    </group>
  );
}
