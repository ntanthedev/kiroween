// Integration tests for rewind-and-debrief/6.1 wiring in src/app
// (R1.1, R1.3, R1.4, R2.5, R4.7, R5.6, R16.4, R16.5, R17.5, R20.5, R21.1, R21.2, R21.3).
// `<Canvas>` (`Scene`) is mocked in jsdom (no WebGL) so the exact React element
// and props handed to `Scene`'s `slot` are asserted directly.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { case01 } from '../cases';
import {
  acceptCase,
  createStore,
  getPhase,
  getPreferences,
  getRunIdentity,
  pressReconstruct,
  setLanguage,
} from '../engine';
import { reachAllSolved } from '../engine/__fixtures__/reach';
import { PlayerRig } from '../world/PlayerRig';
import { Targeting } from '../world/Targeting';
import { FlashbackDirector, type FlashbackDirectorProps } from '../world/flashback/FlashbackDirector';
import { InteractionMarkers } from '../world/room/InteractionMarkers';
import { PresentProps } from '../world/room/Room';
import { SceneScares } from '../world/scares/SceneScares';
import { App } from './App';
import { composeApp, syncDocumentLanguage, type ComposeResult } from './compose';
import type { AppPointerLockPort } from './pointerLockPort';

type SceneRenderRecord = {
  slot: ReactNode;
  elements: ReactElement[];
};

const sceneState = vi.hoisted(() => ({
  mounts: 0,
  unmounts: 0,
  renders: [] as SceneRenderRecord[],
}));

function collectElements(node: ReactNode, out: ReactElement[] = []): ReactElement[] {
  if (node === null || node === undefined || typeof node === 'boolean') return out;
  if (Array.isArray(node)) {
    for (const child of node) collectElements(child, out);
    return out;
  }
  if (isValidElement(node)) {
    if (node.type === Fragment) {
      collectElements((node.props as { children?: ReactNode }).children, out);
    } else {
      out.push(node);
    }
  }
  return out;
}

vi.mock('../world/Scene', async () => {
  const React = await import('react');
  return {
    Scene: ({ slot }: { slot: ReactNode }) => {
      sceneState.renders.push({ slot, elements: collectElements(slot) });
      React.useEffect(() => {
        sceneState.mounts += 1;
        return () => {
          sceneState.unmounts += 1;
        };
      }, []);
      return React.createElement('div', { 'data-testid': 'scene-mock' });
    },
  };
});

function createSpyPort(): AppPointerLockPort & {
  request: ReturnType<typeof vi.fn<() => void>>;
  exit: ReturnType<typeof vi.fn<() => void>>;
  setTarget: ReturnType<typeof vi.fn<(el: HTMLElement | null) => void>>;
} {
  let target: HTMLElement | null = null;
  return {
    setTarget: vi.fn((el: HTMLElement | null) => {
      target = el;
    }),
    request: vi.fn(),
    exit: vi.fn(),
    isLockTarget: (el) => el !== null && el !== undefined && el === target,
  };
}

function composeWithSpyPort(extra: Parameters<typeof composeApp>[0] = {}): {
  result: Extract<ComposeResult, { ok: true }>;
  port: ReturnType<typeof createSpyPort>;
} {
  const port = createSpyPort();
  const result = composeApp({ ...extra, port });
  if (!result.ok) throw new Error('composeApp failed');
  return { result, port };
}

function latestSceneElements(): ReactElement[] {
  const last = sceneState.renders[sceneState.renders.length - 1];
  return last?.elements ?? [];
}

beforeEach(() => {
  sceneState.mounts = 0;
  sceneState.unmounts = 0;
  sceneState.renders = [];
  document.documentElement.lang = 'vi';
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('rewind-and-debrief/6.1 wiring in src/app', () => {
  test('composeApp exposes presentation; pressReconstruct renders RewindScreen first with zero IR HUD/board, FlashbackDirector in Scene slot, and zero pointerLock.request', () => {
    vi.useFakeTimers();
    const { result, port } = composeWithSpyPort({
      createStore: () => createStore(reachAllSolved()),
    });
    const { store, presentation } = result;
    expect(presentation).toBeDefined();
    expect(presentation.pause).toBe(result.channel.pause);

    // Track every DOM mutation on layer-overlay to observe the first committed ACT3 screen.
    const committedScreens: string[] = [];
    const observer = new MutationObserver(() => {
      const node = document.querySelector('[data-testid="act3-screen"]');
      if (node !== null) committedScreens.push(node.getAttribute('data-screen') ?? 'missing');
    });

    render(<App result={result} />);
    observer.observe(screen.getByTestId('layer-overlay'), { childList: true, subtree: true, attributes: true });
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(screen.getByTestId('deduction-board')).toBeTruthy();
    expect(screen.getByTestId('hud')).toBeTruthy();

    port.request.mockClear();
    act(() => {
      store.dispatch(pressReconstruct());
    });
    observer.disconnect();

    expect(getPhase(store.getState())).toBe('ACT3');
    // First committed ACT3 render is RewindScreen (R1.1).
    if (committedScreens.length > 0) expect(committedScreens[0]).toBe('rewind');
    const act3Screen = screen.getByTestId('act3-screen');
    expect(act3Screen.getAttribute('data-screen')).toBe('rewind');
    expect(act3Screen.getAttribute('data-step-kind')).toBe('rewind');
    expect(act3Screen.getAttribute('data-step-status')).toBe('running');
    expect(screen.getByTestId('rewind-screen')).toBeTruthy();
    expect(screen.queryByTestId('beat-panel')).toBeNull();
    expect(screen.getByTestId('act3-hud')).toBeTruthy();

    // Mounted inside a pointer-events-enabled layer (RD/4.5 handoff note) with TopLayer still present.
    expect(screen.getByTestId('layer-overlay').style.pointerEvents).toBe('auto');
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('act3-root'))).toBe(true);
    expect(screen.getByTestId('top-layer')).toBeTruthy();

    // Zero IR HUD / board / crosshair / Label_Bar / ClickToContinue elements remain (R1.1, R1.4).
    expect(screen.queryByTestId('hud')).toBeNull();
    expect(screen.queryByTestId('hud-bottom-bar')).toBeNull();
    expect(screen.queryByTestId('deduction-board')).toBeNull();
    expect(screen.queryByTestId('reconstruct-button')).toBeNull();
    expect(screen.queryByTestId('crosshair')).toBeNull();
    expect(screen.queryByTestId('label-bar')).toBeNull();
    expect(screen.queryByTestId('clue-notice')).toBeNull();
    expect(screen.queryByTestId('hint-panel')).toBeNull();
    expect(screen.queryByTestId('click-to-continue')).toBeNull();

    // Scene stays mounted once and its slot holds FlashbackDirector with presentation.presentationClock (R4.7).
    expect(sceneState.mounts).toBe(1);
    expect(sceneState.unmounts).toBe(0);
    const elements = latestSceneElements();
    expect(elements).toHaveLength(1);
    expect(elements[0].type).toBe(FlashbackDirector);
    expect((elements[0].props as FlashbackDirectorProps).presentationClock).toBe(presentation.presentationClock);

    // Advance past rewind -> Beat 1 panel appears; no pointerLock.request in ACT3 (R1.3).
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByTestId('act3-screen').getAttribute('data-screen')).toBe('beat');
    expect(screen.getByTestId('act3-screen').getAttribute('data-beat')).toBe('1');
    expect(screen.queryByTestId('rewind-screen')).toBeNull();
    expect(port.request).not.toHaveBeenCalled();

    presentation.dispose();
  });

  test('ACT3 Esc and Pause button open Pause_Menu, Play this case again opens Restart_Confirmation with pauseOpen true, confirmRestart returns to CASE_BRIEFING keeping Preferences and null step, and new Run ACT1 shows 23:40 with Present slot', () => {
    vi.useFakeTimers();
    const { result, port } = composeWithSpyPort({
      createStore: () => createStore(reachAllSolved()),
    });
    const { store, channel, presentation } = result;
    render(<App result={result} />);

    act(() => {
      store.dispatch(pressReconstruct());
    });
    expect(getPhase(store.getState())).toBe('ACT3');
    port.request.mockClear();

    // Esc opens Shared_Pause_Component in ACT3, and Esc closes it without requesting Pointer Lock (R1.3, R5.2).
    act(() => {
      fireEvent.keyDown(window, { code: 'Escape' });
    });
    expect(channel.presentationContract.getPauseOpen()).toBe(true);
    expect(screen.getByTestId('pause-menu')).toBeTruthy();

    act(() => {
      fireEvent.keyDown(window, { code: 'Escape' });
    });
    expect(channel.presentationContract.getPauseOpen()).toBe(false);
    expect(screen.queryByTestId('pause-menu')).toBeNull();
    expect(port.request).not.toHaveBeenCalled();

    // Pause button opens Pause_Menu; change Preferences (EN + Reduce effects on) to verify they survive Restart.
    act(() => {
      fireEvent.click(screen.getByTestId('hud-pause'));
    });
    expect(channel.presentationContract.getPauseOpen()).toBe(true);
    expect(screen.getByTestId('pause-menu')).toBeTruthy();

    act(() => {
      fireEvent.click(screen.getByTestId('settings-language-EN'));
      fireEvent.click(screen.getByTestId('settings-reduce-effects'));
    });
    expect(getPreferences(store.getState())).toMatchObject({ language: 'EN', reduceEffects: true });

    // "Play this case again" dispatches requestRestart() -> Restart_Confirmation shows with pauseOpen still true (R5.6, R16.4).
    act(() => {
      fireEvent.click(screen.getByTestId('pause-restart'));
    });
    expect(screen.getByTestId('restart-confirmation')).toBeTruthy();
    expect(channel.presentationContract.getPauseOpen()).toBe(true);

    const oldRunId = getRunIdentity(store.getState());
    // Confirm Restart -> CASE_BRIEFING with Preferences unchanged and presentationStep null (R16.5, R2.5).
    act(() => {
      fireEvent.click(screen.getByTestId('restart-confirm'));
    });
    const newRunId = getRunIdentity(store.getState());
    expect(newRunId).not.toBe(oldRunId);
    expect(getPhase(store.getState())).toBe('CASE_BRIEFING');
    expect(screen.getByTestId('case-briefing')).toBeTruthy();
    expect(getPreferences(store.getState())).toMatchObject({ language: 'EN', reduceEffects: true });
    expect(channel.presentationContract.getStep(newRunId)).toBeNull();
    expect(channel.presentationContract.getPauseOpen()).toBe(false);

    // Held rewind timers from the previous Run do not fire after Restart.
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(channel.presentationContract.getStep(newRunId)).toBeNull();
    expect(screen.queryByTestId('act3-screen')).toBeNull();

    // Entering the new Run's ACT1 shows 23:40 and the Present-state Scene slot, with no FlashbackDirector (R17.5).
    act(() => {
      store.dispatch(acceptCase());
    });
    expect(getPhase(store.getState())).toBe('ACT1');
    expect(screen.getByTestId('hud')).toBeTruthy();
    expect(screen.getByTestId('hud-clock').textContent).toBe('23:40');
    expect(screen.queryByTestId('act3-screen')).toBeNull();
    expect(screen.queryByTestId('debrief-screen')).toBeNull();

    const act1Types = latestSceneElements().map((el) => el.type);
    expect(act1Types).toContain(PresentProps);
    expect(act1Types).toContain(PlayerRig);
    expect(act1Types).toContain(Targeting);
    expect(act1Types).toContain(InteractionMarkers);
    expect(act1Types).toContain(SceneScares);
    expect(act1Types).not.toContain(FlashbackDirector);

    presentation.dispose();
  });

  test('playing ACT3 through to ACT4 renders DebriefScreen above Canvas with FlashbackDirector, syncs documentElement.lang on setLanguage, makes zero pointerLock.request calls, and makes zero fetch calls', () => {
    vi.useFakeTimers();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      throw new Error('Unexpected fetch call during offline play');
    });

    const { result, port } = composeWithSpyPort({
      createStore: () => createStore(reachAllSolved()),
    });
    const { store, presentation } = result;
    const stopLangSync = syncDocumentLanguage(store, document.documentElement);
    try {
      store.dispatch(setLanguage('EN'));
      expect(document.documentElement.lang).toBe('en');

      render(<App result={result} />);
      act(() => {
        store.dispatch(pressReconstruct());
      });
      port.request.mockClear();

      // Rewind -> Beat 1
      act(() => {
        vi.advanceTimersByTime(4000);
      });
      act(() => {
        fireEvent.click(screen.getByTestId('beat1-confirm'));
      });
      act(() => {
        vi.advanceTimersByTime(900);
      });
      act(() => {
        fireEvent.click(screen.getByTestId('continue'));
      });

      // Beat 2
      act(() => {
        vi.advanceTimersByTime(4400);
      });
      act(() => {
        fireEvent.click(screen.getByTestId('continue'));
      });

      // Beat 3
      act(() => {
        vi.advanceTimersByTime(5200);
      });
      act(() => {
        fireEvent.click(screen.getByTestId('continue'));
      });

      // Beat 4 -> wait for sequence to settle -> Answer
      act(() => {
        vi.advanceTimersByTime(6000);
      });
      const answerButton = document.querySelector<HTMLButtonElement>(
        '[data-testid="phone-action"][data-phone-action="ANSWER"]',
      );
      expect(answerButton).not.toBeNull();
      expect(answerButton?.disabled).toBe(false);
      act(() => {
        fireEvent.click(answerButton!);
      });

      // Consequence -> Continue -> ACT4 DebriefScreen
      act(() => {
        vi.advanceTimersByTime(1500);
      });
      act(() => {
        fireEvent.click(screen.getByTestId('continue'));
      });

      expect(getPhase(store.getState())).toBe('ACT4');
      expect(screen.getByTestId('debrief-screen')).toBeTruthy();
      expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('debrief-screen'))).toBe(true);
      expect(screen.getByTestId('layer-overlay').style.pointerEvents).toBe('auto');
      expect(screen.queryByTestId('act3-screen')).toBeNull();
      expect(screen.queryByTestId('hud')).toBeNull();
      expect(screen.queryByTestId('deduction-board')).toBeNull();
      expect(screen.getByTestId('top-layer')).toBeTruthy();

      // Single Scene stayed mounted across ACT2 -> ACT3 -> ACT4 and still holds FlashbackDirector (R4.7).
      expect(sceneState.mounts).toBe(1);
      expect(sceneState.unmounts).toBe(0);
      const act4Elements = latestSceneElements();
      expect(act4Elements).toHaveLength(1);
      expect(act4Elements[0].type).toBe(FlashbackDirector);
      expect((act4Elements[0].props as FlashbackDirectorProps).presentationClock).toBe(presentation.presentationClock);

      // setLanguage in ACT4 updates document.documentElement.lang and text (R20.5).
      act(() => {
        fireEvent.click(screen.getByTestId('debrief-language-VI'));
      });
      expect(document.documentElement.lang).toBe('vi');
      expect(screen.getByTestId('debrief-stamp').textContent).toBe('ĐÃ GIẢI MÃ');

      act(() => {
        fireEvent.click(screen.getByTestId('debrief-language-EN'));
      });
      expect(document.documentElement.lang).toBe('en');
      expect(screen.getByTestId('debrief-stamp').textContent).toBe('DECODED');

      // Only the verified official news links point to external origins (R21.1, R21.3).
      const externalHrefs = [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].map((a) => a.getAttribute('href'));
      expect(externalHrefs).toEqual([...case01.newsLinks]);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(port.request).not.toHaveBeenCalled();

      // Debrief "Play Case #01 again" reaches CASE_BRIEFING keeping Preferences and resetting presentationStep (R16.5).
      act(() => {
        fireEvent.click(screen.getByTestId('restart-play-again'));
      });
      expect(getPhase(store.getState())).toBe('CASE_BRIEFING');
      expect(screen.getByTestId('case-briefing')).toBeTruthy();
      expect(getPreferences(store.getState()).language).toBe('EN');
      expect(result.channel.presentationContract.getStep(getRunIdentity(store.getState()))).toBeNull();
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      stopLangSync();
      presentation.dispose();
    }
  });
});
