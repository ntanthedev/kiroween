// Curved Emerald Cased-Glass Banker's Lamp on North Study Desk (`[-0.62, 0.76, -1.96]`, `C2-A04`, R5.3):
// - LatheGeometry stepped spun-brass base & TubeGeometry curved gooseneck arm
// - ExtrudeGeometry 135° emerald cased-glass shade + warm white inner reflector liner
// - Beaded brass pull-chain with acorn finial; dips via `bankersLampDipFactor` on `C2_SCARE_02`
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import {
  CatmullRomCurve3,
  ExtrudeGeometry,
  LatheGeometry,
  type MeshLambertMaterial,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { studyContactShadowTexture } from '../case02Textures';
import { bankersLampDipFactor, noRaycast } from './case02ArtMath';

export const BANKERS_LAMP_AT = [-0.62, 0.76, -1.96] as const;

let cachedBaseGeo: LatheGeometry | null = null;
let cachedArmGeo: TubeGeometry | null = null;
let cachedShadeGeo: ExtrudeGeometry | null = null;

/** Stepped spun-brass banker's lamp base (`LatheGeometry`, 16 segments). */
export function getBankersBaseGeometry(): LatheGeometry {
  if (cachedBaseGeo !== null) return cachedBaseGeo;
  const pts = [
    new Vector2(0, 0),
    new Vector2(0.086, 0),
    new Vector2(0.082, 0.014),
    new Vector2(0.06, 0.025),
    new Vector2(0.054, 0.036),
    new Vector2(0.018, 0.046),
    new Vector2(0.012, 0.058),
  ];
  cachedBaseGeo = new LatheGeometry(pts, 16);
  return cachedBaseGeo;
}

/** Curved tubular brass stem arching forward toward `OBJ_01` (`TubeGeometry`). */
export function getBankersArmGeometry(): TubeGeometry {
  if (cachedArmGeo !== null) return cachedArmGeo;
  const curve = new CatmullRomCurve3([
    new Vector3(0, 0.055, 0),
    new Vector3(0, 0.22, -0.02),
    new Vector3(-0.015, 0.36, -0.01),
    new Vector3(-0.03, 0.405, 0.035),
  ]);
  cachedArmGeo = new TubeGeometry(curve, 14, 0.0085, 8, false);
  return cachedArmGeo;
}

/** Curved 135° emerald cased-glass shade shell (`ExtrudeGeometry`, `width = 0.22 m`). */
export function getBankersShadeGeometry(): ExtrudeGeometry {
  if (cachedShadeGeo !== null) return cachedShadeGeo;
  const s = new Shape();
  const outerR = 0.062;
  const innerR = 0.055;
  const segs = 12;
  const startA = -Math.PI * 0.12;
  const endA = Math.PI * 0.88;
  for (let i = 0; i <= segs; i += 1) {
    const a = startA + ((endA - startA) * i) / segs;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i -= 1) {
    const a = startA + ((endA - startA) * i) / segs;
    s.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
  }
  s.closePath();
  const geo = new ExtrudeGeometry(s, {
    depth: 0.22,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.11);
  geo.rotateY(Math.PI / 2);
  cachedShadeGeo = geo;
  return cachedShadeGeo;
}

export type BankersLamp3DProps = {
  readonly scare02ElapsedMs?: number | null;
  readonly reduceEffects?: boolean;
  readonly blackout?: boolean;
};

export function BankersLamp3D({
  scare02ElapsedMs = null,
  reduceEffects = false,
  blackout = false,
}: BankersLamp3DProps) {
  const shadowTex = studyContactShadowTexture();
  const baseGeo = getBankersBaseGeometry();
  const armGeo = getBankersArmGeometry();
  const shadeGeo = getBankersShadeGeometry();

  const shadeMatRef = useRef<MeshLambertMaterial>(null);
  const linerMatRef = useRef<MeshLambertMaterial>(null);

  useFrame(() => {
    const dip = blackout ? 0 : bankersLampDipFactor(scare02ElapsedMs, reduceEffects);
    if (shadeMatRef.current !== null) shadeMatRef.current.emissiveIntensity = 0.42 * dip;
    if (linerMatRef.current !== null) linerMatRef.current.emissiveIntensity = 0.78 * dip;
  });

  return (
    <group
      name="art-c2-bankers-lamp"
      position={[BANKERS_LAMP_AT[0], BANKERS_LAMP_AT[1], BANKERS_LAMP_AT[2]]}
      rotation={[0, -0.22, 0]}
    >
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <planeGeometry args={[0.24, 0.24]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>
      <mesh geometry={baseGeo} raycast={noRaycast}>
        <meshLambertMaterial color="#c9a24e" />
      </mesh>
      <mesh geometry={armGeo} raycast={noRaycast}>
        <meshLambertMaterial color="#d4ae58" />
      </mesh>

      {/* Curved Emerald Cased-Glass Shade & Warm White Inner Liner */}
      <group position={[-0.03, 0.395, 0.042]}>
        <mesh geometry={shadeGeo} raycast={noRaycast}>
          <meshLambertMaterial
            ref={shadeMatRef}
            color="#1c5c42"
            emissive="#2a8a5e"
            emissiveIntensity={0.42}
          />
        </mesh>
        <mesh position={[0, -0.006, 0.008]} rotation={[Math.PI / 2 + 0.2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[0.2, 0.088]} />
          <meshLambertMaterial
            ref={linerMatRef}
            color="#fbf3df"
            emissive="#ffe2a4"
            emissiveIntensity={0.78}
          />
        </mesh>
        {/* Brass End Caps */}
        {([-0.112, 0.112] as const).map((ex, idx) => (
          <mesh key={idx} position={[ex, 0.015, 0]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}>
            <circleGeometry args={[0.058, 12, 0, Math.PI]} />
            <meshLambertMaterial color="#b89140" />
          </mesh>
        ))}
        {/* Beaded Brass Pull-Chain & Acorn Finial */}
        <mesh position={[0.068, -0.068, 0.018]} raycast={noRaycast}>
          <cylinderGeometry args={[0.0018, 0.0018, 0.11, 6]} />
          <meshLambertMaterial color="#dfc072" />
        </mesh>
        <mesh position={[0.068, -0.128, 0.018]} raycast={noRaycast}>
          <sphereGeometry args={[0.0055, 8, 8]} />
          <meshLambertMaterial color="#e6c87a" />
        </mesh>
      </group>
    </group>
  );
}
