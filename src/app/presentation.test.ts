// Browser Clock port and createPresentation factory (rewind-and-debrief/6.1).
import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  advanceBeat,
  confirmRestart,
  confirmTestDeposit,
  createStore,
  getPhoneActions,
  getRunIdentity,
  pressReconstruct,
  requestRestart,
} from '../engine';
import { reachAllSolved } from '../engine/__fixtures__/reach';
import { createInteractionChannel } from '../interaction/channel';
import { createBrowserClock, createPresentation } from './presentation';

afterEach(() => {
  vi.useRealTimers();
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
  test('wires PresentationController with contract, pause, writers, browser clock and silent RD-M1 audio without touching ContractReset', () => {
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

    // Advance through rewind (4000ms) -> done; RD-M1 writes no pressure and plays silent audio.
    vi.advanceTimersByTime(4000);
    expect(channel.presentationContract.getStep(runId)).toEqual({
      kind: 'rewind',
      index: 5,
      status: 'done',
    });
    expect(pressureSetSpy).not.toHaveBeenCalled();

    // Advance into Beat 4 (which schedules messagePing, phoneVibrate, ringtone cues on silent AudioPort).
    store.dispatch(confirmTestDeposit());
    vi.advanceTimersByTime(900);
    store.dispatch(advanceBeat());
    vi.advanceTimersByTime(4400);
    store.dispatch(advanceBeat());
    vi.advanceTimersByTime(5200);
    store.dispatch(advanceBeat());
    expect(getPhoneActions(store.getState())?.enabled).toBe(false);
    vi.advanceTimersByTime(6000);
    expect(getPhoneActions(store.getState())?.enabled).toBe(true);
    expect(pressureSetSpy).not.toHaveBeenCalled();

    // Run change resets the contract through createInteractionChannel, and presentation cancels its own state.
    store.dispatch(requestRestart());
    store.dispatch(confirmRestart());
    const nextRunId = getRunIdentity(store.getState());
    expect(nextRunId).not.toBe(runId);
    expect(channel.presentationContract.getStep(nextRunId)).toBeNull();
    expect(presentation.presentationClock.current()).toBeNull();

    presentation.dispose();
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
