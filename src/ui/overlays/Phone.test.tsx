import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  createStore,
  getThread2View,
  isPhoneLocked,
  openPhone,
  setLanguage,
  setReduceEffects,
} from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { UI_KEYS } from '../uiKeys';
import { Phone } from './Phone';
const PIN = /\d{4}/.exec(uiEn[UI_KEYS.obj01StickyPin])?.[0] ?? '';
function setUp({ act1 = true, language = 'EN' }: { act1?: boolean; language?: 'VI' | 'EN' } = {}) {
  const store = createStore(freshEngineForTest());
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel, writers } = createInteractionChannel(store, port);
  if (act1) for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage(language));
  if (act1) store.dispatch(openPhone());
  act(() => channel.overlay.set('PHONE'));
  render(<Phone store={store} channel={channel} pressureWriter={writers.pressure} />);
  return { store, channel, port };
}
function typeDigits(digits: string) {
  for (const digit of digits) fireEvent.keyDown(window, { code: `Digit${digit}` });
}
describe('Phone', () => {
  test('a locked phone shows the lock screen and not Messages', () => {
    setUp();
    expect(screen.getByTestId('phone-lock')).toBeTruthy();
    expect(screen.queryByTestId('phone-messages')).toBeNull();
    expect(screen.getByTestId('phone').getAttribute('data-locked')).toBe('true');
  });
  test('wrong PIN twice shows Wrong passcode both times and shakes both times', () => {
    const { store } = setUp();
    typeDigits('0000');
    expect(screen.getByTestId('phone-wrong-passcode').textContent).toBe('Wrong passcode');
    expect(screen.getByTestId('phone-lock').getAttribute('data-wrong-count')).toBe('1');
    typeDigits('1234');
    expect(screen.getByTestId('phone-wrong-passcode').textContent).toBe('Wrong passcode');
    expect(screen.getByTestId('phone-lock').getAttribute('data-wrong-count')).toBe('2');
    expect(isPhoneLocked(store.getState())).toBe(true);
  });
  test('wrong PIN with Reduce effects on shows the message and a motionless highlight', () => {
    const { store } = setUp();
    act(() => {
      store.dispatch(setReduceEffects(true));
    });
    typeDigits('0000');
    expect(screen.getByTestId('phone-wrong-passcode').textContent).toBe('Wrong passcode');
    expect(screen.getByTestId('phone-lock').getAttribute('data-effect')).toBe('highlight');
  });
  test('the PIN from OBJ_01 unlocks the phone and shows both threads in Messages', () => {
    const { store } = setUp();
    typeDigits('0000');
    typeDigits(PIN);
    expect(isPhoneLocked(store.getState())).toBe(false);
    expect(screen.queryByTestId('phone-lock')).toBeNull();
    expect(screen.getByTestId('phone-messages')).toBeTruthy();
    expect(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneThread1Name] })).toBeTruthy();
    expect(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneThread2Name] })).toBeTruthy();
    expect(uiEn[UI_KEYS.phoneThread1Name]).toBe('REAL-WORLD INVESTMENT VIP CLUB (48 members)');
    expect(uiEn[UI_KEYS.phoneThread2Name]).toBe('Lt. Col. Hung — Department for Recovery of Frozen Capital');
  });
  test("'UNAVAILABLE' never shows the lock screen", () => {
    const { store } = setUp({ act1: false });
    expect(isPhoneLocked(store.getState())).toBe('UNAVAILABLE');
    expect(screen.queryByTestId('phone-lock')).toBeNull();
    expect(screen.getByTestId('phone-messages')).toBeTruthy();
  });
  test('renders the VI thread names when the Language is VI', () => {
    const { store } = setUp({ language: 'VI' });
    typeDigits(PIN);
    expect(isPhoneLocked(store.getState())).toBe(false);
    expect(screen.getByText(uiVi[UI_KEYS.phoneThread1Name])).toBeTruthy();
    expect(screen.getByText(uiVi[UI_KEYS.phoneThread2Name])).toBeTruthy();
  });
  test('opening a thread dispatches openThread and keeps the shown thread in the UI', () => {
    const { store } = setUp();
    typeDigits(PIN);
    expect(getThread2View(store.getState())?.floodVisible).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneThread2Name] }));
    // openThread(2) starts TRAP_01 in the Engine.
    expect(getThread2View(store.getState())?.floodVisible).toBe(true);
    expect(screen.getByTestId('phone-messages').getAttribute('data-shown-thread')).toBe('2');
    expect(screen.getByTestId('phone-thread-name').textContent).toBe(uiEn[UI_KEYS.phoneThread2Name]);
    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneBack] }));
    expect(screen.getByTestId('phone-messages').getAttribute('data-shown-thread')).toBe('none');
    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneThread1Name] }));
    expect(screen.getByTestId('phone-messages').getAttribute('data-shown-thread')).toBe('1');
  });
  test('focus starts on the X button and returns to it after the unlock', () => {
    setUp();
    const close = screen.getByRole('button', { name: 'Close' });
    expect(document.activeElement).toBe(close);
    (document.querySelector('[data-digit="2"]') as HTMLButtonElement).focus();
    typeDigits(PIN);
    expect(document.activeElement).toBe(close);
  });
  test('focus moves to Back when a thread opens and back to its row when the list returns', () => {
    setUp();
    typeDigits(PIN);
    const row = screen.getByRole('button', { name: uiEn[UI_KEYS.phoneThread1Name] });
    row.focus();
    fireEvent.click(row);
    const back = screen.getByRole('button', { name: uiEn[UI_KEYS.phoneBack] });
    expect(document.activeElement).toBe(back);
    fireEvent.click(back);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneThread1Name] }));
  });
  test('X closes the phone by click and asks for the Pointer Lock back', () => {
    const { channel, port } = setUp();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).toHaveBeenCalledTimes(1);
  });
});
