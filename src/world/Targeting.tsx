// The per-frame raycast (design "Targeting", R10.1): one ray from the screen
// centre through the Camera against every placed Interaction_Point, with the
// Occluder_Set (not the single Desk box) deciding line of sight. It writes
// `channel.target` only on change, and clears it whenever the lock leaves
// 'locked'.
import { useFrame, useThree } from '@react-three/fiber';
import { pickTarget } from '../interaction/targetGeometry';
import { useWorld } from './hooks';
import { INTERACTION_RADIUS, INTERACTION_RANGE, OBJ_ANCHORS, OCCLUDERS, PLACED_POINTS } from './room/layout';

const RAD_TO_DEG = 180 / Math.PI;

export function Targeting() {
  const { channel } = useWorld();
  const camera = useThree((state) => state.camera);

  useFrame(() => {
    if (channel.pointerLock.get() !== 'locked') {
      channel.target.set(null);
      return;
    }
    // Read the pose from the Camera's Euler angles (order YXZ): yaw 180 = rotation.y 0.
    const target = pickTarget(
      {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
        yawDeg: camera.rotation.y * RAD_TO_DEG + 180,
        pitchDeg: camera.rotation.x * RAD_TO_DEG,
      },
      OBJ_ANCHORS,
      PLACED_POINTS,
      OCCLUDERS,
      INTERACTION_RANGE,
      INTERACTION_RADIUS,
    );
    channel.target.set(target);
  });

  return null;
}
