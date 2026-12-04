// Margaret's Open Twin-Leaf Spiral Teacher's Planner (`OBJ_01` at `[-1.10, 0.76, -2.05]`, `C2-A05`, R5.5, R8.2):
// - Continuous 18-turn helical wire-O binding (`HelixCurve` + `TubeGeometry`)
// - Glyph-free ruled cream pages + "Daniel — Westbridge Support" lower entry band
// - Folded tortoiseshell reading bifocals with translucent lenses (`renderOrder={2}`)
// - Spun-brass fountain pen (uncapped at 20:45, capped neatly at 19:12)
// - $48,500 County Bank wire receipt slip (visible at 20:45, absent at 19:12)
import '@react-three/fiber';
import { Curve, TubeGeometry, Vector3 } from 'three';
import { CASE02_OBJ_ANCHORS } from '../case02Layout';
import { studyContactCoreTexture, studyContactShadowTexture } from '../case02Textures';
import { noRaycast } from './case02ArtMath';

class WireHelixCurve extends Curve<Vector3> {
  private readonly turns: number;
  private readonly lengthZ: number;
  private readonly radius: number;

  constructor(turns = 18, lengthZ = 0.22, radius = 0.0085) {
    super();
    this.turns = turns;
    this.lengthZ = lengthZ;
    this.radius = radius;
  }

  override getPoint(t: number, optionalTarget = new Vector3()): Vector3 {
    const angle = t * this.turns * Math.PI * 2;
    const x = Math.cos(angle) * this.radius;
    const y = Math.sin(angle) * this.radius + this.radius;
    const z = (t - 0.5) * this.lengthZ;
    return optionalTarget.set(x, y, z);
  }
}

let cachedHelixGeo: TubeGeometry | null = null;

/** Continuous 18-loop metallic wire-O planner coil (`TubeGeometry`, `960` tris). */
export function getPlannerWireCoilGeometry(): TubeGeometry {
  if (cachedHelixGeo !== null) return cachedHelixGeo;
  const curve = new WireHelixCurve(18, 0.22, 0.0085);
  cachedHelixGeo = new TubeGeometry(curve, 96, 0.0011, 5, false);
  return cachedHelixGeo;
}

export type SpiralPlanner3DProps = {
  /** `true` in 20:45 Aftermath (ACT1/ACT2); `false` from C2_SCARE_06 `cut` onward (ACT3 19:12). */
  readonly receiptsVisible?: boolean;
};

export function SpiralPlanner3D({ receiptsVisible = true }: SpiralPlanner3DProps) {
  const shadowTex = studyContactShadowTexture();
  const coreTex = studyContactCoreTexture();
  const coilGeo = getPlannerWireCoilGeometry();
  const obj01 = CASE02_OBJ_ANCHORS.OBJ_01;
  const deskTopY = 0.7618;

  return (
    <group
      name="art-c2-spiral-planner-obj01"
      position={[obj01.x, deskTopY, obj01.z]}
      rotation={[0, 0.085, 0]}
    >
      {/* Grounded Desk Contact Shadow + Crisp Core */}
      <mesh position={[0, 0.0016, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <planeGeometry args={[0.42, 0.34]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.0022, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <planeGeometry args={[0.34, 0.26]} />
        <meshBasicMaterial map={coreTex} transparent opacity={0.74} depthWrite={false} />
      </mesh>

      {/* Navy Cloth Hardcover Boards & Twin Open Cream Paper Leaves */}
      <mesh position={[-0.088, 0.003, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.168, 0.004, 0.246]} />
        <meshLambertMaterial color="#244256" />
      </mesh>
      <mesh position={[0.088, 0.003, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.168, 0.004, 0.246]} />
        <meshLambertMaterial color="#244256" />
      </mesh>
      <mesh position={[-0.086, 0.009, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.158, 0.009, 0.236]} />
        <meshLambertMaterial color="#f5eedb" />
      </mesh>
      <mesh position={[0.086, 0.009, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.158, 0.009, 0.236]} />
        <meshLambertMaterial color="#f7f0de" />
      </mesh>

      {/* Glyph-Free Ruled Ink Tone Bands on Open Leaves (Zero Letters/Digits, R4.5) */}
      {([-0.08, -0.04, 0.0, 0.04] as const).map((rz, idx) => (
        <mesh
          key={idx}
          position={[-0.086, 0.0142, rz]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[0.12, 0.004]} />
          <meshLambertMaterial color="#b8ae99" />
        </mesh>
      ))}
      {/* Highlighted fountain-pen entry band on right page ("Daniel — Westbridge Support" position) */}
      <mesh position={[0.086, 0.0144, 0.068]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <planeGeometry args={[0.118, 0.009]} />
        <meshLambertMaterial color="#2c466e" />
      </mesh>

      {/* Continuous 18-Turn Helical Wire-O Spiral Coil */}
      <mesh geometry={coilGeo} position={[0, 0.007, 0]} raycast={noRaycast}>
        <meshLambertMaterial color="#b8bec8" />
      </mesh>

      {/* Folded Tortoiseshell Reading Bifocals Above Top Margin (`renderOrder={2}` lenses) */}
      <group name="art-c2-bifocals" position={[-0.035, 0.012, -0.155]} rotation={[0, 0.18, 0]}>
        <mesh position={[-0.032, 0, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <torusGeometry args={[0.022, 0.0032, 8, 16]} />
          <meshLambertMaterial color="#5c361e" />
        </mesh>
        <mesh position={[0.032, 0, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <torusGeometry args={[0.022, 0.0032, 8, 16]} />
          <meshLambertMaterial color="#5c361e" />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} raycast={noRaycast}>
          <cylinderGeometry args={[0.0024, 0.0024, 0.022, 6]} />
          <meshLambertMaterial color="#c9a24e" />
        </mesh>
        {([-0.032, 0.032] as const).map((lx, idx) => (
          <mesh
            key={idx}
            position={[lx, 0.001, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={2}
            raycast={noRaycast}
          >
            <circleGeometry args={[0.019, 14]} />
            <meshLambertMaterial color="#d6e8f5" transparent opacity={0.32} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* Spun-Brass Fountain Pen: Uncapped across page at 20:45 vs Capped neatly at 19:12 (`R5.5`, `R8.2`) */}
      {receiptsVisible ? (
        <group
          name="art-c2-fountain-pen-uncapped"
          position={[0.115, 0.0185, 0.035]}
          rotation={[Math.PI / 2, 0, -0.52]}
        >
          <mesh raycast={noRaycast}>
            <cylinderGeometry args={[0.0048, 0.0042, 0.128, 10]} />
            <meshLambertMaterial color="#2a1d17" />
          </mesh>
          <mesh position={[0, 0.072, 0]} raycast={noRaycast}>
            <coneGeometry args={[0.004, 0.018, 8]} />
            <meshLambertMaterial color="#dfc06e" />
          </mesh>
        </group>
      ) : (
        <group
          name="art-c2-fountain-pen-capped"
          position={[-0.195, 0.006, 0.01]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <mesh raycast={noRaycast}>
            <cylinderGeometry args={[0.005, 0.0044, 0.136, 10]} />
            <meshLambertMaterial color="#2a1d17" />
          </mesh>
          <mesh position={[0, -0.044, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[0.0058, 0.0056, 0.048, 10]} />
            <meshLambertMaterial color="#c9a24e" />
          </mesh>
        </group>
      )}

      {/* $48,500 Wire Receipt Slip in Foreground at 20:45; Vanishes in `cut` for 19:12 POV (`CASE_02_THE_OTHER_END.md` L40) */}
      {receiptsVisible ? (
        <group name="art-c2-wire-receipt-slip" position={[0.225, 0.004, 0.055]} rotation={[0, -0.21, 0]}>
          <mesh raycast={noRaycast}>
            <boxGeometry args={[0.125, 0.0025, 0.185]} />
            <meshLambertMaterial color="#f6efe0" />
          </mesh>
          <mesh position={[0, 0.0018, -0.068]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.105, 0.018]} />
            <meshLambertMaterial color="#a83236" />
          </mesh>
          <mesh position={[0, 0.0018, 0.042]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <planeGeometry args={[0.095, 0.012]} />
            <meshLambertMaterial color="#5c6470" />
          </mesh>
        </group>
      ) : null}
    </group>
  );
}
