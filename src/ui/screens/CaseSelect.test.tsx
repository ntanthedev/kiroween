import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { composeApp } from '../../app/compose';
import { case02, validateCase02Data } from '../../cases';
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
import {
  acceptCase02,
  advanceCase02Act3,
  checkNotebookEntry,
  checkOutgoingCall,
  checkSameNameBusiness,
  chooseCase02Pov,
  compareSecurityAndGuide,
  createCase02Engine,
  createCase02Store,
  exitCase02ToBoard,
  flagE1DomAnomaly,
  getCase02LifecyclePhase,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  openCase02Board,
  pressCase02Reconstruct,
  proceedToCase02Debrief,
  selectCase02,
  submitHypothesis,
  tracePublicArticles,
  type Case02Store,
} from '../../engine/case02';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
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

function createFreshCase02Store(): Case02Store {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');
  return createCase02Store(engine.state);
}

function finishCase02Run(store: Case02Store): void {
  store.dispatch(selectCase02());
  store.dispatch(acceptCase02());
  store.dispatch(inspectSavedAlertTab());
  store.dispatch(flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN'));
  store.dispatch(flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP'));
  store.dispatch(compareSecurityAndGuide());
  store.dispatch(checkNotebookEntry());
  store.dispatch(checkOutgoingCall());
  store.dispatch(inspectSessionLog());
  store.dispatch(inspectInvoices());
  store.dispatch(tracePublicArticles());
  store.dispatch(checkSameNameBusiness());
  store.dispatch(openCase02Board());
  store.dispatch(submitHypothesis({ hypothesisId: 'H1', verdict: 'REFUTED', evidenceIds: ['E1', 'E2'] }));
  store.dispatch(
    submitHypothesis({
      hypothesisId: 'H2',
      verdict: 'SUPPORTED',
      evidenceIds: ['E3', 'E4'],
      chronology: ['E3', 'E4'],
    }),
  );
  store.dispatch(
    submitHypothesis({ hypothesisId: 'H3', verdict: 'INSUFFICIENT', evidenceIds: ['E5', 'E6'] }),
  );
  store.dispatch(pressCase02Reconstruct());
  store.dispatch(advanceCase02Act3());
  store.dispatch(advanceCase02Act3());
  store.dispatch(chooseCase02Pov('BOOKMARKED_SUPPORT'));
  store.dispatch(proceedToCase02Debrief());
  store.dispatch(exitCase02ToBoard());
}

const selects = (actions: Action[]) => actions.filter((a) => a.type === 'SELECT_CASE');

describe('CaseSelect', () => {
  test('lists the catalog in order with a status marker each; Case #01 is first and focused', () => {
    const { store } = caseSelectStore();
    render(<CaseSelect store={store} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('data-case-id'))).toEqual([
      'case_01_dem_xe_so',
      'case_02',
      'case_03',
    ]);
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

describe('CaseSelect dual-case mode with case02Store (R4.1, R4.2)', () => {
  test('renders case_01_dem_xe_so and case_02 UNLOCKED and case_03 LOCKED initially; selecting case_02 enters CASE_BRIEFING', () => {
    const { store } = caseSelectStore();
    const case02Store = createFreshCase02Store();
    render(<CaseSelect store={store} case02Store={case02Store} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons[0]!.getAttribute('data-status')).toBe('UNLOCKED');
    expect(buttons[1]!.getAttribute('data-status')).toBe('UNLOCKED');
    expect(buttons[2]!.getAttribute('data-status')).toBe('LOCKED');

    fireEvent.keyDown(buttons[1]!, { key: 'Enter' });
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('CASE_BRIEFING');
    expect(getPhase(store.getState())).toBe('CASE_SELECT');
  });

  test('promotes case_03 to COMING_SOON once case02Finished is true and dismisses notice via Escape or button', () => {
    const { store } = caseSelectStore();
    const case02Store = createFreshCase02Store();
    finishCase02Run(case02Store);

    render(<CaseSelect store={store} case02Store={case02Store} />);
    const case03Btn = screen.getAllByRole('button')[2]!;
    expect(case03Btn.getAttribute('data-status')).toBe('COMING_SOON');

    fireEvent.click(case03Btn);
    const notice = screen.getByTestId('coming-soon-notice');
    expect(notice.textContent).toContain(case02En['caseSelect.case03ComingSoonNotice']);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('coming-soon-notice')).toBeNull();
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
