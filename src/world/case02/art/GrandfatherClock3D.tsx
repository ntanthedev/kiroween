// 1920s Carved Quarter-Sawn Walnut Grandfather Clock in SW Foyer (`[-3.48, 0, 1.90]`, `2.28 m`, `C2-A03`, R5.2):
// - ExtrudeGeometry swan-neck pediment crown & LatheGeometry central brass finial
// - Glyph-free 12-tick brass lunar dial with hands rewinding from 20:45 -> 19:12 (`clockHandAngles`)
// - Dual LatheGeometry brass weights & articulated brass bob pendulum behind beveled glass (`renderOrder={2}`)
// - Pendulum freezes on `pauseOpen || reduceEffects` and spins rapidly backward on `C2_SCARE_06`
import '@react-three/fiber';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { ExtrudeGeometry, Group, LatheGeometry, Shape, Vector2 } from 'three';
import { quarterSawnWalnutTexture } from '../case02Textures';
import { clockHandAngles, noRaycast, pendulumTheta } from './case02ArtMath';

export const GRANDFATHER_CLOCK_AT = [-3.48, 0, 1.9] as const;

let cachedPedimentGeo: ExtrudeGeometry | null = null;
let cachedFinialGeo: LatheGeometry | null = null;
let cachedWeightGeo: LatheGeometry | null = null;

/** Extruded twin swan-neck pediment crown profile (`width = 0.56 m`, `depth = 0.045 m`). */
export function getClockPedimentGeometry(): ExtrudeGeometry {
  if (cachedPedimentGeo !== null) return cachedPedimentGeo;
  const s = new Shape();
  s.moveTo(-0.28, 0);
  s.quadraticCurveTo(-0.22, 0.11, -0.06, 0.095);
  s.lineTo(-0.04, 0.035);
  s.lineTo(0.04, 0.035);
  s.lineTo(0.06, 0.095);
  s.quadraticCurveTo(0.22, 0.11, 0.28, 0);
  s.closePath();
  cachedPedimentGeo = new ExtrudeGeometry(s, {
    depth: 0.045,
    bevelEnabled: false,
    curveSegments: 10,
  });
  return cachedPedimentGeo;
}

/** Spun-brass central urn finial (`LatheGeometry`, 14 segments). */
export function getClockFinialGeometry(): LatheGeometry {
  if (cachedFinialGeo !== null) return cachedFinialGeo;
  const pts = [
    new Vector2(0, 0),
    new Vector2(0.022, 0),
    new Vector2(0.014, 0.024),
    new Vector2(0.028, 0.052),
    new Vector2(0.012, 0.082),
    new Vector2(0.003, 0.108),
    new Vector2(0, 0.112),
  ];
  cachedFinialGeo = new LatheGeometry(pts, 14);
  return cachedFinialGeo;
}

/** Turned cylindrical brass clock weight with chamfered caps (`LatheGeometry`, 14 segments). */
export function getClockWeightGeometry(): LatheGeometry {
  if (cachedWeightGeo !== null) return cachedWeightGeo;
  const pts = [
    new Vector2(0, 0),
    new Vector2(0.024, 0.008),
    new Vector2(0.028, 0.02),
    new Vector2(0.028, 0.22),
    new Vector2(0.022, 0.235),
    new Vector2(0.006, 0.245),
    new Vector2(0, 0.248),
  ];
  cachedWeightGeo = new LatheGeometry(pts, 14);
  return cachedWeightGeo;
}

export type GrandfatherClock3DProps = {
  readonly clockMinutes?: number;
  readonly pauseOpen?: boolean;
  readonly reduceEffects?: boolean;
  readonly rewindSpinActive?: boolean;
};

const CARDINAL_TICKS = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5] as const;

export function GrandfatherClock3D({
  clockMinutes = 20 * 60 + 45,
  pauseOpen = false,
  reduceEffects = false,
  rewindSpinActive = false,
}: GrandfatherClock3DProps) {
  const walnutTex = quarterSawnWalnutTexture();
  const pedimentGeo = getClockPedimentGeometry();
  const finialGeo = getClockFinialGeometry();
  const weightGeo = getClockWeightGeometry();
  const [hourAngle, minuteAngle] = clockHandAngles(clockMinutes);

  const pendulumRef = useRef<Group>(null);
  const elapsedRef = useRef(0);
  const heldThetaRef = useRef(0);

  useFrame((_, delta) => {
    if (!pauseOpen && !reduceEffects) {
      elapsedRef.current += Math.min(delta, 0.05);
    }
    const theta = pendulumTheta(
      {
        elapsedSec: elapsedRef.current,
        pauseOpen,
        reduceEffects,
        rewindSpinActive,
      },
      heldThetaRef.current,
    );
    heldThetaRef.current = theta;
    if (pendulumRef.current !== null) {
      // Clock faces +X, so the pendulum swings in the YZ plane (rotation around X)
      pendulumRef.current.rotation.x = theta;
    }
  });

  return (
    <group name="art-c2-grandfather-clock" position={[GRANDFATHER_CLOCK_AT[0], GRANDFATHER_CLOCK_AT[1], GRANDFATHER_CLOCK_AT[2]]}>
      {/* Molded Walnut Plinth Base (`y in [0, 0.56]`, front at `+0.32` = world `x = -3.16`) */}
      <mesh position={[0, 0.28, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.62, 0.56, 0.68]} />
        <meshLambertMaterial map={walnutTex} />
      </mesh>
      <mesh position={[0.315, 0.28, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.018, 0.42, 0.52]} />
        <meshLambertMaterial color="#4a2e1c" />
      </mesh>

      {/* Recessed Pendulum Waist Cavity & Walnut Corner Pilasters (`y in [0.56, 1.72]`) */}
      <mesh position={[-0.08, 1.14, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.42, 1.16, 0.54]} />
        <meshLambertMaterial map={walnutTex} />
      </mesh>
      <mesh position={[0.14, 1.14, -0.23]} raycast={noRaycast}>
        <boxGeometry args={[0.16, 1.16, 0.08]} />
        <meshLambertMaterial map={walnutTex} />
      </mesh>
      <mesh position={[0.14, 1.14, 0.23]} raycast={noRaycast}>
        <boxGeometry args={[0.16, 1.16, 0.08]} />
        <meshLambertMaterial map={walnutTex} />
      </mesh>
      {/* Dark interior shadow backplate behind pendulum & weights */}
      <mesh position={[0.135, 1.14, 0]} rotation={[0, Math.PI / 2, 0]} raycast={noRaycast}>
        <planeGeometry args={[0.38, 1.08]} />
        <meshLambertMaterial color="#18100b" />
      </mesh>

      {/* Dual LatheGeometry Brass Weights & Suspension Cables */}
      <mesh geometry={weightGeo} position={[0.19, 1.18, -0.085]} raycast={noRaycast}>
        <meshLambertMaterial color="#cfa855" />
      </mesh>
      <mesh geometry={weightGeo} position={[0.19, 1.04, 0.085]} raycast={noRaycast}>
        <meshLambertMaterial color="#c49c48" />
      </mesh>
      <mesh position={[0.19, 1.52, -0.085]} raycast={noRaycast}>
        <cylinderGeometry args={[0.0025, 0.0025, 0.32, 6]} />
        <meshLambertMaterial color="#8c7239" />
      </mesh>
      <mesh position={[0.19, 1.45, 0.085]} raycast={noRaycast}>
        <cylinderGeometry args={[0.0025, 0.0025, 0.46, 6]} />
        <meshLambertMaterial color="#8c7239" />
      </mesh>

      {/* Articulated Brass Bob Pendulum (`pivot y = 1.66 m`) */}
      <group ref={pendulumRef} name="art-c2-clock-pendulum" position={[0.21, 1.66, 0]}>
        <mesh position={[0, -0.36, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.005, 0.005, 0.72, 8]} />
          <meshLambertMaterial color="#d8b463" />
        </mesh>
        <mesh position={[0.006, -0.72, 0]} rotation={[0, 0, Math.PI / 2]} raycast={noRaycast}>
          <cylinderGeometry args={[0.086, 0.086, 0.022, 20]} />
          <meshLambertMaterial color="#e5c26e" />
        </mesh>
      </group>

      {/* Transparent Beveled Glass Waist Door (`renderOrder={2}`, `depthWrite={false}`) */}
      <mesh
        name="art-c2-clock-glass-door"
        position={[0.255, 1.14, 0]}
        rotation={[0, Math.PI / 2, 0]}
        renderOrder={2}
        raycast={noRaycast}
      >
        <planeGeometry args={[0.36, 1.04]} />
        <meshLambertMaterial color="#b9d0e4" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {/* Upper Dial Hood, Chamfered Swan-Neck Pediment Crown & Brass Finial (`y in [1.72, 2.28]`) */}
      <mesh position={[0, 1.94, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.62, 0.44, 0.64]} />
        <meshLambertMaterial map={walnutTex} />
      </mesh>
      <mesh
        geometry={pedimentGeo}
        position={[0.28, 2.16, 0]}
        rotation={[0, Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <meshLambertMaterial map={walnutTex} />
      </mesh>
      <mesh geometry={finialGeo} position={[0.29, 2.17, 0]} raycast={noRaycast}>
        <meshLambertMaterial color="#dfc070" />
      </mesh>

      {/* Glyph-Free Brass Lunar-Dial Face (`y = 1.96 m`, 12 radial tick marks + hour/minute hands, R4.5) */}
      <group name="art-c2-clock-dial" position={[0.322, 1.96, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh raycast={noRaycast}>
          <circleGeometry args={[0.155, 24]} />
          <meshLambertMaterial color="#ecdba8" />
        </mesh>
        <mesh position={[0, 0.085, 0.001]} raycast={noRaycast}>
          <circleGeometry args={[0.056, 16, 0, Math.PI]} />
          <meshLambertMaterial color="#24354f" />
        </mesh>
        <mesh position={[0.018, 0.11, 0.002]} raycast={noRaycast}>
          <circleGeometry args={[0.018, 12]} />
          <meshLambertMaterial color="#e6c46a" />
        </mesh>
        {CARDINAL_TICKS.map((ang, idx) => (
          <mesh
            key={idx}
            position={[Math.sin(ang) * 0.128, Math.cos(ang) * 0.128, 0.002]}
            rotation={[0, 0, -ang]}
            raycast={noRaycast}
          >
            <boxGeometry args={[0.008, 0.024, 0.002]} />
            <meshLambertMaterial color="#2c1d11" />
          </mesh>
        ))}
        {/* Hour & Minute Hands */}
        <group rotation={[0, 0, hourAngle]}>
          <mesh position={[0, 0.04, 0.004]} raycast={noRaycast}>
            <boxGeometry args={[0.008, 0.08, 0.002]} />
            <meshLambertMaterial color="#1d140d" />
          </mesh>
        </group>
        <group rotation={[0, 0, minuteAngle]}>
          <mesh position={[0, 0.056, 0.005]} raycast={noRaycast}>
            <boxGeometry args={[0.005, 0.112, 0.002]} />
            <meshLambertMaterial color="#1d140d" />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.006]} raycast={noRaycast}>
          <circleGeometry args={[0.009, 10]} />
          <meshLambertMaterial color="#b8903c" />
        </mesh>
      </group>
    </group>
  );
}
