// Feature: case-02-investigation-study, Property 16: Synchronous `ACT3_Handoff` cleanup invariant
//
// **Validates: Requirements 1.1, 1.2, 1.3**

import { fc, test } from '@fast-check/vitest';
import { describe, expect, vi } from 'vitest';
import { createCase02BridgeStore } from '../../../app/case02Bridge';
import { createStore } from '../../../engine';
import { reachAct1 } from '../../../engine/__fixtures__/reach';
import {
  createCase02Store,
  getCase02LifecyclePhase,
  getCase02RunId,
  pressCase02Reconstruct,
  setCase02Language,
  setCase02ReduceEffects,
  type Case02LifecyclePhase,
  type Case02Store,
} from '../../../engine/case02';
import { reachCase02Act2Solved } from '../../../engine/case02/__fixtures__/reach';
import {
  createInteractionChannel,
  type InteractionChannel,
  type OverlayKind,
  type PointerLockPort,
} from '../../../interaction/channel';
import { PRESSURE_OFF, type PressureWriter } from '../../../interaction/presentationContract';
import type { PointId } from '../../../interaction/targetGeometry';
import type { UiSound } from '../../sound';
import type { Case02WorldSound } from '../../../world/case02/sound';

const TARGETS: readonly (PointId | null)[] = [
  null,
  'OBJ_01',
  'OBJ_02',
  'OBJ_03',
  'OBJ_04',
  'OBJ_05',
  'OBJ_06',
];

const OVERLAYS: readonly (OverlayKind | null)[] = [
  null,
  'OBJ_01',
  'WASTEBASKET',
  'CABINET',
  'LAPTOP',
  'PHONE',
  'NOTEBOOK',
];

/**
 * Mirrors Case02RoomSession's synchronous ACT1|ACT2 -> ACT3 handoff listener (R1.2, design §7),
 * verifying cleanup completes within the synchronous notification cycle before any ACT3 consumer reads.
 */
function attachSynchronousAct3Handoff(deps: {
  case02Store: Case02Store;
  channel: InteractionChannel;
  port: PointerLockPort & { readonly isBrowserLocked: () => boolean };
  pressureWriter: PressureWriter;
  uiSound: UiSound;
  worldSound: Case02WorldSound;
}): () => void {
  let prevPhase: Case02LifecyclePhase = getCase02LifecyclePhase(deps.case02Store.getState());
  return deps.case02Store.subscribe(() => {
    const state = deps.case02Store.getState();
    const nextPhase = getCase02LifecyclePhase(state);
    const wasRoom = prevPhase === 'ACT1' || prevPhase === 'ACT2';
    prevPhase = nextPhase;
    if (wasRoom && nextPhase === 'ACT3') {
      const runId = getCase02RunId(state);
      deps.channel.pointerLock.release();
      if (deps.port.isBrowserLocked()) deps.port.exit();
      deps.channel.target.set(null);
      deps.channel.overlay.set(null);
      deps.channel.transitionPlaying.set(false);
      deps.pressureWriter.set(runId, PRESSURE_OFF);
      deps.worldSound.stopAll();
      deps.uiSound.stopAll();
    }
  });
}

describe('Property 16: Synchronous ACT3_Handoff cleanup invariant', () => {
  test.prop(
    [
      fc.constantFrom(...TARGETS),
      fc.constantFrom(...OVERLAYS),
      fc.boolean(),
      fc.boolean(),
      fc.integer({ min: 400, max: 1400 }),
      fc.boolean(),
      fc.constantFrom('EN' as const, 'VI' as const),
      fc.boolean(),
      fc.integer({ min: 1, max: 4 }),
    ],
    { numRuns: 120 },
  )(
    'pressCase02Reconstruct() synchronously releases Pointer_Lock, clears target/overlay/transition/pressure, and stops world+UI sounds before ACT3 renders',
    (
      initialTarget,
      initialOverlay,
      initialTransition,
      initialPressureOn,
      pressurePeriodMs,
      browserLocked,
      language,
      reduceEffects,
      reconstructAttempts,
    ) => {
      const case01Store = createStore(reachAct1());
      const case02Store = createCase02Store(reachCase02Act2Solved());
      case02Store.dispatch(setCase02Language(language));
      case02Store.dispatch(setCase02ReduceEffects(reduceEffects));

      let nativeLocked = browserLocked;
      const port = {
        request: vi.fn(() => {
          nativeLocked = true;
        }),
        exit: vi.fn(() => {
          nativeLocked = false;
        }),
        isBrowserLocked: () => nativeLocked,
      };

      const bridgeStore = createCase02BridgeStore(case01Store, case02Store);
      const { channel, writers } = createInteractionChannel(bridgeStore, port);
      const runId = getCase02RunId(case02Store.getState());

      channel.target.set(initialTarget);
      channel.overlay.set(initialOverlay);
      channel.transitionPlaying.set(initialTransition);
      if (initialPressureOn) {
        writers.pressure.set(runId, { on: true, periodMs: pressurePeriodMs });
      }

      const uiSound: UiSound = {
        play: vi.fn<UiSound['play']>(),
        stopAll: vi.fn<UiSound['stopAll']>(),
      };
      const worldSound: Case02WorldSound = {
        play: vi.fn<Case02WorldSound['play']>(),
        stopAll: vi.fn<Case02WorldSound['stopAll']>(),
      };

      const detachHandoff = attachSynchronousAct3Handoff({
        case02Store,
        channel,
        port,
        pressureWriter: writers.pressure,
        uiSound,
        worldSound,
      });

      // Downstream subscriber simulating React/ACT3 reading state in the same synchronous notification cycle
      let observedAtFirstAct3Notification: {
        pointerLock: string;
        nativeLocked: boolean;
        target: PointId | null;
        overlay: OverlayKind | null;
        transitionPlaying: boolean;
        pressureOn: boolean;
        worldStopCount: number;
        uiStopCount: number;
      } | null = null;

      const unsubObserver = case02Store.subscribe(() => {
        if (
          observedAtFirstAct3Notification === null &&
          getCase02LifecyclePhase(case02Store.getState()) === 'ACT3'
        ) {
          observedAtFirstAct3Notification = {
            pointerLock: channel.pointerLock.get(),
            nativeLocked,
            target: channel.target.get(),
            overlay: channel.overlay.get(),
            transitionPlaying: channel.transitionPlaying.get(),
            pressureOn: channel.presentationContract.getPressure(runId).on,
            worldStopCount: vi.mocked(worldSound.stopAll).mock.calls.length,
            uiStopCount: vi.mocked(uiSound.stopAll).mock.calls.length,
          };
        }
      });

      for (let i = 0; i < reconstructAttempts; i += 1) {
        case02Store.dispatch(pressCase02Reconstruct());
      }

      expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT3');
      expect(observedAtFirstAct3Notification).toEqual({
        pointerLock: 'unlocked',
        nativeLocked: false,
        target: null,
        overlay: null,
        transitionPlaying: false,
        pressureOn: false,
        worldStopCount: 1,
        uiStopCount: 1,
      });

      unsubObserver();
      detachHandoff();
    },
  );
});
