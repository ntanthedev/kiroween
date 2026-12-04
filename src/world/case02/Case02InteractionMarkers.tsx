// Warm brushed-brass target reticle around the active Case #02 Interaction_Point
// (`channel.target`), rendered only while `target !== null` with `raycast={noRaycast}` (R7.7).

import '@react-three/fiber';
import { DoubleSide } from 'three';
import type { PointId } from '../../interaction/targetGeometry';
import { useChannelValue, useWorld } from '../hooks';
import { CASE02_OBJ_ANCHORS } from './case02Layout';

const noRaycast = (): void => undefined;

type MarkerSpec = {
  readonly offset: readonly [number, number, number];
  readonly rotation: readonly [number, number, number];
  readonly radius: number;
};

const HORIZONTAL: readonly [number, number, number] = [-Math.PI / 2, 0, 0];
const EAST_MANTEL_FACE: readonly [number, number, number] = [0, -Math.PI / 2, 0];
const MONITOR_FACE: readonly [number, number, number] = [0, 0, 0];
const WEST_WALL_FACE: readonly [number, number, number] = [0, Math.PI / 2, 0];

const CASE02_MARKER_SPECS: Readonly<Record<PointId, MarkerSpec>> = {
  OBJ_01: { offset: [0, -0.036, 0], rotation: HORIZONTAL, radius: 0.175 },
  OBJ_02: { offset: [0, -0.026, 0], rotation: HORIZONTAL, radius: 0.21 },
  OBJ_03: { offset: [-0.03, 0.03, 0], rotation: EAST_MANTEL_FACE, radius: 0.22 },
  OBJ_04: { offset: [0, 0, 0.035], rotation: MONITOR_FACE, radius: 0.24 },
  OBJ_05: { offset: [0, -0.026, 0], rotation: HORIZONTAL, radius: 0.115 },
  OBJ_06: { offset: [0.025, 0, 0], rotation: WEST_WALL_FACE, radius: 0.32 },
};

const CORNER_ANGLES = [
  Math.PI * 0.25,
  Math.PI * 0.75,
  Math.PI * 1.25,
  Math.PI * 1.75,
] as const;

export function Case02InteractionMarkers() {
  const { channel } = useWorld();
  const target = useChannelValue(channel.target);
  const activeTarget = target ?? 'OBJ_01';

  const anchor = CASE02_OBJ_ANCHORS[activeTarget];
  const spec = CASE02_MARKER_SPECS[activeTarget];
  const innerRadius = Math.max(0.05, spec.radius - 0.008);
  const outerHaloRadius = spec.radius + 0.018;
  const tickRadius = spec.radius + 0.005;
  const tickLen = Math.min(0.044, spec.radius * 0.24);

  return (
    <group
      name="case02-interaction-marker"
      visible={target !== null}
      position={[anchor.x, anchor.y, anchor.z]}
    >
      <group
        position={[spec.offset[0], spec.offset[1], spec.offset[2]]}
        rotation={[spec.rotation[0], spec.rotation[1], spec.rotation[2]]}
      >
        <mesh raycast={noRaycast}>
          <ringGeometry args={[innerRadius, spec.radius, 40]} />
          <meshBasicMaterial
            color="#d9b97e"
            transparent
            opacity={0.86}
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>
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
        {CORNER_ANGLES.map((angle) => (
          <mesh
            key={angle}
            position={[Math.cos(angle) * tickRadius, Math.sin(angle) * tickRadius, 0.0018]}
            rotation={[0, 0, angle + Math.PI / 2]}
            raycast={noRaycast}
          >
            <boxGeometry args={[tickLen, 0.006, 0.003]} />
            <meshBasicMaterial color="#f2daa6" transparent opacity={0.92} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
