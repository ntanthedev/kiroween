// The first-person controller (design "Movement", "Spawn and pose-keep", R8.*).
// It writes the Camera only while `cameraOwner(phase) === 'player'` and moves or
// looks only while the Pointer Lock is 'locked' and the input gate is 'room'.
// It stays mounted across ACT1 <-> ACT2, so the pose is kept (R7.6); from ACT3
// on it reads no key or mouse input and writes no Camera.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { getPhase } from '../engine';
import { cameraOwner } from './cameraOwner';
import { resolveMove } from './collision';
import { readInputMode, useWorld } from './hooks';
import { applyLook, walkDisplacement } from './movement';
import { COLLISION_SET, EYE_HEIGHT, SPAWN_POINT } from './room/layout';

/** Degrees of turn per pixel of mouse movement. */
export const LOOK_SENSITIVITY = 0.12;
const MAX_FRAME_SEC = 0.1;
const POSE_REPORT_SEC = 0.1;
const WALK_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
const DEG = Math.PI / 180;

type Rig = {
  x: number;
  z: number;
  yawDeg: number;
  pitchDeg: number;
  held: Set<string>;
  lookX: number;
  lookY: number;
  /** Frames drawn at the spawn pose since the last placement; the entry flag clears after the first. */
  framesSincePlacement: number;
  lastReportAt: number;
  lastReported: string;
};

export function PlayerRig() {
  const world = useWorld();
  const { store, channel, onPose } = world;
  const camera = useThree((state) => state.camera);
  const rig = useRef<Rig>({
    x: SPAWN_POINT.x,
    z: SPAWN_POINT.z,
    yawDeg: SPAWN_POINT.yawDeg,
    pitchDeg: SPAWN_POINT.pitchDeg,
    held: new Set(),
    lookX: 0,
    lookY: 0,
    framesSincePlacement: 0,
    lastReportAt: -Infinity,
    lastReported: '',
  });

  // Place at SPAWN_POINT on mount and on every Run change. Input stays off
  // (transitionPlaying) until the first frame at that pose has rendered; 9.3
  // replaces this entry with the section 4 transition.
  useEffect(() => {
    const place = () => {
      const r = rig.current;
      r.x = SPAWN_POINT.x;
      r.z = SPAWN_POINT.z;
      r.yawDeg = SPAWN_POINT.yawDeg;
      r.pitchDeg = SPAWN_POINT.pitchDeg;
      r.held.clear();
      r.lookX = 0;
      r.lookY = 0;
      r.framesSincePlacement = 0;
      r.lastReported = '';
      channel.transitionPlaying.set(true);
    };
    place();
    const unregister = channel.onRunReset(place);
    return () => {
      unregister();
      channel.transitionPlaying.set(false);
    };
  }, [channel]);

  // Held keys and mouse movement count only while the lock is 'locked'; both
  // are cleared when it leaves 'locked' (R8.6).
  useEffect(() => {
    const locked = () => channel.pointerLock.get() === 'locked';
    const clear = () => {
      rig.current.held.clear();
      rig.current.lookX = 0;
      rig.current.lookY = 0;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (locked() && WALK_KEYS.has(event.code)) rig.current.held.add(event.code);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      rig.current.held.delete(event.code);
    };
    const onMouseMove = (event: MouseEvent) => {
      if (!locked()) return;
      rig.current.lookX += event.movementX;
      rig.current.lookY += event.movementY;
    };
    const unsubscribe = channel.pointerLock.subscribe(() => {
      if (!locked()) clear();
    });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clear);
    document.addEventListener('mousemove', onMouseMove);
    return () => {
      unsubscribe();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, [channel]);

  useEffect(() => {
    camera.rotation.order = 'YXZ';
  }, [camera]);

  useFrame((frame, deltaSec) => {
    if (cameraOwner(getPhase(store.getState())) !== 'player') return;
    const r = rig.current;

    const live = channel.pointerLock.get() === 'locked' && readInputMode(world) === 'room';
    if (live) {
      const look = applyLook(r.yawDeg, r.pitchDeg, r.lookX, r.lookY, LOOK_SENSITIVITY);
      r.yawDeg = look.yawDeg;
      r.pitchDeg = look.pitchDeg;
      const step = walkDisplacement(r.held, r.yawDeg, Math.min(deltaSec, MAX_FRAME_SEC));
      const next = resolveMove({ x: r.x, z: r.z }, step, COLLISION_SET);
      r.x = next.x;
      r.z = next.z;
    }
    r.lookX = 0;
    r.lookY = 0;

    // Camera: our yaw 180 faces -Z, which is Three's default heading (rotation.y = 0).
    camera.position.set(r.x, EYE_HEIGHT, r.z);
    camera.rotation.set(r.pitchDeg * DEG, (r.yawDeg - 180) * DEG, 0);

    // The entry flag clears after the first frame drawn at the spawn pose.
    r.framesSincePlacement += 1;
    if (r.framesSincePlacement === 2) channel.transitionPlaying.set(false);

    if (onPose !== undefined) {
      const now = frame.clock.elapsedTime;
      const report = {
        x: Math.round(r.x * 100) / 100,
        z: Math.round(r.z * 100) / 100,
        yawDeg: Math.round(r.yawDeg * 10) / 10,
      };
      const key = `${report.x}|${report.z}|${report.yawDeg}`;
      if (key !== r.lastReported && now - r.lastReportAt >= POSE_REPORT_SEC) {
        r.lastReported = key;
        r.lastReportAt = now;
        onPose(report);
      }
    }
  });

  return null;
}
