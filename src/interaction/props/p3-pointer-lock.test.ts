// Feature: investigation-room, Property 3: The pure pointer-lock reducer only reaches reachable states, and an unacceptable grant never locks
//
// **Validates: Requirements 9.2, 9.4, 9.6, 9.7, 9.11, 9.12, 1.2**
//
// For every generated sequence of PointerLockEvents starting from 'unlocked':
// the state stays in {'unlocked','pending','locked'}; 'locked' appears only
// after a REQUEST and an acceptable grant with no release, error or away-change
// between them; an unacceptable grant always gives 'unlocked'; and RELEASE,
// LOCK_ERROR or a LOCK_CHANGE away from the target always give 'unlocked'.
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  pointerLockReducer,
  type LockToken,
  type PointerLockEvent,
  type PointerLockState,
} from '../pointerLock';

const token: LockToken = { runId: 1, phase: 'ACT1' };

const eventArb: fc.Arbitrary<PointerLockEvent> = fc.oneof(
  fc.constant<PointerLockEvent>({ type: 'REQUEST', token }),
  fc.record({
    type: fc.constant('LOCK_CHANGE' as const),
    lockedToTarget: fc.boolean(),
    acceptable: fc.boolean(),
  }),
  fc.constant<PointerLockEvent>({ type: 'LOCK_ERROR' }),
  fc.constant<PointerLockEvent>({ type: 'RELEASE' }),
);

const STATES: readonly PointerLockState[] = ['unlocked', 'pending', 'locked'];

describe('Property 3: pointer-lock reducer', () => {
  test.prop([fc.array(eventArb, { maxLength: 60 })], { numRuns: 200 })(
    'only reachable states, locked only after REQUEST then an acceptable grant, late grants never lock',
    (events) => {
      let state: PointerLockState = 'unlocked';
      // Independent model: a request is "open" from REQUEST until anything ends it.
      let requestOpen = false;
      let acceptedSinceRequest = false;
      for (const event of events) {
        const before = state;
        state = pointerLockReducer(state, event);
        expect(STATES).toContain(state);

        switch (event.type) {
          case 'REQUEST':
            if (before === 'unlocked') requestOpen = true;
            break;
          case 'LOCK_CHANGE':
            if (!event.lockedToTarget || !event.acceptable) {
              expect(state, 'an unacceptable or away change always unlocks').toBe('unlocked');
              requestOpen = false;
              acceptedSinceRequest = false;
            } else if (requestOpen) {
              acceptedSinceRequest = true;
            }
            break;
          case 'LOCK_ERROR':
          case 'RELEASE':
            expect(state, `${event.type} always unlocks`).toBe('unlocked');
            requestOpen = false;
            acceptedSinceRequest = false;
            break;
        }

        if (state === 'locked') {
          expect(requestOpen && acceptedSinceRequest, 'locked needs REQUEST then an acceptable grant').toBe(true);
        }
        if (state === 'unlocked') {
          requestOpen = false;
          acceptedSinceRequest = false;
        }
      }
    },
  );

  test.prop([fc.constantFrom<PointerLockState>(...STATES)])(
    'RELEASE and an away LOCK_CHANGE give unlocked from any state; a REQUEST outside unlocked is a no-op',
    (state) => {
      expect(pointerLockReducer(state, { type: 'RELEASE' })).toBe('unlocked');
      expect(pointerLockReducer(state, { type: 'LOCK_ERROR' })).toBe('unlocked');
      expect(
        pointerLockReducer(state, { type: 'LOCK_CHANGE', lockedToTarget: false, acceptable: true }),
      ).toBe('unlocked');
      expect(
        pointerLockReducer(state, { type: 'LOCK_CHANGE', lockedToTarget: true, acceptable: false }),
      ).toBe('unlocked');
      if (state !== 'unlocked') expect(pointerLockReducer(state, { type: 'REQUEST', token })).toBe(state);
    },
  );
});
