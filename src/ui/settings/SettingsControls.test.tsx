import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { createStore, getPreferences, setLanguage, type Action, type EngineStore } from '../../engine';
import { freshEngineForTest } from '../../engine/__fixtures__/reach';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { UI_KEYS } from '../uiKeys';
import { SettingsControls } from './SettingsControls';

/** A real store whose dispatches are recorded. */
function recordingStore(): { store: EngineStore; actions: Action[] } {
  const real = createStore(freshEngineForTest());
  const actions: Action[] = [];
  const store: EngineStore = {
    ...real,
    dispatch: (action) => {
      actions.push(action);
      real.dispatch(action);
    },
  };
  return { store, actions };
}

describe('SettingsControls', () => {
  test('shows both languages and Reduce effects in the current Language, with the values from getPreferences', () => {
    const { store } = recordingStore();
    render(<SettingsControls store={store} />);
    expect(getPreferences(store.getState())).toMatchObject({ language: 'EN', reduceEffects: false });
    expect(screen.getByTestId('settings-language-EN').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('settings-language-VI').getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('settings-reduce-effects').getAttribute('aria-checked')).toBe('false');
    expect(screen.getByTestId('settings-reduce-effects').textContent).toBe(uiEn[UI_KEYS.settingsReduceEffects]);
    expect(screen.getByRole('group', { name: uiEn[UI_KEYS.settingsLanguage] })).toBeTruthy();
  });

  test('a Language click dispatches setLanguage once with that Language and re-renders in it', () => {
    const { store, actions } = recordingStore();
    render(<SettingsControls store={store} />);
    fireEvent.click(screen.getByTestId('settings-language-VI'));
    expect(actions).toEqual([setLanguage('VI')]);
    expect(screen.getByTestId('settings-reduce-effects').textContent).toBe(uiVi[UI_KEYS.settingsReduceEffects]);
    expect(screen.getByTestId('settings-language-VI').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('settings-language-EN').getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByTestId('settings-language-EN'));
    expect(actions).toEqual([setLanguage('VI'), setLanguage('EN')]);
    expect(screen.getByTestId('settings-reduce-effects').textContent).toBe(uiEn[UI_KEYS.settingsReduceEffects]);
    expect(screen.getByTestId('settings-language-EN').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('settings-language-VI').getAttribute('aria-pressed')).toBe('false');
  });

  test('the Reduce effects switch dispatches the new value each time', () => {
    const { store, actions } = recordingStore();
    render(<SettingsControls store={store} />);
    const sw = screen.getByTestId('settings-reduce-effects');
    fireEvent.click(sw);
    expect(getPreferences(store.getState()).reduceEffects).toBe(true);
    expect(sw.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(sw);
    expect(getPreferences(store.getState()).reduceEffects).toBe(false);
    expect(actions.map((a) => a.type)).toEqual(['SET_REDUCE_EFFECTS', 'SET_REDUCE_EFFECTS']);
    expect(actions[0]).toMatchObject({ on: true });
    expect(actions[1]).toMatchObject({ on: false });
  });

  test('a change keeps focus on the changed control, which is not remounted', () => {
    const { store } = recordingStore();
    render(<SettingsControls store={store} />);
    const vietnamese = screen.getByTestId('settings-language-VI');
    fireEvent.click(vietnamese);
    expect(screen.getByTestId('settings-language-VI')).toBe(vietnamese);
    expect(document.activeElement).toBe(vietnamese);
    const english = screen.getByTestId('settings-language-EN');
    fireEvent.click(english);
    expect(screen.getByTestId('settings-language-EN')).toBe(english);
    expect(document.activeElement).toBe(english);
    const sw = screen.getByTestId('settings-reduce-effects');
    fireEvent.click(sw);
    expect(screen.getByTestId('settings-reduce-effects')).toBe(sw);
    expect(document.activeElement).toBe(sw);
  });
});
