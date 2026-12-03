import { act, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  confirmRestart,
  createStore,
  getPhase,
  getRunIdentity,
  requestRestart,
  setReduceEffects,
  type EngineStore,
} from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import { MIN_PULSE_PERIOD_MS, RedBorder } from './RedBorder';

/** A real store in ACT1 and a real channel; `pressure` is written through the writer handle. */
function setUp() {
  const store: EngineStore = createStore(freshEngineForTest());
  const { channel, writers } = createInteractionChannel(store);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  expect(getPhase(store.getState())).toBe('ACT1');
  const setPressure = (periodMs: number | null) =>
    act(() =>
      writers.pressure.set(
        getRunIdentity(store.getState()),
        periodMs === null ? { on: false } : { on: true, periodMs },
      ),
    );
  return { store, channel, setPressure };
}

const border = () => screen.queryByTestId('red-border');
const pulse = () => screen.queryByTestId('red-border-pulse');
const steady = () => screen.queryByTestId('red-border-steady');

describe('RedBorder', () => {
  test('is absent while pressure is off and appears and goes with pressure', () => {
    const { store, channel, setPressure } = setUp();
    render(<RedBorder store={store} channel={channel} />);
    expect(border()).toBeNull();
    setPressure(600);
    expect(border()).not.toBeNull();
    expect(pulse()?.style.animationDuration).toBe('600ms');
    expect(pulse()?.style.animationPlayState).toBe('running');
    expect(border()?.style.pointerEvents).toBe('none');
    expect(pulse()?.style.pointerEvents).toBe('none');
    setPressure(null);
    expect(border()).toBeNull();
  });

  test('pulses at the written rhythm, and restarts at a new rhythm', () => {
    const { store, channel, setPressure } = setUp();
    render(<RedBorder store={store} channel={channel} />);
    setPressure(600);
    setPressure(450);
    expect(pulse()?.style.animationDuration).toBe('450ms');
  });

  test('never pulses faster than three times a second', () => {
    const { store, channel, setPressure } = setUp();
    render(<RedBorder store={store} channel={channel} />);
    setPressure(100);
    expect(pulse()?.style.animationDuration).toBe(`${MIN_PULSE_PERIOD_MS}ms`);
    expect(1000 / MIN_PULSE_PERIOD_MS).toBeLessThanOrEqual(3);
  });

  test('holds the pulse while the pause is open and continues when it closes', () => {
    const { store, channel, setPressure } = setUp();
    render(<RedBorder store={store} channel={channel} />);
    setPressure(600);
    const element = pulse();
    act(() => channel.pause.open());
    expect(pulse()).toBe(element);
    expect(pulse()?.style.animationPlayState).toBe('paused');
    expect(border()?.dataset.playback).toBe('held');
    act(() => channel.pause.close());
    expect(pulse()).toBe(element);
    expect(pulse()?.style.animationPlayState).toBe('running');
  });

  test('a Restart confirmed while paused removes the border', () => {
    const { store, channel, setPressure } = setUp();
    render(<RedBorder store={store} channel={channel} />);
    setPressure(600);
    act(() => channel.pause.open());
    expect(pulse()?.style.animationPlayState).toBe('paused');
    act(() => {
      store.dispatch(requestRestart());
      store.dispatch(confirmRestart());
    });
    expect(border()).toBeNull();
    expect(channel.presentationContract.getPauseOpen()).toBe(false);
  });

  test('a pressure value of an earlier Run does not show in the next Run', () => {
    const { store, channel, setPressure } = setUp();
    render(<RedBorder store={store} channel={channel} />);
    setPressure(600);
    act(() => {
      store.dispatch(requestRestart());
      store.dispatch(confirmRestart());
    });
    expect(border()).toBeNull();
  });

  test('Reduce effects shows a steady border while pressure is on, also while paused', () => {
    const { store, channel, setPressure } = setUp();
    render(<RedBorder store={store} channel={channel} />);
    setPressure(600);
    expect(border()?.dataset.steady).toBe('false');
    expect(steady()).toBeNull();
    act(() => {
      store.dispatch(setReduceEffects(true));
    });
    expect(border()?.dataset.steady).toBe('true');
    expect(steady()).not.toBeNull();
    expect(steady()?.style.animationName).toBe('');
    expect(pulse()?.style.visibility).toBe('hidden');
    act(() => channel.pause.open());
    expect(steady()).not.toBeNull();
    expect(pulse()?.style.visibility).toBe('hidden');
    act(() => {
      store.dispatch(setReduceEffects(false));
    });
    expect(steady()).toBeNull();
    expect(pulse()?.style.visibility).toBe('visible');
    expect(pulse()?.style.animationPlayState).toBe('paused');
  });
  test('toggling Reduce effects keeps the same pulsing element and animation, so it stays on the heartbeat beat', () => {
    const { store, channel, setPressure } = setUp();
    render(<RedBorder store={store} channel={channel} />);
    setPressure(600);
    const element = pulse();
    const animationName = element?.style.animationName;
    expect(animationName).not.toBe('none');
    expect(animationName).not.toBe('');
    act(() => channel.pause.open());
    act(() => {
      store.dispatch(setReduceEffects(true));
    });
    expect(pulse()).toBe(element);
    expect(pulse()?.style.animationName).toBe(animationName);
    expect(pulse()?.style.animationPlayState).toBe('paused');
    act(() => {
      store.dispatch(setReduceEffects(false));
    });
    act(() => channel.pause.close());
    expect(pulse()).toBe(element);
    expect(pulse()?.style.animationName).toBe(animationName);
    expect(pulse()?.style.animationPlayState).toBe('running');
  });
});