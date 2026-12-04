import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  createStore,
  getCollectedClues,
  getThread1View,
  setLanguage,
  xrayThread1,
  type EngineStore,
} from '../../../engine';
import { reachAct1, reachPhoneUnlocked } from '../../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../../interaction/channel';
import { uiEn } from '../../../locales/ui.en';
import { uiVi } from '../../../locales/ui.vi';
import { UI_KEYS } from '../../uiKeys';
import { Phone } from '../Phone';
import { Thread1 } from './Thread1';
function setUp(language: 'VI' | 'EN' = 'EN', store: EngineStore = createStore(reachPhoneUnlocked())) {
  store.dispatch(setLanguage(language));
  const { channel, writers } = createInteractionChannel(store);
  act(() => channel.overlay.set('PHONE'));
  const view = render(<Phone store={store} channel={channel} pressureWriter={writers.pressure} />);
  return { store, channel, writers, view };
}
const openThread1 = (language: 'VI' | 'EN' = 'EN') => {
  if (screen.queryByTestId('phone-home') !== null) {
    fireEvent.click(screen.getByTestId('phone-app-messages'));
  }
  fireEvent.click(screen.getByRole('button', { name: (language === 'EN' ? uiEn : uiVi)[UI_KEYS.phoneThread1Name] }));
};
const xrayButton = () => screen.getByTestId('xray-button') as HTMLButtonElement;
const collected = (store: EngineStore) => getCollectedClues(store.getState());
describe('Thread1', () => {
  test('shows the group messages and the screenshot caption in EN', () => {
    setUp();
    openThread1();
    for (const index of [1, 2, 3, 4]) {
      expect(screen.getByTestId(`thread1-message-${index}`).textContent).toContain(
        uiEn[UI_KEYS[`thread1Msg${index}` as 'thread1Msg1']],
      );
    }
    expect(screen.getByTestId('thread1-message-1').textContent).toContain(uiEn[UI_KEYS.thread1Member1]);
    expect(screen.getByTestId('thread1-screenshot').textContent).toContain(uiEn[UI_KEYS.thread1Screenshot]);
    expect(xrayButton().textContent).toBe('[Account Check / X-Ray]');
  });
  test('shows the group messages in VI when the Language is VI', () => {
    setUp('VI');
    openThread1('VI');
    expect(screen.getByTestId('thread1-message-2').textContent).toContain(uiVi[UI_KEYS.thread1Msg2]);
    expect(xrayButton().textContent).toBe(uiVi[UI_KEYS.xrayButton]);
  });
  test('the X-Ray result is not shown before X-Ray is used', () => {
    const { store } = setUp();
    openThread1();
    expect(screen.queryByTestId('xray-result')).toBeNull();
    expect(collected(store)).not.toContain('CLUE_06');
  });
  test('X-Ray is enabled with the phone unlocked, dispatches xrayThread1 and shows the result', () => {
    const { store } = setUp();
    openThread1();
    expect(getThread1View(store.getState())).toEqual({ xRayEnabled: true });
    expect(xrayButton().disabled).toBe(false);
    fireEvent.click(xrayButton());
    expect(collected(store)).toContain('CLUE_06');
    const result = screen.getByTestId('xray-result').textContent ?? '';
    expect(result).toBe(uiEn[UI_KEYS.xrayResult]);
    expect(result).toContain('46 of 48');
    expect(result).toContain('3 seconds');
  });
  test('Enter on the X-Ray button dispatches it once', () => {
    const { store } = setUp();
    openThread1();
    const spy = vi.spyOn(store, 'dispatch');
    fireEvent.keyDown(xrayButton(), { key: 'Enter' });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(xrayThread1());
  });
  test('using X-Ray twice keeps one result and one clue', () => {
    const { store } = setUp();
    openThread1();
    fireEvent.click(xrayButton());
    fireEvent.click(xrayButton());
    expect(collected(store).filter((clue) => clue === 'CLUE_06')).toHaveLength(1);
    expect(screen.getAllByTestId('xray-result')).toHaveLength(1);
  });
  test('the result shows on open while CLUE_06 is collected (close and reopen, D-13)', () => {
    const { store, channel, writers, view } = setUp();
    openThread1();
    fireEvent.click(xrayButton());
    view.unmount();
    render(<Phone store={store} channel={channel} pressureWriter={writers.pressure} />);
    openThread1();
    expect(screen.getByTestId('xray-result').textContent).toBe(uiEn[UI_KEYS.xrayResult]);
  });
  test('the result shows the first time the thread opens when CLUE_06 was already collected', () => {
    const store = createStore(reachPhoneUnlocked());
    store.dispatch(xrayThread1());
    setUp('EN', store);
    openThread1();
    expect(screen.getByTestId('xray-result')).toBeTruthy();
  });
  test('the result is in VI when the Language is VI', () => {
    const { store } = setUp('VI');
    openThread1('VI');
    fireEvent.click(xrayButton());
    expect(collected(store)).toContain('CLUE_06');
    expect(screen.getByTestId('xray-result').textContent).toBe(uiVi[UI_KEYS.xrayResult]);
  });
  test('while xRayEnabled is false the button is disabled and a click or Enter dispatches nothing', () => {
    // A locked phone in ACT1: the Engine returns xRayEnabled false.
    const store = createStore(reachAct1());
    store.dispatch(setLanguage('EN'));
    expect(getThread1View(store.getState())).toEqual({ xRayEnabled: false });
    render(<Thread1 store={store} />);
    expect(xrayButton().disabled).toBe(true);
    const before = store.getState();
    fireEvent.click(xrayButton());
    fireEvent.keyDown(xrayButton(), { key: 'Enter' });
    expect(store.getState()).toBe(before);
    expect(screen.queryByTestId('xray-result')).toBeNull();
  });
});
