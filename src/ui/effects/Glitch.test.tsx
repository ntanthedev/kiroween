import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  confirmRestart,
  createStore,
  markTab2Anomaly,
  getRunIdentity,
  requestRestart,
  setReduceEffects,
  type EngineEvent,
  type EngineStore,
} from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { UiSound } from '../sound';
import {
  GLITCH_FACE_Z_INDEX,
  GLITCH_MS,
  GLITCH_REDUCED_MS,
  GLITCH_TEXT_Z_INDEX,
  GLITCH_TINT_Z_INDEX,
  Glitch,
} from './Glitch';

/** A real store in ACT1, a real channel, and a hand to feed Engine events. */
function setUp() {
  const real = createStore(freshEngineForTest());
  const listeners = new Set<(event: EngineEvent) => void>();
  const store: EngineStore = {
    ...real,
    subscribeEvents: (listener) => {
      listeners.add(listener);
      const off = real.subscribeEvents(listener);
      return () => {
        listeners.delete(listener);
        off();
      };
    },
  };
  const { channel } = createInteractionChannel(store);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  const sound: UiSound = { play: vi.fn(), stopAll: vi.fn() };
  const emit = (event: EngineEvent) => act(() => listeners.forEach((listener) => listener(event)));
  const scare = (scare: 'SCARE_01' | 'SCARE_03', seq: number, runId = getRunIdentity(store.getState())) =>
    emit({ kind: 'SCARE', scare, id: { runId, seq } });
  return { store, channel, sound, scare };
}

const glitch = () => screen.queryByTestId('glitch');
const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Glitch', () => {
  test('shows nothing until SCARE_03, and ignores the other scares', () => {
    const { store, channel, sound, scare } = setUp();
    render(<Glitch store={store} channel={channel} sound={sound} />);
    expect(glitch()).toBeNull();
    scare('SCARE_01', 1);
    expect(glitch()).toBeNull();
    expect(sound.play).not.toHaveBeenCalled();
  });

  test('plays the face and a static burst for 0.3 s, then leaves the text uncovered', () => {
    const { store, channel, sound, scare } = setUp();
    render(<Glitch store={store} channel={channel} sound={sound} />);
    scare('SCARE_03', 1);
    expect(glitch()?.dataset.variant).toBe('glitch');
    expect(glitch()?.style.pointerEvents).toBe('none');
    expect(glitch()?.style.zIndex).toBe(String(GLITCH_FACE_Z_INDEX));
    expect(sound.play).toHaveBeenCalledTimes(1);
    expect(sound.play).toHaveBeenCalledWith('staticBurst');
    advance(GLITCH_MS - 1);
    expect(glitch()).not.toBeNull();
    advance(1);
    expect(glitch()).toBeNull();
    expect(GLITCH_MS).toBe(300);
  });

  test('plays once per event id', () => {
    const { store, channel, sound, scare } = setUp();
    render(<Glitch store={store} channel={channel} sound={sound} />);
    scare('SCARE_03', 1);
    advance(GLITCH_MS);
    scare('SCARE_03', 1);
    expect(glitch()).toBeNull();
    expect(sound.play).toHaveBeenCalledTimes(1);
    scare('SCARE_03', 2);
    expect(glitch()).not.toBeNull();
    expect(sound.play).toHaveBeenCalledTimes(2);
  });

  test('plays from the real SCARE_03 the Engine emits for the six-finger anomaly, once', () => {
    const real = createStore(freshEngineForTest());
    const { channel } = createInteractionChannel(real);
    for (const action of ACT1_PREFIX) real.dispatch(action);
    const sound: UiSound = { play: vi.fn(), stopAll: vi.fn() };
    render(<Glitch store={real} channel={channel} sound={sound} />);
    act(() => {
      real.dispatch(markTab2Anomaly('SIX_FINGER'));
    });
    expect(glitch()?.dataset.variant).toBe('glitch');
    advance(GLITCH_MS);
    act(() => {
      real.dispatch(markTab2Anomaly('SIX_FINGER'));
      real.dispatch(markTab2Anomaly('CERT_TEXT'));
    });
    expect(glitch()).toBeNull();
    expect(sound.play).toHaveBeenCalledTimes(1);
  });
  test('drops an event of another Run', () => {
    const { store, channel, sound, scare } = setUp();
    render(<Glitch store={store} channel={channel} sound={sound} />);
    scare('SCARE_03', 1, getRunIdentity(store.getState()) - 1);
    expect(glitch()).toBeNull();
    expect(sound.play).not.toHaveBeenCalled();
  });

  test('a Run change removes a running glitch', () => {
    const { store, channel, sound, scare } = setUp();
    render(<Glitch store={store} channel={channel} sound={sound} />);
    scare('SCARE_03', 1);
    expect(glitch()).not.toBeNull();
    act(() => {
      store.dispatch(requestRestart());
      store.dispatch(confirmRestart());
    });
    expect(glitch()).toBeNull();
  });

  test('Reduce effects shows one tint of at least 0.5 s, with the same sound at the same moment', () => {
    const { store, channel, sound, scare } = setUp();
    act(() => {
      store.dispatch(setReduceEffects(true));
    });
    render(<Glitch store={store} channel={channel} sound={sound} />);
    scare('SCARE_03', 1);
    expect(glitch()?.dataset.variant).toBe('tint');
    expect(glitch()?.style.zIndex).toBe(String(GLITCH_TINT_Z_INDEX));
    expect(glitch()?.style.animationDuration).toBe(`${GLITCH_REDUCED_MS}ms`);
    expect(GLITCH_REDUCED_MS).toBeGreaterThanOrEqual(500);
    expect(sound.play).toHaveBeenCalledWith('staticBurst');
    advance(GLITCH_MS);
    expect(glitch()).not.toBeNull();
    advance(GLITCH_REDUCED_MS - GLITCH_MS);
    expect(glitch()).toBeNull();
  });

  test('switching Reduce effects while it plays applies on the next render and keeps the tint 0.5 s', () => {
    const { store, channel, sound, scare } = setUp();
    render(<Glitch store={store} channel={channel} sound={sound} />);
    scare('SCARE_03', 1);
    advance(100);
    act(() => {
      store.dispatch(setReduceEffects(true));
    });
    expect(glitch()?.dataset.variant).toBe('tint');
    advance(GLITCH_REDUCED_MS - 101);
    expect(glitch()).not.toBeNull();
    advance(1);
    expect(glitch()).toBeNull();
  });
  test('the tint sits below the text and the face above it', () => {
    expect(GLITCH_TINT_Z_INDEX).toBeLessThan(GLITCH_TEXT_Z_INDEX);
    expect(GLITCH_FACE_Z_INDEX).toBeGreaterThan(GLITCH_TEXT_Z_INDEX);
    const { store, channel, sound, scare } = setUp();
    render(<Glitch store={store} channel={channel} sound={sound} />);
    scare('SCARE_03', 1);
    expect(Number(glitch()?.style.zIndex)).toBeGreaterThan(GLITCH_TEXT_Z_INDEX);
    advance(GLITCH_MS);
    act(() => {
      store.dispatch(setReduceEffects(true));
    });
    scare('SCARE_03', 2);
    expect(glitch()?.dataset.variant).toBe('tint');
    expect(Number(glitch()?.style.zIndex)).toBeLessThan(GLITCH_TEXT_Z_INDEX);
  });
});
