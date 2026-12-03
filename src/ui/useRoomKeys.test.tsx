import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  createStore,
  getClueCount,
  getPhase,
  getRestartConfirmation,
  requestRestart,
  setLanguage,
  type Action,
  type EngineEvent,
  type EngineStore,
} from '../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../interaction/channel';
import { OverlayLayer } from './overlays/OverlayLayer';
import { useRoomKeys } from './useRoomKeys';

function Keys({ store, channel }: { store: EngineStore; channel: ReturnType<typeof createInteractionChannel>['channel'] }) {
  useRoomKeys(store, channel);
  return <OverlayLayer store={store} channel={channel} />;
}

/** A real ACT1 store that records dispatches and CLUE_COLLECTED events, and a real channel. */
function setUp() {
  const real = createStore(freshEngineForTest());
  const actions: Action[] = [];
  const store: EngineStore = {
    ...real,
    dispatch: (action) => {
      actions.push(action);
      real.dispatch(action);
    },
  };
  const events: EngineEvent[] = [];
  store.subscribeEvents((event) => events.push(event));
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage('EN'));
  expect(getPhase(store.getState())).toBe('ACT1');
  actions.length = 0;
  events.length = 0;
  return { store, channel, port, actions, events };
}

const press = (code: string, init: KeyboardEventInit = {}) =>
  act(() => {
    fireEvent.keyDown(window, { code, ...init });
  });
const opens = (actions: Action[]) => actions.filter((a) => a.type === 'OPEN_OBJ01_CLOSEUP');
const closes = (actions: Action[]) => actions.filter((a) => a.type === 'CLOSE_OBJ01_CLOSEUP');

describe('useRoomKeys: E in Room_Mode', () => {
  test('E on the OBJ_01 Target dispatches openObj01Closeup once and opens the Overlay', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set('OBJ_01');
    press('KeyE');
    expect(opens(actions)).toHaveLength(1);
    expect(channel.overlay.get()).toBe('OBJ_01');
    expect(getClueCount(store.getState())).toBe(1);
  });

  test('a held E (repeat) does not dispatch again', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set('OBJ_01');
    press('KeyE');
    act(() => channel.overlay.set(null));
    press('KeyE', { repeat: true });
    expect(opens(actions)).toHaveLength(1);
  });

  test('E with no Target leaves the state reference and the Overlay unchanged (R10.5)', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    const before = store.getState();
    press('KeyE');
    expect(store.getState()).toBe(before);
    expect(channel.overlay.get()).toBeNull();
    expect(actions).toHaveLength(0);
  });
});

describe('useRoomKeys: with the Overlay open', () => {
  function openIt() {
    const ctx = setUp();
    render(<Keys store={ctx.store} channel={ctx.channel} />);
    ctx.channel.target.set('OBJ_01');
    press('KeyE');
    ctx.actions.length = 0;
    return ctx;
  }

  test('Esc closes the Overlay by key and does not ask for the lock (R9.10)', () => {
    const { channel, port, actions } = openIt();
    press('Escape');
    expect(closes(actions)).toHaveLength(1);
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).not.toHaveBeenCalled();
    expect(screen.queryByTestId('obj01-closeup')).toBeNull();
  });

  test('X closes with exactly one lock request (R9.5)', () => {
    const { channel, port, actions } = openIt();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(closes(actions)).toHaveLength(1);
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).toHaveBeenCalledTimes(1);
  });

  test('W, A, S, D, E, Tab, Q and H do nothing as room controls', () => {
    const { store, channel, actions } = openIt();
    const before = store.getState();
    for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'Tab', 'KeyQ', 'KeyH']) press(code);
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
    expect(channel.overlay.get()).toBe('OBJ_01');
  });

  test('reopening after a close collects nothing and emits no second CLUE_COLLECTED', () => {
    const { channel, events } = openIt();
    expect(events.filter((e) => e.kind === 'CLUE_COLLECTED')).toHaveLength(1);
    press('Escape');
    channel.target.set('OBJ_01');
    press('KeyE');
    expect(channel.overlay.get()).toBe('OBJ_01');
    expect(events.filter((e) => e.kind === 'CLUE_COLLECTED')).toHaveLength(1);
  });
});

/** Sends a keydown and reports whether the router called `preventDefault()` on it. */
function sendPrevented(code: string, init: KeyboardEventInit = {}): boolean {
  let notPrevented = true;
  act(() => {
    notPrevented = fireEvent.keyDown(window, { code, cancelable: true, ...init });
  });
  return !notPrevented;
}
describe('useRoomKeys: the E dispatch table for OBJ_02 to OBJ_05', () => {
  const rows = [
    { target: 'OBJ_02', overlay: 'WASTEBASKET', action: null },
    { target: 'OBJ_03', overlay: 'CABINET', action: 'EXAMINE_OBJ03' },
    { target: 'OBJ_04', overlay: 'LAPTOP', action: null },
    { target: 'OBJ_05', overlay: 'PHONE', action: 'OPEN_PHONE' },
  ] as const;
  test.each(rows)('E on $target dispatches its row once and opens $overlay', ({ target, overlay, action }) => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set(target);
    press('KeyE');
    expect(actions.map((a) => a.type)).toEqual(action === null ? [] : [action]);
    expect(channel.overlay.get()).toBe(overlay);
    // A held E does not dispatch a second time.
    act(() => channel.overlay.set(null));
    press('KeyE', { repeat: true });
    expect(actions.map((a) => a.type)).toEqual(action === null ? [] : [action]);
    expect(channel.overlay.get()).toBeNull();
  });
  test.each(rows)('Esc closes the $overlay screen by key and asks for no lock', ({ target, overlay }) => {
    const { store, channel, port } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set(target);
    press('KeyE');
    expect(channel.overlay.get()).toBe(overlay);
    press('Escape');
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).not.toHaveBeenCalled();
  });
  test('Tab inside the phone screen is not prevented and does not close it', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set('OBJ_05');
    press('KeyE');
    actions.length = 0;
    const before = store.getState();
    expect(sendPrevented('Tab')).toBe(false);
    expect(sendPrevented('Tab', { repeat: true })).toBe(false);
    expect(channel.overlay.get()).toBe('PHONE');
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
  });
});
describe('useRoomKeys: Tab and the Notebook', () => {
  test('Tab in Room_Mode opens the Notebook, is prevented, and dispatches no Action', () => {
    const { store, channel, actions, port } = setUp();
    render(<Keys store={store} channel={channel} />);
    expect(sendPrevented('Tab')).toBe(true);
    expect(channel.overlay.get()).toBe('NOTEBOOK');
    expect(actions).toHaveLength(0);
    expect(port.request).not.toHaveBeenCalled();
  });
  test('the auto-repeat events of the opening Tab keep the Notebook open and stay prevented', () => {
    const { store, channel } = setUp();
    render(<Keys store={store} channel={channel} />);
    sendPrevented('Tab');
    expect(sendPrevented('Tab', { repeat: true })).toBe(true);
    expect(sendPrevented('Tab', { repeat: true })).toBe(true);
    expect(channel.overlay.get()).toBe('NOTEBOOK');
  });
  test('a second, separate Tab closes the Notebook by key, prevented, with no lock request', () => {
    const { store, channel, actions, port } = setUp();
    render(<Keys store={store} channel={channel} />);
    sendPrevented('Tab');
    sendPrevented('Tab', { repeat: true });
    expect(sendPrevented('Tab')).toBe(true);
    expect(channel.overlay.get()).toBeNull();
    expect(actions).toHaveLength(0);
    expect(port.request).not.toHaveBeenCalled();
  });
  test('a Tab held after the closing press does not reopen the Notebook', () => {
    const { store, channel } = setUp();
    render(<Keys store={store} channel={channel} />);
    sendPrevented('Tab');
    sendPrevented('Tab');
    expect(sendPrevented('Tab', { repeat: true })).toBe(true);
    expect(channel.overlay.get()).toBeNull();
  });
  test('Esc closes the Notebook by key with no lock request', () => {
    const { store, channel, actions, port } = setUp();
    render(<Keys store={store} channel={channel} />);
    sendPrevented('Tab');
    press('Escape');
    expect(channel.overlay.get()).toBeNull();
    expect(actions).toHaveLength(0);
    expect(port.request).not.toHaveBeenCalled();
  });
  test('while the Notebook is open E and the other room keys do nothing', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set('OBJ_05');
    sendPrevented('Tab');
    for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyQ', 'KeyH']) press(code);
    expect(actions).toHaveLength(0);
    expect(channel.overlay.get()).toBe('NOTEBOOK');
  });
});
describe('useRoomKeys: silent under the Pause_Menu and the Restart_Confirmation', () => {
  test('with the Pause_Menu open the router acts on no key and prevents none', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set('OBJ_05');
    press('KeyE');
    actions.length = 0;
    act(() => channel.pause.open());
    const before = store.getState();
    expect(sendPrevented('Escape')).toBe(false);
    expect(sendPrevented('Tab')).toBe(false);
    press('KeyE');
    expect(channel.overlay.get()).toBe('PHONE');
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
  });
  test('with the Pause_Menu open in Room_Mode Tab neither opens the Notebook nor is prevented', () => {
    const { store, channel } = setUp();
    render(<Keys store={store} channel={channel} />);
    act(() => channel.pause.open());
    expect(sendPrevented('Tab')).toBe(false);
    expect(channel.overlay.get()).toBeNull();
  });
  test('with the Restart_Confirmation shown the router acts on no key', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set('OBJ_03');
    press('KeyE');
    act(() => store.dispatch(requestRestart()));
    expect(getRestartConfirmation(store.getState())).toBe(true);
    actions.length = 0;
    const before = store.getState();
    expect(sendPrevented('Escape')).toBe(false);
    expect(sendPrevented('Tab')).toBe(false);
    press('KeyE');
    expect(channel.overlay.get()).toBe('CABINET');
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
  });
});
describe('useRoomKeys: blocked input', () => {
  test('E does nothing while a transition plays or the Pause_Menu is open', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set('OBJ_01');
    act(() => channel.transitionPlaying.set(true));
    press('KeyE');
    act(() => channel.transitionPlaying.set(false));
    act(() => channel.pause.open());
    press('KeyE');
    expect(actions).toHaveLength(0);
    expect(channel.overlay.get()).toBeNull();
  });

  test('the listener is removed on unmount', () => {
    const { store, channel, actions } = setUp();
    const { unmount } = render(<Keys store={store} channel={channel} />);
    channel.target.set('OBJ_01');
    unmount();
    press('KeyE');
    expect(actions).toHaveLength(0);
  });
});
