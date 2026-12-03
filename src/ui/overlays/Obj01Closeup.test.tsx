import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { createStore, openObj01Closeup, setLanguage } from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { UI_KEYS } from '../uiKeys';
import { OverlayLayer } from './OverlayLayer';

function setUp(language: 'VI' | 'EN') {
  const store = createStore(freshEngineForTest());
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage(language));
  store.dispatch(openObj01Closeup());
  return { store, channel, port };
}

describe('Obj01Closeup', () => {
  test('shows the passbook settlement, the three dated entries and the PIN note as evidence text (EN)', () => {
    const { store, channel } = setUp('EN');
    act(() => channel.overlay.set('OBJ_01'));
    render(<OverlayLayer store={store} channel={channel} />);
    const evidence = (id: string) =>
      document.querySelector(`[data-evidence="${id}"]`)?.textContent ?? '';
    expect(evidence('passbook-settlement')).toBe(uiEn[UI_KEYS.obj01PassbookSettlement]);
    expect(evidence('passbook-settlement')).toContain('300,000,000 VND');
    expect(evidence('notebook-entry-1')).toContain(uiEn[UI_KEYS.obj01Entry1Text]);
    expect(evidence('notebook-entry-2')).toContain(uiEn[UI_KEYS.obj01Entry2Date]);
    expect(evidence('notebook-entry-3')).toContain(uiEn[UI_KEYS.obj01Entry3Text]);
    expect(evidence('sticky-pin')).toBe('Phone PIN: 2009');
    expect(evidence('sticky-note')).toBe(uiEn[UI_KEYS.obj01StickyNote]);
  });

  test('renders the VI text when the Language is VI', () => {
    const { store, channel } = setUp('VI');
    act(() => channel.overlay.set('OBJ_01'));
    render(<OverlayLayer store={store} channel={channel} />);
    expect(screen.getByText(uiVi[UI_KEYS.obj01StickyPin])).toBeTruthy();
    expect(screen.getByText(uiVi[UI_KEYS.obj01PassbookSettlement])).toBeTruthy();
  });

  test('focus moves to the close button on open', () => {
    const { store, channel } = setUp('EN');
    act(() => channel.overlay.set('OBJ_01'));
    render(<OverlayLayer store={store} channel={channel} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
  });

  test('the layer passes pointer events through when nothing is open and captures them when open', () => {
    const { store, channel } = setUp('EN');
    render(<OverlayLayer store={store} channel={channel} />);
    const layer = screen.getByTestId('overlay-layer');
    expect(layer.style.pointerEvents).toBe('none');
    act(() => channel.overlay.set('OBJ_01'));
    expect(layer.style.pointerEvents).toBe('auto');
  });

  test('the close button closes it', () => {
    const { store, channel } = setUp('EN');
    act(() => channel.overlay.set('OBJ_01'));
    render(<OverlayLayer store={store} channel={channel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(channel.overlay.get()).toBeNull();
    expect(screen.queryByTestId('obj01-closeup')).toBeNull();
  });
});
