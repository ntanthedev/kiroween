// The ACT3 camera writer (design "One camera writer per frame"). It reads the
// Phase inside the frame callback, not a value captured at render, so on the
// frame of the ACT2 -> ACT3 edge it and PlayerRig see the same Phase and exactly
// one of them writes. It writes the Three camera only when `cameraRigFrame`
// returns a pose and touches no DOM style. Not rendered in jsdom (no WebGL);
// the rules are in cameraRigMath.ts and its test, and the journey in 7.1 renders it.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { getPhase } from '../../engine';
import type { PresentationClock } from '../../presentation/controller';
import { cameraOwner } from '../cameraOwner';
import { useWorld } from '../hooks';
import type { CameraPose } from '../room/layout';
import {
  cameraRigFrame,
  nextEase,
  poseOfCamera,
  presentationDeltaMs,
  threeAngles,
  type ClockReading,
  type RigEase,
} from './cameraRigMath';
import type { RoomLook } from './roomLook';

export type CameraRigProps = {
  look: RoomLook;
  presentationClock: PresentationClock;
};

function readClock(clock: PresentationClock): ClockReading {
  const current = clock.current();
  return { key: current === null ? null : `${current.runId}:${current.kind}`, elapsedMs: clock.elapsedMs() };
}

export function CameraRig({ look, presentationClock }: CameraRigProps) {
  const { store } = useWorld();
  const camera = useThree((state) => state.camera);
  const ease = useRef<RigEase | null>(null);
  const lastPose = useRef<CameraPose | null>(null);
  const lastReading = useRef<ClockReading | null>(null);

  useEffect(() => {
    camera.rotation.order = 'YXZ';
  }, [camera]);

  useFrame(() => {
    if (cameraOwner(getPhase(store.getState())) !== 'rewind') {
      // Another owner (or none) has the frame. Forget the move so a later ACT3 starts clean.
      ease.current = null;
      lastPose.current = null;
      lastReading.current = null;
      return;
    }
    const reading = readClock(presentationClock);
    const deltaMs = presentationDeltaMs(lastReading.current, reading);
    lastReading.current = reading;
    const held = lastPose.current ?? poseOfCamera(camera.position, camera.rotation);
    ease.current = nextEase(ease.current, look, held, deltaMs);
    const pose = cameraRigFrame(getPhase(store.getState()), look, ease.current.elapsedMs, ease.current.from);
    if (pose === null) return;
    const angles = threeAngles(pose);
    camera.position.set(pose.x, pose.y, pose.z);
    camera.rotation.set(angles.x, angles.y, 0);
    lastPose.current = pose;
  });

  return null;
}
