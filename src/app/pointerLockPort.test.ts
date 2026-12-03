import { afterEach, describe, expect, test, vi } from 'vitest';
import { createPointerLockPort } from './pointerLockPort';

// A node test: no DOM exists, so `document` is stubbed per case.
afterEach(() => vi.unstubAllGlobals());

const fakeElement = (request: () => unknown = () => undefined) =>
  ({ requestPointerLock: vi.fn(request) }) as unknown as HTMLElement;

describe('createPointerLockPort', () => {
  test('request calls requestPointerLock on the target synchronously; without a target it does nothing', () => {
    const port = createPointerLockPort();
    expect(() => port.request()).not.toThrow();
    const element = fakeElement();
    port.setTarget(element);
    port.request();
    expect(element.requestPointerLock).toHaveBeenCalledTimes(1);
    port.setTarget(null);
    port.request();
    expect(element.requestPointerLock).toHaveBeenCalledTimes(1);
  });

  test('a refused request that returns a rejected promise is not an unhandled rejection', async () => {
    const port = createPointerLockPort();
    port.setTarget(fakeElement(() => Promise.reject(new Error('refused'))));
    expect(() => port.request()).not.toThrow();
    await Promise.resolve();
  });

  test('exit calls exitPointerLock only while an element holds the lock', () => {
    const exitPointerLock = vi.fn();
    vi.stubGlobal('document', { pointerLockElement: null, exitPointerLock });
    const port = createPointerLockPort();
    port.exit();
    expect(exitPointerLock).not.toHaveBeenCalled();
    vi.stubGlobal('document', { pointerLockElement: {}, exitPointerLock });
    port.exit();
    expect(exitPointerLock).toHaveBeenCalledTimes(1);
  });

  test('isLockTarget is true only for the current target', () => {
    const port = createPointerLockPort();
    const a = fakeElement();
    const b = fakeElement();
    expect(port.isLockTarget(a)).toBe(false);
    port.setTarget(a);
    expect(port.isLockTarget(a)).toBe(true);
    expect(port.isLockTarget(b)).toBe(false);
    expect(port.isLockTarget(null)).toBe(false);
    expect(port.isLockTarget(undefined)).toBe(false);
  });
});
