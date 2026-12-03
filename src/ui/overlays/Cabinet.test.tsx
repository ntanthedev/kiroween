import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { createStore, examineObj03, getCollectedClues, setLanguage } from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { UI_KEYS } from '../uiKeys';
import { Cabinet } from './Cabinet';
function setUp(language: 'VI' | 'EN') {
  const store = createStore(freshEngineForTest());
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage(language));
  store.dispatch(examineObj03());
  act(() => channel.overlay.set('CABINET'));
  return { store, channel, port };
}
const evidence = (id: string) => document.querySelector(`[data-evidence="${id}"]`)?.textContent ?? '';
describe('Cabinet', () => {
  test('shows the photo, the roof notice, the bills and the copied note as evidence text (EN)', () => {
    const { store, channel } = setUp('EN');
    render(<Cabinet store={store} channel={channel} />);
    expect(evidence('cabinet-photo')).toBe(uiEn[UI_KEYS.cabinetPhoto]);
    expect(evidence('cabinet-roof-notice')).toBe(uiEn[UI_KEYS.cabinetRoofNotice]);
    expect(evidence('cabinet-bills')).toBe(uiEn[UI_KEYS.cabinetBills]);
    expect(evidence('cabinet-note-label')).toBe(uiEn[UI_KEYS.cabinetNoteLabel]);
    expect(evidence('cabinet-note')).toBe('Keep this absolutely confidential from your family');
  });
  test('renders the VI text when the Language is VI', () => {
    const { store, channel } = setUp('VI');
    render(<Cabinet store={store} channel={channel} />);
    expect(screen.getByText(uiVi[UI_KEYS.cabinetPhoto])).toBeTruthy();
    expect(evidence('cabinet-note')).toBe(uiVi[UI_KEYS.cabinetNoteText]);
  });
  test('focus moves to the close button on open', () => {
    const { store, channel } = setUp('EN');
    render(<Cabinet store={store} channel={channel} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
  });
  test('the X button closes it and asks for the Pointer Lock back', () => {
    const { store, channel, port } = setUp('EN');
    render(<Cabinet store={store} channel={channel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).toHaveBeenCalledTimes(1);
  });
  test('E does not activate the focused button', () => {
    const { store, channel } = setUp('EN');
    render(<Cabinet store={store} channel={channel} />);
    const close = screen.getByRole('button', { name: 'Close' });
    fireEvent.keyDown(close, { key: 'e', code: 'KeyE' });
    expect(channel.overlay.get()).toBe('CABINET');
  });
  test('showing the screen collects nothing by itself', () => {
    const { store, channel } = setUp('EN');
    const before = getCollectedClues(store.getState());
    render(<Cabinet store={store} channel={channel} />);
    expect(getCollectedClues(store.getState())).toBe(before);
  });
});
