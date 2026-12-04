// Integration tests for case-02-rewind-and-notebook/9.1 wiring in src/app
// (R1.1–R1.5, R2.3, R2.5, R4.1, R11.2, R17.1–R17.5, R20.2, R21.1).
// `<Canvas>` (`Scene`) is mocked in jsdom (no WebGL) so the exact React elements
// and props handed to `Scene` (`room={<MargaretStudyRoom />}` + `Case02FlashbackScene`)
// are verified alongside fake-timer `C2_SCARE_06` rewind, PauseMenu freeze,
// mid-rewind restart cancellation, EffectLayer pressure/heartbeat bridging,
// `<html lang>` sync, zero `fetch`, and 100% Case #01 `store` non-interference.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { case02 } from '../cases';
import { getPhase, getPreferences, getRunIdentity } from '../engine';
import {
  acceptCase02,
  createCase02Store,
  getCase02DebriefView,
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RunId,
  pressCase02Reconstruct,
} from '../engine/case02';
import { reachCase02Act2Solved } from '../engine/case02/__fixtures__/reach';
import { CASE02_ACT3_PRESSURE_PERIOD_MS } from '../presentation/case02';
import {
  Case02FlashbackScene,
  Case02PresentScene,
  MargaretStudyRoom,
  type Case02FlashbackSceneProps,
} from '../world/case02';
import { App } from './App';
import { composeApp, syncDocumentLanguage, type ComposeResult } from './compose';
import type { AppPointerLockPort } from './pointerLockPort';

type SceneRenderRecord = {
  roomType: unknown;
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
    Scene: ({ room, slot }: { room: ReactNode; slot: ReactNode }) => {
      const roomType = isValidElement(room) ? room.type : null;
      sceneState.renders.push({ roomType, slot, elements: collectElements(slot) });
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

function latestScene(): SceneRenderRecord {
  const last = sceneState.renders[sceneState.renders.length - 1];
  if (last === undefined) throw new Error('no Scene render recorded');
  return last;
}

beforeEach(() => {
  sceneState.mounts = 0;
  sceneState.unmounts = 0;
  sceneState.renders = [];
  document.documentElement.lang = 'en';
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('case-02-rewind-and-notebook/9.1 wiring in src/app', () => {
  test('composeApp exposes case02 presentation/contract/sound/worldSound; pressCase02Reconstruct renders Case02RewindScreen (20:45 -> 19:12), drives EffectLayer + HeartbeatPlayer (620 ms), mounts Case02FlashbackScene, and advances to BEAT_1 with zero pointerLock.request', () => {
    vi.useFakeTimers();
    const { result, port } = composeWithSpyPort({
      createCase02Store: () => createCase02Store(reachCase02Act2Solved()),
    });
    const { store: case01Store, case02: c2, audio } = result;
    const case01InitialRun = case01Store.getState().run;
    const heartbeatStartSpy = vi.spyOn(audio.heartbeat, 'start');

    expect(c2.presentation).toBeDefined();
    expect(c2.contract).toBeDefined();
    expect(typeof c2.sound.play).toBe('function');
    expect(typeof c2.worldSound.play).toBe('function');
    c2.presentation.pause.open();
    expect(c2.channel.presentationContract.getPauseOpen()).toBe(true);
    c2.presentation.pause.close();
    expect(c2.channel.presentationContract.getPauseOpen()).toBe(false);

    render(<App result={result} />);
    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('ACT2');
    expect(screen.getByTestId('case02-board')).toBeTruthy();

    port.request.mockClear();
    heartbeatStartSpy.mockClear();

    act(() => {
      c2.store.dispatch(pressCase02Reconstruct());
    });

    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('ACT3');
    expect(screen.getByTestId('case02-act3').getAttribute('data-screen')).toBe('rewind');
    expect(screen.getByTestId('case02-rewind-screen').getAttribute('data-step-id')).toBe('cut');
    expect(screen.getByTestId('case02-spin-clock').textContent).toBe('20:45');
    expect(screen.queryByTestId('case02-board')).toBeNull();
    expect(screen.queryByTestId('hud')).toBeNull();

    // Shared EffectLayer + HeartbeatPlayer receive Case #02 ACT3 attention pulse (620 ms)
    const runId = getCase02RunId(c2.store.getState());
    expect(c2.channel.presentationContract.getPressure(runId)).toEqual({
      on: true,
      periodMs: CASE02_ACT3_PRESSURE_PERIOD_MS,
    });
    expect(screen.getByTestId('red-border')).toBeTruthy();
    expect(heartbeatStartSpy).toHaveBeenCalledWith(CASE02_ACT3_PRESSURE_PERIOD_MS);

    // Single Scene mounted with MargaretStudyRoom + Case02FlashbackScene wired to contract & presentationClock
    expect(sceneState.mounts).toBe(1);
    expect(sceneState.unmounts).toBe(0);
    const scene = latestScene();
    expect(scene.roomType).toBe(MargaretStudyRoom);
    expect(scene.elements).toHaveLength(1);
    expect(scene.elements[0]!.type).toBe(Case02FlashbackScene);
    const fbProps = scene.elements[0]!.props as Case02FlashbackSceneProps;
    expect(fbProps.contract).toBe(c2.contract);
    expect(fbProps.presentationClock).toBe(c2.presentation.presentationClock);

    // Advance 4200 ms rewind -> BEAT_1 (19:12)
    act(() => {
      vi.advanceTimersByTime(4200);
    });
    expect(screen.getByTestId('case02-act3').getAttribute('data-screen')).toBe('beat1');
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('BEAT_1');
    expect(screen.getByTestId('case02-spin-clock').textContent).toBe('19:12');
    expect(port.request).not.toHaveBeenCalled();
    expect(case01Store.getState().run).toBe(case01InitialRun);

    c2.presentation.dispose();
  });

  test('PauseMenu freezes SpinClock during rewind and confirming Play this case again mid-rewind cancels timers, resets contract step, preserves Preferences, and re-enters ACT1 at 20:45', () => {
    vi.useFakeTimers();
    const { result, port } = composeWithSpyPort({
      createCase02Store: () => createCase02Store(reachCase02Act2Solved()),
    });
    const { store: case01Store, case02: c2 } = result;
    render(<App result={result} />);

    act(() => {
      c2.store.dispatch(pressCase02Reconstruct());
      vi.advanceTimersByTime(1800);
    });
    expect(screen.getByTestId('case02-spin-clock').textContent).toBe('19:59');

    // Open PauseMenu via ACT3 HUD pause button -> freezes SpinClock across 5000 ms
    act(() => {
      fireEvent.click(screen.getByTestId('case02-act3-pause'));
    });
    expect(c2.channel.presentationContract.getPauseOpen()).toBe(true);
    expect(screen.getByTestId('pause-menu')).toBeTruthy();
    expect(screen.getByTestId('case02-rewind-screen').getAttribute('data-status')).toBe('held');

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByTestId('case02-spin-clock').textContent).toBe('19:59');

    // Toggle VI + Reduce effects in PauseMenu, then Play this case again -> Confirm
    act(() => {
      fireEvent.click(screen.getByTestId('settings-language-VI'));
      fireEvent.click(screen.getByTestId('settings-reduce-effects'));
      fireEvent.click(screen.getByTestId('pause-restart'));
    });
    expect(screen.getByTestId('restart-confirmation')).toBeTruthy();
    expect(c2.channel.presentationContract.getPauseOpen()).toBe(true);

    const oldRunId = getCase02RunId(c2.store.getState());
    act(() => {
      fireEvent.click(screen.getByTestId('restart-confirm'));
    });

    const newRunId = getCase02RunId(c2.store.getState());
    expect(newRunId).toBe(oldRunId + 1);
    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('CASE_BRIEFING');
    expect(screen.getByTestId('case02-briefing')).toBeTruthy();
    expect(getCase02Preferences(c2.store.getState())).toMatchObject({
      language: 'VI',
      reduceEffects: true,
    });
    expect(getPreferences(case01Store.getState())).toMatchObject({
      language: 'VI',
      reduceEffects: true,
    });
    expect(c2.contract.getStep(newRunId)).toBeNull();
    expect(c2.channel.presentationContract.getPauseOpen()).toBe(false);

    // Advancing timers 10000 ms produces zero stale ACT3 screens or step writes
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(c2.contract.getStep(newRunId)).toBeNull();
    expect(screen.queryByTestId('case02-act3')).toBeNull();

    // Accept briefing -> fresh ACT1 at 20:45 with Case02PresentScene slot
    act(() => {
      c2.store.dispatch(acceptCase02());
    });
    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('ACT1');
    expect(screen.getByTestId('hud-clock').textContent).toContain('20:45');
    expect(latestScene().elements.map((el) => el.type)).toContain(Case02PresentScene);
    expect(port.request).not.toHaveBeenCalled();

    c2.presentation.dispose();
  });

  test('full ACT3 -> ACT4 (*The Notebook*) play-through eases pressure on CALL_EMILY, animates fountain-pen inscription, syncs <html lang>, makes zero fetch or pointerLock.request calls, and keeps Case #01 store untouched', () => {
    vi.useFakeTimers();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      throw new Error('Unexpected fetch call during offline Case #02 play');
    });

    const { result, port } = composeWithSpyPort({
      createCase02Store: () => createCase02Store(reachCase02Act2Solved()),
    });
    const { store: case01Store, case02: c2, audio } = result;
    const case01InitialRun = case01Store.getState().run;
    const heartbeatStopSpy = vi.spyOn(audio.heartbeat, 'stop');
    const stopLangSync = syncDocumentLanguage(case01Store, document.documentElement);

    try {
      expect(document.documentElement.lang).toBe('en');
      render(<App result={result} />);
      act(() => {
        c2.store.dispatch(pressCase02Reconstruct());
      });
      port.request.mockClear();

      // Rewind (4200 ms) + BEAT_1 ready (1200 ms) -> Continue to BEAT_2
      act(() => {
        vi.advanceTimersByTime(4200 + 1200);
      });
      fireEvent.click(screen.getByTestId('case02-act3-continue'));

      // BEAT_2 ready (1250 ms) -> Continue to DECISION
      act(() => {
        vi.advanceTimersByTime(1250);
      });
      fireEvent.click(screen.getByTestId('case02-act3-continue'));

      // DECISION choices_ready (450 ms) -> choose CALL_EMILY -> eases pressure & stops heartbeat!
      act(() => {
        vi.advanceTimersByTime(450);
      });
      heartbeatStopSpy.mockClear();
      fireEvent.click(screen.getByTestId('case02-pov-CALL_EMILY'), { detail: 1 });
      expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('OUTCOME');
      expect(screen.getByTestId('case02-act3').getAttribute('data-attention')).toBe('eased');
      expect(
        c2.channel.presentationContract.getPressure(getCase02RunId(c2.store.getState())),
      ).toEqual({ on: false });
      expect(screen.queryByTestId('red-border')).toBeNull();
      expect(heartbeatStopSpy).toHaveBeenCalledTimes(1);

      // OUTCOME ready (1500 ms) -> Proceed to ACT4 (*The Notebook*)
      act(() => {
        vi.advanceTimersByTime(1500);
      });
      fireEvent.click(screen.getByTestId('case02-act3-proceed'));

      expect(getCase02LifecyclePhase(c2.store.getState())).toBe('ACT4');
      expect(screen.getByTestId('case02-debrief')).toBeTruthy();
      expect(screen.getByTestId('case02-debrief-notebook-note').getAttribute('data-ink-state')).toBe(
        'stroking',
      );

      // Advance 1100 ms -> fountain-pen inscription settles
      act(() => {
        vi.advanceTimersByTime(1100);
      });
      expect(screen.getByTestId('case02-debrief-notebook-note').getAttribute('data-ink-state')).toBe(
        'settled',
      );
      expect(screen.getByTestId('case02-epistemic-review')).toBeTruthy();
      expect(getCase02DebriefView(c2.store.getState())?.primaryChoice).toBe('CALL_EMILY');

      // Single Scene stayed mounted across ACT2 -> ACT3 -> ACT4
      expect(sceneState.mounts).toBe(1);
      expect(sceneState.unmounts).toBe(0);
      expect(latestScene().roomType).toBe(MargaretStudyRoom);
      expect(latestScene().elements[0]!.type).toBe(Case02FlashbackScene);

      // Live VI <-> EN toggle on Case #02 Debrief syncs document.documentElement.lang via Case #01 bridge
      fireEvent.click(screen.getByTestId('case02-debrief-lang-VI'));
      expect(document.documentElement.lang).toBe('vi');
      expect(screen.getByTestId('case02-debrief-notebook-note').textContent).toContain(
        'Danh tính chưa xác minh',
      );

      fireEvent.click(screen.getByTestId('case02-debrief-lang-EN'));
      expect(document.documentElement.lang).toBe('en');
      expect(screen.getByTestId('case02-debrief-notebook-note').textContent).toContain(
        'Identity unverified',
      );

      // Only the verified FTC link points externally; zero fetch calls, zero Pointer Lock, Case #01 untouched
      const externalHrefs = [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].map((a) =>
        a.getAttribute('href'),
      );
      expect(externalHrefs).toEqual([case02.ftcResourceUrl]);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(port.request).not.toHaveBeenCalled();
      expect(case01Store.getState().run).toBe(case01InitialRun);
      expect(getPhase(case01Store.getState())).toBe('START_MENU');
      expect(getRunIdentity(case01Store.getState())).toBe(0);
    } finally {
      stopLangSync();
      c2.presentation.dispose();
    }
  });
});
