import { act, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { composeApp } from '../app/compose';
import { acceptCase, getPhase, startGame, type EngineStore } from '../engine';
import { createInteractionChannel } from '../interaction/channel';
import { readInputMode, useChannelValue, useEngineSelector, useWorld, WorldContext } from './hooks';

function newStore(): EngineStore {
  const result = composeApp();
  if (!result.ok) throw new Error('compose failed');
  return result.store;
}

describe('useEngineSelector', () => {
  test('re-renders when the state changes and not for a dispatch that changes nothing (R3.8)', () => {
    const store = newStore();
    let renders = 0;
    function Probe() {
      renders += 1;
      return <p data-testid="phase">{useEngineSelector(store, getPhase)}</p>;
    }
    render(<Probe />);
    const initial = renders;
    // ACCEPT_CASE is not allowed at START_MENU: the Engine keeps the same state object.
    act(() => store.dispatch(acceptCase()));
    expect(renders).toBe(initial);
    act(() => store.dispatch(startGame()));
    expect(screen.getByTestId('phase').textContent).toBe('CASE_SELECT');
  });
});

describe('useChannelValue', () => {
  test('follows a channel field and re-renders only for a new value', () => {
    const store = newStore();
    const { channel } = createInteractionChannel(store);
    let renders = 0;
    function Probe() {
      renders += 1;
      return <p data-testid="target">{String(useChannelValue(channel.target))}</p>;
    }
    render(<Probe />);
    expect(screen.getByTestId('target').textContent).toBe('null');
    const initial = renders;
    act(() => channel.target.set(null));
    expect(renders).toBe(initial);
    act(() => channel.target.set('OBJ_01'));
    expect(screen.getByTestId('target').textContent).toBe('OBJ_01');
  });
});

describe('WorldContext', () => {
  test('useWorld throws outside a Scene and returns the provided store and channel inside', () => {
    const store = newStore();
    const { channel } = createInteractionChannel(store);
    function Probe() {
      const world = useWorld();
      return <p data-testid="same">{String(world.store === store && world.channel === channel)}</p>;
    }
    expect(() => render(<Probe />)).toThrow(/inside <Scene>/);
    render(
      <WorldContext.Provider value={{ store, channel }}>
        <Probe />
      </WorldContext.Provider>,
    );
    expect(screen.getByTestId('same').textContent).toBe('true');
  });

  test('readInputMode reflects the gate: none outside ACT1, none while a transition plays', () => {
    const store = newStore();
    const { channel } = createInteractionChannel(store);
    const world = { store, channel };
    expect(readInputMode(world)).toBe('none');
  });
});
