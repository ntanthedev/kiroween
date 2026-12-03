// The pure Pointer Lock reducer (design "Pointer Lock state machine", DD-12).
//
// It only returns the next state. It makes no native call and reads no global:
// the src/app port makes the native calls, and the Interaction_Channel decides
// when to call that port and computes `acceptable` for each grant.
import type { Phase } from '../engine';

export type PointerLockState = 'unlocked' | 'pending' | 'locked';

/** Stamped on each REQUEST: the Run and Phase the request belongs to (R9.12). */
export type LockToken = { readonly runId: number; readonly phase: Phase };

export type PointerLockEvent =
  /** A qualifying click asked for lock. */
  | { readonly type: 'REQUEST'; readonly token: LockToken }
  /** The browser's lock-change event fired. */
  | { readonly type: 'LOCK_CHANGE'; readonly lockedToTarget: boolean; readonly acceptable: boolean }
  /** The browser's lock-error event fired. */
  | { readonly type: 'LOCK_ERROR' }
  /** An Overlay, the Pause_Menu or a transition opened, or the Phase left ACT1. */
  | { readonly type: 'RELEASE' };

/**
 * Rules (R9.2–R9.12, R1.2):
 *
 * - REQUEST moves `unlocked` to `pending`. While `pending` or `locked` it is a
 *   no-op, so a double click before the first lock change cannot request twice.
 * - An acceptable grant (`lockedToTarget` and `acceptable`) moves `pending` to
 *   `locked` and keeps `locked`. From `unlocked` no request is outstanding, so
 *   the state stays `unlocked`: `locked` is reached only through a REQUEST
 *   (design Property 3). Controls_Active is exactly `state === 'locked'`.
 * - An unacceptable grant (late grant, R9.12) moves to `unlocked`.
 * - A lock change away from the target (Esc, tab switch, any browser release),
 *   LOCK_ERROR and RELEASE move any state to `unlocked`.
 */
export function pointerLockReducer(
  state: PointerLockState,
  event: PointerLockEvent,
): PointerLockState {
  switch (event.type) {
    case 'REQUEST':
      return state === 'unlocked' ? 'pending' : state;
    case 'LOCK_CHANGE':
      if (!event.lockedToTarget || !event.acceptable) return 'unlocked';
      return state === 'unlocked' ? 'unlocked' : 'locked';
    case 'LOCK_ERROR':
    case 'RELEASE':
      return 'unlocked';
  }
}
