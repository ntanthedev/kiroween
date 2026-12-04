import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import {
  acceptCase,
  confirmRestart,
  createStore,
  requestRestart,
  selectCase,
  setLanguage,
  startGame,
  type EngineStore,
} from '../../engine';
import { freshEngineForTest } from '../../engine/__fixtures__/reach';
import {
  acceptCase02,
  CASE02_OBJ_IDS,
  closeCase02Board,
  confirmCase02Restart,
  createCase02Engine,
  createCase02Store,
  inspectInvoices,
  openCase02Board,
  requestCase02Hint,
  requestCase02Restart,
  selectCase02,
  setCase02Language,
  type Case02Store,
} from '../../engine/case02';
import {
  getCase02PenlightOn,
  resetCase02Penlight,
  toggleCase02Penlight,
} from '../../interaction/case02PenlightState';
import { createInteractionChannel } from '../../interaction/channel';
import { getFlashlightOn, resetFlashlight } from '../../interaction/flashlightState';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
import { CASE02_CLUE_NOTICE_MS } from './Case02ClueNotice';
import { Case02Hud } from './Case02Hud';

function setupHud(language: 'EN' | 'VI' = 'EN') {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');
  const case02Store: Case02Store = createCase02Store(engine.state);
  case02Store.dispatch(setCase02Language(language));
  case02Store.dispatch(selectCase02());
  case02Store.dispatch(acceptCase02());

  const bridgeStore: EngineStore = createStore(freshEngineForTest());
  bridgeStore.dispatch(startGame());
  bridgeStore.dispatch(selectCase('case_01_dem_xe_so'));
  bridgeStore.dispatch(acceptCase());
  bridgeStore.dispatch(setLanguage(language));

  const { channel } = createInteractionChannel(bridgeStore);
  return { case02Store, bridgeStore, channel };
}

afterEach(() => {
  cleanup();
  resetCase02Penlight();
  resetFlashlight();
  vi.useRealTimers();
});

describe('Case02Hud, Penlight Pill, data-compact, LabelBar, ClueNotice & HintPanel (R8.7, R10.*)', () => {
  test('compacts top-left HUD when overlay or ACT2 opens, updates penlight pill independently of Case #01 flashlight, and localizes in EN/VI', () => {
    const { case02Store, bridgeStore, channel } = setupHud('EN');
    render(<Case02Hud case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />);

    const topLeft = screen.getByTestId('hud-top-left');
    expect(topLeft.getAttribute('data-compact')).toBe('false');
    expect(screen.getByTestId('hud-clock').textContent).toBe('20:45');
    expect(screen.getByTestId('clue-counter').textContent).toBe('Evidence collected: 0/6');

    const penlight = screen.getByTestId('case02-hud-penlight');
    expect(penlight.getAttribute('data-on')).toBe('true');
    expect(penlight.textContent).toBe('F: Penlight ON');

    // Toggling Case #02 penlight updates pill and never touches Case #01 flashlightState
    act(() => {
      toggleCase02Penlight();
    });
    expect(getCase02PenlightOn()).toBe(false);
    expect(getFlashlightOn()).toBe(true);
    expect(penlight.getAttribute('data-on')).toBe('false');
    expect(penlight.textContent).toBe('F: Penlight OFF');

    // Opening an ACT1 overlay sets data-compact="true"
    act(() => {
      channel.overlay.set('LAPTOP');
    });
    expect(topLeft.getAttribute('data-compact')).toBe('true');

    // Closing overlay restores data-compact="false"; entering ACT2 sets data-compact="true"
    act(() => {
      channel.overlay.set(null);
    });
    expect(topLeft.getAttribute('data-compact')).toBe('false');

    act(() => {
      case02Store.dispatch(openCase02Board());
    });
    expect(topLeft.getAttribute('data-compact')).toBe('true');

    act(() => {
      case02Store.dispatch(closeCase02Board());
      case02Store.dispatch(setCase02Language('VI'));
    });
    expect(penlight.textContent).toBe('F: Đèn bút TẮT');

    // LabelBar displays Fireplace mantel keepsakes for OBJ_03
    for (const objId of [...CASE02_OBJ_IDS, 'OBJ_06'] as const) {
      act(() => {
        channel.target.set(objId);
      });
      const bar = screen.getByTestId('label-bar');
      expect(bar.textContent).toContain(case02Vi[`case02.label.${objId}.name`]);
      expect(bar.textContent).toContain(case02Vi[`case02.label.${objId}.action`]);
    }
  });

  test('ClueNotice fires once per EventId, clears on timeout or onRunReset, and HintPanel hides in ACT2', () => {
    vi.useFakeTimers();
    const { case02Store, bridgeStore, channel } = setupHud('EN');
    render(<Case02Hud case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />);

    act(() => {
      case02Store.dispatch(requestCase02Hint());
    });
    expect(screen.getByTestId('hint-panel')).toBeTruthy();

    act(() => {
      case02Store.dispatch(openCase02Board());
    });
    expect(screen.queryByTestId('hint-panel')).toBeNull();

    act(() => {
      case02Store.dispatch(closeCase02Board());
      case02Store.dispatch(inspectInvoices());
    });
    const notice = screen.getByTestId('clue-notice');
    expect(notice.getAttribute('data-evidence-id')).toBe('E5');

    // Confirming restart resets runId on both stores -> channel onRunReset clears ClueNotice immediately
    act(() => {
      case02Store.dispatch(requestCase02Restart());
      case02Store.dispatch(confirmCase02Restart());
      bridgeStore.dispatch(requestRestart());
      bridgeStore.dispatch(confirmRestart());
    });
    expect(screen.queryByTestId('clue-notice')).toBeNull();

    // Re-enter ACT1 on new run (allowing Case02ClueNotice to mount and subscribe), then verify 3000ms auto-hide
    act(() => {
      bridgeStore.dispatch(acceptCase());
      case02Store.dispatch(acceptCase02());
    });
    act(() => {
      case02Store.dispatch(inspectInvoices());
    });
    expect(screen.getByTestId('clue-notice')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(CASE02_CLUE_NOTICE_MS);
    });
    expect(screen.queryByTestId('clue-notice')).toBeNull();
  });
});
