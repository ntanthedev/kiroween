// 24-Inch All-in-One Desktop PC on North Study Desk (`OBJ_04` at `[-0.15, 1.05, -2.10]`, `C2-A06`, R7.1-R7.4, R7.6):
// - ExtrudeGeometry curved brushed-aluminum stand, slim bezel, wireless keyboard & pebble mouse
// - Glyph-free `MonitorScreenFace` (`desktop2045`, `privacyCurtain1922`, `popupAlert1912`, `calmGuide1914`)
//   scaled each frame by `case02ScreenFollowFactor` so `C2_SCARE_06` `cut` takes it dark
// - Dedicated `2.5 mm` top-bezel green webcam indicator LED (`art-c2-webcam-led`) double-blinking on `C2_SCARE_01`
import '@react-three/fiber';
import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import {
  ExtrudeGeometry,
  Mesh,
  type MeshBasicMaterial,
  type Object3D,
  Shape,
} from 'three';
import { CASE02_OBJ_ANCHORS } from '../case02Layout';
import {
  case02ScreenFollowFactor,
  monitorScreenTexture,
  studyContactShadowTexture,
  type MonitorScreenKind,
} from '../case02Textures';
import { noRaycast, webcamLedIntensity } from './case02ArtMath';

const MONITOR_BASE_EMISSIVE = 0.55;

let cachedStandGeo: ExtrudeGeometry | null = null;

/** Curved brushed-aluminum swan-neck monitor stand (`ExtrudeGeometry`). */
export function getMonitorStandGeometry(): ExtrudeGeometry {
  if (cachedStandGeo !== null) return cachedStandGeo;
  const s = new Shape();
  s.moveTo(-0.04, 0);
  s.lineTo(0.05, 0);
  s.quadraticCurveTo(0.02, 0.08, 0.015, 0.16);
  s.lineTo(-0.012, 0.16);
  s.quadraticCurveTo(-0.015, 0.08, -0.04, 0);
  s.closePath();
  const geo = new ExtrudeGeometry(s, {
    depth: 0.09,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.045);
  geo.rotateY(Math.PI / 2);
  cachedStandGeo = geo;
  return cachedStandGeo;
}

export type MonitorScreenFaceProps = {
  readonly kind: MonitorScreenKind;
  readonly width: number;
  readonly height: number;
  readonly followBlockName: string;
  readonly blackout?: boolean;
};

export function MonitorScreenFace({
  kind,
  width,
  height,
  followBlockName,
  blackout = false,
}: MonitorScreenFaceProps) {
  const { scene } = useThree();
  const blockRef = useRef<Object3D | undefined>(undefined);
  const matRef = useRef<MeshBasicMaterial>(null);
  const tex = monitorScreenTexture(kind, width / height);

  useFrame(() => {
    if (blockRef.current === undefined || blockRef.current.parent === null) {
      blockRef.current = scene.getObjectByName(followBlockName);
    }
    const target = blockRef.current;
    const targetMat = target instanceof Mesh ? target.material : undefined;
    const factor = blackout ? 0 : case02ScreenFollowFactor(targetMat, MONITOR_BASE_EMISSIVE);
    if (matRef.current !== null) {
      matRef.current.color.setScalar(factor);
    }
  });

  return (
    <mesh name="art-c2-monitor-screen-face" position={[0, 0, 0.028]} raycast={noRaycast}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial ref={matRef} map={tex} color="#000000" toneMapped={false} />
    </mesh>
  );
}

export type AllInOneMonitor3DProps = {
  readonly screenKind?: MonitorScreenKind;
  readonly followBlockName?: string;
  readonly scare01ElapsedMs?: number | null;
  readonly reduceEffects?: boolean;
  readonly blackout?: boolean;
};

export function AllInOneMonitor3D({
  screenKind = 'desktop2045',
  followBlockName = 'prop-obj04-pc-screen',
  scare01ElapsedMs = null,
  reduceEffects = false,
  blackout = false,
}: AllInOneMonitor3DProps) {
  const shadowTex = studyContactShadowTexture();
  const standGeo = getMonitorStandGeometry();
  const ledMatRef = useRef<MeshBasicMaterial>(null);
  const obj04 = CASE02_OBJ_ANCHORS.OBJ_04;
  const deskTopY = 0.7618;

  useFrame(() => {
    if (ledMatRef.current !== null) {
      const blink = blackout ? 0 : webcamLedIntensity(scare01ElapsedMs, reduceEffects);
      // Faint 0.18 standby glow when idle in 20:45; bright 1.0 green blink during C2_SCARE_01
      const level = blackout ? 0 : Math.max(0.18, blink);
      ledMatRef.current.opacity = level;
    }
  });

  return (
    <group name="art-c2-all-in-one-monitor-obj04" position={[obj04.x, deskTopY, obj04.z]}>
      <mesh position={[0, 0.0018, 0.04]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <planeGeometry args={[0.56, 0.34]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>

      {/* Brushed-Aluminum Footplate & Curved Swan-Neck Stand */}
      <mesh position={[0, 0.004, -0.02]} raycast={noRaycast}>
        <boxGeometry args={[0.21, 0.008, 0.16]} />
        <meshLambertMaterial color="#9aa3b0" />
      </mesh>
      <mesh geometry={standGeo} position={[0, 0.008, -0.03]} raycast={noRaycast}>
        <meshLambertMaterial color="#aab3c0" />
      </mesh>

      {/* Ultra-Slim 24" Charcoal Bezel Frame (`center y = 0.29` -> world `y = 1.05 m`) */}
      <group position={[0, 0.29, 0]}>
        <mesh position={[0, 0.162, 0.018]} raycast={noRaycast}>
          <boxGeometry args={[0.556, 0.014, 0.018]} />
          <meshLambertMaterial color="#181c24" />
        </mesh>
        <mesh position={[0, -0.16, 0.018]} raycast={noRaycast}>
          <boxGeometry args={[0.556, 0.022, 0.018]} />
          <meshLambertMaterial color="#232833" />
        </mesh>
        <mesh position={[-0.271, 0, 0.018]} raycast={noRaycast}>
          <boxGeometry args={[0.014, 0.33, 0.018]} />
          <meshLambertMaterial color="#181c24" />
        </mesh>
        <mesh position={[0.271, 0, 0.018]} raycast={noRaycast}>
          <boxGeometry args={[0.014, 0.33, 0.018]} />
          <meshLambertMaterial color="#181c24" />
        </mesh>

        {/* Glyph-Free Monitor Screen Graphic (`0.51 x 0.29 m`, 2 mm in front of block) */}
        <MonitorScreenFace
          kind={screenKind}
          width={0.51}
          height={0.29}
          followBlockName={followBlockName}
          blackout={blackout}
        />

        {/* Dedicated 2.5 mm Green Webcam Indicator LED (`C2_SCARE_01`, R7.1, R7.3) */}
        <mesh name="art-c2-webcam-led" position={[0, 0.162, 0.0285]} raycast={noRaycast}>
          <circleGeometry args={[0.0025, 10]} />
          <meshBasicMaterial
            ref={ledMatRef}
            color="#2ef27a"
            transparent
            opacity={0.18}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Low-Profile Wireless Keyboard & Ergonomic Pebble Mouse */}
      <mesh position={[-0.02, 0.006, 0.18]} rotation={[0.04, 0, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.31, 0.009, 0.112]} />
        <meshLambertMaterial color="#cfd5de" />
      </mesh>
      <mesh position={[0.21, 0.009, 0.185]} rotation={[0, -0.12, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.056, 0.016, 0.096]} />
        <meshLambertMaterial color="#c8cfd8" />
      </mesh>
    </group>
  );
}
