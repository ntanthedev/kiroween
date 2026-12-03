// R9.12 late grants (DD-12): a Pointer Lock grant that arrives after the Game
// moved on is handed straight back. The real channel, a real Engine_Store and a
// fake native port.
import { describe, expect, test, vi } from 'vitest';
import {
  confirmRestart,
  createStore,
  getPhase,
  getRunIdentity,
  openDeductionBoard,
  requestRestart,
  type EngineStore,
} from '../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from './channel';

function setUp() {
  const store: EngineStore = createStore(freshEngineForTest());
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  expect(getPhase(store.getState())).toBe('ACT1');
  return { store, port, channel };
}

describe('late Pointer Lock grants (R9.12)', () => {
  test('an acceptable grant ends locked and the port is not asked to exit', () => {
    const { port, channel } = setUp();
    channel.pointerLock.request();
    expect(port.request).toHaveBeenCalledTimes(1);
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('locked');
    expect(port.exit).not.toHaveBeenCalled();
  });

  test('a grant after an Overlay opened ends unlocked and exits once', () => {
    const { port, channel } = setUp();
    channel.pointerLock.request();
    channel.overlay.set('OBJ_01');
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
    // The Overlay's own release handed the pending request back; the late grant is exited once more at most.
    expect(port.exit.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(port.exit.mock.calls.length).toBeLessThanOrEqual(2);
  });

  test('a grant after a Restart (new runId) ends unlocked and the port exits', () => {
    const { store, port, channel } = setUp();
    channel.pointerLock.request();
    const run = getRunIdentity(store.getState());
    store.dispatch(requestRestart());
    store.dispatch(confirmRestart());
    expect(getRunIdentity(store.getState())).not.toBe(run);
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalled();
  });

  test('a grant after a Phase change (openDeductionBoard) ends unlocked and the port exits', () => {
    const { store, port, channel } = setUp();
    channel.pointerLock.request();
    store.dispatch(openDeductionBoard());
    expect(getPhase(store.getState())).toBe('ACT2');
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalled();
  });

  test('a grant while the Pause_Menu is open ends unlocked and the port exits', () => {
    const { port, channel } = setUp();
    channel.pointerLock.request();
    channel.pause.open();
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalled();
  });

  test('a grant with no request outstanding never locks', () => {
    const { channel } = setUp();
    channel.pointerLock.onLockChange(true);
    expect(channel.pointerLock.get()).toBe('unlocked');
  });
});
