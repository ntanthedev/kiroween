// Feature: case-02-investigation-study, Property 10: `ACT1 <-> ACT2` Corkboard round-trip preserves exact camera pose
//
// **Validates: Requirements 6.7, 14.1**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { createCase02BridgeStore } from '../../../app/case02Bridge';
import { createStore } from '../../../engine';
import { reachAct1 } from '../../../engine/__fixtures__/reach';
import {
  closeCase02Board,
  createCase02Store,
  getCase02LifecyclePhase,
  openCase02Board,
  requestCase02Hint,
  submitHypothesis,
} from '../../../engine/case02';
import { ALL_EVIDENCE_ACTIONS, reachCase02Act1, runCase02Actions } from '../../../engine/case02/__fixtures__/reach';
import { createInteractionChannel } from '../../../interaction/channel';
import type { CameraLike } from '../../PlayerRig';
import {
  CASE02_EYE_HEIGHT,
  CASE02_NAMED_COLLIDERS,
  CASE02_PLAYER_RADIUS,
  CASE02_ROOM_BOUNDS,
} from '../case02Layout';
import {
  applyCase02RigKeyDown,
  applyCase02RigMouseMove,
  createCase02RigState,
  readCase02InputMode,
  stepCase02PlayerRig,
} from '../Case02PlayerRig';

const R = CASE02_PLAYER_RADIUS;
const EPS = 1e-9;
const WALK_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'] as const;

function isClear(x: number, z: number): boolean {
  return !CASE02_NAMED_COLLIDERS.some(
    ({ box }) =>
      x + R > box.minX + EPS &&
      x - R < box.maxX - EPS &&
      z + R > box.minZ + EPS &&
      z - R < box.maxZ - EPS,
  );
}

const poseArb = fc
  .record({
    x: fc.double({ min: CASE02_ROOM_BOUNDS.minX + R, max: CASE02_ROOM_BOUNDS.maxX - R, noNaN: true }),
    z: fc.double({ min: CASE02_ROOM_BOUNDS.minZ + R, max: CASE02_ROOM_BOUNDS.maxZ - R, noNaN: true }),
    yawDeg: fc.double({ min: 0, max: 359.999, noNaN: true }),
    pitchDeg: fc.double({ min: -85, max: 85, noNaN: true }),
  })
  .filter(({ x, z }) => isClear(x, z));

const boardFrameArb = fc.record({
  keys: fc.subarray([...WALK_KEYS]),
  dx: fc.double({ min: -300, max: 300, noNaN: true }),
  dy: fc.double({ min: -300, max: 300, noNaN: true }),
  deltaSec: fc.double({ min: 0.005, max: 0.1, noNaN: true }),
  dispatchHint: fc.boolean(),
  submitH1: fc.boolean(),
});

function createRecordingCamera() {
  const pos = { x: 0, y: 0, z: 0 };
  const rot = { order: 'XYZ', x: 0, y: 0, z: 0 };
  const camera: CameraLike = {
    position: {
      set(x, y, z) {
        pos.x = x;
        pos.y = y;
        pos.z = z;
      },
    },
    rotation: {
      get order() {
        return rot.order;
      },
      set order(v: string) {
        rot.order = v;
      },
      set(x, y, z) {
        rot.x = x;
        rot.y = y;
        rot.z = z;
      },
    },
  };
  return { camera, pos, rot };
}

describe('Property 10: ACT1 <-> ACT2 Corkboard round-trip preserves exact camera pose', () => {
  test.prop(
    [
      poseArb,
      fc.integer({ min: 0, max: ALL_EVIDENCE_ACTIONS.length }),
      fc.array(boardFrameArb, { minLength: 1, maxLength: 25 }),
    ],
    { numRuns: 150 },
  )(
    'opening Case02Board (ACT1 -> ACT2), stepping frames with inputs, and closing (ACT2 -> ACT1) keeps pose bit-identical',
    (initialPose, evidencePrefixCount, boardFrames) => {
      const startState = runCase02Actions(
        reachCase02Act1(),
        ALL_EVIDENCE_ACTIONS.slice(0, evidencePrefixCount),
      ).state;

      const case01Store = createStore(reachAct1());
      const case02Store = createCase02Store(startState);
      const bridgeStore = createCase02BridgeStore(case01Store, case02Store);
      const { channel } = createInteractionChannel(bridgeStore);

      // Acquire Pointer Lock in ACT1 Room_Mode
      channel.pointerLock.request();
      channel.pointerLock.onLockChange(true);
      expect(channel.pointerLock.get()).toBe('locked');

      const rig = createCase02RigState();
      rig.x = initialPose.x;
      rig.z = initialPose.z;
      rig.yawDeg = initialPose.yawDeg;
      rig.pitchDeg = initialPose.pitchDeg;
      rig.entry = 'done';
      rig.cameraSynced = false;

      const cam = createRecordingCamera();
      let elapsedSec = 1.0;

      // Sync camera in ACT1 before opening board
      stepCase02PlayerRig(rig, {
        phase: getCase02LifecyclePhase(case02Store.getState()),
        pointerLock: channel.pointerLock.get(),
        inputMode: readCase02InputMode(case02Store, channel),
        deltaSec: 1 / 60,
        elapsedSec,
        camera: cam.camera,
        setTransitionPlaying: channel.transitionPlaying.set,
      });

      const beforeRigPose = {
        x: rig.x,
        z: rig.z,
        yawDeg: rig.yawDeg,
        pitchDeg: rig.pitchDeg,
      };
      const beforePos = { ...cam.pos };
      const beforeRot = { ...cam.rot };

      // Transition ACT1 -> ACT2 (Corkboard open)
      case02Store.dispatch(openCase02Board());
      expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
      expect(channel.pointerLock.get()).toBe('unlocked');

      // Step arbitrary frames and dispatches while on the Corkboard
      for (const frame of boardFrames) {
        if (frame.dispatchHint) case02Store.dispatch(requestCase02Hint());
        if (frame.submitH1) {
          case02Store.dispatch(
            submitHypothesis({
              hypothesisId: 'H1',
              verdict: 'REFUTED',
              evidenceIds: ['E1', 'E2'],
            }),
          );
        }

        const phase = getCase02LifecyclePhase(case02Store.getState());
        const lock = channel.pointerLock.get();
        const mode = readCase02InputMode(case02Store, channel);

        for (const key of frame.keys) {
          applyCase02RigKeyDown(rig, key, phase, lock, mode);
        }
        applyCase02RigMouseMove(rig, frame.dx, frame.dy, phase, lock, mode);
        elapsedSec += frame.deltaSec;

        stepCase02PlayerRig(rig, {
          phase,
          pointerLock: lock,
          inputMode: mode,
          deltaSec: frame.deltaSec,
          elapsedSec,
          camera: cam.camera,
          setTransitionPlaying: channel.transitionPlaying.set,
        });
      }

      // Close Corkboard (ACT2 -> ACT1) and step one frame prior to any new WASD input
      case02Store.dispatch(closeCase02Board());
      expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT1');

      stepCase02PlayerRig(rig, {
        phase: getCase02LifecyclePhase(case02Store.getState()),
        pointerLock: channel.pointerLock.get(),
        inputMode: readCase02InputMode(case02Store, channel),
        deltaSec: 1 / 60,
        elapsedSec: elapsedSec + 1 / 60,
        camera: cam.camera,
        setTransitionPlaying: channel.transitionPlaying.set,
      });

      expect(Object.is(rig.x, beforeRigPose.x)).toBe(true);
      expect(Object.is(rig.z, beforeRigPose.z)).toBe(true);
      expect(Object.is(rig.yawDeg, beforeRigPose.yawDeg)).toBe(true);
      expect(Object.is(rig.pitchDeg, beforeRigPose.pitchDeg)).toBe(true);
      expect(cam.pos).toEqual({ x: beforePos.x, y: CASE02_EYE_HEIGHT, z: beforePos.z });
      expect(cam.rot).toEqual(beforeRot);
    },
  );
});
