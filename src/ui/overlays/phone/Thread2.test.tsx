import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  closeVerify,
  createStore,
  getEvidenceMarks,
  getThread2View,
  openThread,
  pressTransfer,
  setLanguage,
  setReduceEffects,
  type EngineStore,
} from '../../../engine';
import { reachPhoneUnlocked } from '../../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../../interaction/channel';
import { en } from '../../../locales/en';
import { uiEn } from '../../../locales/ui.en';
import { uiVi } from '../../../locales/ui.vi';
import { OFFICER_AREAS, PHOTO_HEIGHT, PHOTO_WIDTH, type HitRect } from '../../magnifier/hitAreas';
import { UI_KEYS } from '../../uiKeys';
import { Phone } from '../Phone';
/** A real store with the phone unlocked in ACT1 and the Phone rendered with its real channel. */
function setUp({ language = 'EN', reduce = false }: { language?: 'VI' | 'EN'; reduce?: boolean } = {}) {
  const store = createStore(reachPhoneUnlocked());
  store.dispatch(setLanguage(language));
  store.dispatch(setReduceEffects(reduce));
  const { channel, writers } = createInteractionChannel(store);
  act(() => channel.overlay.set('PHONE'));
  const view = render(<Phone store={store} channel={channel} pressureWriter={writers.pressure} />);
  return { store, channel, writers, view };
}
const openThread2 = (language: 'VI' | 'EN' = 'EN') => {
  if (screen.queryByTestId('phone-home') !== null) {
    fireEvent.click(screen.getByTestId('phone-app-messages'));
  }
  fireEvent.click(screen.getByRole('button', { name: (language === 'EN' ? uiEn : uiVi)[UI_KEYS.phoneThread2Name] }));
};
const view2 = (store: EngineStore) => getThread2View(store.getState());
const transfer = () => screen.queryByTestId('transfer-button');
const closeVerifyButton = () => screen.queryByTestId('close-verify');
const clickPhotoAt = (rect: HitRect) => {
  const photo = screen.getByTestId('magnifier-photo');
  vi.spyOn(photo, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    right: PHOTO_WIDTH,
    bottom: PHOTO_HEIGHT,
    width: PHOTO_WIDTH,
    height: PHOTO_HEIGHT,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  fireEvent.click(photo, { clientX: rect.x + rect.width / 2, clientY: rect.y + rect.height / 2 });
};
const marksOf = (store: EngineStore) => getEvidenceMarks(store.getState())?.officerFindings;
/** The phone's controls in focus order: DOM order, with no positive tabindex anywhere. */
function tabOrder(): string[] {
  const phone = screen.getByTestId('phone');
  expect(phone.querySelectorAll('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])').length).toBe(0);
  return Array.from(phone.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, textarea, [tabindex="0"]'))
    .filter((element) => element.tabIndex >= 0)
    .map((element) => element.dataset.testid ?? element.getAttribute('aria-label') ?? element.className);
}
describe('Thread2: TRAP_01 flood', () => {
  test('opening thread 2 shows the flood, the flashing Transfer_Button and no countdown', () => {
    const { store } = setUp();
    openThread2();
    expect(view2(store)?.floodVisible).toBe(true);
    expect(screen.getByTestId('flood-message-1').textContent).toBe(uiEn[UI_KEYS.floodMsg1]);
    expect(screen.getByTestId('flood-message-2').textContent).toBe(uiEn[UI_KEYS.floodMsg2]);
    expect(transfer()?.textContent).toBe('[TRANSFER 20,000,000 VND NOW]');
    expect(transfer()?.getAttribute('data-flash')).toBe('flashing');
    expect(transfer()?.style.animationName).not.toBe('none');
    expect(screen.queryByTestId('officer-messages')).toBeNull();
    expect(screen.getByTestId('phone').textContent).not.toMatch(/countdown|\b\d{1,2}:\d{2}\b/i);
  });
  test('with Reduce effects on the Transfer_Button is steady and both flood messages are on screen at once', () => {
    const { store } = setUp({ reduce: true });
    openThread2();
    expect(view2(store)?.floodVisible).toBe(true);
    expect(transfer()?.getAttribute('data-flash')).toBe('steady');
    expect(transfer()?.style.animationName).toBe('none');
    expect(screen.getByTestId('flood-message-1')).toBeTruthy();
    expect(screen.getByTestId('flood-message-2')).toBeTruthy();
  });
  test('turning Reduce effects on or off while the flood shows keeps the flood and the focus', () => {
    const { store } = setUp();
    openThread2();
    const focused = document.activeElement;
    act(() => {
      store.dispatch(setReduceEffects(true));
    });
    expect(transfer()?.getAttribute('data-flash')).toBe('steady');
    expect(screen.getByTestId('flood-message-2')).toBeTruthy();
    expect(document.activeElement).toBe(focused);
    act(() => {
      store.dispatch(setReduceEffects(false));
    });
    expect(transfer()?.getAttribute('data-flash')).toBe('flashing');
  });
  test('the flood is in the Language of the game', () => {
    setUp({ language: 'VI' });
    openThread2('VI');
    expect(screen.getByTestId('flood-message-1').textContent).toBe(uiVi[UI_KEYS.floodMsg1]);
    expect(transfer()?.textContent).toBe(uiVi[UI_KEYS.transferButton]);
    expect(closeVerifyButton()?.textContent).toBe(uiVi[UI_KEYS.closeVerifyButton]);
  });
  test('the Transfer_Button dispatches pressTransfer once and the warning replaces the flood', () => {
    const { store } = setUp();
    openThread2();
    fireEvent.click(transfer() as HTMLElement);
    expect(store.getState().run.mistakenTransfer).toBe(true);
    expect(view2(store)).toMatchObject({ floodVisible: false, warningVisible: true });
    expect(transfer()).toBeNull();
    expect(screen.queryByTestId('flood')).toBeNull();
    expect(screen.getByTestId('trap-warning').textContent).toContain(en['phone.trapWarning']);
    // Close_Verify stays available while the warning shows (R7.6).
    expect(closeVerifyButton()).not.toBeNull();
  });
  test('closing the warning shows the messages and the ID photo unobstructed', () => {
    const { store } = setUp();
    openThread2();
    fireEvent.click(transfer() as HTMLElement);
    fireEvent.click(screen.getByTestId('close-warning'));
    expect(view2(store)).toMatchObject({ warningVisible: false, messagesReadable: true });
    expect(screen.queryByTestId('trap-warning')).toBeNull();
    expect(screen.getByText(uiEn[UI_KEYS.thread2Msg1])).toBeTruthy();
    expect(screen.getByText(uiEn[UI_KEYS.thread2Msg2])).toBeTruthy();
    expect(screen.getByText(uiEn[UI_KEYS.thread2Msg3])).toBeTruthy();
    expect(screen.getAllByRole('img', { name: uiEn[UI_KEYS.thread2IdPhoto] }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(uiEn[UI_KEYS.thread2Account]).length).toBeGreaterThan(0);
    expect(screen.getByTestId('magnifier-button').textContent).toContain('M');
    expect(closeVerifyButton()).not.toBeNull();
    expect(transfer()).toBeNull();
  });
  test('[Close / Verify] dispatches closeVerify, ends the flood and the button does not come back', () => {
    const { store } = setUp();
    openThread2();
    fireEvent.click(closeVerifyButton() as HTMLElement);
    expect(view2(store)).toMatchObject({ floodVisible: false, messagesReadable: true, officerMarkingEnabled: true });
    expect(screen.getByTestId('officer-messages')).toBeTruthy();
    expect(transfer()).toBeNull();
    expect(closeVerifyButton()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneBack] }));
    openThread2();
    expect(transfer()).toBeNull();
    expect(screen.getByTestId('officer-messages')).toBeTruthy();
  });
  test('closing the phone during the flood and reopening thread 2 shows the flood again', () => {
    const { store, channel, writers, view } = setUp();
    openThread2();
    view.unmount();
    render(<Phone store={store} channel={channel} pressureWriter={writers.pressure} />);
    openThread2();
    expect(view2(store)?.floodVisible).toBe(true);
    expect(transfer()).not.toBeNull();
  });
});
describe('Thread2: marking with the Image_Magnifier', () => {
  const ready = (language: 'VI' | 'EN' = 'EN') => {
    const result = setUp({ language });
    openThread2(language);
    fireEvent.click(closeVerifyButton() as HTMLElement);
    return result;
  };
  const turnMagnifierOn = () => fireEvent.click(screen.getByTestId('magnifier-button'));
  test('with the magnifier on, a click on each area dispatches markOfficerFinding for it', () => {
    const { store } = ready();
    turnMagnifierOn();
    clickPhotoAt(OFFICER_AREAS.INSIGNIA);
    expect(marksOf(store)).toEqual(['INSIGNIA']);
    clickPhotoAt(OFFICER_AREAS.NAMEPLATE);
    clickPhotoAt(OFFICER_AREAS.ACCOUNT);
    expect(marksOf(store)).toEqual(['INSIGNIA', 'NAMEPLATE', 'ACCOUNT']);
    expect(screen.getByTestId('officer-finding-INSIGNIA').textContent).toBe(uiEn[UI_KEYS.findingInsignia]);
    expect(screen.getByTestId('officer-finding-NAMEPLATE').textContent).toBe(uiEn[UI_KEYS.findingNamePlate]);
    expect(screen.getByTestId('officer-finding-ACCOUNT').textContent).toBe(uiEn[UI_KEYS.findingAccount]);
  });
  test('the M key turns the magnifier on and a click then marks', () => {
    const { store } = ready();
    fireEvent.keyDown(window, { code: 'KeyM' });
    expect(screen.getByTestId('image-magnifier').getAttribute('data-active')).toBe('true');
    clickPhotoAt(OFFICER_AREAS.NAMEPLATE);
    expect(marksOf(store)).toEqual(['NAMEPLATE']);
  });
  test('with the magnifier off a click on an area dispatches nothing', () => {
    const { store } = ready();
    clickPhotoAt(OFFICER_AREAS.INSIGNIA);
    expect(marksOf(store)).toEqual([]);
  });
  test('with the magnifier on, a click outside every area dispatches nothing', () => {
    const { store } = ready();
    turnMagnifierOn();
    clickPhotoAt({ x: 4, y: 4, width: 2, height: 2 });
    expect(marksOf(store)).toEqual([]);
  });
  test('while marking is not enabled (after the warning, before Close_Verify) a magnifier click dispatches nothing', () => {
    const { store } = setUp();
    openThread2();
    fireEvent.click(transfer() as HTMLElement);
    fireEvent.click(screen.getByTestId('close-warning'));
    expect(view2(store)).toMatchObject({ messagesReadable: true, officerMarkingEnabled: false });
    turnMagnifierOn();
    const before = store.getState();
    clickPhotoAt(OFFICER_AREAS.INSIGNIA);
    clickPhotoAt(OFFICER_AREAS.ACCOUNT);
    expect(store.getState()).toBe(before);
    expect(marksOf(store)).toEqual([]);
  });
  test('the magnifier turns off when the thread is left and starts off on reopen', () => {
    ready();
    turnMagnifierOn();
    expect(screen.getByTestId('image-magnifier').getAttribute('data-active')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneBack] }));
    openThread2();
    expect(screen.getByTestId('image-magnifier').getAttribute('data-active')).toBe('false');
  });
  test('reopening the phone shows the marked findings (list and outlines)', () => {
    const { store, channel, writers, view } = ready();
    turnMagnifierOn();
    clickPhotoAt(OFFICER_AREAS.INSIGNIA);
    clickPhotoAt(OFFICER_AREAS.ACCOUNT);
    view.unmount();
    render(<Phone store={store} channel={channel} pressureWriter={writers.pressure} />);
    openThread2();
    expect(marksOf(store)).toEqual(['INSIGNIA', 'ACCOUNT']);
    expect(screen.getByTestId('officer-finding-INSIGNIA')).toBeTruthy();
    expect(screen.getByTestId('officer-finding-ACCOUNT')).toBeTruthy();
    expect(screen.queryByTestId('officer-finding-NAMEPLATE')).toBeNull();
    const outlines = Array.from(document.querySelectorAll('[data-marked]')).map((element) =>
      element.getAttribute('data-marked'),
    );
    expect(outlines).toContain('INSIGNIA');
    expect(outlines).toContain('ACCOUNT');
    expect(outlines).not.toContain('NAMEPLATE');
    expect(screen.getByTestId('image-magnifier').getAttribute('data-active')).toBe('false');
  });
});
describe('Thread2: focus', () => {
  test('a flood never puts focus on the Transfer_Button, on open or after a flood message', () => {
    const { store } = setUp();
    openThread2();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneBack] }));
    expect(document.activeElement).not.toBe(transfer());
    // The same flood coming back after a Mistaken_Transfer (R7.9) keeps focus where it was.
    act(() => {
      store.dispatch(pressTransfer());
      store.dispatch(openThread(2));
    });
    expect(view2(store)?.floodVisible).toBe(true);
    expect(document.activeElement).not.toBe(transfer());
    expect(transfer()).not.toBeNull();
  });
  test('focus on [Close / Verify] stays there when a flood message arrives', () => {
    const { store } = setUp();
    openThread2();
    act(() => {
      store.dispatch(pressTransfer());
    });
    (closeVerifyButton() as HTMLElement).focus();
    act(() => {
      store.dispatch(openThread(2));
    });
    expect(view2(store)?.floodVisible).toBe(true);
    expect(document.activeElement).toBe(closeVerifyButton());
  });
  test('when the pressed Transfer_Button leaves the screen focus goes to a harmless control, never to the page', () => {
    const { store } = setUp();
    openThread2();
    (transfer() as HTMLElement).focus();
    fireEvent.click(transfer() as HTMLElement);
    expect(view2(store)?.warningVisible).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: uiEn[UI_KEYS.phoneBack] }));
  });
  test('Enter on the Close_Verify button dispatches once', () => {
    const { store } = setUp();
    openThread2();
    const spy = vi.spyOn(store, 'dispatch');
    fireEvent.keyDown(closeVerifyButton() as HTMLElement, { key: 'Enter' });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(closeVerify());
  });
  test('Enter and E on the screen never press the Transfer_Button', () => {
    const { store } = setUp();
    openThread2();
    fireEvent.keyDown(window, { code: 'Enter', key: 'Enter' });
    fireEvent.keyDown(window, { code: 'KeyE', key: 'e' });
    expect(store.getState().run.mistakenTransfer).toBe(false);
    expect(transfer()).not.toBeNull();
  });
});
describe('Thread2: Tab order', () => {
  test('during the flood the Transfer_Button comes after [Close / Verify] and every control is in the order', () => {
    setUp();
    openThread2();
    const order = tabOrder();
    expect(order).toEqual(['Close', 'back', 'close-verify', 'transfer-button']);
  });
  test('with the warning showing, its close button comes before [Close / Verify]', () => {
    setUp();
    openThread2();
    fireEvent.click(transfer() as HTMLElement);
    expect(tabOrder()).toEqual(['Close', 'back', 'close-warning', 'close-verify']);
  });
  test('after Close_Verify the magnifier is the last control', () => {
    setUp();
    openThread2();
    fireEvent.click(closeVerifyButton() as HTMLElement);
    expect(tabOrder()).toEqual(['Close', 'back', 'magnifier-button']);
  });
});
