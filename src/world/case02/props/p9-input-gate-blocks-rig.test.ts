// Feature: case-02-investigation-study, Property 9: Input gating blocks movement, look, and penlight outside `Controls_Active`
//
// **Validates: Requirements 1.5, 6.2, 6.6, 7.1, 8.2, 15.4**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { createCase02BridgeStore } from '../../../app/case02Bridge';
import { createStore } from '../../../engine';
import { reachAct1 } from '../../../engine/__fixtures__/reach';
import {
  confirmCase02Restart,
  createCase02Store,
  getCase02LifecyclePhase,
  openCase02Board,
  pressCase02Reconstruct,
  proceedToCase02Debrief,
  requestCase02Restart,
  type Case02Store,
} from '../../../engine/case02';
import {
  bootCase02Engine,
  reachCase02Act1,
  reachCase02Act2Solved,
  reachCase02Act3Outcome,
  reachCase02Briefing,
} from '../../../engine/case02/__fixtures__/reach';
import {
  getCase02PenlightOn,
  setCase02PenlightOn,
} from '../../../interaction/case02PenlightState';
import { createInteractionChannel, type OverlayKind } from '../../../interaction/channel';
import type { PointerLockState } from '../../../interaction/pointerLock';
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
  canReadCase02RigInput,
  createCase02RigState,
  readCase02InputMode,
  stepCase02PlayerRig,
} from '../Case02PlayerRig';
import { handleCase02PenlightKeyDown } from '../InvestigatorPenlightRig';

const R = CASE02_PLAYER_RADIUS;
const EPS = 1e-9;
const WALK_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'] as const;
const OVERLAY_KINDS: readonly OverlayKind[] = [
  'OBJ_01',
  'WASTEBASKET',
  'CABINET',
  'LAPTOP',
  'PHONE',
  'NOTEBOOK',
];

type BlockReason =
  | { readonly kind: 'overlay'; readonly overlay: OverlayKind }
  | { readonly kind: 'phase'; readonly target: 'IDLE' | 'CASE_BRIEFING' | 'ACT2' | 'ACT3' | 'ACT4' }
  | { readonly kind: 'pauseOpen' }
  | { readonly kind: 'restartConfirmation' }
  | { readonly kind: 'transitionPlaying' }
  | { readonly kind: 'pointerLock'; readonly lock: Exclude<PointerLockState, 'locked'> };

function isClear(x: number, z: number): boolean {
  return !CASE02_NAMED_COLLIDERS.some(
    ({ box }) =>
      x + R > box.minX + EPS &&
      x - R < box.maxX - EPS &&
      z + R > box.minZ + EPS &&
      z - R < box.maxZ - EPS,
  );
}

const validPoseArb = fc
  .record({
    x: fc.double({ min: CASE02_ROOM_BOUNDS.minX + R, max: CASE02_ROOM_BOUNDS.maxX - R, noNaN: true }),
    z: fc.double({ min: CASE02_ROOM_BOUNDS.minZ + R, max: CASE02_ROOM_BOUNDS.maxZ - R, noNaN: true }),
    yawDeg: fc.double({ min: 0, max: 359.999, noNaN: true }),
    pitchDeg: fc.double({ min: -85, max: 85, noNaN: true }),
  })
  .filter(({ x, z }) => isClear(x, z));

const blockReasonArb: fc.Arbitrary<BlockReason> = fc.oneof(
  fc.constantFrom(...OVERLAY_KINDS).map((overlay) => ({ kind: 'overlay', overlay }) as const),
  fc
    .constantFrom('IDLE', 'CASE_BRIEFING', 'ACT2', 'ACT3', 'ACT4')
    .map((target) => ({ kind: 'phase', target }) as const),
  fc.constant({ kind: 'pauseOpen' } as const),
  fc.constant({ kind: 'restartConfirmation' } as const),
  fc.constant({ kind: 'transitionPlaying' } as const),
  fc.constantFrom('unlocked' as const, 'pending' as const).map(
    (lock) => ({ kind: 'pointerLock', lock }) as const,
  ),
);

function createMockCamera(): CameraLike {
  const rot = { order: 'YXZ', x: 0, y: 0, z: 0 };
  return {
    position: { set: () => undefined },
    rotation: {
      get order() {
        return rot.order;
      },
      set order(v: string) {
        rot.order = v;
      },
      set: (x, y, z) => {
        rot.x = x;
        rot.y = y;
        rot.z = z;
      },
    },
  };
}

function buildScenario(reason: BlockReason): {
  case02Store: Case02Store;
  channel: ReturnType<typeof createInteractionChannel>['channel'];
  effectiveLock: PointerLockState;
} {
  const c1Store = createStore(reachAct1());
  let initial = reachCase02Act1();
  if (reason.kind === 'phase') {
    if (reason.target === 'IDLE') initial = bootCase02Engine();
    else if (reason.target === 'CASE_BRIEFING') initial = reachCase02Briefing();
    else if (reason.target === 'ACT2') initial = reachCase02Act2Solved();
    else if (reason.target === 'ACT3') initial = reachCase02Act3Outcome('CALL_EMILY');
    else {
      const s = createCase02Store(reachCase02Act3Outcome('CALL_EMILY'));
      s.dispatch(proceedToCase02Debrief());
      initial = s.getState();
    }
  }

  const case02Store = createCase02Store(initial);
  const bridgeStore = createCase02BridgeStore(c1Store, case02Store);
  const { channel } = createInteractionChannel(bridgeStore);

  let effectiveLock: PointerLockState = 'locked';
  if (reason.kind === 'overlay') {
    channel.overlay.set(reason.overlay);
    effectiveLock = channel.pointerLock.get();
  } else if (reason.kind === 'pauseOpen') {
    channel.pause.open();
    effectiveLock = channel.pointerLock.get();
  } else if (reason.kind === 'restartConfirmation') {
    case02Store.dispatch(requestCase02Restart());
  } else if (reason.kind === 'transitionPlaying') {
    channel.transitionPlaying.set(true);
    effectiveLock = channel.pointerLock.get();
  } else if (reason.kind === 'pointerLock') {
    if (reason.lock === 'pending') channel.pointerLock.request();
    effectiveLock = channel.pointerLock.get();
  } else if (reason.kind === 'phase') {
    // Even if a stale 'locked' flag were passed on non-ACT1 phases, rig must block it
    effectiveLock = 'locked';
  }

  // Silence unused import lint while keeping full lifecycle actions exercised
  void openCase02Board;
  void pressCase02Reconstruct;
  void confirmCase02Restart;

  return { case02Store, channel, effectiveLock };
}

describe('Property 9: input gating blocks movement, look, and penlight outside Controls_Active', () => {
  test.prop(
    [
      validPoseArb,
      blockReasonArb,
      fc.subarray([...WALK_KEYS], { minLength: 1 }),
      fc.double({ min: -400, max: 400, noNaN: true }),
      fc.double({ min: -400, max: 400, noNaN: true }),
      fc.double({ min: 0.004, max: 0.1, noNaN: true }),
      fc.boolean(),
      fc.boolean(),
    ],
    { numRuns: 150 },
  )(
    'applies zero WASD displacement, zero mouse-look rotation, clears held keys, and ignores KeyF outside Controls_Active',
    (pose, reason, keys, dx, dy, deltaSec, initialPenlight, repeat) => {
      const { case02Store, channel, effectiveLock } = buildScenario(reason);
      const phase = getCase02LifecyclePhase(case02Store.getState());
      const inputMode = readCase02InputMode(case02Store, channel);
      const controlsActive = canReadCase02RigInput(phase, effectiveLock, inputMode);

      expect(controlsActive).toBe(false);

      const rig = createCase02RigState();
      rig.x = pose.x;
      rig.z = pose.z;
      rig.yawDeg = pose.yawDeg;
      rig.pitchDeg = pose.pitchDeg;
      rig.entry = 'done';
      rig.cameraSynced = true;
      // Pre-populate a stuck key to verify R6.6 clears it when Controls_Active is false
      rig.held.add('KeyW');

      for (const code of keys) {
        applyCase02RigKeyDown(rig, code, phase, effectiveLock, inputMode);
      }
      applyCase02RigMouseMove(rig, dx, dy, phase, effectiveLock, inputMode);

      const camera = createMockCamera();
      stepCase02PlayerRig(rig, {
        phase,
        pointerLock: effectiveLock,
        inputMode,
        deltaSec,
        elapsedSec: 2.0,
        camera,
        setTransitionPlaying: () => undefined,
      });

      expect(Object.is(rig.x, pose.x)).toBe(true);
      expect(Object.is(rig.z, pose.z)).toBe(true);
      expect(Object.is(rig.yawDeg, pose.yawDeg)).toBe(true);
      expect(Object.is(rig.pitchDeg, pose.pitchDeg)).toBe(true);
      expect(rig.held.size).toBe(0);
      expect(CASE02_EYE_HEIGHT).toBe(1.6);

      // Penlight KeyF gate leaves penlight state untouched outside Controls_Active
      setCase02PenlightOn(initialPenlight);
      const handled = handleCase02PenlightKeyDown('KeyF', repeat, controlsActive);
      expect(handled).toBe(false);
      expect(getCase02PenlightOn()).toBe(initialPenlight);
    },
  );
});
