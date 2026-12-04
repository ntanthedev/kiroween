// The first-person controller (design "Movement", "Spawn and pose-keep", R8.*).
// It writes the Camera only while `cameraOwner(phase) === 'player'` and moves or
// looks only while the Pointer Lock is 'locked' and the input gate is 'room'.
// On entry it plays the section 4 Scripted_Camera_Move, from just inside the door
// to the Spawn_Point, with channel.transitionPlaying true for its whole length.
// It stays mounted across ACT1 <-> ACT2, so the pose is kept (R7.6); from ACT3
// on it reads no key or mouse input and writes no Camera.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { getPhase, type EngineState, type Phase } from '../engine';
import type { InputMode } from '../interaction/inputGate';
import type { PointerLockState } from '../interaction/pointerLock';
import { cameraOwner } from './cameraOwner';
import { resolveMove } from './collision';
import { readInputMode, useEngineSelector, useWorld, type CameraPoseReport } from './hooks';
import { applyLook, walkDisplacement } from './movement';
import { COLLISION_SET, EYE_HEIGHT, SPAWN_POINT } from './room/layout';
import { ENTRY_MOVE_MS, ENTRY_START, scriptedMove } from './scriptedMove';

/** Degrees of turn per pixel of mouse movement. */
export const LOOK_SENSITIVITY = 0.12;
const MAX_FRAME_SEC = 0.1;
/** The entry move advances by the real frame delta, capped so one long stall cannot skip it. */
const MAX_MOVE_FRAME_SEC = 0.25;
const POSE_REPORT_SEC = 0.1;
const WALK_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
const DEG = Math.PI / 180;

const selectOwnsCamera = (state: EngineState) => cameraOwner(getPhase(state)) === 'player';

export type CameraLike = {
  position: { set(x: number, y: number, z: number): unknown };
  rotation: { order: string; set(x: number, y: number, z: number): unknown };
};

export type RigState = {
  x: number;
  z: number;
  yawDeg: number;
  pitchDeg: number;
  held: Set<string>;
  lookX: number;
  lookY: number;
  /**
   * The entry move: `moving` advances `entryElapsedMs` by frame deltas; `arrived`
   * means the Spawn_Point pose has been written and the next frame clears the flag.
   */
  entry: 'moving' | 'arrived' | 'done';
  entryElapsedMs: number;
  /** True once PlayerRig has written its current pose to the Camera. */
  cameraSynced: boolean;
  lastReportAt: number;
  lastReported: string;
};

export function createRigState(): RigState {
  return {
    x: SPAWN_POINT.x,
    z: SPAWN_POINT.z,
    yawDeg: SPAWN_POINT.yawDeg,
    pitchDeg: SPAWN_POINT.pitchDeg,
    held: new Set(),
    lookX: 0,
    lookY: 0,
    entry: 'done',
    entryElapsedMs: 0,
    cameraSynced: false,
    lastReportAt: -Infinity,
    lastReported: '',
  };
}

export function clearRigInput(rig: RigState): void {
  rig.held.clear();
  rig.lookX = 0;
  rig.lookY = 0;
}

/** True only when PlayerRig owns the Camera and Room_Mode with Pointer_Lock is active. */
export function canReadRigInput(phase: Phase, pointerLock: PointerLockState, inputMode: InputMode): boolean {
  return cameraOwner(phase) === 'player' && pointerLock === 'locked' && inputMode === 'room';
}

export function applyRigKeyDown(
  rig: RigState,
  code: string,
  phase: Phase,
  pointerLock: PointerLockState,
  inputMode: InputMode,
): void {
  if (canReadRigInput(phase, pointerLock, inputMode) && WALK_KEYS.has(code)) {
    rig.held.add(code);
  }
}

export function applyRigKeyUp(rig: RigState, code: string, phase: Phase): void {
  if (cameraOwner(phase) !== 'player') return;
  rig.held.delete(code);
}

export function applyRigMouseMove(
  rig: RigState,
  movementX: number,
  movementY: number,
  phase: Phase,
  pointerLock: PointerLockState,
  inputMode: InputMode,
): void {
  if (!canReadRigInput(phase, pointerLock, inputMode)) return;
  rig.lookX += movementX;
  rig.lookY += movementY;
}

export type RigFrameInput = {
  phase: Phase;
  pointerLock: PointerLockState;
  inputMode: InputMode;
  deltaSec: number;
  elapsedSec: number;
  camera: CameraLike;
  setTransitionPlaying: (playing: boolean) => void;
  onPose?: ((pose: CameraPoseReport) => void) | undefined;
};

/**
 * Advances PlayerRig by one frame.
 * - Outside player ownership (ACT3/ACT4/menus, R1.2): clears any buffered input and
 *   returns immediately without writing the Camera or reporting a pose.
 * - Across ACT1 -> ACT2 -> ACT1 (R7.6): keeps the pose and leaves the Camera untouched.
 */
export function stepPlayerRig(r: RigState, input: RigFrameInput): void {
  if (cameraOwner(input.phase) !== 'player') {
    if (r.held.size > 0 || r.lookX !== 0 || r.lookY !== 0) clearRigInput(r);
    return;
  }

  let wrotePose = false;
  if (input.phase === 'ACT1' && r.entry === 'moving') {
    input.setTransitionPlaying(true);
    r.entryElapsedMs += Math.min(input.deltaSec, MAX_MOVE_FRAME_SEC) * 1000;
    const pose = scriptedMove(ENTRY_START, SPAWN_POINT, ENTRY_MOVE_MS, r.entryElapsedMs);
    r.x = pose.x;
    r.z = pose.z;
    r.yawDeg = pose.yawDeg;
    r.pitchDeg = pose.pitchDeg;
    wrotePose = true;
    if (r.entryElapsedMs >= ENTRY_MOVE_MS) r.entry = 'arrived';
  } else if (input.phase === 'ACT1' && r.entry === 'arrived') {
    // The Spawn_Point pose was drawn by the previous frame: the move is over.
    r.entry = 'done';
    input.setTransitionPlaying(false);
  }

  const live = r.entry === 'done' && canReadRigInput(input.phase, input.pointerLock, input.inputMode);
  if (live) {
    const prevX = r.x;
    const prevZ = r.z;
    const prevYaw = r.yawDeg;
    const prevPitch = r.pitchDeg;
    const look = applyLook(r.yawDeg, r.pitchDeg, r.lookX, r.lookY, LOOK_SENSITIVITY);
    r.yawDeg = look.yawDeg;
    r.pitchDeg = look.pitchDeg;
    const step = walkDisplacement(r.held, r.yawDeg, Math.min(input.deltaSec, MAX_FRAME_SEC));
    const next = resolveMove({ x: r.x, z: r.z }, step, COLLISION_SET);
    r.x = next.x;
    r.z = next.z;
    if (r.x !== prevX || r.z !== prevZ || r.yawDeg !== prevYaw || r.pitchDeg !== prevPitch) {
      wrotePose = true;
    }
  }
  r.lookX = 0;
  r.lookY = 0;

  if (wrotePose || !r.cameraSynced) {
    // Camera: our yaw 180 faces -Z, which is Three's default heading (rotation.y = 0).
    input.camera.rotation.order = 'YXZ';
    input.camera.position.set(r.x, EYE_HEIGHT, r.z);
    input.camera.rotation.set(r.pitchDeg * DEG, (r.yawDeg - 180) * DEG, 0);
    r.cameraSynced = true;
  }

  if (input.onPose !== undefined) {
    const report = {
      x: Math.round(r.x * 100) / 100,
      z: Math.round(r.z * 100) / 100,
      yawDeg: Math.round(r.yawDeg * 10) / 10,
    };
    const key = `${report.x}|${report.z}|${report.yawDeg}`;
    if (key !== r.lastReported && input.elapsedSec - r.lastReportAt >= POSE_REPORT_SEC) {
      r.lastReported = key;
      r.lastReportAt = input.elapsedSec;
      input.onPose(report);
    }
  }
}

export function PlayerRig() {
  const { store, channel, onPose } = useWorld();
  const camera = useThree((state) => state.camera);
  const ownsCamera = useEngineSelector(store, selectOwnsCamera);
  const rig = useRef<RigState>(createRigState());

  // Start the entry move on mount (while owned by the player) and on every Run
  // change. Input stays off (transitionPlaying) until the move has ended and
  // the first frame at the Spawn_Point has rendered. ACT1 <-> ACT2 keeps this
  // effect mounted and never resets the Camera (R7.6).
  useEffect(() => {
    const place = () => {
      const r = rig.current;
      r.x = ENTRY_START.x;
      r.z = ENTRY_START.z;
      r.yawDeg = ENTRY_START.yawDeg;
      r.pitchDeg = ENTRY_START.pitchDeg;
      clearRigInput(r);
      r.entry = 'moving';
      r.entryElapsedMs = 0;
      r.cameraSynced = false;
      r.lastReported = '';
      if (cameraOwner(getPhase(store.getState())) === 'player') {
        channel.transitionPlaying.set(true);
      }
    };
    if (cameraOwner(getPhase(store.getState())) === 'player') {
      place();
    }
    const unregister = channel.onRunReset(place);
    return () => {
      unregister();
      channel.transitionPlaying.set(false);
    };
  }, [channel, store]);

  // Held keys and mouse movement count only while PlayerRig owns the Camera,
  // the lock is 'locked' and the input gate is 'room' (R1.2, R8.6). Listeners
  // are detached altogether once Phase leaves player ownership (ACT3/ACT4).
  useEffect(() => {
    if (!ownsCamera) {
      clearRigInput(rig.current);
      return;
    }
    const currentPhase = () => getPhase(store.getState());
    const currentLock = () => channel.pointerLock.get();
    const currentMode = () => readInputMode({ store, channel });
    const clear = () => clearRigInput(rig.current);
    const onKeyDown = (event: KeyboardEvent) => {
      applyRigKeyDown(rig.current, event.code, currentPhase(), currentLock(), currentMode());
    };
    const onKeyUp = (event: KeyboardEvent) => {
      applyRigKeyUp(rig.current, event.code, currentPhase());
    };
    const onMouseMove = (event: MouseEvent) => {
      applyRigMouseMove(
        rig.current,
        event.movementX,
        event.movementY,
        currentPhase(),
        currentLock(),
        currentMode(),
      );
    };
    const clearIfInactive = () => {
      if (!canReadRigInput(currentPhase(), currentLock(), currentMode())) clear();
    };
    const unsubscribeLock = channel.pointerLock.subscribe(clearIfInactive);
    const unsubscribeStore = store.subscribe(clearIfInactive);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clear);
    document.addEventListener('mousemove', onMouseMove);
    return () => {
      unsubscribeLock();
      unsubscribeStore();
      clear();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, [channel, ownsCamera, store]);

  useEffect(() => {
    if (ownsCamera) camera.rotation.order = 'YXZ';
  }, [camera, ownsCamera]);

  useFrame((frame, deltaSec) => {
    const phase = getPhase(store.getState());
    stepPlayerRig(rig.current, {
      phase,
      pointerLock: channel.pointerLock.get(),
      inputMode: readInputMode({ store, channel }),
      deltaSec,
      elapsedSec: frame.clock.elapsedTime,
      camera,
      setTransitionPlaying: (playing) => channel.transitionPlaying.set(playing),
      onPose,
    });
  });

  return null;
}
