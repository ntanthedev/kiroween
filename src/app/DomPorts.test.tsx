import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { createStore } from '../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../engine/__fixtures__/reach';
import { createInteractionChannel } from '../interaction/channel';
import { DomPorts } from './DomPorts';
import { createPointerLockPort } from './pointerLockPort';

// jsdom has no Pointer Lock API: give it the two members the port reads.
afterEach(() => {
  delete (document as unknown as Record<string, unknown>).pointerLockElement;
  delete (document as unknown as Record<string, unknown>).exitPointerLock;
});

function setUp() {
  Object.defineProperty(document, 'exitPointerLock', { configurable: true, value: vi.fn() });
  const store = createStore(freshEngineForTest());
  const port = createPointerLockPort();
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  const canvas = document.createElement('canvas');
  port.setTarget(canvas);
  return { store, channel, port, canvas };
}

describe('DomPorts', () => {
  test('under StrictMode exactly one listener pair is active, and unmount removes it', () => {
    const { channel, port } = setUp();
    const onLockChange = vi.spyOn(channel.pointerLock, 'onLockChange');
    const onLockError = vi.spyOn(channel.pointerLock, 'onLockError');
    const { unmount } = render(
      <StrictMode>
        <DomPorts channel={channel} port={port} />
      </StrictMode>,
    );
    act(() => {
      document.dispatchEvent(new Event('pointerlockchange'));
      document.dispatchEvent(new Event('pointerlockerror'));
    });
    expect(onLockChange).toHaveBeenCalledTimes(1);
    expect(onLockError).toHaveBeenCalledTimes(1);

    unmount();
    act(() => {
      document.dispatchEvent(new Event('pointerlockchange'));
      document.dispatchEvent(new Event('pointerlockerror'));
    });
    expect(onLockChange).toHaveBeenCalledTimes(1);
    expect(onLockError).toHaveBeenCalledTimes(1);
  });

  test('a lock change reports whether the lock belongs to the Lock_Target', () => {
    const { channel, port, canvas } = setUp();
    const onLockChange = vi.spyOn(channel.pointerLock, 'onLockChange');
    render(<DomPorts channel={channel} port={port} />);

    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => canvas });
    act(() => {
      document.dispatchEvent(new Event('pointerlockchange'));
    });
    expect(onLockChange).toHaveBeenLastCalledWith(true);

    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => document.body });
    act(() => {
      document.dispatchEvent(new Event('pointerlockchange'));
    });
    expect(onLockChange).toHaveBeenLastCalledWith(false);

    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => null });
    act(() => {
      document.dispatchEvent(new Event('pointerlockchange'));
    });
    expect(onLockChange).toHaveBeenLastCalledWith(false);
  });

  test('exit() calls nothing without a locked element', () => {
    const { port } = setUp();
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => null });
    const exit = vi.fn();
    Object.defineProperty(document, 'exitPointerLock', { configurable: true, value: exit });
    port.exit();
    expect(exit).not.toHaveBeenCalled();
  });
});
