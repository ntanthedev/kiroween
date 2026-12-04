import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { case01 } from '../cases';
import {
  acceptCase,
  closeDeductionBoard,
  createStore,
  getPhase,
  getRunIdentity,
  openDeductionBoard,
  pressReconstruct,
  selectCase,
  setLanguage,
  startGame,
} from '../engine';
import { reachAct4, reachAllSolved, reachPhoneUnlocked } from '../engine/__fixtures__/reach';
import { App } from './App';
import { composeApp, type ComposeResult } from './compose';

// jsdom has no WebGL: the Scene is replaced by a marker. Its rendering is proven by the browser journeys.
const sceneMounts = vi.hoisted(() => ({ count: 0 }));
vi.mock('../world/Scene', async () => {
  const React = await import('react');
  return {
    Scene: () => {
      React.useEffect(() => {
        sceneMounts.count += 1;
      }, []);
      return React.createElement('div', { 'data-testid': 'scene-mock' });
    },
  };
});

function composeOk(): Extract<ComposeResult, { ok: true }> {
  const result = composeApp();
  if (!result.ok) throw new Error('compose failed');
  return result;
}

describe('App', () => {
  test('the Phase_Screens render no Canvas', () => {
    const result = composeOk();
    const { store } = result;
    render(<App result={result} />);
    expect(screen.getByTestId('start-menu')).toBeTruthy();
    expect(screen.queryByTestId('scene-mock')).toBeNull();

    act(() => store.dispatch(startGame()));
    expect(screen.getByTestId('case-select')).toBeTruthy();
    expect(screen.queryByTestId('scene-mock')).toBeNull();

    act(() => store.dispatch(selectCase('case_01_dem_xe_so')));
    expect(screen.getByTestId('case-briefing')).toBeTruthy();
    expect(screen.queryByTestId('scene-mock')).toBeNull();
  });

  test('ACT1 renders the five layers in fixed order with one Scene', () => {
    const result = composeOk();
    const { store } = result;
    store.dispatch(startGame());
    store.dispatch(selectCase('case_01_dem_xe_so'));
    render(<App result={result} />);
    act(() => store.dispatch(acceptCase()));
    expect(getPhase(store.getState())).toBe('ACT1');

    const game = screen.getByTestId('game');
    const layers = [...game.children].map((el) => el.getAttribute('data-testid'));
    expect(layers.slice(0, 5)).toEqual(['layer-canvas', 'layer-effects', 'layer-hud', 'layer-overlay', 'layer-top']);
    expect(screen.getAllByTestId('scene-mock')).toHaveLength(1);
    expect(screen.getByTestId('layer-canvas').contains(screen.getByTestId('scene-mock'))).toBe(true);
    expect(screen.getByTestId('layer-hud').contains(screen.getByTestId('hud'))).toBe(true);
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('overlay-layer'))).toBe(true);
    // The Effect_Layer is present from ACT1, with the entry cover while the entry runs (R2.6).
    expect(screen.getByTestId('layer-effects').contains(screen.getByTestId('effect-layer'))).toBe(true);
    expect(screen.getByTestId('layer-effects').contains(screen.getByTestId('entry-fade'))).toBe(true);
    expect([...screen.getByTestId('layer-top').children]).toEqual([screen.getByTestId('top-layer')]);
    expect(screen.getByTestId('top-layer').children).toHaveLength(0);
    // The observation marker starts at the Spawn_Point.
    expect(JSON.parse(screen.getByTestId('layer-canvas').getAttribute('data-camera') ?? '{}')).toEqual({
      x: -1.1,
      z: 2.5,
      yawDeg: 180,
    });
  });

  test('the Scene mounts once for the whole of ACT1 (StrictMode adds only its own second effect run)', () => {
    sceneMounts.count = 0;
    const result = composeOk();
    const { store } = result;
    store.dispatch(startGame());
    store.dispatch(selectCase('case_01_dem_xe_so'));
    store.dispatch(acceptCase());
    render(
      <StrictMode>
        <App result={result} />
      </StrictMode>,
    );
    expect(screen.getAllByTestId('scene-mock')).toHaveLength(1);
  });

  test('the entry flag is set when the room is shown: no Click_To_Continue and no E until PlayerRig clears it', () => {
    const result = composeOk();
    const { store, channel } = result;
    store.dispatch(startGame());
    store.dispatch(selectCase('case_01_dem_xe_so'));
    store.dispatch(setLanguage('EN'));
    store.dispatch(acceptCase());
    render(<App result={result} />);
    // The Scene is mocked, so no PlayerRig has cleared the flag yet.
    expect(channel.transitionPlaying.get()).toBe(true);
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
    channel.target.set('OBJ_01');
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyE' });
    });
    expect(channel.overlay.get()).toBeNull();

    // PlayerRig clears it after the first frame at the Spawn_Point.
    act(() => channel.transitionPlaying.set(false));
    expect(screen.getByTestId('click-to-continue')).toBeTruthy();
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyE' });
    });
    expect(channel.overlay.get()).toBe('OBJ_01');
  });

  test('rejected Case_Data shows the error screen and creates no channel (R2.7)', () => {
    const result = composeApp({ caseData: { ...case01, phonePin: '20O9' } });
    expect(result.ok).toBe(false);
    render(<App result={result} />);
    expect(screen.getByRole('heading').textContent).toBe('Case data failed validation');
    expect(screen.queryByTestId('game')).toBeNull();
  });
});

/** A recording stand-in for the AudioContext members the ports use. */
function fakeAudio() {
  const sources: { stop: ReturnType<typeof vi.fn> }[] = [];
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  const source = () => {
    const made = { ...node(), start: vi.fn(), stop: vi.fn(), onended: null, loop: false, type: '', buffer: null, frequency: param() };
    sources.push(made);
    return made;
  };
  const ctx = {
    state: 'running',
    currentTime: 0,
    sampleRate: 8000,
    destination: node(),
    resume: vi.fn(() => Promise.resolve()),
    createOscillator: source,
    createBufferSource: source,
    createGain: () => ({ ...node(), gain: param() }),
    createBiquadFilter: () => ({ ...node(), type: '', frequency: param(), Q: param() }),
    createBuffer: () => ({ getChannelData: () => new Float32Array(8000) }),
  };
  const factory = vi.fn(() => ctx as unknown as AudioContext);
  const portStops = (s: { stop: ReturnType<typeof vi.fn> }) => s.stop.mock.calls.filter((call) => call.length === 0).length;
  return { factory, sources, portStops };
}

describe('App wiring (investigation-room/11.1)', () => {
  test.each([
    ['OBJ_01', 'obj01-closeup'],
    ['WASTEBASKET', 'wastebasket'],
    ['CABINET', 'cabinet'],
    ['LAPTOP', 'laptop'],
    ['PHONE', 'phone'],
    ['NOTEBOOK', 'notebook'],
  ] as const)('the %s Overlay renders its screen in the Overlay layer', (kind, testId) => {
    const result = composeOk();
    const { store, channel } = result;
    store.dispatch(startGame());
    store.dispatch(selectCase('case_01_dem_xe_so'));
    store.dispatch(acceptCase());
    render(<App result={result} />);
    expect(screen.queryByTestId(testId)).toBeNull();
    act(() => channel.overlay.set(kind));
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId(testId))).toBe(true);
    act(() => channel.overlay.set(null));
    expect(screen.queryByTestId(testId)).toBeNull();
  });

  test('the Scene, Effect_Layer and Top_Layer stay the same mounted elements from ACT2 into ACT3 (R1.7, DD-13, DD-14)', () => {
    sceneMounts.count = 0;
    const result = composeApp({ createStore: () => createStore(reachAllSolved()) });
    if (!result.ok) throw new Error('compose failed');
    const { store } = result;
    expect(getPhase(store.getState())).toBe('ACT2');
    render(<App result={result} />);
    const sceneMock = screen.getByTestId('scene-mock');
    const effectLayer = screen.getByTestId('effect-layer');
    const topLayer = screen.getByTestId('top-layer');
    expect(screen.getAllByTestId('scene-mock')).toHaveLength(1);
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('deduction-board'))).toBe(true);
    expect(screen.getByTestId('reconstruct-button')).toBeTruthy();

    act(() => store.dispatch(pressReconstruct()));
    expect(getPhase(store.getState())).toBe('ACT3');
    expect(screen.getByTestId('scene-mock')).toBe(sceneMock);
    expect(sceneMounts.count).toBe(1);
    expect(screen.getByTestId('effect-layer')).toBe(effectLayer);
    expect(screen.getByTestId('top-layer')).toBe(topLayer);
    expect(screen.queryByTestId('hud')).toBeNull();
    expect(screen.queryByTestId('deduction-board')).toBeNull();
    expect(screen.queryByTestId('reconstruct-button')).toBeNull();
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
  });

  test('DeductionBoard mounts in layer-overlay iff getPhase === ACT2 and Scene never remounts across ACT1 <-> ACT2 (R11.3, DD-13)', () => {
    sceneMounts.count = 0;
    const result = composeOk();
    const { store, channel } = result;
    store.dispatch(startGame());
    store.dispatch(selectCase('case_01_dem_xe_so'));
    store.dispatch(acceptCase());
    render(<App result={result} />);
    act(() => channel.transitionPlaying.set(false));

    const sceneMock = screen.getByTestId('scene-mock');
    expect(screen.queryByTestId('deduction-board')).toBeNull();
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('overlay-layer'))).toBe(true);

    // ACT1 -> ACT2: DeductionBoard mounts in layer-overlay; OverlayLayer unmounts; Scene stays mounted.
    act(() => store.dispatch(openDeductionBoard()));
    expect(getPhase(store.getState())).toBe('ACT2');
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('deduction-board'))).toBe(true);
    expect(screen.queryByTestId('overlay-layer')).toBeNull();
    expect(screen.getByTestId('scene-mock')).toBe(sceneMock);
    expect(sceneMounts.count).toBe(1);

    // ACT2 -> ACT1: DeductionBoard unmounts; OverlayLayer returns; Scene stays mounted.
    act(() => store.dispatch(closeDeductionBoard()));
    expect(getPhase(store.getState())).toBe('ACT1');
    expect(screen.queryByTestId('deduction-board')).toBeNull();
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('overlay-layer'))).toBe(true);
    expect(screen.getByTestId('scene-mock')).toBe(sceneMock);
    expect(sceneMounts.count).toBe(1);
  });

  test('ACT3 and ACT4 screen slots default to Act3Screens/DebriefScreen and accept explicit null or custom slot overrides (R1.4, R1.7)', () => {
    const act3Result = composeApp({ createStore: () => createStore(reachAllSolved()) });
    if (!act3Result.ok) throw new Error('compose failed');
    const { rerender } = render(<App result={act3Result} />);
    act(() => act3Result.store.dispatch(pressReconstruct()));
    expect(getPhase(act3Result.store.getState())).toBe('ACT3');
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('act3-root'))).toBe(true);
    expect(screen.getByTestId('layer-hud').children).toHaveLength(0);

    rerender(<App result={act3Result} slots={{ act3Screen: null }} />);
    expect(screen.getByTestId('layer-overlay').children).toHaveLength(0);
    expect(screen.getByTestId('layer-hud').children).toHaveLength(0);

    rerender(
      <App
        result={act3Result}
        slots={{
          act3Screen: <div data-testid="rd-act3-slot" />,
          act4Screen: <div data-testid="rd-act4-slot" />,
        }}
      />,
    );
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('rd-act3-slot'))).toBe(true);
    expect(screen.queryByTestId('rd-act4-slot')).toBeNull();

    const act4Result = composeApp({ createStore: () => createStore(reachAct4()) });
    if (!act4Result.ok) throw new Error('compose failed');
    rerender(
      <App
        result={act4Result}
        slots={{
          act3Screen: <div data-testid="rd-act3-slot" />,
          act4Screen: <div data-testid="rd-act4-slot" />,
        }}
      />,
    );
    expect(screen.queryByTestId('rd-act3-slot')).toBeNull();
    expect(screen.getByTestId('layer-overlay').contains(screen.getByTestId('rd-act4-slot'))).toBe(true);
    expect(screen.queryByTestId('deduction-board')).toBeNull();
    expect(screen.queryByTestId('hud')).toBeNull();
  });

  test('no sound starts before the first click or key press, and the first one opens the audio gate once (R4.6)', () => {
    const { factory, sources } = fakeAudio();
    const result = composeApp({ audioContext: factory });
    if (!result.ok) throw new Error('compose failed');
    const { store } = result;
    render(<App result={result} />);
    act(() => store.dispatch(startGame()));
    act(() => store.dispatch(selectCase('case_01_dem_xe_so')));
    // The briefing is shown and asked for its call ring, with no gesture yet.
    expect(screen.getByTestId('case-briefing')).toBeTruthy();
    expect(factory).not.toHaveBeenCalled();
    expect(sources).toHaveLength(0);
    // The first key press opens the gate once; a later one does nothing more.
    act(() => {
      fireEvent.keyDown(window, { code: 'KeyA' });
      fireEvent.pointerDown(window);
    });
    expect(factory).toHaveBeenCalledTimes(1);
  });

  test('the first gesture at the menu lets the briefing ring, and Accept stops it (R6.2)', () => {
    const { factory, sources, portStops } = fakeAudio();
    const result = composeApp({ audioContext: factory });
    if (!result.ok) throw new Error('compose failed');
    const { store } = result;
    render(<App result={result} />);
    act(() => {
      fireEvent.pointerDown(screen.getByTestId('start-menu'));
    });
    act(() => store.dispatch(startGame()));
    act(() => store.dispatch(selectCase('case_01_dem_xe_so')));
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) expect(portStops(source)).toBe(0);
    const ringing = sources.length;
    act(() => store.dispatch(acceptCase()));
    for (const source of sources.slice(0, ringing)) expect(portStops(source)).toBe(1);
  });

  test('phone thread 2: the flood starts the heartbeat, the Pause_Menu holds it and closing the phone stops it', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    try {
      const { factory, sources, portStops } = fakeAudio();
      const result = composeApp({ createStore: () => createStore(reachPhoneUnlocked()), audioContext: factory });
      if (!result.ok) throw new Error('compose failed');
      const { store, channel } = result;
      render(<App result={result} />);
      act(() => {
        fireEvent.pointerDown(window);
      });
      act(() => channel.transitionPlaying.set(false));
      act(() => channel.overlay.set('PHONE'));
      const runId = getRunIdentity(store.getState());
      expect(channel.presentationContract.getPressure(runId).on).toBe(false);
      act(() => {
        fireEvent.click(screen.getByTestId('phone-app-messages'));
      });
      act(() => {
        fireEvent.click(document.querySelector('button.thread-row[data-thread="2"]') as HTMLElement);
      });
      expect(channel.presentationContract.getPressure(runId).on).toBe(true);
      const perBeat = sources.length;
      expect(perBeat).toBeGreaterThan(0);
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(sources.length).toBe(perBeat * 2);
      // The Pause_Menu over the flood holds the heartbeat and leaves the pressure on (DD-20).
      act(() => channel.pause.open());
      expect(screen.getByTestId('pause-menu')).toBeTruthy();
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(sources.length).toBe(perBeat * 2);
      expect(channel.presentationContract.getPressure(runId).on).toBe(true);
      act(() => channel.pause.close());
      act(() => {
        vi.advanceTimersByTime(600);
      });
      expect(sources.length).toBeGreaterThan(perBeat * 2);
      // Closing the phone ends the flood and the heartbeat with it.
      act(() => channel.overlay.set(null));
      expect(channel.presentationContract.getPressure(runId).on).toBe(false);
      const count = sources.length;
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(sources.length).toBe(count);
      for (const source of sources) expect(portStops(source)).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
