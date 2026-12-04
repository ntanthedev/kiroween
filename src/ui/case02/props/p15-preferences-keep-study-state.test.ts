// Feature: case-02-investigation-study, Property 15: Live `Language` and `Reduce_Effects` toggles preserve Case #02 run state, open overlay, and camera pose
//
// **Validates: Requirements 9.10, 15.2, 16.1, 16.2**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { createCase02BridgeStore } from '../../../app/case02Bridge';
import { createStore, setLanguage, setReduceEffects } from '../../../engine';
import { reachAct1 } from '../../../engine/__fixtures__/reach';
import {
  createCase02Store,
  getCase02LifecyclePhase,
  getCase02Preferences,
  openCase02Board,
  setCase02Language,
  setCase02ReduceEffects,
} from '../../../engine/case02';
import {
  ALL_EVIDENCE_ACTIONS,
  reachCase02Act1,
  runCase02Actions,
} from '../../../engine/case02/__fixtures__/reach';
import { createInteractionChannel, type OverlayKind } from '../../../interaction/channel';
import type { CameraLike } from '../../../world/PlayerRig';
import {
  CASE02_NAMED_COLLIDERS,
  CASE02_PLAYER_RADIUS,
  CASE02_ROOM_BOUNDS,
} from '../../../world/case02/case02Layout';
import {
  createCase02RigState,
  readCase02InputMode,
  stepCase02PlayerRig,
} from '../../../world/case02/Case02PlayerRig';

const BASE_CASE01_ACT1 = reachAct1();
const BASE_CASE02_ACT1 = reachCase02Act1();

const R = CASE02_PLAYER_RADIUS;
const EPS = 1e-9;
const OVERLAYS: readonly (OverlayKind | null)[] = [
  null,
  'OBJ_01',
  'WASTEBASKET',
  'CABINET',
  'LAPTOP',
  'PHONE',
  'NOTEBOOK',
];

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

const prefToggleArb = fc.oneof(
  fc.record({
    source: fc.constantFrom('case02' as const, 'bridge' as const),
    kind: fc.constant('lang' as const),
    lang: fc.constantFrom('EN' as const, 'VI' as const),
  }),
  fc.record({
    source: fc.constantFrom('case02' as const, 'bridge' as const),
    kind: fc.constant('reduce' as const),
    on: fc.boolean(),
  }),
);

function createDummyCamera(): CameraLike {
  const rot = { order: 'XYZ' };
  return {
    position: { set: () => undefined },
    rotation: {
      get order() {
        return rot.order;
      },
      set order(v: string) {
        rot.order = v;
      },
      set: () => undefined,
    },
  };
}

describe('Property 15: Live Language and Reduce_Effects toggles preserve Case #02 run state, open overlay, and camera pose', () => {
  test.prop(
    [
      fc.integer({ min: 0, max: ALL_EVIDENCE_ACTIONS.length }),
      fc.boolean(),
      fc.constantFrom(...OVERLAYS),
      fc.boolean(),
      poseArb,
      fc.array(prefToggleArb, { minLength: 1, maxLength: 20 }),
    ],
    { numRuns: 120 },
  )(
    'toggling language and reduceEffects keeps state.active reference-identical, preserves overlay & pointerLock, and keeps camera pose unchanged',
    (evidencePrefix, inAct2, chosenOverlay, requestLockInRoom, initialPose, toggles) => {
      const startState = runCase02Actions(
        BASE_CASE02_ACT1,
        ALL_EVIDENCE_ACTIONS.slice(0, evidencePrefix),
      ).state;

      const case01Store = createStore(BASE_CASE01_ACT1);
      const case02Store = createCase02Store(startState);
      const bridgeStore = createCase02BridgeStore(case01Store, case02Store);
      const { channel } = createInteractionChannel(bridgeStore);

      if (inAct2) {
        case02Store.dispatch(openCase02Board());
      } else if (chosenOverlay !== null) {
        channel.overlay.set(chosenOverlay);
      } else if (requestLockInRoom) {
        channel.pointerLock.request();
        channel.pointerLock.onLockChange(true);
      }

      const rig = createCase02RigState();
      rig.x = initialPose.x;
      rig.z = initialPose.z;
      rig.yawDeg = initialPose.yawDeg;
      rig.pitchDeg = initialPose.pitchDeg;
      rig.entry = 'done';

      const camera = createDummyCamera();

      // Settle one idle frame before toggling preferences (matching p10-board-pose-keep.test.ts)
      stepCase02PlayerRig(rig, {
        phase: getCase02LifecyclePhase(case02Store.getState()),
        pointerLock: channel.pointerLock.get(),
        inputMode: readCase02InputMode(case02Store, channel),
        deltaSec: 1 / 60,
        elapsedSec: 1.0,
        camera,
        setTransitionPlaying: channel.transitionPlaying.set,
      });

      const beforeActive = case02Store.getState().active;
      const beforeOverlay = channel.overlay.get();
      const beforeLock = channel.pointerLock.get();
      const settledPose = {
        x: rig.x,
        z: rig.z,
        yawDeg: rig.yawDeg,
        pitchDeg: rig.pitchDeg,
      };

      let expectedLang = getCase02Preferences(case02Store.getState()).language;
      let expectedReduce = getCase02Preferences(case02Store.getState()).reduceEffects;

      for (const toggle of toggles) {
        if (toggle.kind === 'lang') {
          expectedLang = toggle.lang;
          if (toggle.source === 'case02') case02Store.dispatch(setCase02Language(toggle.lang));
          else bridgeStore.dispatch(setLanguage(toggle.lang));
        } else {
          expectedReduce = toggle.on;
          if (toggle.source === 'case02') case02Store.dispatch(setCase02ReduceEffects(toggle.on));
          else bridgeStore.dispatch(setReduceEffects(toggle.on));
        }

        stepCase02PlayerRig(rig, {
          phase: getCase02LifecyclePhase(case02Store.getState()),
          pointerLock: channel.pointerLock.get(),
          inputMode: readCase02InputMode(case02Store, channel),
          deltaSec: 1 / 60,
          elapsedSec: 2.0,
          camera,
          setTransitionPlaying: channel.transitionPlaying.set,
        });
      }

      expect(Object.is(case02Store.getState().active, beforeActive)).toBe(true);
      expect(getCase02Preferences(case02Store.getState()).language).toBe(expectedLang);
      expect(getCase02Preferences(case02Store.getState()).reduceEffects).toBe(expectedReduce);
      expect(channel.overlay.get()).toBe(beforeOverlay);
      expect(channel.pointerLock.get()).toBe(beforeLock);
      expect(Object.is(rig.x, settledPose.x)).toBe(true);
      expect(Object.is(rig.z, settledPose.z)).toBe(true);
      expect(Object.is(rig.yawDeg, settledPose.yawDeg)).toBe(true);
      expect(Object.is(rig.pitchDeg, settledPose.pitchDeg)).toBe(true);
    },
    30_000,
  );
});
