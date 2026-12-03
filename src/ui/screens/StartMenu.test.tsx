import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { composeApp } from '../../app/compose';
import { getPhase, setLanguage, type Action, type EngineStore } from '../../engine';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { UI_KEYS } from '../uiKeys';
import { StartMenu } from './StartMenu';

/** A real store whose dispatches are recorded. */
function recordingStore(): { store: EngineStore; actions: Action[] } {
  const result = composeApp();
  if (!result.ok) throw new Error('compose failed');
  const actions: Action[] = [];
  const store: EngineStore = {
    ...result.store,
    dispatch: (action) => {
      actions.push(action);
      result.store.dispatch(action);
    },
  };
  return { store, actions };
}

describe('StartMenu', () => {
  test('the Start button is focused on mount and shows the EN or VI text from t()', () => {
    const { store } = recordingStore();
    render(<StartMenu store={store} />);
    const button = screen.getByRole('button');
    expect(document.activeElement).toBe(button);
    expect(button.textContent).toBe(uiVi[UI_KEYS.startButton]);
  });

  test('renders English text after the Language preference is EN', () => {
    const { store } = recordingStore();
    store.dispatch(setLanguage('EN'));
    render(<StartMenu store={store} />);
    expect(screen.getByRole('button').textContent).toBe(uiEn[UI_KEYS.startButton]);
  });

  test('a click dispatches startGame once and leaves START_MENU', () => {
    const { store, actions } = recordingStore();
    render(<StartMenu store={store} />);
    fireEvent.click(screen.getByRole('button'));
    expect(actions.filter((a) => a.type === 'START_GAME')).toHaveLength(1);
    expect(getPhase(store.getState())).toBe('CASE_SELECT');
  });

  test('Enter dispatches startGame once, and a held Enter does not repeat it', () => {
    const { store, actions } = recordingStore();
    render(<StartMenu store={store} />);
    const button = screen.getByRole('button');
    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    expect(actions.filter((a) => a.type === 'START_GAME')).toHaveLength(1);
  });

  test('other keys do nothing', () => {
    const { store, actions } = recordingStore();
    render(<StartMenu store={store} />);
    fireEvent.keyDown(screen.getByRole('button'), { key: 'a' });
    expect(actions).toHaveLength(0);
  });
});
