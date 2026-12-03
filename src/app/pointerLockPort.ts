// The native Pointer Lock port (design "Native port", DD-12). This is the only
// file in the repo that calls `requestPointerLock` or `exitPointerLock`; the
// pure reducer and the channel never touch the DOM. The Lock_Target is the
// Canvas DOM node, handed over by `Scene` through `setTarget`.
import type { PointerLockPort } from '../interaction/channel';

export type AppPointerLockPort = PointerLockPort & {
  /** The Lock_Target (the Canvas DOM node), or null when no Canvas is mounted. */
  setTarget(element: HTMLElement | null): void;
  /** True when `element` is the current Lock_Target. */
  isLockTarget(element: Element | null | undefined): boolean;
};

export function createPointerLockPort(): AppPointerLockPort {
  let target: HTMLElement | null = null;
  return {
    setTarget(element) {
      target = element;
    },
    // Called synchronously from the originating click, so the browser's
    // user-activation rule holds.
    request() {
      if (target === null) return;
      const result: unknown = target.requestPointerLock();
      // Chromium returns a promise that rejects when the request is refused;
      // the `pointerlockerror` event already reports that.
      if (result instanceof Promise) result.catch(() => undefined);
    },
    exit() {
      if (document.pointerLockElement !== null) document.exitPointerLock();
    },
    isLockTarget(element) {
      return element !== null && element !== undefined && element === target;
    },
  };
}
