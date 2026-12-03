import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { composeApp } from '../../app/compose';
import { getPhase, selectCase, setLanguage, startGame, type Action, type EngineStore } from '../../engine';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { UI_KEYS } from '../uiKeys';
import { CaseBriefing } from './CaseBriefing';

function briefingStore(language: 'VI' | 'EN'): { store: EngineStore; actions: Action[] } {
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
  store.dispatch(selectCase('case_01_dem_xe_so'));
  store.dispatch(setLanguage(language));
  actions.length = 0;
  return { store, actions };
}

const accepts = (actions: Action[]) => actions.filter((a) => a.type === 'ACCEPT_CASE');

describe('CaseBriefing', () => {
  test('shows Minh as the caller and his dialogue as DOM text, in EN with the USD amount', () => {
    const { store } = briefingStore('EN');
    render(<CaseBriefing store={store} />);
    expect(screen.getByText(uiEn[UI_KEYS.briefingCaller])).toBeTruthy();
    const dialogue = screen.getByText(uiEn[UI_KEYS.briefingDialogue]);
    expect(dialogue.getAttribute('data-evidence')).toBe('briefing-dialogue');
    expect(dialogue.textContent).toMatch(/300 million VND \(about USD [\d,]+\)/);
  });

  test('shows the VI text with the C-8 wording', () => {
    const { store } = briefingStore('VI');
    render(<CaseBriefing store={store} />);
    expect(screen.getByText(uiVi[UI_KEYS.briefingDialogue]).textContent).toContain(
      'Khoảng hai mươi phút trước em gọi video về',
    );
    expect(screen.getByRole('button').textContent).toBe(uiVi[UI_KEYS.briefingAccept]);
  });

  test('the Accept button is focused; a click dispatches acceptCase once and the Phase becomes ACT1', () => {
    const { store, actions } = briefingStore('EN');
    render(<CaseBriefing store={store} />);
    const accept = screen.getByRole('button', { name: uiEn[UI_KEYS.briefingAccept] });
    expect(document.activeElement).toBe(accept);
    fireEvent.click(accept);
    expect(accepts(actions)).toHaveLength(1);
    expect(getPhase(store.getState())).toBe('ACT1');
  });

  test('Enter dispatches acceptCase once', () => {
    const { store, actions } = briefingStore('EN');
    render(<CaseBriefing store={store} />);
    const accept = screen.getByRole('button');
    fireEvent.keyDown(accept, { key: 'Enter' });
    fireEvent.keyDown(accept, { key: 'Enter', repeat: true });
    expect(accepts(actions)).toHaveLength(1);
  });
});
