import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createStore, getPhase } from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { UiSound, UiSoundCue } from '../sound';
import { ENTRY_FADE_MS, EntryFade, RAIN_AFTER_CLICK_MS } from './EntryFade';

function setUp() {
  const store = createStore(freshEngineForTest());
  const { channel } = createInteractionChannel(store);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  expect(getPhase(store.getState())).toBe('ACT1');
  const played: UiSoundCue[] = [];
  const sound: UiSound = { play: (cue) => void played.push(cue), stopAll: vi.fn() };
  return { store, channel, sound, played };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('EntryFade', () => {
  test('shows nothing and plays nothing while no transition is playing', () => {
    const { store, channel, sound, played } = setUp();
    render(<EntryFade store={store} channel={channel} sound={sound} />);
    act(() => void vi.advanceTimersByTime(5000));
    expect(screen.queryByTestId('entry-fade')).toBeNull();
    expect(played).toEqual([]);
  });

  test('while the flag is true it shows an opaque cover, then fades it out', () => {
    const { store, channel, sound } = setUp();
    channel.transitionPlaying.set(true);
    render(<EntryFade store={store} channel={channel} sound={sound} />);
    const cover = screen.getByTestId('entry-fade');
    expect(cover.style.opacity).toBe('1');
    expect(cover.style.pointerEvents).toBe('none');
    act(() => void vi.advanceTimersByTime(100));
    expect(screen.getByTestId('entry-fade').style.opacity).toBe('0');
    expect(screen.getByTestId('entry-fade').style.transition).toContain(`${ENTRY_FADE_MS - 30}ms`);
  });

  test('plays the door lock click, then the rain, once each, while the flag stays true', () => {
    const { store, channel, sound, played } = setUp();
    channel.transitionPlaying.set(true);
    render(<EntryFade store={store} channel={channel} sound={sound} />);
    expect(played).toEqual(['doorLockClick']);
    act(() => void vi.advanceTimersByTime(RAIN_AFTER_CLICK_MS));
    expect(played).toEqual(['doorLockClick', 'rain']);
    act(() => void vi.advanceTimersByTime(10_000));
    expect(played).toEqual(['doorLockClick', 'rain']);
  });

  test('removes the cover when the flag clears and plays nothing more', () => {
    const { store, channel, sound, played } = setUp();
    render(<EntryFade store={store} channel={channel} sound={sound} />);
    act(() => channel.transitionPlaying.set(true));
    act(() => void vi.advanceTimersByTime(RAIN_AFTER_CLICK_MS));
    act(() => channel.transitionPlaying.set(false));
    expect(screen.queryByTestId('entry-fade')).toBeNull();
    act(() => void vi.advanceTimersByTime(10_000));
    expect(played).toEqual(['doorLockClick', 'rain']);
  });

  test('a flag that clears before the rain is due cancels the rain', () => {
    const { store, channel, sound, played } = setUp();
    render(<EntryFade store={store} channel={channel} sound={sound} />);
    act(() => channel.transitionPlaying.set(true));
    act(() => channel.transitionPlaying.set(false));
    act(() => void vi.advanceTimersByTime(10_000));
    expect(played).toEqual(['doorLockClick']);
  });

  test('stays hidden when the flag is true outside ACT1', () => {
    const { channel, sound, played } = setUp();
    channel.transitionPlaying.set(true);
    const other = createStore(freshEngineForTest());
    expect(getPhase(other.getState())).not.toBe('ACT1');
    render(<EntryFade store={other} channel={channel} sound={sound} />);
    expect(screen.queryByTestId('entry-fade')).toBeNull();
    expect(played).toEqual([]);
  });
});
