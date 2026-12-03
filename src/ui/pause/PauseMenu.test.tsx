import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  createStore,
  getPhase,
  getPreferences,
  getRestartConfirmation,
  getRunIdentity,
  openObj01Closeup,
  setLanguage,
  type EngineState,
} from '../../engine';
import { ACT1_PREFIX, freshEngineForTest, reachAct3, reachAllSolved } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { OverlayLayer } from '../overlays/OverlayLayer';
import { UI_KEYS } from '../uiKeys';
import { useRoomKeys } from '../useRoomKeys';
import { TopLayer } from './TopLayer';

type Setup = ReturnType<typeof setUp>;

/** A real store and channel with a fake native Pointer Lock port. `from` is the starting state; ACT1 is reached by the normal play path. */
function setUp(language: 'VI' | 'EN' = 'VI', from: EngineState | null = null) {
  const store = createStore(from ?? freshEngineForTest());
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  if (from === null) for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage(language));
  return { store, channel, port };
}

/** The ACT1 layers that matter here, with the one room key router, as App mounts them. */
function Harness({ store, channel }: Pick<Setup, 'store' | 'channel'>) {
  useRoomKeys(store, channel);
  return (
    <>
      <OverlayLayer store={store} channel={channel} />
      <TopLayer store={store} channel={channel} />
    </>
  );
}

const openCloseup = ({ store, channel }: Setup) =>
  act(() => {
    store.dispatch(openObj01Closeup());
    channel.overlay.set('OBJ_01');
  });
const openPause = ({ channel }: Setup) => act(() => channel.pause.open());
const pressEsc = (init: { repeat?: boolean } = {}) =>
  fireEvent.keyDown(document.body, { code: 'Escape', key: 'Escape', ...init });
const pauseMenu = () => screen.queryByTestId('pause-menu');

describe('TopLayer', () => {
  test('shows nothing and passes pointer events through while neither is open', () => {
    const s = setUp();
    render(<TopLayer store={s.store} channel={s.channel} />);
    const layer = screen.getByTestId('top-layer');
    expect(pauseMenu()).toBeNull();
    expect(screen.queryByTestId('restart-confirmation')).toBeNull();
    expect(layer.style.pointerEvents).toBe('none');
    expect(layer.style.zIndex).toBe('40');
    openPause(s);
    expect(pauseMenu()).not.toBeNull();
    expect(layer.style.pointerEvents).toBe('auto');
  });
});

describe('PauseMenu over an Overlay', () => {
  test('opening keeps the OBJ_01 close-up open below, and closing restores the focus it had', () => {
    const s = setUp();
    openCloseup(s);
    render(<Harness store={s.store} channel={s.channel} />);
    const closeUpX = screen.getByRole('button', { name: uiVi[UI_KEYS.close] });
    expect(document.activeElement).toBe(closeUpX);

    openPause(s);
    expect(pauseMenu()).not.toBeNull();
    expect(screen.getByTestId('obj01-closeup')).toBeTruthy();
    expect(s.channel.overlay.get()).toBe('OBJ_01');
    expect(document.activeElement).toBe(screen.getByTestId('pause-resume'));

    fireEvent.click(screen.getByTestId('pause-resume'));
    expect(pauseMenu()).toBeNull();
    expect(s.channel.presentationContract.getPauseOpen()).toBe(false);
    expect(s.channel.overlay.get()).toBe('OBJ_01');
    expect(screen.getByTestId('obj01-closeup')).toBeTruthy();
    expect(document.activeElement).toBe(closeUpX);
  });

  test('Esc closes the Pause_Menu only: the Overlay below stays open, and no Pointer Lock is requested', () => {
    const s = setUp();
    openCloseup(s);
    render(<Harness store={s.store} channel={s.channel} />);
    openPause(s);
    pressEsc();
    expect(pauseMenu()).toBeNull();
    expect(s.channel.overlay.get()).toBe('OBJ_01');
    expect(screen.getByTestId('obj01-closeup')).toBeTruthy();
    expect(s.port.request).not.toHaveBeenCalled();
    // The next Esc, with only the Overlay open, closes the Overlay as before.
    pressEsc();
    expect(s.channel.overlay.get()).toBeNull();
  });

  test('Resume and X request no Pointer Lock with an Overlay below', () => {
    const s = setUp();
    openCloseup(s);
    render(<Harness store={s.store} channel={s.channel} />);
    openPause(s);
    fireEvent.click(screen.getByTestId('pause-resume'));
    openPause(s);
    fireEvent.click(screen.getByTestId('pause-close'));
    expect(pauseMenu()).toBeNull();
    expect(s.channel.overlay.get()).toBe('OBJ_01');
    expect(s.port.request).not.toHaveBeenCalled();
  });

  test('a Language change shows the Overlay below in the new Language and keeps focus on the changed control', () => {
    const s = setUp('VI');
    openCloseup(s);
    render(<Harness store={s.store} channel={s.channel} />);
    openPause(s);
    expect(screen.getByRole('heading', { name: uiVi[UI_KEYS.obj01Heading] })).toBeTruthy();
    const english = screen.getByTestId('settings-language-EN');

    fireEvent.click(english);

    expect(getPreferences(s.store.getState()).language).toBe('EN');
    expect(screen.getByRole('heading', { name: uiEn[UI_KEYS.obj01Heading] })).toBeTruthy();
    expect(screen.getByRole('heading', { name: uiEn[UI_KEYS.pauseTitle] })).toBeTruthy();
    expect(s.channel.overlay.get()).toBe('OBJ_01');
    expect(screen.getByTestId('settings-language-EN')).toBe(english);
    expect(document.activeElement).toBe(english);
  });

  test('a Reduce effects change keeps the Overlay open and focus on the switch', () => {
    const s = setUp();
    openCloseup(s);
    render(<Harness store={s.store} channel={s.channel} />);
    openPause(s);
    const sw = screen.getByTestId('settings-reduce-effects');
    fireEvent.click(sw);
    expect(getPreferences(s.store.getState()).reduceEffects).toBe(true);
    expect(s.channel.overlay.get()).toBe('OBJ_01');
    expect(screen.getByTestId('settings-reduce-effects')).toBe(sw);
    expect(document.activeElement).toBe(sw);
  });
});

describe('PauseMenu Pointer Lock requests', () => {
  test('Resume in ACT1 Room_Mode requests the lock once, from that click', () => {
    const s = setUp();
    expect(getPhase(s.store.getState())).toBe('ACT1');
    render(<Harness store={s.store} channel={s.channel} />);
    openPause(s);
    fireEvent.click(screen.getByTestId('pause-resume'));
    expect(s.channel.presentationContract.getPauseOpen()).toBe(false);
    expect(s.port.request).toHaveBeenCalledTimes(1);
    expect(s.channel.pointerLock.get()).toBe('pending');
  });

  test('X in ACT1 Room_Mode requests the lock once', () => {
    const s = setUp();
    render(<Harness store={s.store} channel={s.channel} />);
    openPause(s);
    fireEvent.click(screen.getByTestId('pause-close'));
    expect(pauseMenu()).toBeNull();
    expect(s.port.request).toHaveBeenCalledTimes(1);
  });

  test('Esc in ACT1 Room_Mode closes it and requests no lock', () => {
    const s = setUp();
    render(<Harness store={s.store} channel={s.channel} />);
    openPause(s);
    pressEsc();
    expect(pauseMenu()).toBeNull();
    expect(s.port.request).not.toHaveBeenCalled();
  });

  test('in ACT3, where the room router is unmounted, Esc closes it, Resume and X request no lock', () => {
    const s = setUp('VI', reachAct3());
    expect(getPhase(s.store.getState())).toBe('ACT3');
    render(<TopLayer store={s.store} channel={s.channel} />);
    openPause(s);
    pressEsc();
    expect(pauseMenu()).toBeNull();
    openPause(s);
    fireEvent.click(screen.getByTestId('pause-resume'));
    expect(pauseMenu()).toBeNull();
    openPause(s);
    fireEvent.click(screen.getByTestId('pause-close'));
    expect(pauseMenu()).toBeNull();
    expect(s.port.request).not.toHaveBeenCalled();
  });

  test('in ACT2 Resume requests no lock', () => {
    const s = setUp('VI', reachAllSolved());
    expect(getPhase(s.store.getState())).toBe('ACT2');
    render(<TopLayer store={s.store} channel={s.channel} />);
    openPause(s);
    fireEvent.click(screen.getByTestId('pause-resume'));
    expect(pauseMenu()).toBeNull();
    expect(s.port.request).not.toHaveBeenCalled();
  });
});

describe('Restart_Confirmation', () => {
  function openConfirmation(s: Setup) {
    render(<Harness store={s.store} channel={s.channel} />);
    openPause(s);
    // A browser focuses a button on click; fireEvent.click does not.
    act(() => screen.getByTestId('pause-restart').focus());
    fireEvent.click(screen.getByTestId('pause-restart'));
  }

  test('Play this case again shows the confirmation with the erase warning and focus on Cancel', () => {
    const s = setUp('EN');
    openConfirmation(s);
    expect(getRestartConfirmation(s.store.getState())).toBe(true);
    expect(screen.getByTestId('restart-confirmation').textContent).toContain(uiEn[UI_KEYS.restartText]);
    expect(document.activeElement).toBe(screen.getByTestId('restart-cancel'));
    expect(pauseMenu()).not.toBeNull();
  });

  test('Esc is Cancel: the confirmation goes, the Pause_Menu stays, focus returns, the Run is unchanged', () => {
    const s = setUp();
    const runId = getRunIdentity(s.store.getState());
    openConfirmation(s);
    pressEsc();
    expect(getRestartConfirmation(s.store.getState())).toBe(false);
    expect(screen.queryByTestId('restart-confirmation')).toBeNull();
    expect(pauseMenu()).not.toBeNull();
    expect(s.channel.presentationContract.getPauseOpen()).toBe(true);
    expect(document.activeElement).toBe(screen.getByTestId('pause-restart'));
    expect(getRunIdentity(s.store.getState())).toBe(runId);
    // A held Esc repeating after the dialog closed does not close the menu.
    pressEsc({ repeat: true });
    expect(pauseMenu()).not.toBeNull();
    // A new Esc press closes the menu.
    pressEsc();
    expect(pauseMenu()).toBeNull();
  });

  test('Cancel dispatches cancelRestart and keeps the Pause_Menu open', () => {
    const s = setUp();
    openConfirmation(s);
    fireEvent.click(screen.getByTestId('restart-cancel'));
    expect(getRestartConfirmation(s.store.getState())).toBe(false);
    expect(pauseMenu()).not.toBeNull();
  });

  test('Resume and X do nothing while the confirmation is shown', () => {
    const s = setUp();
    openConfirmation(s);
    fireEvent.click(screen.getByTestId('pause-resume'));
    fireEvent.click(screen.getByTestId('pause-close'));
    expect(s.channel.presentationContract.getPauseOpen()).toBe(true);
    expect(s.port.request).not.toHaveBeenCalled();
    expect(getRestartConfirmation(s.store.getState())).toBe(true);
  });

  test('Tab stays between Cancel and Confirm', () => {
    const s = setUp();
    openConfirmation(s);
    const cancel = screen.getByTestId('restart-cancel');
    const confirm = screen.getByTestId('restart-confirm');
    fireEvent.keyDown(document.body, { code: 'Tab', key: 'Tab' });
    expect(document.activeElement).toBe(confirm);
    fireEvent.keyDown(document.body, { code: 'Tab', key: 'Tab' });
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(document.body, { code: 'Tab', key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(confirm);
  });

  test('Confirm starts a new Run at CASE_BRIEFING and the Top_Layer empties', () => {
    const s = setUp();
    const runId = getRunIdentity(s.store.getState());
    openConfirmation(s);
    fireEvent.click(screen.getByTestId('restart-confirm'));
    expect(getRunIdentity(s.store.getState())).not.toBe(runId);
    expect(getPhase(s.store.getState())).toBe('CASE_BRIEFING');
    expect(getRestartConfirmation(s.store.getState())).toBe(false);
    expect(s.channel.presentationContract.getPauseOpen()).toBe(false);
    expect(pauseMenu()).toBeNull();
    expect(screen.queryByTestId('restart-confirmation')).toBeNull();
  });

  test('shows the Vietnamese text when the Language is VI', () => {
    const s = setUp('VI');
    openConfirmation(s);
    const dialog = screen.getByTestId('restart-confirmation');
    expect(dialog.textContent).toContain(uiVi[UI_KEYS.restartText]);
    expect(screen.getByTestId('restart-confirm').textContent).toBe(uiVi[UI_KEYS.restartConfirm]);
    expect(screen.getByTestId('restart-cancel').textContent).toBe(uiVi[UI_KEYS.restartCancel]);
  });
});
