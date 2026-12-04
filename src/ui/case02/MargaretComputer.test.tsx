import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import {
  acceptCase,
  createStore,
  selectCase,
  setLanguage,
  startGame,
  type EngineStore,
} from '../../engine';
import { freshEngineForTest } from '../../engine/__fixtures__/reach';
import {
  acceptCase02,
  createCase02Engine,
  createCase02Store,
  selectCase02,
  setCase02Language,
  type Case02Action,
  type Case02Store,
} from '../../engine/case02';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
import { CASE02_PHANTOM_CURSOR_FULL_MS, MargaretComputer } from './overlays/MargaretComputer';

function setupComputer(language: 'EN' | 'VI' = 'EN') {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');
  const rawStore = createCase02Store(engine.state);
  rawStore.dispatch(setCase02Language(language));
  rawStore.dispatch(selectCase02());
  rawStore.dispatch(acceptCase02());

  const actions: Case02Action[] = [];
  const case02Store: Case02Store = {
    ...rawStore,
    dispatch: (action) => {
      actions.push(action);
      rawStore.dispatch(action);
    },
  };

  const bridgeStore: EngineStore = createStore(freshEngineForTest());
  bridgeStore.dispatch(startGame());
  bridgeStore.dispatch(selectCase('case_01_dem_xe_so'));
  bridgeStore.dispatch(acceptCase());
  bridgeStore.dispatch(setLanguage(language));

  const port: PointerLockPort = {
    request: vi.fn<() => void>(),
    exit: vi.fn<() => void>(),
  };
  const { channel } = createInteractionChannel(bridgeStore, port);
  return { case02Store, bridgeStore, channel, port, actions };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('MargaretComputer Windows 11 Shell & Phantom Cursor (OBJ_04, R9.2, R12.1-R12.7)', () => {
  test('focuses X on open, switches across 5 desktop apps & taskbar (20:45), restores focus on minimize, keeps context apps non-gating, and plays C2_SCARE_01 phantom cursor', async () => {
    vi.useFakeTimers();
    const { case02Store, bridgeStore, channel, port, actions } = setupComputer('EN');
    channel.overlay.set('LAPTOP');

    render(
      <MargaretComputer case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />,
    );
    expect(screen.getByTestId('case02-computer')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByTestId('case02-computer-close'));
    expect(screen.getByTestId('case02-taskbar-clock').textContent).toBe('20:45');

    // Context apps (`planner` and `mail`) dispatch zero actions
    fireEvent.click(screen.getByTestId('case02-app-planner'));
    expect(screen.getByTestId('case02-context-planner')).toBeTruthy();
    fireEvent.click(screen.getByTestId('case02-taskbar-mail'));
    expect(screen.getByTestId('case02-context-mail')).toBeTruthy();
    expect(actions).toHaveLength(0);

    // Minimizing returns to desktop view and restores focus to the minimized app's desktop icon
    fireEvent.click(screen.getByTestId('case02-window-minimize'));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByTestId('case02-computer-desktop-view')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByTestId('case02-app-mail'));

    // Return to browser, open DevTools, flag first DOM anomaly -> triggers C2_SCARE_01 Phantom Cursor
    fireEvent.click(screen.getByTestId('case02-app-browser'));
    fireEvent.click(screen.getByTestId('case02-devtools-toggle'));
    fireEvent.click(screen.getByTestId('case02-dom-flag-origin'));

    const phantom = screen.getByTestId('case02-phantom-cursor');
    expect(phantom.getAttribute('data-active')).toBe('true');
    expect((phantom as HTMLElement).style.pointerEvents).toBe('none');

    act(() => {
      vi.advanceTimersByTime(CASE02_PHANTOM_CURSOR_FULL_MS);
    });
    expect(phantom.getAttribute('data-active')).toBe('false');

    // Closing via X requests pointer lock
    fireEvent.click(screen.getByTestId('case02-computer-close'));
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).toHaveBeenCalledTimes(1);
  });
});
