import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { createStore, getCollectedClues, getEvidenceMarks, setLanguage } from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { UI_KEYS } from '../uiKeys';
import { Wastebasket } from './Wastebasket';
function setUp(language: 'VI' | 'EN') {
  const store = createStore(freshEngineForTest());
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage(language));
  act(() => channel.overlay.set('WASTEBASKET'));
  return { store, channel, port };
}
const evidence = (id: string) => document.querySelector(`[data-evidence="${id}"]`)?.textContent ?? null;
const leafletRead = (store: ReturnType<typeof setUp>['store']) =>
  getEvidenceMarks(store.getState())?.leafletRead;
describe('Wastebasket', () => {
  test('shows the crumpled leaflet and the loan note title before anything is touched (EN)', () => {
    const { store, channel } = setUp('EN');
    render(<Wastebasket store={store} channel={channel} />);
    expect(evidence('leaflet-title')).toBe(uiEn[UI_KEYS.leafletTitle]);
    expect(evidence('leaflet-crumpled')).toBe(uiEn[UI_KEYS.leafletCrumpled]);
    expect(evidence('leaflet-text')).toBeNull();
    expect(evidence('loan-note-title')).toBe(uiEn[UI_KEYS.loanNoteTitle]);
    expect(evidence('loan-note-text')).toBeNull();
  });
  test('picking up the loan note shows its text and collects CLUE_02', () => {
    const { store, channel } = setUp('EN');
    render(<Wastebasket store={store} channel={channel} />);
    expect(getCollectedClues(store.getState())).not.toContain('CLUE_02');
    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.loanNotePickUp] }));
    expect(evidence('loan-note-text')).toBe(uiEn[UI_KEYS.loanNoteText]);
    expect(evidence('loan-note-text')).toContain('20,000,000 VND');
    expect(getCollectedClues(store.getState())).toContain('CLUE_02');
    expect(screen.queryByRole('button', { name: uiEn[UI_KEYS.loanNotePickUp] })).toBeNull();
  });
  test('unfolding the leaflet shows its text and records Leaflet_Read', () => {
    const { store, channel } = setUp('EN');
    render(<Wastebasket store={store} channel={channel} />);
    expect(leafletRead(store)).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.leafletUnfold] }));
    expect(evidence('leaflet-text')).toBe(uiEn[UI_KEYS.leafletText]);
    expect(evidence('leaflet-crumpled')).toBeNull();
    expect(leafletRead(store)).toBe(true);
  });
  test('the screen closes without unfolding the leaflet and records nothing', () => {
    const { store, channel } = setUp('EN');
    render(<Wastebasket store={store} channel={channel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(channel.overlay.get()).toBeNull();
    expect(leafletRead(store)).toBe(false);
  });
  test('close and reopen after reading shows the leaflet unfolded, through a real store', () => {
    const { store, channel } = setUp('EN');
    const first = render(<Wastebasket store={store} channel={channel} />);
    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.leafletUnfold] }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    first.unmount();
    act(() => channel.overlay.set('WASTEBASKET'));
    render(<Wastebasket store={store} channel={channel} />);
    expect(screen.getByTestId('leaflet').getAttribute('data-unfolded')).toBe('true');
    expect(evidence('leaflet-text')).toBe(uiEn[UI_KEYS.leafletText]);
    expect(screen.queryByRole('button', { name: uiEn[UI_KEYS.leafletUnfold] })).toBeNull();
  });
  test('a leaflet not read stays folded on reopen', () => {
    const { store, channel } = setUp('EN');
    const first = render(<Wastebasket store={store} channel={channel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    first.unmount();
    act(() => channel.overlay.set('WASTEBASKET'));
    render(<Wastebasket store={store} channel={channel} />);
    expect(screen.getByTestId('leaflet').getAttribute('data-unfolded')).toBe('false');
  });
  test('renders the VI text when the Language is VI', () => {
    const { store, channel } = setUp('VI');
    render(<Wastebasket store={store} channel={channel} />);
    expect(screen.getByRole('dialog', { name: uiVi[UI_KEYS.wastebasketHeading] })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: uiVi[UI_KEYS.loanNotePickUp] }));
    fireEvent.click(screen.getByRole('button', { name: uiVi[UI_KEYS.leafletUnfold] }));
    expect(evidence('loan-note-text')).toBe(uiVi[UI_KEYS.loanNoteText]);
    expect(evidence('leaflet-text')).toBe(uiVi[UI_KEYS.leafletText]);
  });
  test('focus starts on the close button, not on a button that records something', () => {
    const { store, channel } = setUp('EN');
    render(<Wastebasket store={store} channel={channel} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
  });
  test('the X button asks for the Pointer Lock back; E activates no button', () => {
    const { store, channel, port } = setUp('EN');
    render(<Wastebasket store={store} channel={channel} />);
    const pickUp = screen.getByRole('button', { name: uiEn[UI_KEYS.loanNotePickUp] });
    fireEvent.keyDown(pickUp, { key: 'e', code: 'KeyE' });
    expect(getCollectedClues(store.getState())).not.toContain('CLUE_02');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(port.request).toHaveBeenCalledTimes(1);
  });
});
