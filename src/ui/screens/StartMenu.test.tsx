import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { composeApp } from '../../app/compose';
import { getPhase, getPreferences, setLanguage, setReduceEffects, type Action, type EngineStore } from '../../engine';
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

/** The Start button is the one primary button of the menu. */
function startButton(): HTMLElement {
  const button = document.querySelector<HTMLElement>('button.primary');
  if (button === null) throw new Error('no Start button');
  return button;
}

describe('StartMenu', () => {
  test('the Start button is focused on mount and shows the EN or VI text from t()', () => {
    const { store } = recordingStore();
    render(<StartMenu store={store} />);
    const button = startButton();
    expect(document.activeElement).toBe(button);
    expect(button.textContent).toBe(uiEn[UI_KEYS.startButton]);
  });

  test('renders Vietnamese text after the Language preference is VI', () => {
    const { store } = recordingStore();
    store.dispatch(setLanguage('VI'));
    render(<StartMenu store={store} />);
    expect(startButton().textContent).toBe(uiVi[UI_KEYS.startButton]);
  });

  test('a click dispatches startGame once and leaves START_MENU', () => {
    const { store, actions } = recordingStore();
    render(<StartMenu store={store} />);
    fireEvent.click(startButton());
    expect(actions.filter((a) => a.type === 'START_GAME')).toHaveLength(1);
    expect(getPhase(store.getState())).toBe('CASE_SELECT');
  });

  test('Enter dispatches startGame once, and a held Enter does not repeat it', () => {
    const { store, actions } = recordingStore();
    render(<StartMenu store={store} />);
    const button = startButton();
    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    expect(actions.filter((a) => a.type === 'START_GAME')).toHaveLength(1);
  });

  test('other keys do nothing', () => {
    const { store, actions } = recordingStore();
    render(<StartMenu store={store} />);
    fireEvent.keyDown(startButton(), { key: 'a' });
    expect(actions).toHaveLength(0);
  });

  test('shows the Language choice and Reduce effects with the values of getPreferences, next to Start', () => {
    const { store } = recordingStore();
    store.dispatch(setLanguage('VI'));
    store.dispatch(setReduceEffects(true));
    render(<StartMenu store={store} />);
    expect(getPreferences(store.getState())).toMatchObject({ language: 'VI', reduceEffects: true });
    expect(screen.getByTestId('settings-language-VI').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('settings-language-EN').getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('settings-reduce-effects').getAttribute('aria-checked')).toBe('true');
    expect(startButton().parentElement).toBe(screen.getByTestId('settings-controls').parentElement);
  });

  test('picking a Language dispatches setLanguage once and all visible text follows, including Start', () => {
    const { store, actions } = recordingStore();
    render(<StartMenu store={store} />);
    expect(startButton().textContent).toBe(uiEn[UI_KEYS.startButton]);
    fireEvent.click(screen.getByTestId('settings-language-VI'));
    expect(actions).toEqual([setLanguage('VI')]);
    expect(startButton().textContent).toBe(uiVi[UI_KEYS.startButton]);
    expect(screen.getByTestId('settings-language-VI').textContent).toBe(uiVi[UI_KEYS.settingsLanguageVi]);
    expect(screen.getByTestId('settings-reduce-effects').textContent).toBe(uiVi[UI_KEYS.settingsReduceEffects]);
    fireEvent.click(screen.getByTestId('settings-language-EN'));
    expect(actions).toEqual([setLanguage('VI'), setLanguage('EN')]);
    expect(startButton().textContent).toBe(uiEn[UI_KEYS.startButton]);
    expect(screen.getByTestId('settings-language-EN').textContent).toBe(uiEn[UI_KEYS.settingsLanguageEn]);
    expect(screen.getByTestId('settings-reduce-effects').textContent).toBe(uiEn[UI_KEYS.settingsReduceEffects]);
    expect(getPhase(store.getState())).toBe('START_MENU');
  });

  test('toggling Reduce effects dispatches setReduceEffects with the new value', () => {
    const { store, actions } = recordingStore();
    render(<StartMenu store={store} />);
    fireEvent.click(screen.getByTestId('settings-reduce-effects'));
    expect(actions).toEqual([setReduceEffects(true)]);
    expect(getPreferences(store.getState()).reduceEffects).toBe(true);
    fireEvent.click(screen.getByTestId('settings-reduce-effects'));
    expect(actions).toEqual([setReduceEffects(true), setReduceEffects(false)]);
  });

  test('Language and Reduce effects changes do not start the game', () => {
    const { store, actions } = recordingStore();
    render(<StartMenu store={store} />);
    fireEvent.click(screen.getByTestId('settings-language-VI'));
    fireEvent.click(screen.getByTestId('settings-reduce-effects'));
    expect(actions.some((a) => a.type === 'START_GAME')).toBe(false);
    expect(getPhase(store.getState())).toBe('START_MENU');
  });

  test('renders the AFTER TRACE brand heading alongside localized Case #01 eyebrow and subtitle', () => {
    const { store } = recordingStore();
    render(<StartMenu store={store} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('AFTER TRACE');
    expect(screen.getByTestId('start-menu-eyebrow').textContent).toBe(uiEn[UI_KEYS.brandEyebrow]);
    expect(screen.getByTestId('start-menu-subtitle').textContent).toBe(uiEn[UI_KEYS.brandSubtitle]);

    fireEvent.click(screen.getByTestId('settings-language-VI'));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('AFTER TRACE');
    expect(screen.getByTestId('start-menu-eyebrow').textContent).toBe(uiVi[UI_KEYS.brandEyebrow]);
    expect(screen.getByTestId('start-menu-subtitle').textContent).toBe(uiVi[UI_KEYS.brandSubtitle]);
  });

  test('sets data-reduce-effects="true" when reduceEffects is enabled', () => {
    const { store } = recordingStore();
    render(<StartMenu store={store} />);
    expect(screen.getByTestId('start-menu').getAttribute('data-reduce-effects')).toBeNull();
    fireEvent.click(screen.getByTestId('settings-reduce-effects'));
    expect(screen.getByTestId('start-menu').getAttribute('data-reduce-effects')).toBe('true');
  });
});