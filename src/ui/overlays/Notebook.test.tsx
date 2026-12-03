import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  createStore,
  examineObj03,
  getNotebook,
  openObj01Closeup,
  setLanguage,
} from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { t } from '../../locales/ui';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { UI_KEYS } from '../uiKeys';
import { Notebook } from './Notebook';
function setUp(language: 'VI' | 'EN') {
  const store = createStore(freshEngineForTest());
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage(language));
  act(() => channel.overlay.set('NOTEBOOK'));
  return { store, channel, port };
}
describe('Notebook', () => {
  test('shows the empty-notebook message while no clue is collected', () => {
    const { store, channel } = setUp('EN');
    render(<Notebook store={store} channel={channel} />);
    expect(screen.getByText(uiEn[UI_KEYS.notebookEmpty])).toBeTruthy();
    expect(document.querySelector('[data-evidence="notebook-empty"]')).not.toBeNull();
    expect(document.querySelectorAll('[data-evidence^="notebook-card-"]')).toHaveLength(0);
  });
  test('lists the cards of getNotebook in the returned order with title and summary', () => {
    const { store, channel } = setUp('EN');
    // Collected out of order: the Selector returns them in clue ID order.
    store.dispatch(examineObj03());
    store.dispatch(openObj01Closeup());
    render(<Notebook store={store} channel={channel} />);
    const cards = getNotebook(store.getState());
    expect(cards.map((card) => card.clueId)).toEqual(['CLUE_01', 'CLUE_03']);
    const items = [...document.querySelectorAll('[data-evidence^="notebook-card-"]')];
    expect(items.map((item) => item.getAttribute('data-evidence'))).toEqual([
      'notebook-card-CLUE_01',
      'notebook-card-CLUE_03',
    ]);
    cards.forEach((card, index) => {
      expect(items[index]?.textContent).toContain(t('EN', card.titleKey));
      expect(items[index]?.textContent).toContain(t('EN', card.summaryKey));
    });
    expect(screen.queryByText(uiEn[UI_KEYS.notebookEmpty])).toBeNull();
  });
  test('adds a card while open when a clue is collected', () => {
    const { store, channel } = setUp('EN');
    render(<Notebook store={store} channel={channel} />);
    expect(document.querySelectorAll('[data-evidence^="notebook-card-"]')).toHaveLength(0);
    act(() => {
      store.dispatch(openObj01Closeup());
    });
    expect(document.querySelectorAll('[data-evidence^="notebook-card-"]')).toHaveLength(1);
  });
  test('renders the VI text when the Language is VI', () => {
    const { store, channel } = setUp('VI');
    render(<Notebook store={store} channel={channel} />);
    expect(screen.getByText(uiVi[UI_KEYS.notebookEmpty])).toBeTruthy();
    expect(screen.getByRole('dialog', { name: uiVi[UI_KEYS.notebookTitle] })).toBeTruthy();
  });
  test('focus moves to the close button on open', () => {
    const { store, channel } = setUp('EN');
    render(<Notebook store={store} channel={channel} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
  });
  test('the X button closes it and asks for the Pointer Lock back', () => {
    const { store, channel, port } = setUp('EN');
    render(<Notebook store={store} channel={channel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).toHaveBeenCalledTimes(1);
  });
  test('E does not activate the focused button', () => {
    const { store, channel } = setUp('EN');
    render(<Notebook store={store} channel={channel} />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close' }), { key: 'e', code: 'KeyE' });
    expect(channel.overlay.get()).toBe('NOTEBOOK');
  });
});
