// Unit tests for Case #02 Investigator Penlight external store (R2.5, R8.1, DD-4).

import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  getCase02PenlightOn,
  resetCase02Penlight,
  setCase02PenlightOn,
  subscribeCase02Penlight,
  toggleCase02Penlight,
} from './case02PenlightState';
import {
  getFlashlightOn,
  resetFlashlight,
  setFlashlightOn,
  subscribeFlashlight,
  toggleFlashlight,
} from './flashlightState';

describe('case02PenlightState external store', () => {
  beforeEach(() => {
    resetCase02Penlight();
    resetFlashlight();
  });

  test('defaults to true, toggles cleanly, and resets back to true', () => {
    expect(getCase02PenlightOn()).toBe(true);
    expect(toggleCase02Penlight()).toBe(false);
    expect(getCase02PenlightOn()).toBe(false);
    expect(toggleCase02Penlight()).toBe(true);
    expect(getCase02PenlightOn()).toBe(true);

    setCase02PenlightOn(false);
    resetCase02Penlight();
    expect(getCase02PenlightOn()).toBe(true);
  });

  test('deduplicates listeners, guards no-op writes with Object.is, and supports unsubscription', () => {
    const listener = vi.fn();
    const unsub1 = subscribeCase02Penlight(listener);
    const unsub2 = subscribeCase02Penlight(listener);

    // Setting same value does not notify
    setCase02PenlightOn(true);
    expect(listener).toHaveBeenCalledTimes(0);

    setCase02PenlightOn(false);
    expect(listener).toHaveBeenCalledTimes(1);

    setCase02PenlightOn(false);
    expect(listener).toHaveBeenCalledTimes(1);

    unsub1();
    setCase02PenlightOn(true);
    expect(listener).toHaveBeenCalledTimes(1);
    unsub2();
  });

  test('is completely isolated from Case #01 flashlightState (R8.1)', () => {
    const c1Listener = vi.fn();
    const c2Listener = vi.fn();
    const unsub1 = subscribeFlashlight(c1Listener);
    const unsub2 = subscribeCase02Penlight(c2Listener);

    toggleCase02Penlight();
    expect(getCase02PenlightOn()).toBe(false);
    expect(getFlashlightOn()).toBe(true);
    expect(c2Listener).toHaveBeenCalledTimes(1);
    expect(c1Listener).toHaveBeenCalledTimes(0);

    setFlashlightOn(false);
    toggleFlashlight();
    expect(getFlashlightOn()).toBe(true);
    expect(getCase02PenlightOn()).toBe(false);
    expect(c1Listener).toHaveBeenCalledTimes(2);
    expect(c2Listener).toHaveBeenCalledTimes(1);

    unsub1();
    unsub2();
  });
});
