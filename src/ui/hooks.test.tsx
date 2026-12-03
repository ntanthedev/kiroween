import { act, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { acceptCase, getPhase, setLanguage, startGame, type EngineStore } from '../engine';
import { composeApp } from '../app/compose';
import { useChannel, useEngineState, useSelector, type ChannelValue } from './hooks';

function newStore(): EngineStore {
  const result = composeApp();
  if (!result.ok) throw new Error('compose failed');
  return result.store;
}

describe('useEngineState', () => {
  test('re-renders when the state changes and not for a dispatch that changes nothing (R3.8)', () => {
    const store = newStore();
    let renders = 0;
    function Probe() {
      renders += 1;
      return <p data-testid="phase">{getPhase(useEngineState(store))}</p>;
    }
    render(<Probe />);
    expect(screen.getByTestId('phase').textContent).toBe('START_MENU');
    const initial = renders;

    // ACCEPT_CASE is not allowed at START_MENU: the Engine keeps the same state object.
    act(() => store.dispatch(acceptCase()));
    expect(renders).toBe(initial);

    act(() => store.dispatch(startGame()));
    expect(screen.getByTestId('phase').textContent).toBe('CASE_SELECT');
    expect(renders).toBeGreaterThan(initial);
  });
});

describe('useSelector', () => {
  test('a Selector that builds a new object is computed once per state, so an unrelated render does not loop', () => {
    const store = newStore();
    let selectorCalls = 0;
    const select = (state: ReturnType<EngineStore['getState']>) => {
      selectorCalls += 1;
      return { phase: getPhase(state) };
    };
    let renders = 0;
    function Probe() {
      renders += 1;
      return <p data-testid="phase">{useSelector(store, select).phase}</p>;
    }
    const { rerender } = render(<Probe />);
    const callsAfterMount = selectorCalls;
    rerender(<Probe />);
    // The same state and the same selector function: the cached value is reused.
    expect(selectorCalls).toBe(callsAfterMount);

    act(() => store.dispatch(startGame()));
    expect(screen.getByTestId('phase').textContent).toBe('CASE_SELECT');
    expect(renders).toBeLessThan(10);
  });

  test('a preference change re-renders a reader of the preferences', () => {
    const store = newStore();
    function Probe() {
      return <p data-testid="lang">{useSelector(store, (s) => s.prefs.language)}</p>;
    }
    render(<Probe />);
    const before = screen.getByTestId('lang').textContent;
    act(() => store.dispatch(setLanguage(before === 'VI' ? 'EN' : 'VI')));
    expect(screen.getByTestId('lang').textContent).not.toBe(before);
  });
});

describe('useChannel', () => {
  test('follows an external value and re-renders only when it is set to a new value', () => {
    let value = 'a';
    const listeners = new Set<() => void>();
    const field: ChannelValue<string> = {
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      get: () => value,
    };
    let renders = 0;
    function Probe() {
      renders += 1;
      return <p data-testid="value">{useChannel(field)}</p>;
    }
    render(<Probe />);
    expect(screen.getByTestId('value').textContent).toBe('a');
    const initial = renders;

    act(() => listeners.forEach((l) => l())); // notified with no change
    expect(renders).toBe(initial);

    value = 'b';
    act(() => listeners.forEach((l) => l()));
    expect(screen.getByTestId('value').textContent).toBe('b');
  });
});
