import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  createStore,
  getPhase,
  openObj01Closeup,
  setLanguage,
  type EngineEvent,
  type EngineStore,
} from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { UI_KEYS } from '../uiKeys';
import { CLUE_NOTICE_MS } from './ClueNotice';
import { Hud } from './Hud';

/** A real store in ACT1 (English), a real channel with a fake native port, and a hand to feed events. */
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
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage('EN'));
  expect(getPhase(store.getState())).toBe('ACT1');
  const emit = (event: EngineEvent) => act(() => listeners.forEach((l) => l(event)));
  return { store, channel, port, emit };
}

/** The input gate is 'room' only once nothing blocks it: the entry flag is clear by default. */
const lock = (channel: ReturnType<typeof setUp>['channel']) => {
  channel.pointerLock.request();
  channel.pointerLock.onLockChange(true);
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Hud counter', () => {
  test('shows the case title, the location and the counter from getHudHeader', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    expect(screen.getByTestId('hud-top-left').textContent).toContain(en['hud.location']);
    expect(screen.getByTestId('clue-counter').textContent).toBe('Clues found: 0/7');
  });

  test('reads 1/7 after CLUE_01 and does not count the same clue twice', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => store.dispatch(openObj01Closeup()));
    expect(screen.getByTestId('clue-counter').textContent).toBe('Clues found: 1/7');
    act(() => store.dispatch(openObj01Closeup()));
    expect(screen.getByTestId('clue-counter').textContent).toBe('Clues found: 1/7');
  });

  test('renders nothing outside ACT1 and ACT2', () => {
    const store = createStore(freshEngineForTest());
    const { channel } = createInteractionChannel(store);
    render(<Hud store={store} channel={channel} />);
    expect(screen.queryByTestId('hud')).toBeNull();
  });
});

describe('Clue_Notice', () => {
  test('appears once for the first collection and hides after 3 s', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => store.dispatch(openObj01Closeup()));
    expect(screen.getByTestId('clue-notice').textContent).toBe(`Clue found: ${en['clue.CLUE_01.title']}`);
    act(() => vi.advanceTimersByTime(CLUE_NOTICE_MS - 1));
    expect(screen.queryByTestId('clue-notice')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByTestId('clue-notice')).toBeNull();
    // Reopening collects nothing, so no second notice.
    act(() => store.dispatch(openObj01Closeup()));
    expect(screen.queryByTestId('clue-notice')).toBeNull();
  });

  test('a duplicate event id plays once, a stale run is ignored, a new id plays again', () => {
    const { store, channel, emit } = setUp();
    render(<Hud store={store} channel={channel} />);
    const runId = store.getState().run.runId;
    emit({ kind: 'CLUE_COLLECTED', clueId: 'CLUE_01', id: { runId, seq: 1 } });
    expect(screen.getByTestId('clue-notice').getAttribute('data-clue')).toBe('CLUE_01');
    act(() => vi.advanceTimersByTime(CLUE_NOTICE_MS));
    expect(screen.queryByTestId('clue-notice')).toBeNull();

    emit({ kind: 'CLUE_COLLECTED', clueId: 'CLUE_01', id: { runId, seq: 1 } });
    expect(screen.queryByTestId('clue-notice')).toBeNull();

    emit({ kind: 'CLUE_COLLECTED', clueId: 'CLUE_02', id: { runId: runId + 99, seq: 2 } });
    expect(screen.queryByTestId('clue-notice')).toBeNull();

    emit({ kind: 'CLUE_COLLECTED', clueId: 'CLUE_03', id: { runId, seq: 3 } });
    expect(screen.getByTestId('clue-notice').getAttribute('data-clue')).toBe('CLUE_03');
  });

  test('is cleared on unmount without a pending timer', () => {
    const { store, channel } = setUp();
    const { unmount } = render(<Hud store={store} channel={channel} />);
    act(() => store.dispatch(openObj01Closeup()));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Click_To_Continue and the crosshair', () => {
  test('shown while unlocked in Room_Mode, one request per click, hidden once locked', () => {
    const { store, channel, port } = setUp();
    render(<Hud store={store} channel={channel} />);
    const button = screen.getByTestId('click-to-continue');
    expect(button.textContent).toBe(uiEn[UI_KEYS.clickToContinue]);
    expect(screen.queryByTestId('crosshair')).toBeNull();

    fireEvent.click(button);
    fireEvent.click(button);
    expect(port.request).toHaveBeenCalledTimes(1);

    act(() => channel.pointerLock.onLockChange(true));
    expect(channel.pointerLock.get()).toBe('locked');
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
    expect(screen.getByTestId('crosshair')).toBeTruthy();
  });

  test('a refused lock shows no error text and keeps the button', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    fireEvent.click(screen.getByTestId('click-to-continue'));
    act(() => channel.pointerLock.onLockError());
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(screen.getByTestId('click-to-continue')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('hidden while an Overlay is open and while a transition plays', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => channel.overlay.set('OBJ_01'));
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
    act(() => channel.overlay.set(null));
    expect(screen.getByTestId('click-to-continue')).toBeTruthy();
    act(() => channel.transitionPlaying.set(true));
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
  });

  test('the crosshair goes away when the lock is lost', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => lock(channel));
    expect(screen.getByTestId('crosshair')).toBeTruthy();
    act(() => channel.pointerLock.onLockChange(false));
    expect(screen.queryByTestId('crosshair')).toBeNull();
  });
});

describe('Label_Bar', () => {
  test('shows [name • E: action] for the Target and hides without one', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    expect(screen.queryByTestId('label-bar')).toBeNull();
    act(() => channel.target.set('OBJ_01'));
    expect(screen.getByTestId('label-bar').textContent).toBe(
      `[${uiEn[UI_KEYS.labelObj01Name]} • E: ${uiEn[UI_KEYS.labelObj01Action]}]`,
    );
    act(() => channel.target.set(null));
    expect(screen.queryByTestId('label-bar')).toBeNull();
  });
});
