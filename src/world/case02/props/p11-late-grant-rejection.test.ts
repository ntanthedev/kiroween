// Feature: case-02-investigation-study, Property 11: Pointer Lock late-grant rejection and click-site boundary invariant
//
// **Validates: Requirements 2.8, 7.3, 7.4, 7.5, 14.8**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { createCase02BridgeStore } from '../../../app/case02Bridge';
import { createStore } from '../../../engine';
import { reachAct1 } from '../../../engine/__fixtures__/reach';
import {
  confirmCase02Restart,
  createCase02Store,
  openCase02Board,
  pressCase02Reconstruct,
  requestCase02Restart,
} from '../../../engine/case02';
import {
  ALL_EVIDENCE_ACTIONS,
  reachCase02Act1,
  runCase02Actions,
  solveHypothesisAction,
} from '../../../engine/case02/__fixtures__/reach';
import {
  createInteractionChannel,
  type OverlayKind,
  type PointerLockPort,
} from '../../../interaction/channel';

const OVERLAY_KINDS: readonly OverlayKind[] = [
  'OBJ_01',
  'WASTEBASKET',
  'CABINET',
  'LAPTOP',
  'PHONE',
  'NOTEBOOK',
];

type LateInvalidation =
  | { readonly kind: 'openOverlay'; readonly overlay: OverlayKind }
  | { readonly kind: 'openBoard' }
  | { readonly kind: 'openPause' }
  | { readonly kind: 'requestRestart' }
  | { readonly kind: 'startTransition' }
  | { readonly kind: 'confirmRestart' }
  | { readonly kind: 'reconstructToAct3' };

const invalidationArb: fc.Arbitrary<LateInvalidation> = fc.oneof(
  fc.constantFrom(...OVERLAY_KINDS).map((overlay) => ({ kind: 'openOverlay', overlay }) as const),
  fc.constant({ kind: 'openBoard' } as const),
  fc.constant({ kind: 'openPause' } as const),
  fc.constant({ kind: 'requestRestart' } as const),
  fc.constant({ kind: 'startTransition' } as const),
  fc.constant({ kind: 'confirmRestart' } as const),
  fc.constant({ kind: 'reconstructToAct3' } as const),
);

function createPortSpy() {
  let requests = 0;
  let exits = 0;
  const port: PointerLockPort = {
    request: () => {
      requests += 1;
    },
    exit: () => {
      exits += 1;
    },
  };
  return { port, requests: () => requests, exits: () => exits };
}

describe('Property 11: Pointer Lock late-grant rejection and release invariant in Case #02', () => {
  test.prop([invalidationArb, fc.boolean()], { numRuns: 150 })(
    'rejects any late pointerlockchange grant arriving after mode/phase/run invalidation and calls port.exit()',
    (invalidation, startFromLocked) => {
      // Prepare an ACT1 state (with all evidence ready if testing reconstructToAct3)
      const baseState =
        invalidation.kind === 'reconstructToAct3'
          ? runCase02Actions(reachCase02Act1(), ALL_EVIDENCE_ACTIONS).state
          : reachCase02Act1();

      const case01Store = createStore(reachAct1());
      const case02Store = createCase02Store(baseState);
      const bridgeStore = createCase02BridgeStore(case01Store, case02Store);
      const spy = createPortSpy();
      const { channel } = createInteractionChannel(bridgeStore, spy.port);

      // Stamp a real request in ACT1 Room_Mode
      channel.pointerLock.request();
      expect(spy.requests()).toBe(1);
      expect(channel.pointerLock.get()).toBe('pending');

      if (startFromLocked) {
        channel.pointerLock.onLockChange(true);
        expect(channel.pointerLock.get()).toBe('locked');
      }

      const exitsBeforeInvalidation = spy.exits();

      // Apply the invalidating state transition
      switch (invalidation.kind) {
        case 'openOverlay':
          channel.overlay.set(invalidation.overlay);
          break;
        case 'openBoard':
          case02Store.dispatch(openCase02Board());
          break;
        case 'openPause':
          channel.pause.open();
          break;
        case 'requestRestart':
          case02Store.dispatch(requestCase02Restart());
          break;
        case 'startTransition':
          channel.transitionPlaying.set(true);
          break;
        case 'confirmRestart':
          case02Store.dispatch(requestCase02Restart());
          case02Store.dispatch(confirmCase02Restart());
          break;
        case 'reconstructToAct3':
          case02Store.dispatch(openCase02Board());
          case02Store.dispatch(solveHypothesisAction('H1'));
          case02Store.dispatch(solveHypothesisAction('H2'));
          case02Store.dispatch(solveHypothesisAction('H3'));
          case02Store.dispatch(pressCase02Reconstruct());
          break;
      }

      // If lock was held (or pending on release-triggering events), state is unlocked or rejected on grant
      const exitsBeforeLateGrant = spy.exits();
      if (startFromLocked && invalidation.kind !== 'requestRestart') {
        expect(channel.pointerLock.get()).toBe('unlocked');
        expect(exitsBeforeLateGrant).toBeGreaterThan(exitsBeforeInvalidation);
      }

      // Now simulate a late browser pointerlockchange grant on the target element!
      channel.pointerLock.onLockChange(true);

      // Must NEVER become 'locked', and must invoke port.exit() to hand back the unwanted lock!
      expect(channel.pointerLock.get()).toBe('unlocked');
      expect(spy.exits()).toBeGreaterThan(exitsBeforeLateGrant);
    },
  );

  test.prop([fc.integer({ min: 1, max: 5 })], { numRuns: 100 })(
    'unsolicited onLockChange(true) without a preceding request() stays unlocked and calls port.exit()',
    (count) => {
      const case01Store = createStore(reachAct1());
      const case02Store = createCase02Store(reachCase02Act1());
      const bridgeStore = createCase02BridgeStore(case01Store, case02Store);
      const spy = createPortSpy();
      const { channel } = createInteractionChannel(bridgeStore, spy.port);

      for (let i = 0; i < count; i++) {
        channel.pointerLock.onLockChange(true);
        expect(channel.pointerLock.get()).toBe('unlocked');
      }
      expect(spy.requests()).toBe(0);
      expect(spy.exits()).toBe(count);
    },
  );
});
