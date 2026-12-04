// A low-profile Baker-221B antique-brass target reticle around the current
// Target's perimeter (R10.2), shown only while `channel.target` is non-null.
// Sits flush against each object's resting surface so hero props (such as the
// torn passbook at OBJ_01) remain completely unobstructed, and skips raycasting.
import '@react-three/fiber';
import { DoubleSide } from 'three';
import type { PointId } from '../../interaction/targetGeometry';
import { useChannelValue, useWorld } from '../hooks';
import { OBJ_ANCHORS } from './layout';

const noRaycast = (): void => undefined;

type MarkerSpec = {
  readonly offset: readonly [number, number, number];
  readonly rotation: readonly [number, number, number];
  readonly radius: number;
};

const HORIZONTAL: readonly [number, number, number] = [-Math.PI / 2, 0, 0];
const WEST_WALL: readonly [number, number, number] = [0, Math.PI / 2, 0];

const MARKER_SPECS: Readonly<Record<PointId, MarkerSpec>> = {
  OBJ_01: { offset: [0, -0.074, -0.015], rotation: HORIZONTAL, radius: 0.168 },
  OBJ_02: { offset: [0, 0.19, 0], rotation: HORIZONTAL, radius: 0.195 },
  OBJ_03: { offset: [0, -0.094, 0], rotation: HORIZONTAL, radius: 0.155 },
  OBJ_04: { offset: [0, -0.054, 0], rotation: HORIZONTAL, radius: 0.215 },
  OBJ_05: { offset: [0, -0.034, 0], rotation: HORIZONTAL, radius: 0.112 },
  OBJ_06: { offset: [0.034, 0, 0], rotation: WEST_WALL, radius: 0.3 },
};

const CORNER_ANGLES = [
  Math.PI * 0.25,
  Math.PI * 0.75,
  Math.PI * 1.25,
  Math.PI * 1.75,
] as const;

export function InteractionMarkers() {
  const { channel } = useWorld();
  const target = useChannelValue(channel.target);
  if (target === null) return null;
  const at = OBJ_ANCHORS[target];
  const spec = MARKER_SPECS[target];
  const innerRadius = Math.max(0.05, spec.radius - 0.008);
  const outerHaloRadius = spec.radius + 0.018;
  const tickRadius = spec.radius + 0.005;
  const tickLen = Math.min(0.042, spec.radius * 0.24);

  return (
    <group name="interaction-marker" position={[at.x, at.y, at.z]}>
      <group
        position={[spec.offset[0], spec.offset[1], spec.offset[2]]}
        rotation={[spec.rotation[0], spec.rotation[1], spec.rotation[2]]}
      >
        {/* Crisp thin antique-brass perimeter ring */}
        <mesh raycast={noRaycast}>
          <ringGeometry args={[innerRadius, spec.radius, 40]} />
          <meshBasicMaterial
            color="#d4b47c"
            transparent
            opacity={0.86}
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Subtle outer brass glow band */}
        <mesh position={[0, 0, -0.0004]} raycast={noRaycast}>
          <ringGeometry args={[spec.radius, outerHaloRadius, 40]} />
          <meshBasicMaterial
            color="#a68b60"
            transparent
            opacity={0.22}
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Four tangent brass reticle corner ticks */}
        {CORNER_ANGLES.map((angle) => (
          <mesh
            key={angle}
            position={[Math.cos(angle) * tickRadius, Math.sin(angle) * tickRadius, 0.0018]}
            rotation={[0, 0, angle + Math.PI / 2]}
            raycast={noRaycast}
          >
            <boxGeometry args={[tickLen, 0.006, 0.003]} />
            <meshBasicMaterial color="#f0d7a3" transparent opacity={0.92} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
