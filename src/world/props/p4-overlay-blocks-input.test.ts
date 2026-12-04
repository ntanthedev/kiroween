// Feature: investigation-room, Property 4: An open Overlay accepts no movement or look input
//
// For all Engine states reached by legal Action sequences from the real reducer
// (using the Engine's own fixtures) where some Overlay is open (`getPhase` is
// ACT1 with a local Overlay flag set, or ACT2), and for all held-key sets and
// mouse deltas applied in that state, the Camera's position and rotation after
// one frame equal the Camera's position and rotation before it.
//
// **Validates: Requirements 11.5, 9.1, 9.4**
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  closeDeductionBoard,
  createStore,
  getPhase,
  openDeductionBoard,
  type Action,
  type EngineState,
} from '../../engine';
import { sequenceArb } from '../../engine/__fixtures__/arbitraries';
import { applyAll, reachAct1, reachAllClues } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type OverlayKind, type PointerLockPort } from '../../interaction/channel';
import type { PointerLockState } from '../../interaction/pointerLock';
import { readInputMode } from '../hooks';
import {
  applyRigKeyDown,
  applyRigMouseMove,
  canReadRigInput,
  createRigState,
  stepPlayerRig,
  type CameraLike,
} from '../PlayerRig';
import { DESK, EYE_HEIGHT, PLAYER_RADIUS, ROOM_BOUNDS } from '../room/layout';

const NUM_RUNS = 200;
const TIMEOUT_MS = 60_000;

const OVERLAY_KINDS: readonly OverlayKind[] = ['OBJ_01', 'WASTEBASKET', 'CABINET', 'LAPTOP', 'PHONE', 'NOTEBOOK'];
const WALK_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'] as const;
const R = PLAYER_RADIUS;
const EPS = 1e-9;

const overlapsDesk = (x: number, z: number): boolean =>
  x + R > DESK.box.minX + EPS &&
  x - R < DESK.box.maxX - EPS &&
  z + R > DESK.box.minZ + EPS &&
  z - R < DESK.box.maxZ - EPS;

const validPoseArb = fc
  .record({
    x: fc.double({ min: ROOM_BOUNDS.minX + R, max: ROOM_BOUNDS.maxX - R, noNaN: true }),
    z: fc.double({ min: ROOM_BOUNDS.minZ + R, max: ROOM_BOUNDS.maxZ - R, noNaN: true }),
    yawDeg: fc.double({ min: 0, max: 360, maxExcluded: true, noNaN: true }),
    pitchDeg: fc.double({ min: -85, max: 85, noNaN: true }),
  })
  .filter(({ x, z }) => !overlapsDesk(x, z));

const inputFrameArb = fc.record({
  keys: fc.subarray([...WALK_KEYS], { minLength: 1 }),
  dx: fc.double({ min: -500, max: 500, noNaN: true }),
  dy: fc.double({ min: -500, max: 500, noNaN: true }),
  deltaSec: fc.double({ min: 0.001, max: 0.1, noNaN: true }),
});

const overlayKindArb = fc.constantFrom<OverlayKind>(...OVERLAY_KINDS);

function createFakeCamera() {
  const pos = { x: 0, y: EYE_HEIGHT, z: 0 };
  const rot = { order: 'YXZ', x: 0, y: 0, z: 0 };
  let writes = 0;
  const camera: CameraLike = {
    position: {
      set(x, y, z) {
        pos.x = x;
        pos.y = y;
        pos.z = z;
        writes += 1;
      },
    },
    rotation: {
      get order() {
        return rot.order;
      },
      set order(value: string) {
        rot.order = value;
      },
      set(x, y, z) {
        rot.x = x;
        rot.y = y;
        rot.z = z;
        writes += 1;
      },
    },
  };
  return { camera, pos, rot, writes: () => writes, resetWrites: () => void (writes = 0) };
}

function createFakePort() {
  let requests = 0;
  let exits = 0;
  const port: PointerLockPort = {
    request: () => void (requests += 1),
    exit: () => void (exits += 1),
  };
  return { port, requests: () => requests, exits: () => exits };
}

/** Reaches an ACT1 or ACT2 state through a generated legal Action sequence. */
function reachOverlayEligibleState(base: 'ACT1' | 'ALL_CLUES', actions: readonly Action[], wantAct2: boolean): EngineState {
  const start = base === 'ACT1' ? reachAct1() : reachAllClues();
  let state = applyAll(start, actions).state;
  const phase = getPhase(state);
  if (phase !== 'ACT1' && phase !== 'ACT2') {
    state = base === 'ACT1' ? reachAct1() : reachAllClues();
  }
  if (wantAct2 && getPhase(state) === 'ACT1') {
    state = applyAll(state, [openDeductionBoard()]).state;
  } else if (!wantAct2 && getPhase(state) === 'ACT2') {
    state = applyAll(state, [closeDeductionBoard()]).state;
  }
  return state;
}

describe('Property 4: An open Overlay accepts no movement or look input', () => {
  test.prop(
    [
      fc.constantFrom<'ACT1' | 'ALL_CLUES'>('ACT1', 'ALL_CLUES'),
      sequenceArb,
      fc.boolean(),
      overlayKindArb,
      validPoseArb,
      inputFrameArb,
      fc.boolean(),
      fc.boolean(),
    ],
    { numRuns: NUM_RUNS },
  )(
    'in ACT1 with an open Overlay or in ACT2, opening releases lock and one frame of PlayerRig leaves pose and camera unchanged',
    (base, actions, wantAct2, overlayKind, startPose, frame, pauseOpen, transitionPlaying) => {
      const state = reachOverlayEligibleState(base, actions, wantAct2);
      const store = createStore(state);
      const fakePort = createFakePort();
      const { channel } = createInteractionChannel(store, fakePort.port);

      // Start locked while in ACT1 Room_Mode, then open the Overlay (or move to ACT2).
      if (getPhase(store.getState()) === 'ACT1') {
        channel.pointerLock.request();
        channel.pointerLock.onLockChange(true);
        channel.overlay.set(overlayKind);
      }
      if (pauseOpen) channel.pause.open();
      if (transitionPlaying) channel.transitionPlaying.set(true);

      const phase = getPhase(store.getState());
      const inputMode = readInputMode({ store, channel });
      const lockState = channel.pointerLock.get();

      // R9.4 / R11.5: lock is released and input mode is never 'room'.
      expect(lockState).toBe('unlocked');
      expect(inputMode).not.toBe('room');
      expect(canReadRigInput(phase, lockState, inputMode)).toBe(false);
      // Even if a stale 'locked' status were observed, the gate still blocks input.
      expect(canReadRigInput(phase, 'locked', inputMode)).toBe(false);

      // A late Pointer Lock grant arriving while the Overlay/ACT2 is open is rejected (R9.12).
      const exitsBefore = fakePort.exits();
      channel.pointerLock.onLockChange(true);
      expect(channel.pointerLock.get()).toBe('unlocked');
      expect(fakePort.exits()).toBe(exitsBefore + 1);

      // Place rig at startPose and sync the camera once before testing the blocked frame.
      const rig = createRigState();
      rig.x = startPose.x;
      rig.z = startPose.z;
      rig.yawDeg = startPose.yawDeg;
      rig.pitchDeg = startPose.pitchDeg;
      rig.entry = 'done';
      rig.cameraSynced = false;

      const fakeCam = createFakeCamera();
      stepPlayerRig(rig, {
        phase,
        pointerLock: 'unlocked',
        inputMode,
        deltaSec: frame.deltaSec,
        elapsedSec: 1.0,
        camera: fakeCam.camera,
        setTransitionPlaying: () => {},
      });
      expect(rig.cameraSynced).toBe(true);
      fakeCam.resetWrites();

      const posBefore = { ...fakeCam.pos };
      const rotBefore = { ...fakeCam.rot };
      const rigBefore = { x: rig.x, z: rig.z, yawDeg: rig.yawDeg, pitchDeg: rig.pitchDeg };

      // Attempt key presses and mouse movement against both actual 'unlocked' and hypothetical 'locked'.
      for (const lock of [lockState, 'locked' as PointerLockState]) {
        rig.held.clear();
        rig.lookX = 0;
        rig.lookY = 0;
        for (const key of frame.keys) applyRigKeyDown(rig, key, phase, lock, inputMode);
        applyRigMouseMove(rig, frame.dx, frame.dy, phase, lock, inputMode);
        expect(rig.held.size).toBe(0);
        expect(rig.lookX).toBe(0);
        expect(rig.lookY).toBe(0);

        // Even if keys/deltas were still buffered when the Overlay opened, stepping leaves pose unchanged.
        for (const key of frame.keys) rig.held.add(key);
        rig.lookX = frame.dx;
        rig.lookY = frame.dy;

        stepPlayerRig(rig, {
          phase,
          pointerLock: lock,
          inputMode,
          deltaSec: frame.deltaSec,
          elapsedSec: 1.5,
          camera: fakeCam.camera,
          setTransitionPlaying: () => {},
        });

        expect({ x: rig.x, z: rig.z, yawDeg: rig.yawDeg, pitchDeg: rig.pitchDeg }).toEqual(rigBefore);
        expect(fakeCam.pos).toEqual(posBefore);
        expect(fakeCam.rot).toEqual(rotBefore);
        expect(fakeCam.writes()).toBe(0);
      }
    },
    TIMEOUT_MS,
  );

  test.prop(
    [
      validPoseArb,
      fc.double({ min: 20, max: 200, noNaN: true }),
      fc.double({ min: 0.01, max: 0.1, noNaN: true }),
    ],
    { numRuns: 100 },
  )(
    'control (non-vacuity): in ACT1 Room_Mode with Pointer_Lock held, the same PlayerRig frame does change the pose',
    (startPose, dx, deltaSec) => {
      const store = createStore(reachAct1());
      const { channel } = createInteractionChannel(store);
      channel.pointerLock.request();
      channel.pointerLock.onLockChange(true);
      expect(channel.pointerLock.get()).toBe('locked');
      expect(readInputMode({ store, channel })).toBe('room');

      const rig = createRigState();
      rig.x = startPose.x;
      rig.z = startPose.z;
      rig.yawDeg = startPose.yawDeg;
      rig.pitchDeg = startPose.pitchDeg;
      rig.entry = 'done';
      rig.cameraSynced = true;

      const fakeCam = createFakeCamera();
      applyRigMouseMove(rig, dx, 0, 'ACT1', 'locked', 'room');
      stepPlayerRig(rig, {
        phase: 'ACT1',
        pointerLock: 'locked',
        inputMode: 'room',
        deltaSec,
        elapsedSec: 1.0,
        camera: fakeCam.camera,
        setTransitionPlaying: () => {},
      });

      expect(rig.yawDeg).not.toBe(startPose.yawDeg);
      expect(fakeCam.writes()).toBeGreaterThan(0);
    },
    TIMEOUT_MS,
  );
});
