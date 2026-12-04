import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  createStore,
  getPhase,
  getPreferences,
  setLanguage,
  type Action,
  type EngineStore,
} from '../../engine';
import { reachAct4 } from '../../engine/__fixtures__/reach';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { UI_KEYS } from '../uiKeys';
import { DebriefLanguage } from './DebriefLanguage';

/** A real store at ACT4 whose dispatches are recorded. */
function act4Store(): { store: EngineStore; actions: Action[] } {
  const real = createStore(reachAct4());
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

describe('DebriefLanguage', () => {
  test('shows VI and EN with the current Language selected, in a labelled group', () => {
    const { store } = act4Store();
    render(<DebriefLanguage store={store} />);
    expect(getPhase(store.getState())).toBe('ACT4');
    expect(getPreferences(store.getState()).language).toBe('EN');
    expect(screen.getByTestId('debrief-language-EN').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('debrief-language-VI').getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('group', { name: uiEn[FLASHBACK_UI_KEYS.debriefLanguage] })).toBeTruthy();
    expect(screen.getByTestId('debrief-language-VI').textContent).toBe(uiEn[UI_KEYS.settingsLanguageVi]);
    expect(screen.getByTestId('debrief-language-EN').textContent).toBe(uiEn[UI_KEYS.settingsLanguageEn]);
  });

  test('a click dispatches setLanguage once, changes the Language Preference and keeps focus on the button', () => {
    const { store, actions } = act4Store();
    render(<DebriefLanguage store={store} />);
    const vietnamese = screen.getByTestId('debrief-language-VI');
    fireEvent.click(vietnamese);
    expect(actions).toEqual([setLanguage('VI')]);
    expect(getPreferences(store.getState()).language).toBe('VI');
    expect(getPhase(store.getState())).toBe('ACT4');
    expect(screen.getByTestId('debrief-language-VI')).toBe(vietnamese);
    expect(document.activeElement).toBe(vietnamese);
    expect(vietnamese.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('debrief-language-EN').getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('group', { name: uiVi[FLASHBACK_UI_KEYS.debriefLanguage] })).toBeTruthy();
    expect(vietnamese.textContent).toBe(uiVi[UI_KEYS.settingsLanguageVi]);
  });

  test('switching back keeps the same two buttons and focus', () => {
    const { store } = act4Store();
    render(<DebriefLanguage store={store} />);
    const english = screen.getByTestId('debrief-language-EN');
    const vietnamese = screen.getByTestId('debrief-language-VI');
    fireEvent.click(vietnamese);
    fireEvent.click(english);
    expect(getPreferences(store.getState()).language).toBe('EN');
    expect(screen.getByTestId('debrief-language-EN')).toBe(english);
    expect(document.activeElement).toBe(english);
    expect(english.getAttribute('aria-pressed')).toBe('true');
  });

  test('follows a Language change made elsewhere', () => {
    const { store } = act4Store();
    render(<DebriefLanguage store={store} />);
    fireEvent.click(screen.getByTestId('debrief-language-VI'));
    act(() => store.dispatch(setLanguage('EN')));
    expect(screen.getByTestId('debrief-language-EN').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('debrief-language-VI').getAttribute('aria-pressed')).toBe('false');
  });
});