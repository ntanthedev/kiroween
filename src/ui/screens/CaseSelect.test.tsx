import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { composeApp } from '../../app/compose';
import {
  createStore,
  getComingSoonNotice,
  getPhase,
  setLanguage,
  startGame,
  type Action,
  type EngineStore,
} from '../../engine';
import { reachAct4, restartTo } from '../../engine/__fixtures__/reach';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { vi as viText } from '../../locales/vi';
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

/** CASE_SELECT after Case #01 was finished: reached by playing to ACT4, then "Back to the case board". */
function finishedStore(): { store: EngineStore; actions: Action[] } {
  const store0 = createStore(restartTo(reachAct4(), 'CASE_SELECT'));
  const actions: Action[] = [];
  const store: EngineStore = {
    ...store0,
    dispatch: (action) => {
      actions.push(action);
      store0.dispatch(action);
    },
  };
  store.dispatch(setLanguage('EN'));
  actions.length = 0;
  return { store, actions };
}
const dismisses = (actions: Action[]) => actions.filter((a) => a.type === 'DISMISS_COMING_SOON_NOTICE');
describe('Coming_Soon_Notice', () => {
  test('shows no notice until Case #02 is chosen after Case #01 is finished', () => {
    const { store } = finishedStore();
    expect(getPhase(store.getState())).toBe('CASE_SELECT');
    render(<CaseSelect store={store} />);
    const buttons = screen.getAllByRole('button');
    expect(within(buttons[1]!).getByText(uiEn[UI_KEYS.caseStatusComingSoon])).toBeTruthy();
    expect(screen.queryByTestId('coming-soon-notice')).toBeNull();
    fireEvent.click(buttons[1]!);
    expect(getComingSoonNotice(store.getState())).not.toBeNull();
    const notice = screen.getByTestId('coming-soon-notice');
    expect(notice.textContent).toContain(en['caseSelect.comingSoonNotice']);
    expect(within(notice).getByRole('button').textContent).toBe(uiEn[UI_KEYS.comingSoonClose]);
    expect(getPhase(store.getState())).toBe('CASE_SELECT');
  });
  test('the close button dispatches dismissComingSoonNotice once and hides the notice', () => {
    const { store, actions } = finishedStore();
    render(<CaseSelect store={store} />);
    fireEvent.click(screen.getAllByRole('button')[1]!);
    const close = within(screen.getByTestId('coming-soon-notice')).getByRole('button');
    expect(document.activeElement).toBe(close);
    fireEvent.click(close);
    expect(dismisses(actions)).toHaveLength(1);
    expect(screen.queryByTestId('coming-soon-notice')).toBeNull();
    expect(getComingSoonNotice(store.getState())).toBeNull();
  });
  test('Enter on the close button dispatches dismissComingSoonNotice once', () => {
    const { store, actions } = finishedStore();
    render(<CaseSelect store={store} />);
    fireEvent.click(screen.getAllByRole('button')[1]!);
    const close = within(screen.getByTestId('coming-soon-notice')).getByRole('button');
    fireEvent.keyDown(close, { key: 'Enter' });
    expect(dismisses(actions)).toHaveLength(1);
  });
  test('Esc dispatches dismissComingSoonNotice once and hides the notice', () => {
    const { store, actions } = finishedStore();
    render(<CaseSelect store={store} />);
    fireEvent.click(screen.getAllByRole('button')[1]!);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(dismisses(actions)).toHaveLength(1);
    expect(screen.queryByTestId('coming-soon-notice')).toBeNull();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(dismisses(actions)).toHaveLength(1);
  });
  test('Esc dispatches nothing while no notice is shown', () => {
    const { store, actions } = finishedStore();
    render(<CaseSelect store={store} />);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(dismisses(actions)).toHaveLength(0);
  });
  test('focus returns to the pressed entry after the notice closes', () => {
    const { store } = finishedStore();
    render(<CaseSelect store={store} />);
    const second = screen.getAllByRole('button')[1]!;
    second.focus();
    fireEvent.click(second);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(document.activeElement).toBe(second);
  });
  test('re-renders in VI when the Language changes while the notice shows', () => {
    const { store } = finishedStore();
    render(<CaseSelect store={store} />);
    fireEvent.click(screen.getAllByRole('button')[1]!);
    act(() => store.dispatch(setLanguage('VI')));
    const notice = screen.getByTestId('coming-soon-notice');
    expect(notice.textContent).toContain(viText['caseSelect.comingSoonNotice']);
    expect(within(notice).getByRole('button').textContent).toBe(uiVi[UI_KEYS.comingSoonClose]);
  });
  test('while Case #01 is not finished a LOCKED entry shows no notice', () => {
    const { store } = caseSelectStore();
    render(<CaseSelect store={store} />);
    fireEvent.click(screen.getAllByRole('button')[1]!);
    expect(screen.queryByTestId('coming-soon-notice')).toBeNull();
  });
});
