import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  createStore,
  getCollectedClues,
  getEvidenceMarks,
  setLanguage,
  setReduceEffects,
  type EngineStore,
} from '../../engine';
import { ACT1_PREFIX, freshEngineForTest } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { EXPERT_AREAS, PHOTO_HEIGHT, PHOTO_WIDTH, type HitRect } from '../magnifier/hitAreas';
import type { UiSound } from '../sound';
import { UI_KEYS } from '../uiKeys';
import { Laptop } from './Laptop';

function setUp(language: 'VI' | 'EN' = 'EN') {
  const store = createStore(freshEngineForTest());
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage(language));
  channel.overlay.set('LAPTOP');
  const sound: UiSound = { play: vi.fn(), stopAll: vi.fn() };
  return { store, channel, port, sound };
}

type Rig = ReturnType<typeof setUp>;
const open = ({ store, channel, sound }: Rig) =>
  render(<Laptop store={store} channel={channel} sound={sound} />);
const openBrowser = (via: 'icon' | 'notif' | 'taskbar' = 'icon') => {
  const id =
    via === 'notif'
      ? 'laptop-notif-browser'
      : via === 'taskbar'
        ? 'laptop-taskbar-browser'
        : 'laptop-app-browser';
  fireEvent.click(screen.getByTestId(id));
};
const evidence = (id: string) => document.querySelector(`[data-evidence="${id}"]`);
const photo = () => screen.getByTestId('magnifier-photo');
const magnifierButton = () => screen.getByTestId('magnifier-button');
const goToTab2 = () => fireEvent.click(screen.getByTestId('laptop-tab-2'));

/** jsdom lays nothing out: give the photo its box at the origin, shown at its own size. */
function layOut() {
  vi.spyOn(photo(), 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: PHOTO_WIDTH,
    height: PHOTO_HEIGHT,
    right: PHOTO_WIDTH,
    bottom: PHOTO_HEIGHT,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
}

const clickAt = (x: number, y: number) => fireEvent.click(photo(), { clientX: x, clientY: y });
const centre = (rect: HitRect) => [rect.x + rect.width / 2, rect.y + rect.height / 2] as const;
const marks = (store: EngineStore) => getEvidenceMarks(store.getState())?.tab2Anomalies;

afterEach(() => vi.restoreAllMocks());

describe('Laptop: OS desktop, taskbar and multi-app navigation', () => {
  test('opens on the OS desktop with urgent Browser alert, 5 app icons, taskbar, and focus on Close (R11.6)', () => {
    open(setUp());
    expect(screen.getByTestId('laptop-desktop')).toBeTruthy();
    expect(screen.getByTestId('laptop-taskbar')).toBeTruthy();
    expect(screen.getByTestId('laptop-notif-browser')).toBeTruthy();
    expect(screen.getByTestId('laptop-app-browser')).toBeTruthy();
    expect(screen.getByTestId('laptop-badge-browser').textContent).toBe('!');
    expect(screen.getByTestId('laptop-app-files')).toBeTruthy();
    expect(screen.getByTestId('laptop-app-ledger')).toBeTruthy();
    expect(screen.getByTestId('laptop-app-chat')).toBeTruthy();
    expect(screen.getByTestId('laptop-app-trash')).toBeTruthy();
    expect(screen.queryByTestId('laptop-show-desktop')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
  });

  test('all three Browser entry points (desktop icon, alert card, taskbar) open Web Browser and minimize back cleanly', () => {
    open(setUp());
    for (const via of ['icon', 'notif', 'taskbar'] as const) {
      openBrowser(via);
      expect(screen.getByTestId('laptop-tab1-panel')).toBeTruthy();
      expect(document.activeElement).toBe(screen.getByTestId('laptop-show-desktop'));
      fireEvent.click(screen.getByTestId('laptop-show-desktop'));
      expect(screen.getByTestId('laptop-desktop')).toBeTruthy();
      expect(document.activeElement).toBe(screen.getByTestId('laptop-app-browser'));
    }
  });

  test('secondary OS apps open read-only without mutating engine state or adding data-evidence', () => {
    const rig = setUp();
    open(rig);
    const snapshot = rig.store.getState();

    for (const app of ['files', 'ledger', 'chat', 'trash'] as const) {
      fireEvent.click(screen.getByTestId(`laptop-app-${app}`));
      expect(screen.getByTestId(`laptop-window-${app}`)).toBeTruthy();
      expect(document.activeElement).toBe(screen.getByTestId('laptop-show-desktop'));
      expect(document.querySelectorAll('[data-evidence]').length).toBe(0);
      expect(rig.store.getState()).toBe(snapshot);

      fireEvent.click(screen.getByTestId('laptop-show-desktop'));
      expect(screen.getByTestId('laptop-desktop')).toBeTruthy();
      expect(document.activeElement).toBe(screen.getByTestId(`laptop-app-${app}`));
    }

    // Files CTA opens Web Browser directly.
    fireEvent.click(screen.getByTestId('laptop-app-files'));
    fireEvent.click(screen.getByTestId('laptop-files-open-browser'));
    expect(screen.getByTestId('laptop-tab1-panel')).toBeTruthy();
  });

  test('Reduce effects disables urgent pulse on Browser icon and alert card', () => {
    const rig = setUp();
    open(rig);
    expect(screen.getByTestId('laptop-app-browser').getAttribute('data-pulse')).toBe('on');
    expect(screen.getByTestId('laptop-notif-browser').getAttribute('data-pulse')).toBe('on');
    act(() => {
      rig.store.dispatch(setReduceEffects(true));
    });
    expect(screen.getByTestId('laptop-app-browser').getAttribute('data-pulse')).toBe('off');
    expect(screen.getByTestId('laptop-notif-browser').getAttribute('data-pulse')).toBe('off');
  });
});

describe('Laptop: layout and tab 1 (R17.1-R17.3)', () => {
  test('shows two browser tabs and the toolbar with Check Domain once Web Browser opens', () => {
    open(setUp());
    openBrowser();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      uiEn[UI_KEYS.laptopTab1],
      uiEn[UI_KEYS.laptopTab2],
    ]);
    expect(screen.getByRole('button', { name: uiEn[UI_KEYS.laptopCheckDomain] })).toBeTruthy();
  });

  test('tab 1 shows the chart, the red SYSTEM ERROR dialog and the address as evidence text', () => {
    open(setUp());
    openBrowser();
    expect(screen.getByRole('img', { name: uiEn[UI_KEYS.laptopChart] })).toBeTruthy();
    expect(evidence('system-error')?.textContent).toBe(uiEn[UI_KEYS.laptopSystemError]);
    expect(evidence('system-error')?.textContent).toContain('50,000,000 VND');
    expect(evidence('address')?.textContent).toBe('https://vn-protrade-vip99.example/withdraw');
    expect(evidence('domain-result')).toBeNull();
  });

  test('the Image Magnifier button is not shown on tab 1', () => {
    open(setUp());
    openBrowser();
    expect(screen.queryByTestId('magnifier-button')).toBeNull();
  });

  test('renders the VI text when the Language is VI', () => {
    open(setUp('VI'));
    expect(screen.getByTestId('laptop-app-browser').textContent).toContain(uiVi[UI_KEYS.laptopAppBrowser]);
    openBrowser();
    expect(evidence('system-error')?.textContent).toBe(uiVi[UI_KEYS.laptopSystemError]);
    expect(screen.getByRole('button', { name: uiVi[UI_KEYS.laptopCheckDomain] })).toBeTruthy();
    goToTab2();
    expect(evidence('expert-ad')?.textContent).toBe(uiVi[UI_KEYS.laptopExpertAd]);
    expect(screen.getByText(uiVi[UI_KEYS.magnifierTurnOn])).toBeTruthy();
  });
});

describe('Laptop: Check Domain (R17.3, R17.8, R17.9)', () => {
  test('dispatches checkDomain and shows the section 6 result; CLUE_04 is collected', () => {
    const rig = setUp();
    const dispatch = vi.spyOn(rig.store, 'dispatch');
    open(rig);
    openBrowser();
    expect(getCollectedClues(rig.store.getState())).not.toContain('CLUE_04');
    fireEvent.click(screen.getByTestId('check-domain'));
    expect(dispatch).toHaveBeenCalledWith({ type: 'CHECK_DOMAIN' });
    const result = evidence('domain-result')?.textContent ?? '';
    expect(result).toBe(uiEn[UI_KEYS.laptopDomainResult]);
    expect(result).toContain('11 days ago');
    expect(result).toContain('NOT on the list of licensed financial services');
    expect(result).toContain('warning signs to verify');
    expect(getCollectedClues(rig.store.getState())).toContain('CLUE_04');
  });

  test('close and reopen shows the result again, read from the collected clues', () => {
    const rig = setUp();
    const first = open(rig);
    openBrowser();
    fireEvent.click(screen.getByTestId('check-domain'));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    first.unmount();
    open(rig);
    openBrowser();
    expect(evidence('domain-result')?.textContent).toBe(uiEn[UI_KEYS.laptopDomainResult]);
  });

  test('Check Domain does nothing on tab 2, where the address is not shown', () => {
    const rig = setUp();
    const dispatch = vi.spyOn(rig.store, 'dispatch');
    open(rig);
    openBrowser();
    goToTab2();
    const button = screen.getByTestId('check-domain') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(dispatch).not.toHaveBeenCalled();
  });
});

describe('Laptop: tab 2 and the Image Magnifier (R17.4-R17.7, R28)', () => {
  test('shows the Master Quang photo, the ad and the magnifier button off with the turn-on line', () => {
    open(setUp());
    openBrowser();
    goToTab2();
    expect(screen.getByRole('img', { name: uiEn[UI_KEYS.laptopExpertPhoto] })).toBeTruthy();
    expect(evidence('expert-name')?.textContent).toBe('Master Quang');
    expect(evidence('expert-ad')?.textContent).toBe('Ad video: "Guaranteed 20% profit per day"');
    expect(magnifierButton().getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByText(uiEn[UI_KEYS.magnifierTurnOn])).toBeTruthy();
    expect(screen.queryByTestId('laptop-anomalies')?.children.length).toBe(0);
  });

  test('a click on an anomaly with the magnifier off dispatches nothing', () => {
    const rig = setUp();
    open(rig);
    openBrowser();
    goToTab2();
    layOut();
    const dispatch = vi.spyOn(rig.store, 'dispatch');
    clickAt(...centre(EXPERT_AREAS.SIX_FINGER));
    clickAt(...centre(EXPERT_AREAS.CERT_TEXT));
    expect(dispatch).not.toHaveBeenCalled();
    expect(marks(rig.store)).toEqual([]);
  });

  test('with the magnifier on, the six-finger hand and the certificate text are marked', () => {
    const rig = setUp();
    open(rig);
    openBrowser();
    goToTab2();
    layOut();
    fireEvent.click(magnifierButton());
    const dispatch = vi.spyOn(rig.store, 'dispatch');
    clickAt(...centre(EXPERT_AREAS.SIX_FINGER));
    expect(dispatch).toHaveBeenLastCalledWith({ type: 'MARK_TAB2_ANOMALY', anomaly: 'SIX_FINGER' });
    expect(evidence('anomaly-six-finger')?.textContent).toBe(uiEn[UI_KEYS.laptopAnomalySixFinger]);
    expect(evidence('anomaly-cert-text')).toBeNull();
    clickAt(...centre(EXPERT_AREAS.CERT_TEXT));
    expect(dispatch).toHaveBeenLastCalledWith({ type: 'MARK_TAB2_ANOMALY', anomaly: 'CERT_TEXT' });
    expect(evidence('anomaly-cert-text')?.textContent).toBe(uiEn[UI_KEYS.laptopAnomalyCertText]);
    expect(marks(rig.store)).toEqual(['SIX_FINGER', 'CERT_TEXT']);
    expect(getCollectedClues(rig.store.getState())).toContain('CLUE_05');
  });

  test('with the magnifier on, a click outside both rectangles dispatches nothing (R17.7)', () => {
    const rig = setUp();
    open(rig);
    openBrowser();
    goToTab2();
    layOut();
    fireEvent.click(magnifierButton());
    const dispatch = vi.spyOn(rig.store, 'dispatch');
    clickAt(10, 10);
    clickAt(PHOTO_WIDTH - 5, PHOTO_HEIGHT - 5);
    clickAt(EXPERT_AREAS.CERT_TEXT.x - 1, EXPERT_AREAS.CERT_TEXT.y + 5);
    expect(dispatch).not.toHaveBeenCalled();
    expect(marks(rig.store)).toEqual([]);
  });

  test('switching tabs, minimizing to Desktop, and closing/reopening turn the magnifier off', () => {
    const rig = setUp();
    const first = open(rig);
    openBrowser();
    goToTab2();
    fireEvent.click(magnifierButton());
    expect(magnifierButton().getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByTestId('laptop-tab-1'));
    goToTab2();
    expect(magnifierButton().getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(magnifierButton());
    fireEvent.click(screen.getByTestId('laptop-show-desktop'));
    openBrowser();
    expect(magnifierButton().getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(magnifierButton());
    first.unmount();
    open(rig);
    openBrowser();
    goToTab2();
    expect(magnifierButton().getAttribute('aria-pressed')).toBe('false');
  });

  test('switching from scrolled tab 1 to tab 2 resets #laptop-panel scrollTop to 0', () => {
    open(setUp());
    openBrowser();
    const panel = document.getElementById('laptop-panel') as HTMLDivElement;
    expect(panel).toBeTruthy();
    expect(panel.tabIndex).toBe(0);
    panel.scrollTop = 180;
    expect(panel.scrollTop).toBe(180);
    goToTab2();
    expect(panel.scrollTop).toBe(0);
  });

  test('the first six-finger mark plays the SCARE_03 glitch over the screen, and the text stays in the DOM', () => {
    const rig = setUp();
    open(rig);
    openBrowser();
    goToTab2();
    layOut();
    fireEvent.click(magnifierButton());
    expect(screen.queryByTestId('glitch')).toBeNull();
    clickAt(...centre(EXPERT_AREAS.SIX_FINGER));
    expect(screen.getByTestId('glitch').getAttribute('data-variant')).toBe('glitch');
    expect(rig.sound.play).toHaveBeenCalledWith('staticBurst');
    expect(evidence('anomaly-six-finger')).toBeTruthy();
  });

  test('with Reduce effects on the glitch is the tint', () => {
    const rig = setUp();
    rig.store.dispatch(setReduceEffects(true));
    open(rig);
    openBrowser();
    goToTab2();
    layOut();
    fireEvent.click(magnifierButton());
    clickAt(...centre(EXPERT_AREAS.SIX_FINGER));
    expect(screen.getByTestId('glitch').getAttribute('data-variant')).toBe('tint');
  });
});

describe('Laptop: reopen and close (R17.8, R17.9, R11.1)', () => {
  test('close and reopen keeps both anomalies and the domain result', () => {
    const rig = setUp();
    const first = open(rig);
    openBrowser();
    fireEvent.click(screen.getByTestId('check-domain'));
    goToTab2();
    layOut();
    fireEvent.click(magnifierButton());
    clickAt(...centre(EXPERT_AREAS.SIX_FINGER));
    clickAt(...centre(EXPERT_AREAS.CERT_TEXT));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    first.unmount();
    open(rig);
    openBrowser();
    expect(evidence('domain-result')?.textContent).toBe(uiEn[UI_KEYS.laptopDomainResult]);
    goToTab2();
    expect(evidence('anomaly-six-finger')?.textContent).toBe(uiEn[UI_KEYS.laptopAnomalySixFinger]);
    expect(evidence('anomaly-cert-text')?.textContent).toBe(uiEn[UI_KEYS.laptopAnomalyCertText]);
  });

  test('X closes by click and asks for the Pointer Lock back once', () => {
    const rig = setUp();
    open(rig);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(rig.channel.overlay.get()).toBeNull();
    expect(rig.port.request).toHaveBeenCalledTimes(1);
  });

  test('a language change re-renders the open screen in the new Language', () => {
    const rig = setUp('EN');
    open(rig);
    openBrowser();
    act(() => rig.store.dispatch(setLanguage('VI')));
    expect(evidence('system-error')?.textContent).toBe(uiVi[UI_KEYS.laptopSystemError]);
  });

  test('uses Windows 11 titlebar, Edge nav controls, and Windows 11 taskbar without macOS dots', () => {
    open(setUp());
    const laptop = screen.getByTestId('laptop');
    expect(laptop.querySelector('.laptop-window-dots')).toBeNull();
    expect(laptop.querySelector('header.laptop-bezel-top > button.close')).toBe(
      screen.getByRole('button', { name: 'Close' }),
    );
    expect(laptop.querySelector('header.laptop-bezel-top .win-title-icon')).toBeTruthy();
    expect(laptop.querySelector('header.laptop-bezel-top .win-caption-max')).toBeTruthy();

    const taskbar = screen.getByTestId('laptop-taskbar');
    expect(taskbar.querySelector('.win-start-logo')).toBeTruthy();
    expect(taskbar.querySelector('.win-search-pill')).toBeTruthy();
    expect(screen.getByTestId('laptop-taskbar-browser').getAttribute('data-active')).toBe('false');

    openBrowser();
    expect(screen.getByTestId('laptop-taskbar-browser').getAttribute('data-active')).toBe('true');
    expect(laptop.querySelector('.laptop-browser-bar .laptop-nav-btns')).toBeTruthy();
  });
});
