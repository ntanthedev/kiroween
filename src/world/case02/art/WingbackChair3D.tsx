// Draped High-Back Button-Tufted Forest-Green Wingback Armchair (`[2.68, 0.00, 2.42]`, `C2-A09`, R5.4):
// Centered inside `SE_WINGBACK_CHAIR_BOX` (`x in [2.20, 3.15], z in [1.95, 2.90]`) with
// ExtrudeGeometry swept wing cheeks, 6-button tufted backrest, LatheGeometry mahogany legs,
// and warm knitted throw drape. Zero Case #01 imports; 100% raycast={noRaycast}.
import '@react-three/fiber';
import { ExtrudeGeometry, LatheGeometry, Shape, Vector2 } from 'three';
import { redMahoganySatinTexture } from '../case02Textures';
import { noRaycast } from './case02ArtMath';

export const WINGBACK_CHAIR_AT = [2.68, 0, 2.42] as const;

let cachedWingCheekGeo: ExtrudeGeometry | null = null;
let cachedTurnedLegGeo: LatheGeometry | null = null;

/** Swept ergonomic wingback ear cheek profile (`ExtrudeGeometry`). */
export function getWingbackCheekGeometry(): ExtrudeGeometry {
  if (cachedWingCheekGeo !== null) return cachedWingCheekGeo;
  const s = new Shape();
  s.moveTo(0, 0);
  s.lineTo(0.24, 0.04);
  s.quadraticCurveTo(0.32, 0.28, 0.18, 0.52);
  s.quadraticCurveTo(0.06, 0.56, 0, 0.54);
  s.closePath();
  cachedWingCheekGeo = new ExtrudeGeometry(s, {
    depth: 0.068,
    bevelEnabled: false,
    curveSegments: 10,
  });
  return cachedWingCheekGeo;
}

/** Turned mahogany cabriole/baluster chair leg (`LatheGeometry`, 14 segments, `0.24 m` tall). */
export function getTurnedChairLegGeometry(): LatheGeometry {
  if (cachedTurnedLegGeo !== null) return cachedTurnedLegGeo;
  const pts = [
    new Vector2(0, 0),
    new Vector2(0.022, 0),
    new Vector2(0.018, 0.04),
    new Vector2(0.032, 0.11),
    new Vector2(0.024, 0.18),
    new Vector2(0.034, 0.24),
    new Vector2(0, 0.24),
  ];
  cachedTurnedLegGeo = new LatheGeometry(pts, 14);
  return cachedTurnedLegGeo;
}

const TUFT_BUTTONS: readonly (readonly [number, number])[] = [
  [-0.13, 0.74],
  [0, 0.74],
  [0.13, 0.74],
  [-0.08, 0.92],
  [0.08, 0.92],
  [0, 1.04],
];

export function WingbackChair3D() {
  const mahoganyTex = redMahoganySatinTexture();
  const cheekGeo = getWingbackCheekGeometry();
  const legGeo = getTurnedChairLegGeometry();

  // Oriented slightly NW (-2.35 rad around Y) facing the Hearth & Study
  return (
    <group
      name="art-c2-wingback-chair"
      position={[WINGBACK_CHAIR_AT[0], WINGBACK_CHAIR_AT[1], WINGBACK_CHAIR_AT[2]]}
      rotation={[0, -2.35, 0]}
    >
      {/* 4 LatheGeometry Turned Mahogany Legs */}
      {(
        [
          [-0.29, -0.28],
          [0.29, -0.28],
          [-0.29, 0.28],
          [0.29, 0.28],
        ] as const
      ).map(([lx, lz], idx) => (
        <mesh key={idx} geometry={legGeo} position={[lx, 0, lz]} raycast={noRaycast}>
          <meshLambertMaterial map={mahoganyTex} />
        </mesh>
      ))}

      {/* Upholstered Seat Frame & Plush Forest-Green Seat Cushion */}
      <mesh position={[0, 0.31, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.72, 0.16, 0.68]} />
        <meshLambertMaterial color="#213d31" />
      </mesh>
      <mesh position={[0, 0.44, 0.02]} raycast={noRaycast}>
        <boxGeometry args={[0.6, 0.12, 0.58]} />
        <meshLambertMaterial color="#2b5040" />
      </mesh>

      {/* Rolled Scroll Arms */}
      {([-0.33, 0.33] as const).map((ax, idx) => (
        <group key={idx} position={[ax, 0.52, 0.02]}>
          <mesh raycast={noRaycast}>
            <boxGeometry args={[0.11, 0.22, 0.62]} />
            <meshLambertMaterial color="#254638" />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.11, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.062, 0.062, 0.63, 12]} />
            <meshLambertMaterial color="#2d5444" />
          </mesh>
        </group>
      ))}

      {/* High Arched Tufted Backrest + 6 Recessed Upholstery Buttons */}
      <mesh position={[0, 0.82, -0.26]} raycast={noRaycast}>
        <boxGeometry args={[0.68, 0.68, 0.14]} />
        <meshLambertMaterial color="#244437" />
      </mesh>
      <mesh position={[0, 1.16, -0.26]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.34, 0.34, 0.13, 16, 1, false, -Math.PI / 2, Math.PI]} />
        <meshLambertMaterial color="#284c3d" />
      </mesh>
      {TUFT_BUTTONS.map(([bx, by], idx) => (
        <mesh key={idx} position={[bx, by, -0.185]} raycast={noRaycast}>
          <sphereGeometry args={[0.014, 8, 8]} />
          <meshLambertMaterial color="#162b22" />
        </mesh>
      ))}

      {/* Extruded Curved Wingback Ear Cheeks */}
      <mesh
        geometry={cheekGeo}
        position={[-0.36, 0.58, -0.24]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <meshLambertMaterial color="#294e3f" />
      </mesh>
      <mesh
        geometry={cheekGeo}
        position={[0.292, 0.58, -0.24]}
        rotation={[0, -Math.PI / 2, 0]}
        raycast={noRaycast}
      >
        <meshLambertMaterial color="#294e3f" />
      </mesh>

      {/* Warm Oatmeal Knitted Throw Blanket Draped Over Left Arm (`R2.5`) */}
      <mesh position={[-0.34, 0.56, 0.08]} rotation={[0.08, 0, 0.18]} raycast={noRaycast}>
        <boxGeometry args={[0.16, 0.28, 0.34]} />
        <meshLambertMaterial color="#dfd4bc" />
      </mesh>
    </group>
  );
}
