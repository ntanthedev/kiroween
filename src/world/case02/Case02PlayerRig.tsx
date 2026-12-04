// Dedicated first-person controller for Case #02: Margaret's 7.6 m x 8.4 m Study-Parlor
// (design §4, R1.2, R1.5, R1.6, R3.6, R6.1-R6.8).
// Plays the 1500 ms CASE02_ENTRY_START -> CASE02_SPAWN_POINT glide on ACT1 entry/reset,
// resolves WASD movement against the 10-box CASE02_COLLISION_SET, preserves exact camera
// pose across ACT1 <-> ACT2, and stops writing camera or reading input in ACT3/ACT4.

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { Phase } from '../../engine';
import {
  getCase02LifecyclePhase,
  getCase02RestartConfirmation,
  type Case02LifecyclePhase,
  type Case02State,
  type Case02Store,
} from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import { inputGate, type InputMode } from '../../interaction/inputGate';
import type { PointerLockState } from '../../interaction/pointerLock';
import { resolveMove } from '../collision';
import { useWorld, type CameraPoseReport } from '../hooks';
import { applyLook, walkDisplacement } from '../movement';
import { LOOK_SENSITIVITY, type CameraLike } from '../PlayerRig';
import { scriptedMove } from '../scriptedMove';
import {
  CASE02_COLLISION_SET,
  CASE02_ENTRY_MOVE_MS,
  CASE02_ENTRY_START,
  CASE02_EYE_HEIGHT,
  CASE02_PLAYER_RADIUS,
  CASE02_SPAWN_POINT,
} from './case02Layout';
import { useCase02Selector } from './Case02PresentScene';

const MAX_FRAME_SEC = 0.1;
const MAX_MOVE_FRAME_SEC = 0.25;
const POSE_REPORT_SEC = 0.1;
const WALK_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
const DEG = Math.PI / 180;

export function case02CameraOwner(
  phase: Case02LifecyclePhase,
): 'player' | 'flashback' | 'none' {
  if (phase === 'ACT1' || phase === 'ACT2') return 'player';
  if (phase === 'ACT3' || phase === 'ACT4') return 'flashback';
  return 'none';
}

function toSharedPhase(phase: Case02LifecyclePhase): Phase {
  return phase === 'IDLE' ? 'START_MENU' : phase;
}

export function readCase02InputMode(
  case02Store: Case02Store,
  channel: InteractionChannel,
): InputMode {
  const state = case02Store.getState();
  return inputGate(
    toSharedPhase(getCase02LifecyclePhase(state)),
    channel.overlay.get(),
    channel.presentationContract.getPauseOpen(),
    getCase02RestartConfirmation(state),
    channel.transitionPlaying.get(),
  );
}

export type Case02RigState = {
  x: number;
  z: number;
  yawDeg: number;
  pitchDeg: number;
  held: Set<string>;
  lookX: number;
  lookY: number;
  entry: 'moving' | 'arrived' | 'done';
  entryElapsedMs: number;
  cameraSynced: boolean;
  lastReportAt: number;
  lastReported: string;
};

export function createCase02RigState(): Case02RigState {
  return {
    x: CASE02_SPAWN_POINT.x,
    z: CASE02_SPAWN_POINT.z,
    yawDeg: CASE02_SPAWN_POINT.yawDeg,
    pitchDeg: CASE02_SPAWN_POINT.pitchDeg,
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

export function clearCase02RigInput(rig: Case02RigState): void {
  rig.held.clear();
  rig.lookX = 0;
  rig.lookY = 0;
}

/** True strictly during Case #02 `Controls_Active`: ACT1 + Pointer Lock `'locked'` + `'room'` inputMode. */
export function canReadCase02RigInput(
  phase: Case02LifecyclePhase,
  pointerLock: PointerLockState,
  inputMode: InputMode,
): boolean {
  return phase === 'ACT1' && pointerLock === 'locked' && inputMode === 'room';
}

export function applyCase02RigKeyDown(
  rig: Case02RigState,
  code: string,
  phase: Case02LifecyclePhase,
  pointerLock: PointerLockState,
  inputMode: InputMode,
): void {
  if (canReadCase02RigInput(phase, pointerLock, inputMode) && WALK_KEYS.has(code)) {
    rig.held.add(code);
  }
}

export function applyCase02RigKeyUp(
  rig: Case02RigState,
  code: string,
  phase: Case02LifecyclePhase,
): void {
  if (case02CameraOwner(phase) !== 'player') return;
  rig.held.delete(code);
}

export function applyCase02RigMouseMove(
  rig: Case02RigState,
  movementX: number,
  movementY: number,
  phase: Case02LifecyclePhase,
  pointerLock: PointerLockState,
  inputMode: InputMode,
): void {
  if (!canReadCase02RigInput(phase, pointerLock, inputMode)) return;
  rig.lookX += movementX;
  rig.lookY += movementY;
}

export type Case02RigFrameInput = {
  phase: Case02LifecyclePhase;
  pointerLock: PointerLockState;
  inputMode: InputMode;
  deltaSec: number;
  elapsedSec: number;
  camera: CameraLike;
  setTransitionPlaying: (playing: boolean) => void;
  onPose?: ((pose: CameraPoseReport) => void) | undefined;
};

/**
 * Advances Case02PlayerRig by one frame:
 * - Outside `'ACT1' | 'ACT2'`: clears buffered input and returns without writing `camera` (R1.2).
 * - Across `ACT1 <-> ACT2`: retains exact `(x, z, yawDeg, pitchDeg)` pose without drift (R6.7).
 * - Whenever `Controls_Active` is false: clears held keys and buffered mouse deltas (R6.6).
 */
export function stepCase02PlayerRig(r: Case02RigState, input: Case02RigFrameInput): void {
  if (case02CameraOwner(input.phase) !== 'player') {
    if (r.held.size > 0 || r.lookX !== 0 || r.lookY !== 0) clearCase02RigInput(r);
    return;
  }

  let wrotePose = false;
  if (input.phase === 'ACT1' && r.entry === 'moving') {
    input.setTransitionPlaying(true);
    r.entryElapsedMs += Math.min(input.deltaSec, MAX_MOVE_FRAME_SEC) * 1000;
    const pose = scriptedMove(
      CASE02_ENTRY_START,
      CASE02_SPAWN_POINT,
      CASE02_ENTRY_MOVE_MS,
      r.entryElapsedMs,
    );
    r.x = pose.x;
    r.z = pose.z;
    r.yawDeg = pose.yawDeg;
    r.pitchDeg = pose.pitchDeg;
    wrotePose = true;
    if (r.entryElapsedMs >= CASE02_ENTRY_MOVE_MS) r.entry = 'arrived';
  } else if (input.phase === 'ACT1' && r.entry === 'arrived') {
    r.entry = 'done';
    input.setTransitionPlaying(false);
  }

  const live =
    r.entry === 'done' && canReadCase02RigInput(input.phase, input.pointerLock, input.inputMode);

  if (live) {
    const prevX = r.x;
    const prevZ = r.z;
    const prevYaw = r.yawDeg;
    const prevPitch = r.pitchDeg;

    const look = applyLook(r.yawDeg, r.pitchDeg, r.lookX, r.lookY, LOOK_SENSITIVITY);
    r.yawDeg = look.yawDeg;
    r.pitchDeg = look.pitchDeg;

    const step = walkDisplacement(r.held, r.yawDeg, Math.min(input.deltaSec, MAX_FRAME_SEC));
    const next = resolveMove(
      { x: r.x, z: r.z },
      step,
      CASE02_COLLISION_SET,
      CASE02_PLAYER_RADIUS,
    );
    r.x = next.x;
    r.z = next.z;

    if (r.x !== prevX || r.z !== prevZ || r.yawDeg !== prevYaw || r.pitchDeg !== prevPitch) {
      wrotePose = true;
    }
  } else if (r.held.size > 0) {
    r.held.clear();
  }

  r.lookX = 0;
  r.lookY = 0;

  if (wrotePose || !r.cameraSynced) {
    input.camera.rotation.order = 'YXZ';
    input.camera.position.set(r.x, CASE02_EYE_HEIGHT, r.z);
    input.camera.rotation.set(r.pitchDeg * DEG, (r.yawDeg - 180) * DEG, 0);
    r.cameraSynced = true;
  }

  if (input.onPose !== undefined) {
    const report: CameraPoseReport = {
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

const selectOwnsCamera = (state: Case02State): boolean =>
  case02CameraOwner(getCase02LifecyclePhase(state)) === 'player';

export type Case02PlayerRigProps = {
  readonly case02Store: Case02Store;
};

export function Case02PlayerRig({ case02Store }: Case02PlayerRigProps) {
  const { channel, onPose } = useWorld();
  const camera = useThree((state) => state.camera);
  const ownsCamera = useCase02Selector(case02Store, selectOwnsCamera);
  const rig = useRef<Case02RigState>(createCase02RigState());

  useEffect(() => {
    const placeAtEntry = () => {
      const r = rig.current;
      r.x = CASE02_ENTRY_START.x;
      r.z = CASE02_ENTRY_START.z;
      r.yawDeg = CASE02_ENTRY_START.yawDeg;
      r.pitchDeg = CASE02_ENTRY_START.pitchDeg;
      clearCase02RigInput(r);
      r.entry = 'moving';
      r.entryElapsedMs = 0;
      r.cameraSynced = false;
      r.lastReported = '';
      if (case02CameraOwner(getCase02LifecyclePhase(case02Store.getState())) === 'player') {
        channel.transitionPlaying.set(true);
      }
    };

    if (case02CameraOwner(getCase02LifecyclePhase(case02Store.getState())) === 'player') {
      placeAtEntry();
    }
    const unregister = channel.onRunReset(placeAtEntry);
    return () => {
      unregister();
      channel.transitionPlaying.set(false);
    };
  }, [case02Store, channel]);

  useEffect(() => {
    if (!ownsCamera) {
      clearCase02RigInput(rig.current);
      return;
    }

    const currentPhase = () => getCase02LifecyclePhase(case02Store.getState());
    const currentLock = () => channel.pointerLock.get();
    const currentMode = () => readCase02InputMode(case02Store, channel);
    const clear = () => clearCase02RigInput(rig.current);

    const onKeyDown = (event: KeyboardEvent) => {
      applyCase02RigKeyDown(rig.current, event.code, currentPhase(), currentLock(), currentMode());
    };
    const onKeyUp = (event: KeyboardEvent) => {
      applyCase02RigKeyUp(rig.current, event.code, currentPhase());
    };
    const onMouseMove = (event: MouseEvent) => {
      applyCase02RigMouseMove(
        rig.current,
        event.movementX,
        event.movementY,
        currentPhase(),
        currentLock(),
        currentMode(),
      );
    };
    const clearIfInactive = () => {
      if (!canReadCase02RigInput(currentPhase(), currentLock(), currentMode())) {
        clear();
      }
    };

    const unsubLock = channel.pointerLock.subscribe(clearIfInactive);
    const unsubOverlay = channel.overlay.subscribe(clearIfInactive);
    const unsubContract = channel.presentationContract.subscribe(clearIfInactive);
    const unsubStore = case02Store.subscribe(clearIfInactive);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clear);
    document.addEventListener('mousemove', onMouseMove);

    return () => {
      unsubLock();
      unsubOverlay();
      unsubContract();
      unsubStore();
      clear();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, [case02Store, channel, ownsCamera]);

  useFrame((state, delta) => {
    stepCase02PlayerRig(rig.current, {
      phase: getCase02LifecyclePhase(case02Store.getState()),
      pointerLock: channel.pointerLock.get(),
      inputMode: readCase02InputMode(case02Store, channel),
      deltaSec: delta,
      elapsedSec: state.clock.elapsedTime,
      camera,
      setTransitionPlaying: channel.transitionPlaying.set,
      onPose,
    });
  });

  return null;
}
