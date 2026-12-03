import { act, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  confirmRestart,
  createStore,
  getRunIdentity,
  requestRestart,
  setReduceEffects,
  type EngineStore,
} from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import { EffectLayer } from './EffectLayer';
import { HeartbeatPlayer, type HeartbeatAudio } from './HeartbeatPlayer';

function fakeAudio() {
  const calls: string[] = [];
  const audio: HeartbeatAudio = {
    start: vi.fn((periodMs: number) => void calls.push(`start:${periodMs}`)),
    pause: vi.fn(() => void calls.push('pause')),
    resume: vi.fn(() => void calls.push('resume')),
    stop: vi.fn(() => void calls.push('stop')),
  };
  return { audio, calls };
}

function setUp() {
  const store: EngineStore = createStore(freshEngineForTest());
  const { channel, writers } = createInteractionChannel(store);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  const setPressure = (periodMs: number | null) =>
    act(() =>
      writers.pressure.set(
        getRunIdentity(store.getState()),
        periodMs === null ? { on: false } : { on: true, periodMs },
      ),
    );
  const restart = () =>
    act(() => {
      store.dispatch(requestRestart());
      store.dispatch(confirmRestart());
    });
  return { store, channel, setPressure, restart, ...fakeAudio() };
}

describe('HeartbeatPlayer', () => {
  test('renders nothing and makes no call while pressure is off', () => {
    const { store, channel, audio, calls } = setUp();
    const { container } = render(<HeartbeatPlayer store={store} channel={channel} audio={audio} />);
    expect(container.innerHTML).toBe('');
    expect(calls).toEqual([]);
  });

  test('starts at the written rhythm and stops when pressure goes off', () => {
    const { store, channel, audio, calls, setPressure } = setUp();
    render(<HeartbeatPlayer store={store} channel={channel} audio={audio} />);
    setPressure(600);
    expect(calls).toEqual(['start:600']);
    setPressure(null);
    expect(calls).toEqual(['start:600', 'stop']);
  });

  test('pauses when the pause opens and resumes from the hold when it closes', () => {
    const { store, channel, audio, calls, setPressure } = setUp();
    render(<HeartbeatPlayer store={store} channel={channel} audio={audio} />);
    setPressure(600);
    act(() => channel.pause.open());
    expect(calls).toEqual(['start:600', 'pause']);
    act(() => channel.pause.close());
    expect(calls).toEqual(['start:600', 'pause', 'resume']);
  });

  test('a Restart confirmed while paused stops the sound and never resumes it', () => {
    const { store, channel, audio, calls, setPressure, restart } = setUp();
    render(<HeartbeatPlayer store={store} channel={channel} audio={audio} />);
    setPressure(600);
    act(() => channel.pause.open());
    restart();
    expect(calls).toEqual(['start:600', 'pause', 'stop']);
    expect(audio.resume).not.toHaveBeenCalled();
  });

  test('a new rhythm while on restarts the loop at that rhythm', () => {
    const { store, channel, audio, calls, setPressure } = setUp();
    render(<HeartbeatPlayer store={store} channel={channel} audio={audio} />);
    setPressure(600);
    setPressure(450);
    expect(calls).toEqual(['start:600', 'stop', 'start:450']);
  });

  test('pressure that turns on during a pause stays silent until the pause closes', () => {
    const { store, channel, audio, calls, setPressure } = setUp();
    render(<HeartbeatPlayer store={store} channel={channel} audio={audio} />);
    act(() => channel.pause.open());
    setPressure(600);
    expect(calls).toEqual([]);
    act(() => channel.pause.close());
    expect(calls).toEqual(['start:600']);
  });

  test('unmounting stops a running sound', () => {
    const { store, channel, audio, calls, setPressure } = setUp();
    const view = render(<HeartbeatPlayer store={store} channel={channel} audio={audio} />);
    setPressure(600);
    view.unmount();
    expect(calls).toEqual(['start:600', 'stop']);
  });
});

describe('EffectLayer: red border and heartbeat together', () => {
  test('start, hold, resume and stop on the same signal', () => {
    const { store, channel, audio, calls, setPressure } = setUp();
    render(<EffectLayer store={store} channel={channel} audio={audio} />);
    const layer = screen.getByTestId('effect-layer');
    expect(layer.style.pointerEvents).toBe('none');
    expect(screen.queryByTestId('red-border')).toBeNull();

    setPressure(600);
    expect(screen.getByTestId('red-border-pulse').style.animationPlayState).toBe('running');
    expect(calls).toEqual(['start:600']);

    act(() => channel.pause.open());
    expect(screen.getByTestId('red-border-pulse').style.animationPlayState).toBe('paused');
    expect(calls).toEqual(['start:600', 'pause']);

    act(() => channel.pause.close());
    expect(screen.getByTestId('red-border-pulse').style.animationPlayState).toBe('running');
    expect(calls).toEqual(['start:600', 'pause', 'resume']);

    setPressure(null);
    expect(screen.queryByTestId('red-border')).toBeNull();
    expect(calls).toEqual(['start:600', 'pause', 'resume', 'stop']);
  });

  test('Reduce effects gives a steady border and the same audio calls', () => {
    const { store, channel, audio, calls, setPressure } = setUp();
    act(() => {
      store.dispatch(setReduceEffects(true));
    });
    render(<EffectLayer store={store} channel={channel} audio={audio} />);
    setPressure(600);
    expect(screen.getByTestId('red-border').dataset.steady).toBe('true');
    act(() => channel.pause.open());
    act(() => channel.pause.close());
    setPressure(null);
    expect(calls).toEqual(['start:600', 'pause', 'resume', 'stop']);
  });

  test('every effect element ignores the pointer', () => {
    const { store, channel, audio, setPressure } = setUp();
    render(<EffectLayer store={store} channel={channel} audio={audio} />);
    setPressure(600);
    for (const id of ['film-grain', 'vignette', 'red-border']) {
      expect(screen.getByTestId(id).style.pointerEvents).toBe('none');
    }
  });
});
