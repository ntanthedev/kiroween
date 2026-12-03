// A visible highlight around the current Target's anchor (R10.2): a small
// translucent sphere with a wire shell, shown only while `channel.target` is
// non-null.
import '@react-three/fiber';
import { useChannelValue, useWorld } from '../hooks';
import { OBJ_ANCHORS } from './layout';

export function InteractionMarkers() {
  const { channel } = useWorld();
  const target = useChannelValue(channel.target);
  if (target === null) return null;
  const at = OBJ_ANCHORS[target];
  return (
    <group name="interaction-marker" position={[at.x, at.y, at.z]}>
      <mesh>
        <sphereGeometry args={[0.09, 16, 12]} />
        <meshBasicMaterial color="#ffd36b" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.13, 16, 12]} />
        <meshBasicMaterial color="#ffd36b" wireframe transparent opacity={0.8} depthWrite={false} />
      </mesh>
    </group>
  );
}
