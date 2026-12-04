import { act, fireEvent, render, screen } from '@testing-library/react';
import fc from 'fast-check';
import { describe, expect, test, vi } from 'vitest';
import {
  createStore,
  getClueCount,
  getCurrentHint,
  getHintRequestCount,
  getPhase,
  getRestartConfirmation,
  openDeductionBoard,
  pressReconstruct,
  requestRestart,
  setLanguage,
  type Action,
  type EngineEvent,
  type EngineState,
  type EngineStore,
} from '../engine';
import {
  ACT1_PREFIX,
  freshEngineForTest,
  reachAct3,
  reachAct4,
  reachAllSolved,
} from '../engine/__fixtures__/reach';
import { createInteractionChannel, type OverlayKind, type PointerLockPort } from '../interaction/channel';
import { OverlayLayer } from './overlays/OverlayLayer';
import { TopLayer } from './pause/TopLayer';
import { useRoomKeys } from './useRoomKeys';

function Keys({ store, channel }: { store: EngineStore; channel: ReturnType<typeof createInteractionChannel>['channel'] }) {
  useRoomKeys(store, channel);
  return <OverlayLayer store={store} channel={channel} />;
}

/** A real store that records dispatches and events, and a real channel. Defaults to ACT1. */
function setUp(from: EngineState | null = null) {
  const real = createStore(from ?? freshEngineForTest());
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
  if (from === null) {
    for (const action of ACT1_PREFIX) store.dispatch(action);
    expect(getPhase(store.getState())).toBe('ACT1');
  }
  store.dispatch(setLanguage('EN'));
  actions.length = 0;
  events.length = 0;
  return { store, channel, port, actions, events };
}

function lock(channel: ReturnType<typeof setUp>['channel'], port: ReturnType<typeof setUp>['port']) {
  act(() => {
    channel.pointerLock.request();
    channel.pointerLock.onLockChange(true);
  });
  expect(channel.pointerLock.get()).toBe('locked');
  port.request.mockClear();
  port.exit.mockClear();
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

describe('useRoomKeys: Q and E on OBJ_06 in Room_Mode (R10.4, R20.1, R20.8)', () => {
  test('Q dispatches openDeductionBoard once, opens no local Overlay, and releases Pointer Lock', () => {
    const { store, channel, port, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    lock(channel, port);
    press('KeyQ');
    expect(actions.map((a) => a.type)).toEqual(['OPEN_DEDUCTION_BOARD']);
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(channel.overlay.get()).toBeNull();
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
    expect(port.request).not.toHaveBeenCalled();
  });

  test('a held Q (repeat) does not dispatch openDeductionBoard', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    const before = store.getState();
    press('KeyQ', { repeat: true });
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
    expect(getPhase(store.getState())).toBe('ACT1');
  });

  test('E on OBJ_06 dispatches openDeductionBoard with no local Overlay and releases Pointer Lock', () => {
    const { store, channel, port, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    lock(channel, port);
    channel.target.set('OBJ_06');
    press('KeyE');
    expect(actions.map((a) => a.type)).toEqual(['OPEN_DEDUCTION_BOARD']);
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(channel.overlay.get()).toBeNull();
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
    expect(port.request).not.toHaveBeenCalled();
  });

  test('a held E (repeat) on OBJ_06 does not dispatch openDeductionBoard', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set('OBJ_06');
    const before = store.getState();
    press('KeyE', { repeat: true });
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
    expect(getPhase(store.getState())).toBe('ACT1');
    expect(channel.overlay.get()).toBeNull();
  });

  test('Q does nothing while a transition plays, Pause_Menu is open, or Restart_Confirmation is shown', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    act(() => channel.transitionPlaying.set(true));
    press('KeyQ');
    act(() => channel.transitionPlaying.set(false));
    act(() => channel.pause.open());
    press('KeyQ');
    act(() => store.dispatch(requestRestart()));
    actions.length = 0;
    press('KeyQ');
    expect(actions).toHaveLength(0);
    expect(getPhase(store.getState())).toBe('ACT1');
  });
});

describe('useRoomKeys: H for hints in Room_Mode, Deduction_Board, and Overlays (R21.1, D-4)', () => {
  test('H in Room_Mode dispatches requestHint once and keeps ACT1 with no Overlay or lock change', () => {
    const { store, channel, port, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    lock(channel, port);
    expect(getHintRequestCount(store.getState())).toBe(0);
    expect(getCurrentHint(store.getState())).toBeNull();
    press('KeyH');
    expect(actions.map((a) => a.type)).toEqual(['REQUEST_HINT']);
    expect(getHintRequestCount(store.getState())).toBe(1);
    expect(getCurrentHint(store.getState())).not.toBeNull();
    expect(getPhase(store.getState())).toBe('ACT1');
    expect(channel.overlay.get()).toBeNull();
    expect(channel.pointerLock.get()).toBe('locked');
    expect(port.request).not.toHaveBeenCalled();
    expect(port.exit).not.toHaveBeenCalled();
  });

  test('a held H (repeat) in Room_Mode does not dispatch requestHint', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    press('KeyH', { repeat: true });
    expect(actions).toHaveLength(0);
    expect(getHintRequestCount(store.getState())).toBe(0);
  });

  test('H on the Deduction_Board (ACT2) dispatches requestHint once without requesting Pointer Lock', () => {
    const { store, channel, port, actions } = setUp(reachAllSolved());
    expect(getPhase(store.getState())).toBe('ACT2');
    render(<Keys store={store} channel={channel} />);
    press('KeyH');
    expect(actions.map((a) => a.type)).toEqual(['REQUEST_HINT']);
    expect(getHintRequestCount(store.getState())).toBe(1);
    expect(getCurrentHint(store.getState())).toEqual({
      tier: 'RECONSTRUCT_POINTER',
      textKey: 'hint.reconstruct',
    });
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(port.request).not.toHaveBeenCalled();
    // Repeat H does not dispatch a second time.
    press('KeyH', { repeat: true });
    expect(actions.map((a) => a.type)).toEqual(['REQUEST_HINT']);
    expect(getHintRequestCount(store.getState())).toBe(1);
  });

  const overlays: readonly OverlayKind[] = ['OBJ_01', 'WASTEBASKET', 'CABINET', 'LAPTOP', 'PHONE', 'NOTEBOOK'];

  test.each(overlays)('H does nothing while %s is open (D-4)', (overlay) => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    act(() => channel.overlay.set(overlay));
    const before = store.getState();
    press('KeyH');
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
    expect(getHintRequestCount(store.getState())).toBe(0);
    expect(getCurrentHint(store.getState())).toBeNull();
    expect(channel.overlay.get()).toBe(overlay);
  });
});

describe('useRoomKeys: Deduction_Board (ACT2) keys (R11.3, R11.5, R20.8, R27.4)', () => {
  function openBoard() {
    const ctx = setUp();
    render(<Keys store={ctx.store} channel={ctx.channel} />);
    act(() => ctx.store.dispatch(openDeductionBoard()));
    expect(getPhase(ctx.store.getState())).toBe('ACT2');
    ctx.actions.length = 0;
    return ctx;
  }

  test('Esc closes the Deduction_Board to ACT1 with no Pointer Lock request', () => {
    const { store, channel, port, actions } = openBoard();
    press('Escape');
    expect(actions.map((a) => a.type)).toEqual(['CLOSE_DEDUCTION_BOARD']);
    expect(getPhase(store.getState())).toBe('ACT1');
    expect(channel.overlay.get()).toBeNull();
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.request).not.toHaveBeenCalled();
  });

  // Bug condition exploration (investigation-board-q-toggle-fix, task 1). Fails on unfixed code.
  test('Q closes the Deduction_Board to ACT1 with no Pointer Lock request (Validates: Requirements 1.1, 2.1)', () => {
    const { store, channel, port, actions } = openBoard();
    press('KeyQ');
    expect(actions.map((a) => a.type)).toEqual(['CLOSE_DEDUCTION_BOARD']);
    expect(getPhase(store.getState())).toBe('ACT1');
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).not.toHaveBeenCalled();
  });

  test('Q with repeat, with Ctrl/Alt/Meta, or from an <input> does nothing on the Deduction_Board (Validates: Requirements 2.3, 3.6, 3.7)', () => {
    const { store, channel, port, actions } = openBoard();
    const before = store.getState();
    press('KeyQ', { repeat: true });
    for (const mod of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) press('KeyQ', mod);
    const input = document.body.appendChild(document.createElement('input'));
    act(() => {
      fireEvent.keyDown(input, { code: 'KeyQ' });
    });
    input.remove();
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).not.toHaveBeenCalled();
  });

  test('a held Q from the room (keydown then repeat keydown) leaves the Deduction_Board open (Validates: Requirements 2.3)', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    press('KeyQ');
    press('KeyQ', { repeat: true });
    press('KeyQ', { repeat: true });
    expect(actions.map((a) => a.type)).toEqual(['OPEN_DEDUCTION_BOARD']);
    expect(getPhase(store.getState())).toBe('ACT2');
  });

  test('property: an odd count of Q presses from the room leaves the board open, an even count closed (Validates: Requirements 2.1, 3.1)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 8 }), (count) => {
        const { store, channel } = setUp();
        const { unmount } = render(<Keys store={store} channel={channel} />);
        try {
          for (let i = 0; i < count; i += 1) press('KeyQ');
          return getPhase(store.getState()) === (count % 2 === 1 ? 'ACT2' : 'ACT1');
        } finally {
          unmount();
        }
      }),
      { numRuns: 20 },
    );
  });

  test('a held Esc or Q (repeat) or an already-prevented Esc or Q does not close the Deduction_Board', () => {
    const { store, actions } = openBoard();
    press('Escape', { repeat: true });
    press('KeyQ', { repeat: true });
    expect(actions).toHaveLength(0);
    expect(getPhase(store.getState())).toBe('ACT2');

    act(() => {
      for (const code of ['Escape', 'KeyQ']) {
        const ev = new KeyboardEvent('keydown', { code, cancelable: true });
        ev.preventDefault();
        window.dispatchEvent(ev);
      }
    });
    expect(actions).toHaveLength(0);
    expect(getPhase(store.getState())).toBe('ACT2');
  });

  test('all other room keys (E, Tab, WASD) are ignored on the Deduction_Board and Tab is not prevented', () => {
    const { store, channel, port, actions } = openBoard();
    channel.target.set('OBJ_01');
    const before = store.getState();
    expect(sendPrevented('Tab')).toBe(false);
    expect(sendPrevented('Tab', { repeat: true })).toBe(false);
    for (const code of ['KeyE', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter']) press(code);
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).not.toHaveBeenCalled();
  });

  test('with Pause_Menu open over the Deduction_Board, Esc closes only Pause_Menu and next Esc closes the board', () => {
    const { store, channel, port, actions } = setUp();
    function WithPause() {
      useRoomKeys(store, channel);
      return <TopLayer store={store} channel={channel} />;
    }
    render(<WithPause />);
    act(() => store.dispatch(openDeductionBoard()));
    act(() => channel.pause.open());
    actions.length = 0;

    // Pause_Menu blocks board keys (H, Q, E, Tab) and claims the first Esc.
    press('KeyH');
    press('KeyQ');
    expect(sendPrevented('Tab')).toBe(false);
    expect(actions).toHaveLength(0);

    press('Escape');
    expect(channel.presentationContract.getPauseOpen()).toBe(false);
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(actions).toHaveLength(0);
    expect(port.request).not.toHaveBeenCalled();

    // A held repeat from that Esc does not cascade into closing the board.
    press('Escape', { repeat: true });
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(actions).toHaveLength(0);

    // A new Esc press closes the Deduction_Board without requesting Pointer Lock.
    press('Escape');
    expect(actions.map((a) => a.type)).toEqual(['CLOSE_DEDUCTION_BOARD']);
    expect(getPhase(store.getState())).toBe('ACT1');
    expect(port.request).not.toHaveBeenCalled();
  });

  test('with Restart_Confirmation or transitionPlaying in ACT2, router acts on no key', () => {
    const { store, channel, actions } = openBoard();
    act(() => channel.transitionPlaying.set(true));
    press('Escape');
    press('KeyH');
    act(() => channel.transitionPlaying.set(false));

    act(() => store.dispatch(requestRestart()));
    actions.length = 0;
    const before = store.getState();
    expect(sendPrevented('Escape')).toBe(false);
    press('KeyH');
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
    expect(getPhase(store.getState())).toBe('ACT2');
  });
});

describe('useRoomKeys: modifier and editable target guards', () => {
  test('Ctrl/Alt/Meta shortcuts never trigger room, overlay, or board keys', () => {
    const { store, channel, actions } = setUp();
    render(<Keys store={store} channel={channel} />);
    channel.target.set('OBJ_06');
    const before = store.getState();
    for (const mod of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
      press('KeyQ', mod);
      press('KeyH', mod);
      press('KeyE', mod);
      expect(sendPrevented('Tab', mod)).toBe(false);
    }
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
    expect(channel.overlay.get()).toBeNull();
    expect(getPhase(store.getState())).toBe('ACT1');

    act(() => store.dispatch(openDeductionBoard()));
    actions.length = 0;
    for (const mod of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
      press('KeyH', mod);
      press('Escape', mod);
    }
    expect(actions).toHaveLength(0);
    expect(getPhase(store.getState())).toBe('ACT2');
  });

  test('editable targets ignore letter and Tab shortcuts in Room_Mode and on the Deduction_Board', () => {
    const { store, channel, actions } = setUp();
    function WithInputs() {
      useRoomKeys(store, channel);
      return (
        <div>
          <input data-testid="text-input" />
          <textarea data-testid="text-area" />
          <div data-testid="editable-div" contentEditable suppressContentEditableWarning />
        </div>
      );
    }
    render(<WithInputs />);
    channel.target.set('OBJ_01');
    const targets = [
      screen.getByTestId('text-input'),
      screen.getByTestId('text-area'),
      screen.getByTestId('editable-div'),
    ];
    for (const el of targets) {
      act(() => {
        fireEvent.keyDown(el, { code: 'KeyE' });
        fireEvent.keyDown(el, { code: 'KeyQ' });
        fireEvent.keyDown(el, { code: 'KeyH' });
        fireEvent.keyDown(el, { code: 'Tab' });
      });
    }
    expect(actions).toHaveLength(0);
    expect(channel.overlay.get()).toBeNull();
    expect(getPhase(store.getState())).toBe('ACT1');

    act(() => store.dispatch(openDeductionBoard()));
    actions.length = 0;
    for (const el of targets) {
      act(() => {
        fireEvent.keyDown(el, { code: 'KeyH' });
      });
    }
    expect(actions).toHaveLength(0);
  });
});

describe('useRoomKeys: silent in ACT3 and ACT4 even if still mounted (R1.2)', () => {
  const allKeys = ['KeyE', 'KeyQ', 'KeyH', 'Tab', 'Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD'] as const;

  test.each([
    { label: 'ACT3', build: () => reachAct3() },
    { label: 'ACT4', build: () => reachAct4() },
  ])('in $label the router acts on no key and prevents none, even with target or overlay set', ({ label, build }) => {
    const { store, channel, port, actions } = setUp(build());
    expect(getPhase(store.getState())).toBe(label);
    render(<Keys store={store} channel={channel} />);
    act(() => {
      channel.target.set('OBJ_06');
      channel.overlay.set('NOTEBOOK');
    });
    const before = store.getState();
    for (const code of allKeys) {
      expect(sendPrevented(code)).toBe(false);
    }
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
    expect(getPhase(store.getState())).toBe(label);
    expect(channel.overlay.get()).toBe('NOTEBOOK');
    expect(port.request).not.toHaveBeenCalled();
    expect(port.exit).not.toHaveBeenCalled();
  });

  test('immediately after ACT2 -> ACT3 transition (pressReconstruct) while still mounted, no key acts', () => {
    const { store, channel, port, actions } = setUp(reachAllSolved());
    render(<Keys store={store} channel={channel} />);
    act(() => store.dispatch(pressReconstruct()));
    expect(getPhase(store.getState())).toBe('ACT3');
    actions.length = 0;
    const before = store.getState();
    for (const code of allKeys) {
      expect(sendPrevented(code)).toBe(false);
    }
    expect(actions).toHaveLength(0);
    expect(store.getState()).toBe(before);
    expect(getPhase(store.getState())).toBe('ACT3');
    expect(port.request).not.toHaveBeenCalled();
  });
});

// Preservation (investigation-board-q-toggle-fix, task 2). Passes on unfixed and fixed code.
describe('useRoomKeys: preservation of every key that is not the Q-on-board bug condition', () => {
  const codes = ['Escape', 'KeyH', 'KeyE', 'Tab', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ'] as const;
  const mods = [{}, { ctrlKey: true }, { altKey: true }, { metaKey: true }] as const;
  const keyEvent = fc.record({
    code: fc.constantFrom(...codes),
    repeat: fc.boolean(),
    mod: fc.constantFrom(...mods),
    editable: fc.boolean(),
  });
  type Gen = { code: (typeof codes)[number]; repeat: boolean; mod: (typeof mods)[number]; editable: boolean };
  const isBug = (e: Gen) => e.code === 'KeyQ' && !e.repeat && Object.keys(e.mod).length === 0 && !e.editable;

  function fireOn(e: Gen): boolean {
    const el = e.editable ? document.body.appendChild(document.createElement('input')) : null;
    let notPrevented = true;
    try {
      act(() => {
        notPrevented = fireEvent.keyDown(el ?? window, { code: e.code, repeat: e.repeat, cancelable: true, ...e.mod });
      });
    } finally {
      el?.remove();
    }
    return !notPrevented;
  }

  test('property: on the Deduction_Board every non-bug key event matches the unfixed routing table (Validates: Requirements 3.1, 3.2, 3.3, 3.6, 3.7)', () => {
    fc.assert(
      fc.property(keyEvent.filter((e) => !isBug(e)), (e) => {
        const { store, channel, port, actions } = setUp();
        const { unmount } = render(<Keys store={store} channel={channel} />);
        try {
          act(() => store.dispatch(openDeductionBoard()));
          actions.length = 0;
          const prevented = fireOn(e);
          const plain = Object.keys(e.mod).length === 0 && !e.repeat;
          let expected: string[] = [];
          if (plain && e.code === 'Escape') expected = ['CLOSE_DEDUCTION_BOARD'];
          if (plain && e.code === 'KeyH' && !e.editable) expected = ['REQUEST_HINT'];
          const phase = getPhase(store.getState());
          return (
            JSON.stringify(actions.map((a) => a.type)) === JSON.stringify(expected) &&
            phase === (expected[0] === 'CLOSE_DEDUCTION_BOARD' ? 'ACT1' : 'ACT2') &&
            !prevented &&
            channel.overlay.get() === null &&
            port.request.mock.calls.length === 0
          );
        } finally {
          unmount();
        }
      }),
      { numRuns: 60 },
    );
  });

  test('property: in Room_Mode Q opens the board only when plain, non-repeat and non-editable (Validates: Requirements 3.1, 3.7)', () => {
    fc.assert(
      fc.property(
        keyEvent.filter((e) => e.code === 'KeyQ'),
        (e) => {
          const { store, channel, actions } = setUp();
          const { unmount } = render(<Keys store={store} channel={channel} />);
          try {
            fireOn(e);
            const expected = isBug(e) ? ['OPEN_DEDUCTION_BOARD'] : [];
            return (
              JSON.stringify(actions.map((a) => a.type)) === JSON.stringify(expected) &&
              getPhase(store.getState()) === (isBug(e) ? 'ACT2' : 'ACT1')
            );
          } finally {
            unmount();
          }
        },
      ),
      { numRuns: 40 },
    );
  });

  test('property: Q dispatches nothing under any Overlay, Pause_Menu, Restart_Confirmation or transition (Validates: Requirements 3.4, 3.5)', () => {
    const blockers = ['OBJ_01', 'WASTEBASKET', 'CABINET', 'LAPTOP', 'PHONE', 'NOTEBOOK', 'pause', 'restart', 'transition'] as const;
    fc.assert(
      fc.property(fc.constantFrom(...blockers), fc.boolean(), (blocker, repeat) => {
        const { store, channel, actions } = setUp();
        const { unmount } = render(<Keys store={store} channel={channel} />);
        try {
          act(() => {
            if (blocker === 'pause') channel.pause.open();
            else if (blocker === 'restart') store.dispatch(requestRestart());
            else if (blocker === 'transition') channel.transitionPlaying.set(true);
            else channel.overlay.set(blocker);
          });
          actions.length = 0;
          const before = store.getState();
          press('KeyQ', { repeat });
          return actions.length === 0 && store.getState() === before && getPhase(store.getState()) === 'ACT1';
        } finally {
          unmount();
        }
      }),
      { numRuns: 30 },
    );
  });

  test('property: Q dispatches nothing in ACT3 and ACT4 (Validates: Requirements 3.5)', () => {
    fc.assert(
      fc.property(fc.constantFrom('ACT3', 'ACT4'), (label) => {
        const { store, channel, actions } = setUp(label === 'ACT3' ? reachAct3() : reachAct4());
        const { unmount } = render(<Keys store={store} channel={channel} />);
        try {
          press('KeyQ');
          return actions.length === 0 && getPhase(store.getState()) === label;
        } finally {
          unmount();
        }
      }),
      { numRuns: 6 },
    );
  });
});
