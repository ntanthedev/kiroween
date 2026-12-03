// The Interaction_Channel through a real Engine_Store (design "HUD, targeting
// and the Interaction_Channel shape", "Pointer Lock state machine", R1.2, R3.5,
// R9.2–R9.12, R20.8, R29.1–R29.7). Engine state is reached by dispatching the
// normal play path through the store.
import { describe, expect, test, vi } from 'vitest';
import {
  acceptCase,
  closeDeductionBoard,
  createStore,
  getPhase,
  getRunIdentity,
  openDeductionBoard,
  requestRestart,
  type EngineStore,
} from '../engine';
import { ACT1_PREFIX, RESTART_PREFIX, freshEngineForTest } from '../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from './channel';

/** Every own key and every object or function reachable from `root`. */
function collect(root: object): { keys: string[]; values: Set<unknown> } {
  const keys: string[] = [];
  const values = new Set<unknown>();
  const visit = (value: unknown) => {
    if ((typeof value !== 'object' && typeof value !== 'function') || value === null) return;
    if (values.has(value)) return;
    values.add(value);
    for (const key of Object.keys(value)) {
      keys.push(key);
      visit((value as Record<string, unknown>)[key]);
    }
  };
  visit(root);
  values.delete(root);
  return { keys, values };
}
function fakePort() {
  return { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
}

function dispatchAll(store: EngineStore, actions: readonly Parameters<EngineStore['dispatch']>[0][]) {
  for (const action of actions) store.dispatch(action);
}

/** A store in ACT1 reached through the play path, and a channel with a fake port. */
function setUp() {
  const store = createStore(freshEngineForTest());
  const port = fakePort();
  const { channel, writers } = createInteractionChannel(store, port);
  dispatchAll(store, ACT1_PREFIX);
  expect(getPhase(store.getState())).toBe('ACT1');
  return { store, port, channel, writers };
}

/** Click, then the browser grants the lock to the target. */
function lock(channel: ReturnType<typeof setUp>['channel']) {
  channel.pointerLock.request();
  channel.pointerLock.onLockChange(true);
  expect(channel.pointerLock.get()).toBe('locked');
}

describe('shape and write handles (R29.1, R29.7)', () => {
  test('the channel carries no pressure, step or reset handle', () => {
    const { channel, writers } = setUp();
    expect(Object.keys(channel).sort()).toEqual([
      'onRunReset',
      'overlay',
      'pause',
      'pointerLock',
      'presentationContract',
      'target',
      'transitionPlaying',
    ]);
    expect(Object.keys(channel.presentationContract).sort()).toEqual([
      'getPauseOpen',
      'getPressure',
      'getSnapshot',
      'getStep',
      'subscribe',
    ]);
    expect(Object.keys(channel.pause).sort()).toEqual(['close', 'open']);
    expect(Object.keys(writers).sort()).toEqual(['pressure', 'step']);
    expect(Object.keys(writers.pressure)).toEqual(['set']);
    expect(Object.keys(writers.step)).toEqual(['set']);
    // Nothing reachable from the channel is a write handle, and nothing
    // reachable from the channel or the writers is the contract reset.
    const channelValues = collect(channel);
    expect(channelValues.values.has(writers.pressure)).toBe(false);
    expect(channelValues.values.has(writers.step)).toBe(false);
    const keys = [...channelValues.keys, ...collect(writers).keys];
    expect(keys.filter((k) => /reset/i.test(k))).toEqual(['onRunReset']);
  });

  test('writers write the same contract the channel reads', () => {
    const { store, channel, writers } = setUp();
    const runId = getRunIdentity(store.getState());
    writers.pressure.set(runId, { on: true, periodMs: 700 });
    writers.step.set(runId, { kind: 'rewind', index: 0, status: 'running' });
    expect(channel.presentationContract.getPressure(runId)).toEqual({ on: true, periodMs: 700 });
    expect(channel.presentationContract.getStep(runId)).toEqual({
      kind: 'rewind',
      index: 0,
      status: 'running',
    });
  });

  test('the contract starts tagged with the store Run', () => {
    const store = createStore(freshEngineForTest());
    const { channel } = createInteractionChannel(store);
    const runId = getRunIdentity(store.getState());
    expect(channel.presentationContract.getSnapshot().pressure.runId).toBe(runId);
    expect(channel.presentationContract.getSnapshot().presentationStep.runId).toBe(runId);
  });

  test('the channel subscribes to the store once', () => {
    const inner = createStore(freshEngineForTest());
    const subscribe = vi.fn(inner.subscribe);
    createInteractionChannel({ ...inner, subscribe });
    expect(subscribe).toHaveBeenCalledTimes(1);
  });
});

describe('display fields', () => {
  test('target, overlay and transitionPlaying notify only on change', () => {
    const { channel } = setUp();
    const onTarget = vi.fn();
    channel.target.subscribe(onTarget);
    channel.target.set('OBJ_01');
    channel.target.set('OBJ_01');
    expect(channel.target.get()).toBe('OBJ_01');
    expect(onTarget).toHaveBeenCalledTimes(1);

    const onOverlay = vi.fn();
    const stop = channel.overlay.subscribe(onOverlay);
    channel.overlay.set('PHONE');
    stop();
    channel.overlay.set(null);
    expect(onOverlay).toHaveBeenCalledTimes(1);

    const onTransition = vi.fn();
    channel.transitionPlaying.subscribe(onTransition);
    channel.transitionPlaying.set(false);
    channel.transitionPlaying.set(true);
    expect(onTransition).toHaveBeenCalledTimes(1);
  });

  test('target holds OBJ_06 (the wall photo) and a Run change clears it', () => {
    const { store, channel } = setUp();
    const oldRun = getRunIdentity(store.getState());
    const onTarget = vi.fn();
    channel.target.subscribe(onTarget);
    channel.target.set('OBJ_06');
    expect(channel.target.get()).toBe('OBJ_06');
    expect(onTarget).toHaveBeenCalledTimes(1);

    dispatchAll(store, RESTART_PREFIX);

    expect(getRunIdentity(store.getState())).not.toBe(oldRun);
    expect(channel.target.get()).toBeNull();
    expect(onTarget).toHaveBeenCalledTimes(2);
  });
});

describe('Pointer Lock request and grant (R9.2, R9.6, R9.7, R9.11)', () => {
  test('a double click makes one native request', () => {
    const { channel, port } = setUp();
    channel.pointerLock.request();
    channel.pointerLock.request();
    expect(port.request).toHaveBeenCalledTimes(1);
    expect(channel.pointerLock.get()).toBe('pending');
  });

  test('the native request is made inside the request() call', () => {
    const { channel, port } = setUp();
    port.request.mockImplementation(() => {
      expect(channel.pointerLock.get()).toBe('pending');
    });
    channel.pointerLock.request();
    expect(port.request).toHaveBeenCalledTimes(1);
  });

  test('a request while locked makes no native call', () => {
    const { channel, port } = setUp();
    lock(channel);
    channel.pointerLock.request();
    expect(port.request).toHaveBeenCalledTimes(1);
  });

  test('a grant in Room_Mode locks and exits nothing', () => {
    const { channel, port } = setUp();
    const listener = vi.fn();
    channel.pointerLock.subscribe(listener);
    lock(channel);
    expect(port.exit).not.toHaveBeenCalled();
    expect(listener).toHaveBeenCalledTimes(2); // pending, locked
  });

  test('Esc (lock leaves the target) unlocks without a native exit', () => {
    const { channel, port } = setUp();
    lock(channel);
    channel.pointerLock.onLockChange(false);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).not.toHaveBeenCalled();
  });

  test('a lock error unlocks, and a new click requests again', () => {
    const { channel, port } = setUp();
    channel.pointerLock.request();
    channel.pointerLock.onLockError();
    expect(channel.pointerLock.get()).toBe('unlocked');
    channel.pointerLock.request();
    expect(port.request).toHaveBeenCalledTimes(2);
  });

  test('without a port the channel makes no native call and still tracks state', () => {
    const store = createStore(freshEngineForTest());
    const { channel } = createInteractionChannel(store);
    dispatchAll(store, ACT1_PREFIX);
    channel.pointerLock.request();
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('locked');
    channel.overlay.set('OBJ_01');
    expect(channel.pointerLock.get()).toBe('unlocked');
  });
});

describe('late grants (R9.12)', () => {
  test('a grant with no outstanding request is handed back', () => {
    const { channel, port } = setUp();
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
  });

  test('a grant arriving after an Overlay opened is handed back', () => {
    const { channel, port } = setUp();
    channel.pointerLock.request();
    channel.overlay.set('OBJ_01');
    port.exit.mockClear();
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
  });

  test('a grant arriving while the Restart_Confirmation is shown is handed back', () => {
    const { store, channel, port } = setUp();
    channel.pointerLock.request();
    store.dispatch(requestRestart());
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalled();
  });

  test('a grant for a request made before the Phase left and came back is handed back', () => {
    const { store, channel, port } = setUp();
    channel.pointerLock.request();
    store.dispatch(openDeductionBoard());
    store.dispatch(closeDeductionBoard());
    expect(getPhase(store.getState())).toBe('ACT1');
    port.exit.mockClear();
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
  });

  test('a grant for a request of a previous Run is handed back', () => {
    const { store, channel, port } = setUp();
    channel.pointerLock.request();
    dispatchAll(store, [...RESTART_PREFIX, acceptCase()]);
    expect(getPhase(store.getState())).toBe('ACT1');
    port.exit.mockClear();
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
  });
});

describe('auto-release (R9.4, R1.2, R20.8)', () => {
  test('opening an Overlay releases the lock', () => {
    const { channel, port } = setUp();
    lock(channel);
    channel.overlay.set('OBJ_01');
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
  });

  test('overlay listeners already see the lock released', () => {
    const { channel } = setUp();
    lock(channel);
    const seen: string[] = [];
    channel.overlay.subscribe(() => seen.push(channel.pointerLock.get()));
    channel.overlay.set('PHONE');
    expect(seen).toEqual(['unlocked']);
  });

  test('switching from one Overlay to another or closing one releases nothing more', () => {
    const { channel, port } = setUp();
    channel.overlay.set('OBJ_01');
    channel.overlay.set('NOTEBOOK');
    channel.overlay.set(null);
    expect(port.exit).not.toHaveBeenCalled();
  });

  test('opening the Pause_Menu releases the lock', () => {
    const { channel, port } = setUp();
    lock(channel);
    channel.pause.open();
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
  });

  test('a transition starting releases the lock', () => {
    const { channel, port } = setUp();
    lock(channel);
    channel.transitionPlaying.set(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
  });

  test('the Phase leaving ACT1 releases the lock', () => {
    const { store, channel, port } = setUp();
    lock(channel);
    store.dispatch(openDeductionBoard());
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
  });

  test('a pending request is cancelled by a release too', () => {
    const { channel, port } = setUp();
    channel.pointerLock.request();
    channel.overlay.set('LAPTOP');
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
  });

  test('release while unlocked makes no native call', () => {
    const { channel, port } = setUp();
    channel.pointerLock.release();
    channel.overlay.set('CABINET');
    expect(port.exit).not.toHaveBeenCalled();
  });
});

describe('Run-change reset through a real store (R3.5, R29.4)', () => {
  test('a Restart resets every field to its new-Run value and runs each cleanup once', () => {
    const { store, channel, writers, port } = setUp();
    const oldRun = getRunIdentity(store.getState());
    channel.target.set('OBJ_01');
    writers.pressure.set(oldRun, { on: true, periodMs: 600 });
    writers.step.set(oldRun, { kind: 'beat3', index: 2, status: 'held' });
    lock(channel);
    const cleanup = vi.fn();
    const removed = vi.fn();
    channel.onRunReset(cleanup);
    const unregister = channel.onRunReset(removed);
    unregister();

    dispatchAll(store, RESTART_PREFIX);

    const newRun = getRunIdentity(store.getState());
    expect(newRun).not.toBe(oldRun);
    expect(channel.target.get()).toBeNull();
    expect(channel.overlay.get()).toBeNull();
    expect(channel.transitionPlaying.get()).toBe(false);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalled();
    expect(channel.presentationContract.getSnapshot()).toEqual({
      pauseOpen: false,
      pressure: { runId: newRun, value: { on: false } },
      presentationStep: { runId: newRun, value: null },
    });
    expect(channel.presentationContract.getPressure(newRun)).toEqual({ on: false });
    expect(channel.presentationContract.getStep(newRun)).toBeNull();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(removed).not.toHaveBeenCalled();
  });

  test('a Restart clears an open Overlay, a playing transition and an open Pause_Menu', () => {
    const { store, channel } = setUp();
    channel.overlay.set('PHONE');
    channel.transitionPlaying.set(true);
    channel.pause.open();

    dispatchAll(store, RESTART_PREFIX);

    expect(channel.overlay.get()).toBeNull();
    expect(channel.transitionPlaying.get()).toBe(false);
    expect(channel.presentationContract.getPauseOpen()).toBe(false);
  });

  test('state changes inside the same Run reset nothing', () => {
    const { store, channel, writers } = setUp();
    const runId = getRunIdentity(store.getState());
    const cleanup = vi.fn();
    channel.onRunReset(cleanup);
    channel.target.set('OBJ_01');
    writers.pressure.set(runId, { on: true, periodMs: 600 });
    store.dispatch(openDeductionBoard());
    store.dispatch(closeDeductionBoard());
    expect(channel.target.get()).toBe('OBJ_01');
    expect(channel.presentationContract.getPressure(runId)).toEqual({ on: true, periodMs: 600 });
    expect(cleanup).not.toHaveBeenCalled();
  });
});
