// The ACT3 camera writer (design "One camera writer per frame", R8.6, R18.4,
// R19.3). It reads the Phase inside the frame callback, not a value captured at
// render, so on the frame of the ACT2 -> ACT3 edge it and PlayerRig see the
// same Phase and exactly one of them writes. It writes the Three camera only
// when `cameraRigFrame` returns a pose, sets `data-shake="on" | "off"` on the
// canvas element (`gl.domElement`), and touches no DOM text styles. Not rendered
// in jsdom (no WebGL); the rules are in cameraRigMath.ts and its test.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { getPhase, getPreferences } from '../../engine';
import type { PresentationClock } from '../../presentation/controller';
import { cameraOwner } from '../cameraOwner';
import { useWorld } from '../hooks';
import type { CameraPose } from '../room/layout';
import {
  ZERO_SHAKE,
  beat3ShakeAt,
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
  const canvas = useThree((state) => state.gl.domElement);
  const ease = useRef<RigEase | null>(null);
  const lastPose = useRef<CameraPose | null>(null);
  const lastReading = useRef<ClockReading | null>(null);
  const lastShakeAttr = useRef<'on' | 'off' | null>(null);

  const setShakeAttr = (next: 'on' | 'off'): void => {
    if (lastShakeAttr.current === next) return;
    canvas.setAttribute('data-shake', next);
    lastShakeAttr.current = next;
  };

  useEffect(() => {
    camera.rotation.order = 'YXZ';
  }, [camera]);

  useEffect(() => {
    canvas.setAttribute('data-shake', 'off');
    lastShakeAttr.current = 'off';
    return () => {
      canvas.setAttribute('data-shake', 'off');
      lastShakeAttr.current = 'off';
    };
  }, [canvas]);

  useFrame(() => {
    const state = store.getState();
    const phase = getPhase(state);
    if (cameraOwner(phase) !== 'rewind') {
      // Another owner (or none) has the frame. Forget the move so a later ACT3 starts clean.
      ease.current = null;
      lastPose.current = null;
      lastReading.current = null;
      setShakeAttr('off');
      return;
    }
    const reading = readClock(presentationClock);
    const deltaMs = presentationDeltaMs(lastReading.current, reading);
    lastReading.current = reading;
    const held = lastPose.current ?? poseOfCamera(camera.position, camera.rotation);
    ease.current = nextEase(ease.current, look, held, deltaMs);

    const basePose = cameraRigFrame(phase, look, ease.current.elapsedMs, ease.current.from);
    if (basePose === null) {
      setShakeAttr('off');
      return;
    }

    const current = presentationClock.current();
    const reduceEffects = getPreferences(state).reduceEffects;
    const shakeInput = {
      kind: current?.kind ?? null,
      elapsedMs: presentationClock.elapsedMs(),
      reduceEffects,
    };
    const offset =
      look.variant === 'flashback'
        ? beat3ShakeAt(shakeInput.kind, shakeInput.elapsedMs, shakeInput.reduceEffects)
        : ZERO_SHAKE;
    setShakeAttr(offset.active ? 'on' : 'off');

    const pose = cameraRigFrame(phase, look, ease.current.elapsedMs, ease.current.from, shakeInput);
    if (pose === null) return;
    const angles = threeAngles(pose);
    camera.position.set(pose.x, pose.y, pose.z);
    camera.rotation.set(angles.x, angles.y, 0);
    // Keep the unshaken base pose so any subsequent framing transition eases cleanly.
    lastPose.current = basePose;
  });

  return null;
}
