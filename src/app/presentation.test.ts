// Browser Clock port, Web Audio default wiring, and createPresentation factory
// (rewind-and-debrief/6.1, rewind-and-debrief/10.1).
import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  advanceBeat,
  choose,
  confirmRestart,
  confirmTestDeposit,
  createStore,
  getPhoneActions,
  getRunIdentity,
  pressReconstruct,
  proceedFromConsequence,
  requestRestart,
} from '../engine';
import { reachAllSolved } from '../engine/__fixtures__/reach';
import { createInteractionChannel } from '../interaction/channel';
import { createFakeClock } from '../presentation/__fixtures__/FakeClock';
import { CUE_RECIPES } from './cues';
import { createBrowserClock, createPresentation } from './presentation';
import { createWebAudioPort } from './webAudioPort';

type FakeSource = {
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
};

function makeFakeAudioContextEnv(initialState: AudioContextState = 'running') {
  const sources: FakeSource[] = [];
  const nodes: { disconnect: ReturnType<typeof vi.fn> }[] = [];
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });
  const makeNode = () => {
    const n = { connect: vi.fn(), disconnect: vi.fn() };
    nodes.push(n);
    return n;
  };
  const makeSource = () => {
    const n = makeNode();
    const s = {
      ...n,
      start: vi.fn(),
      stop: vi.fn(),
      onended: null,
      loop: false,
      type: 'sine',
      buffer: null,
      frequency: param(),
    };
    sources.push(s);
    return s;
  };
  const ctx = {
    state: initialState,
    currentTime: 0,
    sampleRate: 8000,
    destination: { connect: vi.fn(), disconnect: vi.fn() },
    resume: vi.fn(() => {
      ctx.state = 'running';
      return Promise.resolve();
    }),
    createOscillator: vi.fn(makeSource),
    createBufferSource: vi.fn(makeSource),
    createGain: vi.fn(() => ({ ...makeNode(), gain: param() })),
    createBiquadFilter: vi.fn(() => ({ ...makeNode(), type: 'lowpass', frequency: param(), Q: param() })),
    createBuffer: vi.fn((_c: number, length: number) => ({ getChannelData: () => new Float32Array(length) })),
  };
  const factory = vi.fn(() => ctx as unknown as AudioContext);
  const immediateStops = (s: FakeSource) => s.stop.mock.calls.filter((call) => call.length === 0).length;
  return { ctx, factory, sources, nodes, immediateStops };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('createBrowserClock', () => {
  test('reads performance.now, setTimeout and clearTimeout from globalThis at call time, not import time', () => {
    const clock = createBrowserClock();

    // Replace globals AFTER importing presentation.ts and creating the clock
    // (as Playwright page.clock does at runtime).
    let fakeNow = 1234.5;
    const perfSpy = vi.spyOn(globalThis.performance, 'now').mockImplementation(() => fakeNow);

    const scheduled: { id: number; cb: () => void; delay: number | undefined }[] = [];
    const cleared: number[] = [];
    let nextId = 700;
    const setTimeoutSpy = vi
      .spyOn(globalThis, 'setTimeout')
      .mockImplementation(((cb: () => void, delay?: number) => {
        const id = nextId++;
        scheduled.push({ id, cb, delay });
        return id as unknown as ReturnType<typeof setTimeout>;
      }) as typeof setTimeout);
    const clearTimeoutSpy = vi
      .spyOn(globalThis, 'clearTimeout')
      .mockImplementation(((id?: ReturnType<typeof setTimeout>) => {
        cleared.push(id as unknown as number);
      }) as typeof clearTimeout);

    expect(clock.now()).toBe(1234.5);
    fakeNow = 5678.25;
    expect(clock.now()).toBe(5678.25);
    expect(perfSpy).toHaveBeenCalledTimes(2);

    const fired = vi.fn();
    const handle = clock.setTimer(450, fired);
    expect(setTimeoutSpy).toHaveBeenCalledTimes(1);
    expect(scheduled).toHaveLength(1);
    expect(scheduled[0].delay).toBe(450);

    // Cancelling invokes globalThis.clearTimeout at call time and is idempotent.
    handle.cancel();
    handle.cancel();
    expect(clearTimeoutSpy).toHaveBeenCalledTimes(1);
    expect(cleared).toEqual([700]);
    // Even if an already-cancelled callback were invoked externally, cb is not called.
    scheduled[0].cb();
    expect(fired).not.toHaveBeenCalled();

    // Firing clears active state so a later cancel does not call clearTimeout.
    const firedSecond = vi.fn();
    const second = clock.setTimer(200, firedSecond);
    expect(scheduled).toHaveLength(2);
    scheduled[1].cb();
    expect(firedSecond).toHaveBeenCalledTimes(1);
    second.cancel();
    expect(clearTimeoutSpy).toHaveBeenCalledTimes(1);
  });

  test('follows Vitest fake timers installed after clock creation', () => {
    const clock = createBrowserClock();
    vi.useFakeTimers();

    const start = clock.now();
    const log: string[] = [];
    const h1 = clock.setTimer(300, () => log.push('first'));
    clock.setTimer(100, () => log.push('second'));

    vi.advanceTimersByTime(100);
    expect(clock.now() - start).toBe(100);
    expect(log).toEqual(['second']);

    h1.cancel();
    vi.advanceTimersByTime(500);
    expect(log).toEqual(['second']);
  });
});

describe('createPresentation', () => {
  test('wires PresentationController with contract, pause, writers, browser clock and default Web Audio port without touching ContractReset', () => {
    vi.useFakeTimers();
    const store = createStore(reachAllSolved());
    const { channel, writers } = createInteractionChannel(store);
    const pressureSetSpy = vi.spyOn(writers.pressure, 'set');
    const stepSetSpy = vi.spyOn(writers.step, 'set');

    const presentation = createPresentation({ store, channel, writers });
    expect(presentation.pause).toBe(channel.pause);
    expect(presentation.presentationClock.current()).toBeNull();
    expect(presentation.presentationClock.elapsedMs()).toBe(0);

    const runId = getRunIdentity(store.getState());
    store.dispatch(pressReconstruct());

    // SCARE_05 starts the rewind sequence synchronously at step 0 (`cut`).
    expect(channel.presentationContract.getStep(runId)).toEqual({
      kind: 'rewind',
      index: 0,
      status: 'running',
    });
    expect(presentation.presentationClock.current()).toEqual({ runId, kind: 'rewind' });
    expect(stepSetSpy).toHaveBeenCalled();

    // Advance through rewind (4000ms) -> done; without AudioContext in Node, Web Audio port stays silent safely.
    vi.advanceTimersByTime(4000);
    expect(channel.presentationContract.getStep(runId)).toEqual({
      kind: 'rewind',
      index: 5,
      status: 'done',
    });
    expect(pressureSetSpy).not.toHaveBeenCalled();

    // Advance into Beat 4 (plays messagePing, phoneVibrate, ringtone cues through default Web Audio port).
    store.dispatch(confirmTestDeposit());
    vi.advanceTimersByTime(900);
    store.dispatch(advanceBeat());
    vi.advanceTimersByTime(4400);
    store.dispatch(advanceBeat());
    vi.advanceTimersByTime(5200);
    store.dispatch(advanceBeat());
    expect(getPhoneActions(store.getState())?.enabled).toBe(false);
    expect(pressureSetSpy).toHaveBeenCalledTimes(1);
    expect(pressureSetSpy).toHaveBeenCalledWith(runId, { on: true, periodMs: 450 });
    vi.advanceTimersByTime(6000);
    expect(getPhoneActions(store.getState())?.enabled).toBe(true);
    expect(pressureSetSpy).toHaveBeenCalledTimes(1);

    // Run change resets the contract through createInteractionChannel, and presentation cancels its own state
    // with zero pressure writes on confirmRestart().
    store.dispatch(requestRestart());
    store.dispatch(confirmRestart());
    const nextRunId = getRunIdentity(store.getState());
    expect(nextRunId).not.toBe(runId);
    expect(pressureSetSpy).toHaveBeenCalledTimes(1);
    expect(channel.presentationContract.getPressure(nextRunId)).toEqual({ on: false });
    expect(channel.presentationContract.getStep(nextRunId)).toBeNull();
    expect(presentation.presentationClock.current()).toBeNull();

    presentation.dispose();
  });

  test('writes Beat 4 pressure on at beat4.enter, off synchronously on choose, and nothing on proceedFromConsequence', () => {
    vi.useFakeTimers();
    const store = createStore(reachAllSolved());
    const { channel, writers } = createInteractionChannel(store);
    const pressureSetSpy = vi.spyOn(writers.pressure, 'set');
    const presentation = createPresentation({ store, channel, writers });
    const runId = getRunIdentity(store.getState());

    store.dispatch(pressReconstruct());
    vi.advanceTimersByTime(4000);
    store.dispatch(confirmTestDeposit());
    vi.advanceTimersByTime(900);
    store.dispatch(advanceBeat());
    vi.advanceTimersByTime(4400);
    store.dispatch(advanceBeat());
    vi.advanceTimersByTime(5200);
    store.dispatch(advanceBeat());
    vi.advanceTimersByTime(6000);

    expect(pressureSetSpy.mock.calls).toEqual([[runId, { on: true, periodMs: 450 }]]);

    pressureSetSpy.mockClear();
    store.dispatch(choose('ANSWER'));
    expect(pressureSetSpy.mock.calls).toEqual([[runId, { on: false }]]);

    pressureSetSpy.mockClear();
    store.dispatch(proceedFromConsequence());
    expect(pressureSetSpy).not.toHaveBeenCalled();

    presentation.dispose();
  });

  test('default audio is createWebAudioPort: silent before gesture, synthesizes cues after gesture, and cleans up on dispose()', () => {
    vi.useFakeTimers();
    const fake = makeFakeAudioContextEnv('suspended');
    const listeners = new Map<string, Set<() => void>>();

    vi.stubGlobal(
      'addEventListener',
      vi.fn((type: string, fn: () => void) => {
        let set = listeners.get(type);
        if (set === undefined) {
          set = new Set();
          listeners.set(type, set);
        }
        set.add(fn);
      }),
    );
    vi.stubGlobal(
      'removeEventListener',
      vi.fn((type: string, fn: () => void) => {
        listeners.get(type)?.delete(fn);
      }),
    );
    const AudioContextStub = vi.fn(function AudioContextMock() {
      return fake.ctx;
    });
    vi.stubGlobal('AudioContext', AudioContextStub);

    const store = createStore(reachAllSolved());
    const { channel, writers } = createInteractionChannel(store);
    const presentation = createPresentation({ store, channel, writers });

    // Before the first gesture, AudioContext is not constructed even when SCARE_05 starts `rewindCassette`.
    store.dispatch(pressReconstruct());
    expect(AudioContextStub).not.toHaveBeenCalled();
    expect(fake.sources).toHaveLength(0);

    // First Player gesture unlocks and resumes AudioContext, then removes listeners.
    for (const fn of [...(listeners.get('pointerdown') ?? [])]) fn();
    expect(AudioContextStub).toHaveBeenCalledTimes(1);
    expect(fake.ctx.resume).toHaveBeenCalledTimes(1);
    expect(listeners.get('pointerdown')?.size ?? 0).toBe(0);
    expect(listeners.get('keydown')?.size ?? 0).toBe(0);
    expect(listeners.get('click')?.size ?? 0).toBe(0);

    // Reaching `breath` (@1000ms) plays `heavyBreathing` through the default Web Audio port.
    vi.advanceTimersByTime(1000);
    expect(fake.sources.length).toBe(CUE_RECIPES.heavyBreathing.segments.length);

    // Pause stops active audio immediately; resume schedules remaining breath segments.
    vi.advanceTimersByTime(300);
    channel.pause.open();
    for (const src of fake.sources) expect(fake.immediateStops(src)).toBe(1);
    const countWhilePaused = fake.sources.length;
    vi.advanceTimersByTime(2000);
    expect(fake.sources.length).toBe(countWhilePaused);

    channel.pause.close();
    expect(fake.sources.length).toBeGreaterThan(countWhilePaused);

    // Dispose stops active audio immediately.
    presentation.dispose();
    for (const src of fake.sources) expect(fake.immediateStops(src)).toBe(1);
  });

  test('drives all 7 cues deterministically with FakeClock and createWebAudioPort, stopping all audio on Restart', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const clock = createFakeClock();
    const fake = makeFakeAudioContextEnv('running');
    const audio = createWebAudioPort({ clock, createContext: fake.factory, gestureTarget: null });
    audio.unlock();

    const store = createStore(reachAllSolved());
    const { channel, writers } = createInteractionChannel(store);
    const presentation = createPresentation({ store, channel, writers, clock, audio });

    // Rewind: rewindCassette (@0) + heavyBreathing (@1000)
    store.dispatch(pressReconstruct());
    expect(fake.sources.length).toBe(CUE_RECIPES.rewindCassette.segments.length);
    clock.advance(1000);
    expect(fake.sources.length).toBe(
      CUE_RECIPES.rewindCassette.segments.length + CUE_RECIPES.heavyBreathing.segments.length,
    );
    clock.advance(3000);

    // Beat 1: ting
    const beforeTing = fake.sources.length;
    store.dispatch(confirmTestDeposit());
    expect(fake.sources.length - beforeTing).toBe(CUE_RECIPES.ting.segments.length);
    clock.advance(900);

    // Beat 2: 4x (messagePing + phoneVibrate)
    const beforeBeat2 = fake.sources.length;
    store.dispatch(advanceBeat());
    clock.advance(4400);
    const perMessage = CUE_RECIPES.messagePing.segments.length + CUE_RECIPES.phoneVibrate.segments.length;
    expect(fake.sources.length - beforeBeat2).toBe(perMessage * 4);

    // Beat 3: frozenThud (@2200)
    const beforeBeat3 = fake.sources.length;
    store.dispatch(advanceBeat());
    clock.advance(5200);
    expect(fake.sources.length - beforeBeat3).toBe(CUE_RECIPES.frozenThud.segments.length);

    // Beat 4: 3x (messagePing + phoneVibrate) + looping ringtone (@5400)
    const beforeBeat4 = fake.sources.length;
    store.dispatch(advanceBeat());
    clock.advance(6000);
    expect(fake.sources.length - beforeBeat4).toBe(perMessage * 3 + CUE_RECIPES.ringtone.segments.length);

    // Ringtone loops while Beat 4 waits for a choice.
    const afterSettled = fake.sources.length;
    clock.advance(CUE_RECIPES.ringtone.durationMs);
    expect(fake.sources.length).toBe(afterSettled + CUE_RECIPES.ringtone.segments.length);

    // Restart stops every live sound and cancels the ringtone loop.
    const beforeRestart = fake.sources.length;
    store.dispatch(requestRestart());
    store.dispatch(confirmRestart());
    for (const src of fake.sources) expect(fake.immediateStops(src)).toBe(1);
    clock.advance(CUE_RECIPES.ringtone.durationMs * 3);
    expect(fake.sources.length).toBe(beforeRestart);
    expect(fetchSpy).not.toHaveBeenCalled();

    presentation.dispose();
    audio.dispose();
  });

  test('dispose cancels pending timers and writes nothing to the contract', () => {
    vi.useFakeTimers();
    const store = createStore(reachAllSolved());
    const { channel, writers } = createInteractionChannel(store);
    const presentation = createPresentation({ store, channel, writers });
    const runId = getRunIdentity(store.getState());

    store.dispatch(pressReconstruct());
    const stepBefore = channel.presentationContract.getStep(runId);
    expect(stepBefore?.status).toBe('running');

    const stepSetSpy = vi.spyOn(writers.step, 'set');
    presentation.dispose();
    vi.advanceTimersByTime(10000);
    expect(stepSetSpy).not.toHaveBeenCalled();
    expect(channel.presentationContract.getStep(runId)).toBe(stepBefore);
  });
});
