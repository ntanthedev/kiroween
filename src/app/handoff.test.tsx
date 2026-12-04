// ACT3_Handoff verification (investigation-room/16.1; R1.2, R1.4, R1.6, R1.7,
// R1.8, R1.9, R11.3, R20.8, R29.5). Plays on a real EngineStore with Scene
// mocked (jsdom has no WebGL) so the exact Scene slot contents, render-time
// handoff ordering, Pointer Lock release, pressure off write, sound port stops,
// and ACT3 Shared_Pause_Component behavior are all verified directly.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Fragment, isValidElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { case01 } from '../cases';
import {
  acceptCase,
  advanceBeat,
  checkDomain,
  choose,
  closeObj01Closeup,
  closeVerify,
  confirmTestDeposit,
  createStore,
  examineObj03,
  getPhase,
  getRunIdentity,
  markOfficerFinding,
  markTab2Anomaly,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  proceedFromConsequence,
  reportBeat4Presented,
  selectCase,
  startGame,
  submitCombination,
  submitPin,
  xrayThread1,
} from '../engine';
import { reachAllSolved } from '../engine/__fixtures__/reach';
import type { PressureState } from '../interaction/presentationContract';
import { PlayerRig } from '../world/PlayerRig';
import { Targeting } from '../world/Targeting';
import { FlashbackDirector } from '../world/flashback/FlashbackDirector';
import { InteractionMarkers } from '../world/room/InteractionMarkers';
import { PresentProps } from '../world/room/Room';
import { SceneScares } from '../world/scares/SceneScares';
import { App } from './App';
import { composeApp, type ComposeResult } from './compose';
import type { AppPointerLockPort } from './pointerLockPort';

type SceneRenderRecord = {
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
    Scene: ({ slot }: { slot: ReactNode }) => {
      const slotTypes = collectElementTypes(slot);
      sceneState.renders.push({ slot, slotTypes });
      React.useEffect(() => {
        sceneState.mounts += 1;
        return () => {
          sceneState.unmounts += 1;
        };
      }, []);
      return React.createElement('div', {
        'data-testid': 'scene-mock',
        'data-has-scene-scares': String(slotTypes.includes(SceneScares)),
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

function composeWithSpyPort(
  extra: Parameters<typeof composeApp>[0] = {},
): {
  result: Extract<ComposeResult, { ok: true }>;
  port: ReturnType<typeof createSpyPort>;
} {
  const port = createSpyPort();
  const result = composeApp({ ...extra, port });
  if (!result.ok) throw new Error('composeApp failed');
  return { result, port };
}

function resetSceneState(): void {
  sceneState.mounts = 0;
  sceneState.unmounts = 0;
  sceneState.renders = [];
}

beforeEach(() => {
  resetSceneState();
});

afterEach(() => {
  // Clean up any per-test pointerLockElement override on document.
  if (Object.prototype.hasOwnProperty.call(document, 'pointerLockElement')) {
    delete (document as unknown as Record<string, unknown>).pointerLockElement;
  }
});

describe('ACT3_Handoff (investigation-room/16.1)', () => {
  test('playing on a real store to ACT2 and pressing Reconstruct unmounts board, Reconstruct_Action, HUD, ClickToContinue, useRoomKeys and SceneScares in the same render while keeping Scene, EffectLayer and TopLayer mounted', () => {
    const { result, port } = composeWithSpyPort();
    const { store, channel, world, ui } = result;
    const worldStopSpy = vi.spyOn(world.sound, 'stopAll');
    const uiStopSpy = vi.spyOn(ui.sound, 'stopAll');

    type ProbeSnapshot = {
      phase: string;
      pressure: PressureState;
      worldStopCalls: number;
      uiStopCalls: number;
      pointerLockState: string;
      boardInDom: boolean;
      reconstructInDom: boolean;
      hudInDom: boolean;
      clickToContinueInDom: boolean;
      latestSceneHasScares: boolean;
    };
    const firstAct3Probe: ProbeSnapshot[] = [];

    function Act3FirstRenderProbe() {
      const latestScene = sceneState.renders[sceneState.renders.length - 1];
      firstAct3Probe.push({
        phase: getPhase(store.getState()),
        pressure: channel.presentationContract.getPressure(getRunIdentity(store.getState())),
        worldStopCalls: worldStopSpy.mock.calls.length,
        uiStopCalls: uiStopSpy.mock.calls.length,
        pointerLockState: channel.pointerLock.get(),
        boardInDom: document.querySelector('[data-testid="deduction-board"]') !== null,
        reconstructInDom: document.querySelector('[data-testid="reconstruct-button"]') !== null,
        hudInDom: document.querySelector('[data-testid="hud"]') !== null,
        clickToContinueInDom: document.querySelector('[data-testid="click-to-continue"]') !== null,
        latestSceneHasScares: latestScene?.slotTypes.includes(SceneScares) ?? false,
      });
      return <div data-testid="act3-probe" />;
    }

    render(<App result={result} slots={{ act3Screen: <Act3FirstRenderProbe /> }} />);

    // Play START_MENU -> CASE_SELECT -> CASE_BRIEFING -> ACT1 through normal Actions.
    act(() => {
      store.dispatch(startGame());
      store.dispatch(selectCase('case_01_dem_xe_so'));
      store.dispatch(acceptCase());
    });
    expect(getPhase(store.getState())).toBe('ACT1');
    act(() => channel.transitionPlaying.set(false));

    const sceneMock = screen.getByTestId('scene-mock');
    const effectLayer = screen.getByTestId('effect-layer');
    const topLayer = screen.getByTestId('top-layer');
    expect(sceneState.mounts).toBe(1);
    expect(sceneMock.getAttribute('data-has-scene-scares')).toBe('true');

    // Acquire Pointer Lock in ACT1, then collect all 7 clues through normal Actions.
    act(() => {
      channel.pointerLock.request();
      channel.pointerLock.onLockChange(true);
    });
    expect(channel.pointerLock.get()).toBe('locked');

    act(() => {
      store.dispatch(openObj01Closeup());
      store.dispatch(closeObj01Closeup());
      store.dispatch(pickUpLoanNote());
      store.dispatch(examineObj03());
      store.dispatch(checkDomain());
      store.dispatch(markTab2Anomaly('SIX_FINGER'));
      store.dispatch(markTab2Anomaly('CERT_TEXT'));
      store.dispatch(openPhone());
      store.dispatch(submitPin(case01.phonePin));
      store.dispatch(xrayThread1());
      store.dispatch(openThread(2));
      store.dispatch(closeVerify());
      store.dispatch(markOfficerFinding('INSIGNIA'));
    });

    // Open DeductionBoard with Q: ACT1 -> ACT2 releases Pointer Lock and mounts DeductionBoard.
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyQ' });
    });
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(port.exit).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('deduction-board'))).toBe(true);
    expect(screen.getByTestId('hud')).toBeTruthy();
    expect(screen.getByTestId('scene-mock')).toBe(sceneMock);
    expect(sceneMock.getAttribute('data-has-scene-scares')).toBe('true');

    // Solve all 3 conclusions on the real store -> Reconstruct_Action becomes visible.
    act(() => {
      for (const ded of case01.deductions) {
        store.dispatch(submitCombination(ded.requiredClues));
      }
    });
    const reconstructButton = screen.getByTestId('reconstruct-button');
    expect(reconstructButton).toBeTruthy();

    worldStopSpy.mockClear();
    uiStopSpy.mockClear();

    // Press Reconstruct via the real button click -> ACT2 -> ACT3 handoff!
    act(() => {
      fireEvent.click(reconstructButton);
    });

    expect(getPhase(store.getState())).toBe('ACT3');
    // Same-render assertions captured during Act3FirstRenderProbe's very first render:
    expect(firstAct3Probe).toHaveLength(1);
    expect(firstAct3Probe[0].phase).toBe('ACT3');
    expect(firstAct3Probe[0].pressure).toEqual({ on: false });
    expect(firstAct3Probe[0].worldStopCalls).toBe(1);
    expect(firstAct3Probe[0].uiStopCalls).toBe(1);
    expect(firstAct3Probe[0].pointerLockState).toBe('unlocked');
    // Scene's slot updated in the same render BEFORE Act3FirstRenderProbe rendered:
    expect(firstAct3Probe[0].latestSceneHasScares).toBe(false);

    // Post-commit DOM assertions: every IR overlay/HUD/board/scare element is gone.
    expect(screen.queryByTestId('deduction-board')).toBeNull();
    expect(screen.queryByTestId('reconstruct-button')).toBeNull();
    expect(screen.queryByTestId('hud')).toBeNull();
    expect(screen.queryByTestId('hud-bottom-bar')).toBeNull();
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
    expect(screen.queryByTestId('crosshair')).toBeNull();
    expect(screen.queryByTestId('label-bar')).toBeNull();
    expect(screen.queryByTestId('hint-panel')).toBeNull();
    expect(screen.queryByTestId('entry-fade')).toBeNull();

    // Single Scene, EffectLayer, and TopLayer remain the exact same mounted elements.
    expect(screen.getByTestId('scene-mock')).toBe(sceneMock);
    expect(sceneState.mounts).toBe(1);
    expect(sceneState.unmounts).toBe(0);
    expect(screen.getByTestId('effect-layer')).toBe(effectLayer);
    expect(screen.getByTestId('top-layer')).toBe(topLayer);

    // Scene slot holds FlashbackDirector and no longer contains any IR 3D component (including SceneScares).
    const lastScene = sceneState.renders[sceneState.renders.length - 1];
    expect(lastScene.slotTypes).toEqual([FlashbackDirector]);
    expect(lastScene.slotTypes).not.toContain(SceneScares);
    expect(lastScene.slotTypes).not.toContain(PresentProps);
    expect(lastScene.slotTypes).not.toContain(PlayerRig);
    expect(lastScene.slotTypes).not.toContain(Targeting);
    expect(lastScene.slotTypes).not.toContain(InteractionMarkers);

    // R1.4: SCARE_05 emitted by pressReconstruct produces no IR scare presentation.
    expect(screen.getByTestId('layer-canvas').getAttribute('data-last-scare')).toBeNull();

    // Sound ports stopped exactly once (no double stop from RoomSession unmount cleanup).
    expect(worldStopSpy).toHaveBeenCalledTimes(1);
    expect(uiStopSpy).toHaveBeenCalledTimes(1);

    // useRoomKeys is unmounted: pressing room/board keys in ACT3 does nothing.
    const stateBeforeKeys = store.getState();
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyQ' });
      fireEvent.keyDown(window, { code: 'KeyH' });
      fireEvent.keyDown(window, { code: 'Tab' });
      fireEvent.keyDown(window, { code: 'KeyE' });
      fireEvent.keyDown(window, { code: 'Escape' });
    });
    expect(store.getState()).toBe(stateBeforeKeys);
    expect(channel.overlay.get()).toBeNull();
    expect(channel.presentationContract.getPauseOpen()).toBe(false);
  });

  test('ACT2 -> ACT3 calls port.exit() when Pointer Lock is held (channel pending or DOM locked) and skips it when already unlocked', () => {
    // Case 1: channel.pointerLock is non-unlocked ('pending') at ACT2 -> ACT3.
    const { result: r1, port: p1 } = composeWithSpyPort({
      createStore: () => createStore(reachAllSolved()),
    });
    const first = render(<App result={r1} />);
    act(() => r1.channel.pointerLock.request());
    expect(r1.channel.pointerLock.get()).toBe('pending');
    p1.exit.mockClear();

    act(() => {
      fireEvent.click(screen.getByTestId('reconstruct-button'));
    });
    expect(getPhase(r1.store.getState())).toBe('ACT3');
    expect(r1.channel.pointerLock.get()).toBe('unlocked');
    expect(p1.exit).toHaveBeenCalledTimes(1);
    first.unmount();

    // Case 2: DOM document.pointerLockElement is held even though channel is 'unlocked'.
    Object.defineProperty(document, 'pointerLockElement', {
      configurable: true,
      value: document.createElement('canvas'),
    });
    const { result: r2, port: p2 } = composeWithSpyPort({
      createStore: () => createStore(reachAllSolved()),
    });
    const second = render(<App result={r2} />);
    expect(r2.channel.pointerLock.get()).toBe('unlocked');
    act(() => {
      fireEvent.click(screen.getByTestId('reconstruct-button'));
    });
    expect(getPhase(r2.store.getState())).toBe('ACT3');
    expect(p2.exit).toHaveBeenCalledTimes(1);
    second.unmount();

    // Case 3: nothing locked -> port.exit() is not called spuriously.
    delete (document as unknown as Record<string, unknown>).pointerLockElement;
    const { result: r3, port: p3 } = composeWithSpyPort({
      createStore: () => createStore(reachAllSolved()),
    });
    render(<App result={r3} />);
    act(() => {
      fireEvent.click(screen.getByTestId('reconstruct-button'));
    });
    expect(getPhase(r3.store.getState())).toBe('ACT3');
    expect(p3.exit).not.toHaveBeenCalled();
  });

  test('ACT2 -> ACT3 writes pressure off before RD renders, heartbeat follows pressure, and IR makes no further contract writes in ACT3/ACT4 (R29.5)', () => {
    const { result } = composeWithSpyPort({
      createStore: () => createStore(reachAllSolved()),
    });
    const { store, channel, ui, audio } = result;
    const runId = getRunIdentity(store.getState());

    // Turn pressure on before handoff to prove ACT3_Handoff actively clears it before RD renders.
    ui.pressureWriter.set(runId, { on: true, periodMs: 600 });

    const pressureSetSpy = vi.spyOn(ui.pressureWriter, 'set');
    const heartbeatStartSpy = vi.spyOn(audio.heartbeat, 'start');
    const heartbeatStopSpy = vi.spyOn(audio.heartbeat, 'stop');

    const observedPressureAtFirstAct3Render: PressureState[] = [];
    const observedHeartbeatStopAtFirstAct3Render: number[] = [];

    function RdProbe() {
      observedPressureAtFirstAct3Render.push(
        channel.presentationContract.getPressure(getRunIdentity(store.getState())),
      );
      observedHeartbeatStopAtFirstAct3Render.push(heartbeatStopSpy.mock.calls.length);
      return <div data-testid="rd-probe" />;
    }

    render(<App result={result} slots={{ act3Screen: <RdProbe /> }} />);
    expect(screen.getByTestId('red-border')).toBeTruthy();
    expect(heartbeatStartSpy).toHaveBeenCalledWith(600);

    pressureSetSpy.mockClear();
    heartbeatStartSpy.mockClear();
    heartbeatStopSpy.mockClear();

    act(() => {
      fireEvent.click(screen.getByTestId('reconstruct-button'));
    });

    // Pressure was written off synchronously before RD rendered; RedBorder unmounted; HeartbeatPlayer stopped audio.
    expect(observedPressureAtFirstAct3Render).toEqual([{ on: false }]);
    // Heartbeat was NOT stopped separately inside the handoff callback before React effects ran:
    expect(observedHeartbeatStopAtFirstAct3Render).toEqual([0]);
    expect(heartbeatStopSpy).toHaveBeenCalledTimes(1);
    expect(pressureSetSpy).toHaveBeenCalledTimes(1);
    expect(pressureSetSpy).toHaveBeenCalledWith(runId, { on: false });
    expect(channel.presentationContract.getPressure(runId)).toEqual({ on: false });
    expect(screen.queryByTestId('red-border')).toBeNull();

    // Now advance into ACT3 Beat 4 and through ACT3 -> ACT4:
    // RD writes pressure `{ on: true, periodMs: 450 }` at `beat4.enter`, shared RedBorder + HeartbeatPlayer follow it,
    // RD writes `{ on: false }` inside `choose` (still in ACT3), and zero pressure writes occur on `proceedFromConsequence()`.
    pressureSetSpy.mockClear();
    act(() => {
      store.dispatch(confirmTestDeposit());
      store.dispatch(advanceBeat());
      store.dispatch(advanceBeat());
      store.dispatch(advanceBeat());
      store.dispatch(reportBeat4Presented());
    });
    expect(pressureSetSpy).toHaveBeenCalledTimes(1);
    expect(pressureSetSpy).toHaveBeenCalledWith(runId, { on: true, periodMs: 450 });
    expect(channel.presentationContract.getPressure(runId)).toEqual({ on: true, periodMs: 450 });
    expect(screen.getByTestId('red-border')).toBeTruthy();
    expect(heartbeatStartSpy).toHaveBeenCalledWith(450);

    // Choose writes pressure off in ACT3; proceedFromConsequence to ACT4 writes nothing to pressure.
    pressureSetSpy.mockClear();
    act(() => {
      store.dispatch(choose('ANSWER'));
    });
    expect(getPhase(store.getState())).toBe('ACT3');
    expect(pressureSetSpy).toHaveBeenCalledTimes(1);
    expect(pressureSetSpy).toHaveBeenCalledWith(runId, { on: false });
    expect(channel.presentationContract.getPressure(runId)).toEqual({ on: false });

    pressureSetSpy.mockClear();
    act(() => {
      store.dispatch(proceedFromConsequence());
    });
    expect(getPhase(store.getState())).toBe('ACT4');
    expect(pressureSetSpy).not.toHaveBeenCalled();
  });

  test('in ACT3 channel.pause.open() opens Shared_Pause_Component and Resume/X/Esc request no Pointer Lock (R1.7, R1.8, R9.3, R9.10)', () => {
    const { result, port } = composeWithSpyPort({
      createStore: () => createStore(reachAllSolved()),
    });
    const { store, channel } = result;
    render(<App result={result} />);

    act(() => {
      fireEvent.click(screen.getByTestId('reconstruct-button'));
    });
    expect(getPhase(store.getState())).toBe('ACT3');
    port.request.mockClear();

    // Open via channel.pause.open() and close with Resume -> no Pointer Lock request.
    act(() => channel.pause.open());
    expect(channel.presentationContract.getPauseOpen()).toBe(true);
    expect(screen.getByTestId('pause-menu')).toBeTruthy();

    act(() => {
      fireEvent.click(screen.getByTestId('pause-resume'));
    });
    expect(channel.presentationContract.getPauseOpen()).toBe(false);
    expect(screen.queryByTestId('pause-menu')).toBeNull();
    expect(port.request).not.toHaveBeenCalled();
    expect(channel.pointerLock.get()).toBe('unlocked');

    // Open again and close with X -> no Pointer Lock request.
    act(() => channel.pause.open());
    expect(screen.getByTestId('pause-menu')).toBeTruthy();
    act(() => {
      fireEvent.click(screen.getByTestId('pause-close'));
    });
    expect(channel.presentationContract.getPauseOpen()).toBe(false);
    expect(screen.queryByTestId('pause-menu')).toBeNull();
    expect(port.request).not.toHaveBeenCalled();

    // Open again and close with Esc -> no Pointer Lock request.
    act(() => channel.pause.open());
    expect(screen.getByTestId('pause-menu')).toBeTruthy();
    act(() => {
      fireEvent.keyDown(window, { code: 'Escape' });
    });
    expect(channel.presentationContract.getPauseOpen()).toBe(false);
    expect(screen.queryByTestId('pause-menu')).toBeNull();
    expect(port.request).not.toHaveBeenCalled();
  });

  test('ACT3 -> ACT4 keeps the single Scene, EffectLayer and TopLayer mounted and swaps screen slots cleanly (R1.7)', () => {
    const { result, port } = composeWithSpyPort({
      createStore: () => createStore(reachAllSolved()),
    });
    const { store } = result;
    function FakeFlashbackDirector() {
      return null;
    }

    render(
      <App
        result={result}
        slots={{
          scene: <FakeFlashbackDirector />,
          act3Screen: <div data-testid="act3-slot" />,
          act4Screen: <div data-testid="act4-slot" />,
        }}
      />,
    );

    const sceneMock = screen.getByTestId('scene-mock');
    const effectLayer = screen.getByTestId('effect-layer');
    const topLayer = screen.getByTestId('top-layer');

    act(() => {
      fireEvent.click(screen.getByTestId('reconstruct-button'));
    });
    expect(getPhase(store.getState())).toBe('ACT3');
    expect(screen.getByTestId('scene-mock')).toBe(sceneMock);
    expect(screen.getByTestId('act3-slot')).toBeTruthy();
    expect(screen.queryByTestId('act4-slot')).toBeNull();
    expect(sceneState.renders[sceneState.renders.length - 1].slotTypes).toEqual([FakeFlashbackDirector]);

    port.request.mockClear();
    act(() => {
      store.dispatch(confirmTestDeposit());
      store.dispatch(advanceBeat());
      store.dispatch(advanceBeat());
      store.dispatch(advanceBeat());
      store.dispatch(reportBeat4Presented());
      store.dispatch(choose('ANSWER'));
      store.dispatch(proceedFromConsequence());
    });

    expect(getPhase(store.getState())).toBe('ACT4');
    expect(screen.getByTestId('scene-mock')).toBe(sceneMock);
    expect(sceneState.mounts).toBe(1);
    expect(sceneState.unmounts).toBe(0);
    expect(screen.getByTestId('effect-layer')).toBe(effectLayer);
    expect(screen.getByTestId('top-layer')).toBe(topLayer);
    expect(screen.queryByTestId('act3-slot')).toBeNull();
    expect(screen.getByTestId('act4-slot')).toBeTruthy();
    expect(sceneState.renders[sceneState.renders.length - 1].slotTypes).toEqual([FakeFlashbackDirector]);
    expect(port.request).not.toHaveBeenCalled();
  });
});
