import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  createStore,
  isPhoneLocked,
  openObj01Closeup,
  openPhone,
  requestRestart,
  setReduceEffects,
  setLanguage,
  type EngineStore,
} from '../../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../../interaction/channel';
import { uiEn } from '../../../locales/ui.en';
import { uiVi } from '../../../locales/ui.vi';
import { en } from '../../../locales/en';
import { UI_KEYS } from '../../uiKeys';
import { LockScreen } from './LockScreen';
const PIN = /\d{4}/.exec(uiEn[UI_KEYS.obj01StickyPin])?.[0] ?? '';
function makeChannel(store: EngineStore) {
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  act(() => channel.overlay.set('PHONE'));
  return channel;
}
function setUp(language: 'VI' | 'EN' = 'EN') {
  const store = createStore(freshEngineForTest());
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage(language));
  store.dispatch(openPhone());
  const channel = makeChannel(store);
  render(<LockScreen store={store} channel={channel} />);
  return Object.assign(store, { channel });
}
function press(code: string) {
  fireEvent.keyDown(window, { code });
}
function typeDigits(digits: string) {
  for (const digit of digits) press(`Digit${digit}`);
}
const lock = () => screen.getByTestId('phone-lock');
const filled = () => screen.getByTestId('pin-entry').getAttribute('data-filled');
const locked = (store: EngineStore) => isPhoneLocked(store.getState());
describe('LockScreen', () => {
  test('the OBJ_01 note holds a four-digit PIN', () => {
    expect(PIN).toMatch(/^\d{4}$/);
  });
  test('shows the missed calls from Minh in EN and in VI', () => {
    setUp('EN');
    expect(screen.getByTestId('phone-missed-calls').textContent).toBe('12 missed calls from Minh (Son)');
  });
  test('shows the VI missed-calls text when the Language is VI', () => {
    setUp('VI');
    expect(screen.getByTestId('phone-missed-calls').textContent).toBe(uiVi[UI_KEYS.phoneMissedCalls]);
  });
  test('shows the Find_Passcode_Message until the OBJ_01 close-up has been read', () => {
    const store = setUp();
    expect(screen.getByTestId('phone-find-passcode').textContent).toBe(en['phone.findPasscode']);
    act(() => {
      store.dispatch(openObj01Closeup());
    });
    expect(screen.queryByTestId('phone-find-passcode')).toBeNull();
  });
  test('digit keys and numpad keys fill the entry; the entry is not submitted before the fourth digit', () => {
    const store = setUp();
    press('Digit2');
    press('Numpad0');
    press('Digit0');
    expect(filled()).toBe('3');
    expect(locked(store)).toBe(true);
    expect(screen.queryByTestId('phone-wrong-passcode')).toBeNull();
  });
  test('clicks on the keys fill the entry the same way', () => {
    const store = setUp();
    for (const digit of PIN) fireEvent.click(document.querySelector(`[data-digit="${digit}"]`) as HTMLElement);
    expect(locked(store)).toBe(false);
  });
  test('the right PIN by keys unlocks the phone and clears the entry', () => {
    const store = setUp();
    typeDigits(PIN);
    expect(locked(store)).toBe(false);
    expect(filled()).toBe('0');
  });
  test('a wrong PIN clears the entry, shakes the lock screen and shows Wrong passcode, on every submission', () => {
    const store = setUp();
    typeDigits('1111');
    expect(locked(store)).toBe(true);
    expect(filled()).toBe('0');
    expect(screen.getByTestId('phone-wrong-passcode').textContent).toBe('Wrong passcode');
    expect(lock().getAttribute('data-effect')).toBe('shake');
    expect(lock().getAttribute('data-wrong-count')).toBe('1');
    const firstShake = lock().style.animationName;
    // The Engine already shows the message, so a second wrong PIN changes no state; the shake still happens.
    typeDigits('2222');
    expect(screen.getByTestId('phone-wrong-passcode').textContent).toBe('Wrong passcode');
    expect(lock().getAttribute('data-wrong-count')).toBe('2');
    expect(lock().style.animationName).not.toBe(firstShake);
    expect(lock().style.animationName).not.toBe('none');
  });
  test('there is no attempt limit and no waiting: the right PIN works right after many wrong ones', () => {
    const store = setUp();
    for (let attempt = 0; attempt < 12; attempt += 1) typeDigits('9999');
    expect(lock().getAttribute('data-wrong-count')).toBe('12');
    expect(locked(store)).toBe(true);
    typeDigits(PIN);
    expect(locked(store)).toBe(false);
  });
  test('with Reduce effects on a wrong PIN shows a motionless highlight and the same message', () => {
    const store = setUp();
    act(() => {
      store.dispatch(setReduceEffects(true));
    });
    typeDigits('1111');
    expect(lock().getAttribute('data-effect')).toBe('highlight');
    expect(lock().style.animationName).toBe('none');
    expect(lock().style.outline).not.toBe('none');
    expect(screen.getByTestId('phone-wrong-passcode').textContent).toBe('Wrong passcode');
    // A second wrong PIN highlights again after the entry was started anew.
    press('Digit1');
    expect(lock().getAttribute('data-effect')).toBe('none');
    typeDigits('111');
    expect(lock().getAttribute('data-effect')).toBe('highlight');
    expect(lock().getAttribute('data-wrong-count')).toBe('2');
  });
  test('Backspace and the erase button remove the last digit', () => {
    setUp();
    typeDigits('123');
    press('Backspace');
    expect(filled()).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: 'Erase' }));
    expect(filled()).toBe('1');
  });
  test('other keys, held-key repeats and modified keys add nothing', () => {
    setUp();
    press('KeyE');
    press('Tab');
    fireEvent.keyDown(window, { code: 'Digit5', repeat: true });
    fireEvent.keyDown(window, { code: 'Digit5', ctrlKey: true });
    expect(filled()).toBe('0');
  });
  test('Enter on a focused digit key adds that digit once', () => {
    setUp();
    const five = document.querySelector('[data-digit="5"]') as HTMLButtonElement;
    five.focus();
    fireEvent.keyDown(five, { key: 'Enter', code: 'Enter' });
    expect(filled()).toBe('1');
  });
  test('removes its key listener on unmount', () => {
    const store = createStore(freshEngineForTest());
    for (const action of ACT1_PREFIX) store.dispatch(action);
    const view = render(<LockScreen store={store} channel={makeChannel(store)} />);
    view.unmount();
    typeDigits(PIN);
    expect(locked(store)).toBe(true);
  });
  test('with the Pause_Menu open no key reaches the PIN and the phone stays locked; it unlocks after the pause closes', () => {
    const store = setUp();
    act(() => store.channel.pause.open());
    typeDigits(PIN);
    press('Backspace');
    expect(filled()).toBe('0');
    expect(locked(store)).toBe(true);
    expect(screen.queryByTestId('phone-wrong-passcode')).toBeNull();
    typeDigits('0000');
    expect(screen.queryByTestId('phone-wrong-passcode')).toBeNull();
    expect(lock().getAttribute('data-wrong-count')).toBe('0');
    act(() => store.channel.pause.close());
    typeDigits(PIN);
    expect(locked(store)).toBe(false);
  });
  test('with the Restart_Confirmation shown no key reaches the PIN', () => {
    const store = setUp();
    act(() => {
      store.dispatch(requestRestart());
    });
    typeDigits(PIN);
    expect(filled()).toBe('0');
    expect(locked(store)).toBe(true);
  });
});
