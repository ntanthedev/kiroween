import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { composeApp } from '../../app/compose';
import { getPhase, selectCase, setLanguage, startGame, type Action, type EngineStore } from '../../engine';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { UI_KEYS } from '../uiKeys';
import type { UiSound } from '../sound';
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

describe('CaseBriefing call sound', () => {
  const fakeSound = () => ({ play: vi.fn<UiSound['play']>(), stopAll: vi.fn<UiSound['stopAll']>() }) satisfies UiSound;
  test('plays the call ring with rain once while shown, and nothing else', () => {
    const { store } = briefingStore('EN');
    const sound = fakeSound();
    render(<CaseBriefing store={store} sound={sound} />);
    expect(sound.play.mock.calls).toEqual([['callRingWithRain']]);
    expect(sound.stopAll).not.toHaveBeenCalled();
  });
  test('stops every sound when the screen unmounts', () => {
    const { store } = briefingStore('EN');
    const sound = fakeSound();
    const { unmount } = render(<CaseBriefing store={store} sound={sound} />);
    unmount();
    expect(sound.stopAll).toHaveBeenCalledTimes(1);
    expect(sound.play).toHaveBeenCalledTimes(1);
  });
  test('accepting the case keeps the sound running until the screen unmounts', () => {
    const { store } = briefingStore('EN');
    const sound = fakeSound();
    render(<CaseBriefing store={store} sound={sound} />);
    fireEvent.click(screen.getByRole('button'));
    expect(getPhase(store.getState())).toBe('ACT1');
    expect(sound.stopAll).not.toHaveBeenCalled();
  });
  test('shows the same screen without a sound port', () => {
    const { store } = briefingStore('EN');
    render(<CaseBriefing store={store} />);
    expect(screen.getByTestId('case-briefing')).toBeTruthy();
  });
});
