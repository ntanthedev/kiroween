import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { composeApp } from '../../app/compose';
import { getPhase, setLanguage, startGame, type Action, type EngineStore } from '../../engine';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { UI_KEYS } from '../uiKeys';
import { CaseSelect } from './CaseSelect';

function caseSelectStore(): { store: EngineStore; actions: Action[] } {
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
  store.dispatch(startGame());
  store.dispatch(setLanguage('EN'));
  actions.length = 0;
  return { store, actions };
}

const selects = (actions: Action[]) => actions.filter((a) => a.type === 'SELECT_CASE');

describe('CaseSelect', () => {
  test('lists the catalog in order with a status marker each; Case #01 is first and focused', () => {
    const { store } = caseSelectStore();
    render(<CaseSelect store={store} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('data-case-id'))).toEqual(['case_01_dem_xe_so', 'case_02', 'case_03']);
    expect(document.activeElement).toBe(buttons[0]);
    expect(within(buttons[0]!).getByText(en['case.case_01_dem_xe_so.title'])).toBeTruthy();
    expect(within(buttons[0]!).getByText(uiEn[UI_KEYS.caseStatusUnlocked])).toBeTruthy();
    expect(within(buttons[1]!).getByText(uiEn[UI_KEYS.caseStatusLocked])).toBeTruthy();
    expect(within(buttons[2]!).getByText(uiEn[UI_KEYS.caseStatusLocked])).toBeTruthy();
  });

  test('a click on Case #01 dispatches selectCase once and the Phase becomes CASE_BRIEFING', () => {
    const { store, actions } = caseSelectStore();
    render(<CaseSelect store={store} />);
    fireEvent.click(screen.getAllByRole('button')[0]!);
    expect(selects(actions)).toEqual([{ type: 'SELECT_CASE', caseId: 'case_01_dem_xe_so' }]);
    expect(getPhase(store.getState())).toBe('CASE_BRIEFING');
  });

  test('Enter on Case #01 dispatches selectCase once', () => {
    const { store, actions } = caseSelectStore();
    render(<CaseSelect store={store} />);
    const first = screen.getAllByRole('button')[0]!;
    fireEvent.keyDown(first, { key: 'Enter' });
    fireEvent.keyDown(first, { key: 'Enter', repeat: true });
    expect(selects(actions)).toHaveLength(1);
  });

  test('a LOCKED entry still dispatches selectCase (the Engine decides) and the Phase stays CASE_SELECT', () => {
    const { store, actions } = caseSelectStore();
    render(<CaseSelect store={store} />);
    fireEvent.click(screen.getAllByRole('button')[1]!);
    expect(selects(actions)).toEqual([{ type: 'SELECT_CASE', caseId: 'case_02' }]);
    expect(getPhase(store.getState())).toBe('CASE_SELECT');
  });

  test('renders VI text when the Language is VI', () => {
    const { store } = caseSelectStore();
    store.dispatch(setLanguage('VI'));
    render(<CaseSelect store={store} />);
    expect(screen.getByRole('heading').textContent).not.toBe(uiEn[UI_KEYS.caseSelectHeading]);
  });
});
