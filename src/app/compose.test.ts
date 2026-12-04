// Composition_Root (case-engine task 3.8, R1.6, R18.11; investigation-room 4.1, R2.1, R2.2, R2.7; case-02-the-other-end 3.2, R15.1-R15.3).
import { afterEach, describe, expect, test, vi } from 'vitest';
import { case01, case02 } from '../cases';
import {
  acceptCase,
  confirmRestart,
  createStore,
  getPreferences,
  getRunIdentity,
  pressReconstruct,
  requestRestart,
  selectCase,
  setLanguage,
  setReduceEffects,
  startGame,
  type EngineState,
  type EngineStore,
} from '../engine';
import { reachAllSolved } from '../engine/__fixtures__/reach';
import {
  acceptCase02,
  getCase02Preferences,
  getCase02RunId,
  selectCase02,
  setCase02Language,
  setCase02ReduceEffects,
} from '../engine/case02';
import { composeApp } from './compose';
import { createPointerLockPort } from './pointerLockPort';

function countingFactory() {
  const created: EngineStore[] = [];
  const factory = (initial: EngineState): EngineStore => {
    const store = createStore(initial);
    created.push(store);
    return store;
  };
  return { factory, created };
}

function composeOk(deps: Parameters<typeof composeApp>[0] = {}) {
  const result = composeApp(deps);
  if (!result.ok) throw new Error(`composeApp failed: ${JSON.stringify(result.issues)}`);
  return result;
}

describe('composeApp', () => {
  test('creates exactly one store and gives World and UI that same instance (R18.11)', () => {
    const { factory, created } = countingFactory();
    const result = composeOk({ createStore: factory });
    expect(created).toHaveLength(1);
    expect(result.store).toBe(created[0]);
    expect(result.world.store).toBe(result.store);
    expect(result.ui.store).toBe(result.store);
  });

  test('the store holds the initial Engine state: START_MENU, Run_Identity 0, and EN default', () => {
    const composed = composeOk();
    const { run } = composed.store.getState();
    expect(run.phase).toBe('START_MENU');
    expect(run.runId).toBe(0);
    expect(getPreferences(composed.store.getState()).language).toBe('EN');
    expect(getCase02Preferences(composed.case02.store.getState()).language).toBe('EN');
  });

  test('rejected Case_Data returns its issues and creates no store (R1.6)', () => {
    const { factory, created } = countingFactory();
    const result = composeApp({ createStore: factory, caseData: { ...case01, phonePin: '20O9' } });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('invalid phonePin was accepted');
    expect(result.issues.some((issue) => issue.path[0] === 'phonePin')).toBe(true);
    expect(created).toHaveLength(0);
  });

  test('rejected Case #02 data returns its issues and creates no store or channel (R15.1)', () => {
    const { factory, created } = countingFactory();
    const result = composeApp({
      createStore: factory,
      case02Data: { ...case02, lossAmountUsd: 100 },
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('invalid case02 was accepted');
    expect(result.issues.some((issue) => issue.path[0] === 'lossAmountUsd')).toBe(true);
    expect(created).toHaveLength(0);
    expect('channel' in result).toBe(false);
    expect('case02' in result).toBe(false);
  });

  test('rejected Case_Data creates no channel and no port (R1.6)', () => {
    const result = composeApp({ caseData: { ...case01, phonePin: '20O9' } });
    expect(result.ok).toBe(false);
    expect('channel' in result).toBe(false);
    expect('port' in result).toBe(false);
  });

  test('exposes case02.pressureWriter backed by case02.channel and syncs language/reduceEffects in 1 hop (R15.2)', () => {
    const result = composeOk();
    const { store, case02: c2 } = result;
    const case01RunSnapshot = store.getState().run;

    expect(typeof c2.pressureWriter.set).toBe('function');
    const c2RunId = getCase02RunId(c2.store.getState());
    c2.pressureWriter.set(c2RunId, { on: true, periodMs: 620 });
    expect(c2.channel.presentationContract.getPressure(c2RunId)).toEqual({
      on: true,
      periodMs: 620,
    });

    // Bidirectional sync without infinite recursion
    let c1Notifications = 0;
    let c2Notifications = 0;
    store.subscribe(() => {
      c1Notifications += 1;
    });
    c2.store.subscribe(() => {
      c2Notifications += 1;
    });

    c2.store.dispatch(setCase02Language('VI'));
    expect(getPreferences(store.getState()).language).toBe('VI');
    expect(c1Notifications).toBe(1);
    expect(c2Notifications).toBe(1);

    store.dispatch(setReduceEffects(true));
    expect(getCase02Preferences(c2.store.getState()).reduceEffects).toBe(true);

    store.dispatch(setLanguage('EN'));
    c2.store.dispatch(setCase02ReduceEffects(false));
    expect(getCase02Preferences(c2.store.getState())).toEqual({
      language: 'EN',
      reduceEffects: false,
      case02Finished: false,
    });

    c2.store.dispatch(selectCase02());
    c2.store.dispatch(acceptCase02());
    expect(store.getState().run).toBe(case01RunSnapshot);
  });
});

describe('the Interaction_Channel in the result (R2.1, R2.2)', () => {
  test('World and UI share one channel and one store', () => {
    const result = composeOk();
    expect(result.channel).toBe(result.world.channel);
    expect(result.world.channel).toBe(result.ui.channel);
    expect(result.world.store).toBe(result.ui.store);
  });

  test('no write handle and no reset is reachable from the channel (R29.7)', () => {
    const { channel } = composeOk();
    const seen = new Set<unknown>();
    const keys: string[] = [];
    const visit = (value: unknown) => {
      if (
        (typeof value !== 'object' && typeof value !== 'function') ||
        value === null ||
        seen.has(value)
      ) {
        return;
      }
      seen.add(value);
      for (const key of Object.keys(value)) {
        keys.push(key);
        visit((value as Record<string, unknown>)[key]);
      }
    };
    visit(channel);
    for (const forbidden of ['pressure', 'step', 'reset', 'resetForNewRun', 'writers']) {
      expect(keys, forbidden).not.toContain(forbidden);
    }
    expect('set' in channel.presentationContract).toBe(false);
  });

  test('the pressure writer is on the UI side only', () => {
    const result = composeOk();
    expect(typeof result.ui.pressureWriter.set).toBe('function');
    expect('pressureWriter' in result.world).toBe(false);
    expect('pressureWriter' in result).toBe(false);
  });

  test('the native port is the injected one, and creating the channel makes no native call', () => {
    const port = createPointerLockPort();
    const result = composeOk({ port });
    expect(result.port).toBe(port);
    expect(() => result.channel.pointerLock.request()).not.toThrow();
  });
});

describe('the sound ports (R4.6, R3.10, R26.3)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function fakeAudio() {
    const sources: { stop: ReturnType<typeof vi.fn> }[] = [];
    const param = () => ({
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    });
    const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
    const source = () => {
      const made = {
        ...node(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
        loop: false,
        type: '',
        buffer: null,
        frequency: param(),
      };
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
    const portStops = (s: { stop: ReturnType<typeof vi.fn> }) =>
      s.stop.mock.calls.filter((call) => call.length === 0).length;
    return { factory, sources, portStops };
  }

  test('the result carries the UI, World and heartbeat ports and the gate; no context exists yet (R4.6)', () => {
    const { factory } = fakeAudio();
    const result = composeOk({ audioContext: factory });
    expect(typeof result.ui.sound.play).toBe('function');
    expect(typeof result.world.sound.play).toBe('function');
    expect(typeof result.audio.heartbeat.start).toBe('function');
    expect(result.audio.gate.unlocked).toBe(false);
    result.ui.sound.play('rain');
    result.world.sound.play('lowThunder');
    result.audio.heartbeat.start(600);
    result.audio.heartbeat.stop();
    expect(factory).not.toHaveBeenCalled();
  });

  test('a Restart stops the sounds of every port in the same callback, and the heartbeat loop ends (R3.10)', () => {
    vi.useFakeTimers();
    const { factory, sources, portStops } = fakeAudio();
    const result = composeOk({ audioContext: factory });
    const { store } = result;
    store.dispatch(startGame());
    store.dispatch(selectCase('case_01_dem_xe_so'));
    store.dispatch(acceptCase());
    result.audio.gate.unlock();
    result.ui.sound.play('rain');
    result.world.sound.play('doorKnocks');
    result.audio.heartbeat.start(600);
    const started = sources.length;
    expect(started).toBeGreaterThan(0);
    for (const source of sources) expect(portStops(source)).toBe(0);
    const run = getRunIdentity(store.getState());
    store.dispatch(requestRestart());
    store.dispatch(confirmRestart());
    expect(getRunIdentity(store.getState())).not.toBe(run);
    for (const source of sources) expect(portStops(source)).toBe(1);
    vi.advanceTimersByTime(5000);
    expect(sources).toHaveLength(started);
  });
});

describe('the presentation controller in the result (rewind-and-debrief/6.1)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('composeApp carries presentation once, keeps writers unexported, and exposes channel.pause unchanged', () => {
    const result = composeOk();
    expect(typeof result.presentation.choiceGate.activate).toBe('function');
    expect(typeof result.presentation.presentationClock.elapsedMs).toBe('function');
    expect(typeof result.presentation.dispose).toBe('function');
    expect(result.presentation.pause).toBe(result.channel.pause);
    expect('writers' in result).toBe(false);
    expect('step' in result).toBe(false);
    expect('stepWriter' in result).toBe(false);
    expect('stepWriter' in result.ui).toBe(false);
    expect('stepWriter' in result.world).toBe(false);
    result.presentation.dispose();
  });

  test('rejected Case_Data creates no presentation controller', () => {
    const result = composeApp({ caseData: { ...case01, phonePin: '20O9' } });
    expect(result.ok).toBe(false);
    expect('presentation' in result).toBe(false);
  });

  test('presentation drives the rewind step on pressReconstruct and resets cleanly on a Restart', () => {
    vi.useFakeTimers();
    const result = composeOk({ createStore: () => createStore(reachAllSolved()) });
    const { store, channel, presentation } = result;
    const runId = getRunIdentity(store.getState());

    store.dispatch(pressReconstruct());
    expect(channel.presentationContract.getStep(runId)).toEqual({
      kind: 'rewind',
      index: 0,
      status: 'running',
    });

    vi.advanceTimersByTime(4000);
    expect(channel.presentationContract.getStep(runId)).toEqual({
      kind: 'rewind',
      index: 5,
      status: 'done',
    });

    store.dispatch(requestRestart());
    store.dispatch(confirmRestart());
    const nextRunId = getRunIdentity(store.getState());
    expect(nextRunId).not.toBe(runId);
    expect(channel.presentationContract.getStep(nextRunId)).toBeNull();
    expect(presentation.presentationClock.current()).toBeNull();
    presentation.dispose();
  });
});
