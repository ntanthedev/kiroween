// Case #02 ACT3_Handoff & isolated 3D Study-Parlor verification
// (case-02-investigation-study/9.2; R1.2-R1.6, R2.1-R2.8, R3.6, DD-1, DD-14).
// Plays on a real Case02Store with Scene mocked (jsdom has no WebGL) so the
// exact `<MargaretStudyRoom />` room mount (zero Case #01 `<Room />` mount),
// 5-layer DOM order, Scene slot contents across ACT1/ACT2 -> ACT3 -> ACT4,
// synchronous ACT3_Handoff cleanup, Pointer Lock release, pressure reset,
// sound port teardown, and ACT3 Shared_Pause_Component behavior are verified.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Fragment, isValidElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { getPhase, getRunIdentity } from '../engine';
import {
  acceptCase02,
  advanceCase02Act3,
  checkNotebookEntry,
  checkOutgoingCall,
  checkSameNameBusiness,
  chooseCase02Pov,
  compareSecurityAndGuide,
  createCase02Store,
  flagE1DomAnomaly,
  getCase02LifecyclePhase,
  getCase02RunId,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  proceedToCase02Debrief,
  selectCase02,
  submitHypothesis,
  tracePublicArticles,
} from '../engine/case02';
import { reachCase02Act2Solved } from '../engine/case02/__fixtures__/reach';
import type { PressureState } from '../interaction/presentationContract';
import { PlayerRig } from '../world/PlayerRig';
import { Targeting } from '../world/Targeting';
import {
  Case02FlashbackScene,
  Case02InteractionMarkers,
  Case02PlayerRig,
  Case02PresentScene,
  Case02Scares,
  Case02Targeting,
  InvestigatorPenlightRig,
  MargaretStudyRoom,
} from '../world/case02';
import { InteractionMarkers } from '../world/room/InteractionMarkers';
import { PresentProps, Room } from '../world/room/Room';
import { SceneScares } from '../world/scares/SceneScares';
import { App } from './App';
import { composeApp, type ComposeResult } from './compose';
import type { AppPointerLockPort } from './pointerLockPort';

type SceneRenderRecord = {
  roomType: unknown;
  slot: ReactNode;
  slotTypes: unknown[];
};

const sceneState = vi.hoisted(() => ({
  mounts: 0,
  unmounts: 0,
  renders: [] as SceneRenderRecord[],
}));

function collectElementTypes(node: ReactNode, out: unknown[] = []): unknown[] {
  if (node === null || node === undefined || typeof node === 'boolean') return out;
  if (Array.isArray(node)) {
    for (const child of node) collectElementTypes(child, out);
    return out;
  }
  if (isValidElement(node)) {
    if (node.type === Fragment) {
      collectElementTypes((node.props as { children?: ReactNode }).children, out);
    } else {
      out.push(node.type);
    }
  }
  return out;
}

vi.mock('../world/Scene', async () => {
  const React = await import('react');
  return {
    Scene: ({ room, slot }: { room: ReactNode; slot: ReactNode }) => {
      const roomType = isValidElement(room) ? room.type : null;
      const slotTypes = collectElementTypes(slot);
      sceneState.renders.push({ roomType, slot, slotTypes });
      React.useEffect(() => {
        sceneState.mounts += 1;
        return () => {
          sceneState.unmounts += 1;
        };
      }, []);
      return React.createElement('div', {
        'data-testid': 'scene-mock',
        'data-has-case02-scares': String(slotTypes.includes(Case02Scares)),
        'data-slot-count': String(slotTypes.length),
      });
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

beforeEach(() => {
  sceneState.mounts = 0;
  sceneState.unmounts = 0;
  sceneState.renders = [];
});

afterEach(() => {
  vi.useRealTimers();
  if (Object.prototype.hasOwnProperty.call(document, 'pointerLockElement')) {
    delete (document as unknown as Record<string, unknown>).pointerLockElement;
  }
});

describe('Case #02 isolated MargaretStudyRoom & synchronous ACT3_Handoff (9.2)', () => {
  test('mounts 5 layers in fixed order with MargaretStudyRoom (never Case #01 Room) and unmounts Case02Board, Case02Hud, ClickToContinue, useCase02RoomKeys and Case02Scares synchronously on ACT2 -> ACT3 while keeping Scene, EffectLayer and TopLayer mounted', () => {
    const { result, port } = composeWithSpyPort();
    const { store: case01Store, case02: c2, ui } = result;
    const worldStopSpy = vi.spyOn(c2.worldSound, 'stopAll');
    const uiStopSpy = vi.spyOn(ui.sound, 'stopAll');

    type ProbeSnapshot = {
      phase: string;
      worldStopCalls: number;
      uiStopCalls: number;
      pointerLockState: string;
      target: string | null;
      overlay: string | null;
      transitionPlaying: boolean;
      boardInDom: boolean;
      reconstructInDom: boolean;
      hudInDom: boolean;
      clickToContinueInDom: boolean;
      latestSceneHasScares: boolean;
    };
    const firstAct3Probe: ProbeSnapshot[] = [];

    function Case02Act3FirstRenderProbe() {
      const latestScene = sceneState.renders[sceneState.renders.length - 1];
      firstAct3Probe.push({
        phase: getCase02LifecyclePhase(c2.store.getState()),
        worldStopCalls: worldStopSpy.mock.calls.length,
        uiStopCalls: uiStopSpy.mock.calls.length,
        pointerLockState: c2.channel.pointerLock.get(),
        target: c2.channel.target.get(),
        overlay: c2.channel.overlay.get(),
        transitionPlaying: c2.channel.transitionPlaying.get(),
        boardInDom: document.querySelector('[data-testid="case02-board"]') !== null,
        reconstructInDom: document.querySelector('[data-testid="case02-reconstruct"]') !== null,
        hudInDom: document.querySelector('[data-testid="hud"]') !== null,
        clickToContinueInDom: document.querySelector('[data-testid="click-to-continue"]') !== null,
        latestSceneHasScares: latestScene?.slotTypes.includes(Case02Scares) ?? false,
      });
      return <div data-testid="case02-act3-probe" />;
    }

    render(<App result={result} case02Slots={{ act3Screen: <Case02Act3FirstRenderProbe /> }} />);

    // Enter Case #02 ACT1 via normal actions
    act(() => {
      c2.store.dispatch(selectCase02());
      c2.store.dispatch(acceptCase02());
    });
    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('ACT1');
    act(() => c2.channel.transitionPlaying.set(false));

    // Verify 5-layer DOM order and isolated MargaretStudyRoom (zero Case #01 <Room /> or rigs)
    const game = screen.getByTestId('game');
    expect([...game.children].map((el) => el.getAttribute('data-testid'))).toEqual([
      'layer-canvas',
      'layer-effects',
      'layer-hud',
      'layer-overlay',
      'layer-top',
    ]);
    const sceneMock = screen.getByTestId('scene-mock');
    const effectLayer = screen.getByTestId('effect-layer');
    const topLayer = screen.getByTestId('top-layer');
    expect(sceneState.mounts).toBe(1);
    const act1Scene = sceneState.renders[sceneState.renders.length - 1]!;
    expect(act1Scene.roomType).toBe(MargaretStudyRoom);
    expect(act1Scene.roomType).not.toBe(Room);
    expect(act1Scene.slotTypes).toEqual([
      Case02PresentScene,
      Case02PlayerRig,
      Case02Targeting,
      Case02InteractionMarkers,
      InvestigatorPenlightRig,
      Case02Scares,
    ]);
    expect(act1Scene.slotTypes).not.toContain(PresentProps);
    expect(act1Scene.slotTypes).not.toContain(PlayerRig);
    expect(act1Scene.slotTypes).not.toContain(Targeting);
    expect(act1Scene.slotTypes).not.toContain(InteractionMarkers);
    expect(act1Scene.slotTypes).not.toContain(SceneScares);

    // Acquire Pointer Lock in ACT1, then collect all 6 evidence items
    act(() => {
      c2.channel.pointerLock.request();
      c2.channel.pointerLock.onLockChange(true);
    });
    expect(c2.channel.pointerLock.get()).toBe('locked');

    act(() => {
      c2.store.dispatch(inspectSavedAlertTab());
      c2.store.dispatch(flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN'));
      c2.store.dispatch(flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP'));
      c2.store.dispatch(compareSecurityAndGuide());
      c2.store.dispatch(checkNotebookEntry());
      c2.store.dispatch(checkOutgoingCall());
      c2.store.dispatch(inspectSessionLog());
      c2.store.dispatch(inspectInvoices());
      c2.store.dispatch(tracePublicArticles());
      c2.store.dispatch(checkSameNameBusiness());
    });

    // Open Case02Board with KeyQ: ACT1 -> ACT2 releases Pointer Lock and mounts Case02Board
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyQ' });
    });
    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('ACT2');
    expect(c2.channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('case02-board'))).toBe(
      true,
    );
    expect(screen.getByTestId('scene-mock')).toBe(sceneMock);

    // Solve H1, H2, H3 -> Reconstruct 19:12 becomes visible
    act(() => {
      c2.store.dispatch(
        submitHypothesis({ hypothesisId: 'H1', verdict: 'REFUTED', evidenceIds: ['E1', 'E2'] }),
      );
      c2.store.dispatch(
        submitHypothesis({
          hypothesisId: 'H2',
          verdict: 'SUPPORTED',
          evidenceIds: ['E3', 'E4'],
          chronology: ['E3', 'E4'],
        }),
      );
      c2.store.dispatch(
        submitHypothesis({
          hypothesisId: 'H3',
          verdict: 'INSUFFICIENT',
          evidenceIds: ['E5', 'E6'],
        }),
      );
    });
    const reconstructBtn = screen.getByTestId('case02-reconstruct');
    worldStopSpy.mockClear();
    uiStopSpy.mockClear();

    // Click Reconstruct -> synchronous ACT2 -> ACT3 handoff
    act(() => {
      fireEvent.click(reconstructBtn, { detail: 1 });
    });

    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('ACT3');
    expect(firstAct3Probe).toHaveLength(1);
    expect(firstAct3Probe[0]).toMatchObject({
      phase: 'ACT3',
      worldStopCalls: 1,
      uiStopCalls: 1,
      pointerLockState: 'unlocked',
      target: null,
      overlay: null,
      transitionPlaying: false,
      latestSceneHasScares: false,
    });

    // Post-commit DOM: study HUD/board/overlay/entry-fade gone; Scene, EffectLayer, TopLayer preserved
    expect(screen.queryByTestId('case02-board')).toBeNull();
    expect(screen.queryByTestId('case02-reconstruct')).toBeNull();
    expect(screen.queryByTestId('hud')).toBeNull();
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
    expect(screen.queryByTestId('crosshair')).toBeNull();
    expect(screen.queryByTestId('entry-fade')).toBeNull();

    expect(screen.getByTestId('scene-mock')).toBe(sceneMock);
    expect(sceneState.mounts).toBe(1);
    expect(sceneState.unmounts).toBe(0);
    expect(screen.getByTestId('effect-layer')).toBe(effectLayer);
    expect(screen.getByTestId('top-layer')).toBe(topLayer);

    const lastScene = sceneState.renders[sceneState.renders.length - 1]!;
    expect(lastScene.roomType).toBe(MargaretStudyRoom);
    expect(lastScene.slotTypes).toEqual([Case02FlashbackScene]);
    expect(screen.getByTestId('layer-canvas').getAttribute('data-last-scare')).toBeNull();

    expect(worldStopSpy).toHaveBeenCalledTimes(1);
    expect(uiStopSpy).toHaveBeenCalledTimes(1);

    // useCase02RoomKeys is unmounted: room shortcuts do nothing in ACT3
    const stateBeforeKeys = c2.store.getState();
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyQ' });
      fireEvent.keyDown(window, { code: 'KeyH' });
      fireEvent.keyDown(window, { code: 'Tab' });
      fireEvent.keyDown(window, { code: 'KeyE' });
    });
    expect(c2.store.getState()).toBe(stateBeforeKeys);
    expect(c2.channel.overlay.get()).toBeNull();

    // Case #01 store remained completely untouched
    expect(getPhase(case01Store.getState())).toBe('START_MENU');
    expect(getRunIdentity(case01Store.getState())).toBe(0);

    c2.presentation.dispose();
  });

  test('ACT2 -> ACT3 calls port.exit() when Pointer Lock is pending or DOM-locked and skips it when already unlocked', () => {
    // 1. Pending channel lock
    const { result: r1, port: p1 } = composeWithSpyPort({
      createCase02Store: () => createCase02Store(reachCase02Act2Solved()),
    });
    const first = render(<App result={r1} />);
    act(() => r1.case02.channel.pointerLock.request());
    expect(r1.case02.channel.pointerLock.get()).toBe('pending');
    p1.exit.mockClear();

    act(() => {
      fireEvent.click(screen.getByTestId('case02-reconstruct'), { detail: 1 });
    });
    expect(getCase02LifecyclePhase(r1.case02.store.getState())).toBe('ACT3');
    expect(r1.case02.channel.pointerLock.get()).toBe('unlocked');
    expect(p1.exit).toHaveBeenCalledTimes(1);
    r1.case02.presentation.dispose();
    first.unmount();

    // 2. DOM pointerLockElement held while channel is unlocked
    Object.defineProperty(document, 'pointerLockElement', {
      configurable: true,
      value: document.createElement('canvas'),
    });
    const { result: r2, port: p2 } = composeWithSpyPort({
      createCase02Store: () => createCase02Store(reachCase02Act2Solved()),
    });
    const second = render(<App result={r2} />);
    act(() => {
      fireEvent.click(screen.getByTestId('case02-reconstruct'), { detail: 1 });
    });
    expect(p2.exit).toHaveBeenCalledTimes(1);
    r2.case02.presentation.dispose();
    second.unmount();

    // 3. Already unlocked -> no spurious port.exit()
    delete (document as unknown as Record<string, unknown>).pointerLockElement;
    const { result: r3, port: p3 } = composeWithSpyPort({
      createCase02Store: () => createCase02Store(reachCase02Act2Solved()),
    });
    const third = render(<App result={r3} />);
    act(() => {
      fireEvent.click(screen.getByTestId('case02-reconstruct'), { detail: 1 });
    });
    expect(p3.exit).not.toHaveBeenCalled();
    r3.case02.presentation.dispose();
    third.unmount();
  });

  test('Case02RoomSession clears room pressure synchronously on ACT2 -> ACT3 before C2_SCARE_06 sets ACT3 attention pulse', () => {
    const { result } = composeWithSpyPort({
      createCase02Store: () => createCase02Store(reachCase02Act2Solved()),
    });
    const { case02: c2 } = result;
    const runId = getCase02RunId(c2.store.getState());

    // Dispose presentation controller to observe Case02RoomSession's raw synchronous PRESSURE_OFF write
    c2.presentation.dispose();
    c2.pressureWriter.set(runId, { on: true, periodMs: 900 });
    const pressureSpy = vi.spyOn(c2.pressureWriter, 'set');

    const observedAtRender: PressureState[] = [];
    function PressureProbe() {
      observedAtRender.push(c2.channel.presentationContract.getPressure(runId));
      return <div data-testid="pressure-probe" />;
    }

    render(<App result={result} case02Slots={{ act3Screen: <PressureProbe /> }} />);
    expect(screen.getByTestId('red-border')).toBeTruthy();
    pressureSpy.mockClear();

    act(() => {
      fireEvent.click(screen.getByTestId('case02-reconstruct'), { detail: 1 });
    });

    expect(pressureSpy).toHaveBeenCalledWith(runId, { on: false });
    expect(observedAtRender).toEqual([{ on: false }]);
    expect(screen.queryByTestId('red-border')).toBeNull();
  });

  test('in ACT3 channel.pause.open() opens PauseMenu and Resume/X/Escape request zero Pointer Lock, and ACT3 -> ACT4 keeps single Scene mounted', () => {
    const { result, port } = composeWithSpyPort({
      createCase02Store: () => createCase02Store(reachCase02Act2Solved()),
    });
    const { case02: c2 } = result;
    render(<App result={result} />);

    const sceneMock = screen.getByTestId('scene-mock');
    const effectLayer = screen.getByTestId('effect-layer');
    const topLayer = screen.getByTestId('top-layer');

    act(() => {
      fireEvent.click(screen.getByTestId('case02-reconstruct'), { detail: 1 });
    });
    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('ACT3');
    port.request.mockClear();

    // Open pause -> Resume
    act(() => c2.channel.pause.open());
    expect(c2.channel.presentationContract.getPauseOpen()).toBe(true);
    expect(screen.getByTestId('pause-menu')).toBeTruthy();
    act(() => fireEvent.click(screen.getByTestId('pause-resume')));
    expect(c2.channel.presentationContract.getPauseOpen()).toBe(false);
    expect(port.request).not.toHaveBeenCalled();

    // Open pause -> X close
    act(() => c2.channel.pause.open());
    act(() => fireEvent.click(screen.getByTestId('pause-close')));
    expect(c2.channel.presentationContract.getPauseOpen()).toBe(false);
    expect(port.request).not.toHaveBeenCalled();

    // Open pause -> Escape close
    act(() => c2.channel.pause.open());
    act(() => fireEvent.keyDown(window, { code: 'Escape', key: 'Escape' }));
    expect(c2.channel.presentationContract.getPauseOpen()).toBe(false);
    expect(port.request).not.toHaveBeenCalled();

    // Advance ACT3 -> ACT4 without remounting Scene, EffectLayer, or TopLayer
    act(() => {
      c2.store.dispatch(advanceCase02Act3());
      c2.store.dispatch(advanceCase02Act3());
      c2.store.dispatch(chooseCase02Pov('CALL_EMILY'));
      c2.store.dispatch(proceedToCase02Debrief());
    });
    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('ACT4');
    expect(screen.getByTestId('case02-debrief')).toBeTruthy();
    expect(screen.getByTestId('scene-mock')).toBe(sceneMock);
    expect(sceneState.mounts).toBe(1);
    expect(sceneState.unmounts).toBe(0);
    expect(screen.getByTestId('effect-layer')).toBe(effectLayer);
    expect(screen.getByTestId('top-layer')).toBe(topLayer);
    expect(port.request).not.toHaveBeenCalled();

    c2.presentation.dispose();
  });
});
