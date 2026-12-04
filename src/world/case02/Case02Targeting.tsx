// Per-frame screen-center targeting for Margaret's 3D Study-Parlor (design §4, R7.6).
// Runs `pickTarget` against CASE02_OBJ_ANCHORS, CASE02_PLACED_POINTS, and the 23
// CASE02_OCCLUDERS strictly while Pointer Lock is `'locked'` and `inputMode === 'room'`;
// clears `channel.target` to `null` whenever unlocked or outside Room_Mode.

import { useFrame, useThree } from '@react-three/fiber';
import { pickTarget } from '../../interaction/targetGeometry';
import { readInputMode, useWorld } from '../hooks';
import {
  CASE02_INTERACTION_RADIUS,
  CASE02_INTERACTION_RANGE,
  CASE02_OBJ_ANCHORS,
  CASE02_OCCLUDERS,
  CASE02_PLACED_POINTS,
} from './case02Layout';

const RAD_TO_DEG = 180 / Math.PI;

export function Case02Targeting() {
  const world = useWorld();
  const { channel } = world;
  const camera = useThree((state) => state.camera);

  useFrame(() => {
    if (channel.pointerLock.get() !== 'locked' || readInputMode(world) !== 'room') {
      channel.target.set(null);
      return;
    }

    const target = pickTarget(
      {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
        yawDeg: camera.rotation.y * RAD_TO_DEG + 180,
        pitchDeg: camera.rotation.x * RAD_TO_DEG,
      },
      CASE02_OBJ_ANCHORS,
      CASE02_PLACED_POINTS,
      CASE02_OCCLUDERS,
      CASE02_INTERACTION_RANGE,
      CASE02_INTERACTION_RADIUS,
    );
    channel.target.set(target);
  });

  return null;
}
