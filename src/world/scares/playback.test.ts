import { describe, expect, test } from 'vitest';
import {
  SCARE_IDS,
  closeObj01Closeup,
  confirmRestart,
  createStore,
  getRunIdentity,
  openObj01Closeup,
  openThread,
  pickUpLoanNote,
  requestRestart,
  type EngineEvent,
  type EngineStore,
  type ScareId,
} from '../../engine';
import { reachAct1, reachPhoneUnlocked } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { WorldSound, WorldSoundCue } from '../sound';
import {
  DARKEN_LEVEL,
  FLASH_MIN_RISE,
  FLASH_RISE_MS,
  KNOCK_DELAY_MS,
  MAX_FLASHES_PER_SECOND,
  REDUCED_RAMP_MS,
  TUBE_DIM,
  createPlaybackGuard,
  createScarePlayback,
  sampleTrack,
  scarePlan,
  scareTracks,
  type Keyframe,
  type Scheduler,
  type WorldScareId,
} from './playback';

/** A scheduler driven by hand: `advance(ms)` runs the parts that fall due. */
function fakeScheduler() {
  let now = 0;
  let nextHandle = 1;
  const timers = new Map<number, { due: number; run: () => void }>();
  const scheduler: Scheduler = {
    set(run, delayMs) {
      const handle = nextHandle;
      nextHandle += 1;
      timers.set(handle, { due: now + delayMs, run });
      return handle;
    },
    clear(handle) {
      timers.delete(handle as number);
    },
  };
  return {
    scheduler,
    size: () => timers.size,
    advance(ms: number) {
      now += ms;
      for (const [handle, timer] of [...timers]) {
        if (timer.due <= now && timers.has(handle)) {
          timers.delete(handle);
          timer.run();
        }
      }
    },
  };
}

function fakeSound() {
  const played: WorldSoundCue[] = [];
  let stops = 0;
  const sound: WorldSound = {
    play: (cue) => void played.push(cue),
    stopAll: () => {
      stops += 1;
    },
  };
  return { sound, played, stops: () => stops };
}

/** The playback wired to a real store, the way `SceneScares` wires it. */
function wire(store: EngineStore, options: { reduce?: boolean } = {}) {
  const timers = fakeScheduler();
  const out = fakeSound();
  const started: WorldScareId[] = [];
  const marker: WorldScareId[] = [];
  const playback = createScarePlayback({
    currentRunId: () => getRunIdentity(store.getState()),
    scheduler: timers.scheduler,
    sound: out.sound,
    start: (scare) => void started.push(scare),
    onScarePlayed: (scare) => void marker.push(scare),
  });
  const unsubscribe = store.subscribeEvents((event) => playback.handle(event, options.reduce ?? false));
  return { playback, timers, out, started, marker, unsubscribe };
}

const scareEvent = (scare: ScareId, runId: number, seq: number): EngineEvent => ({
  kind: 'SCARE',
  scare,
  id: { runId, seq },
});

const worldScares: readonly WorldScareId[] = ['SCARE_01', 'SCARE_02', 'SCARE_04'];

/** Times at which a track rises by `FLASH_MIN_RISE` or more within `FLASH_RISE_MS` (R23.6). */
function flashTimes(keys: readonly Keyframe[]): number[] {
  const times: number[] = [];
  for (let i = 1; i < keys.length; i += 1) {
    const rise = keys[i].value - keys[i - 1].value;
    if (rise >= FLASH_MIN_RISE && keys[i].atMs - keys[i - 1].atMs <= FLASH_RISE_MS) times.push(keys[i].atMs);
  }
  return times;
}

function maxInAnySecond(times: readonly number[]): number {
  return Math.max(0, ...times.map((t) => times.filter((u) => u >= t && u < t + 1000).length));
}

describe('once-per-event playback (R3.6)', () => {
  test('a duplicate delivery of one EventId plays once', () => {
    const store = createStore(reachAct1());
    const { playback, out, started, marker } = wire(store);
    const event = scareEvent('SCARE_01', getRunIdentity(store.getState()), 7);
    playback.handle(event, false);
    playback.handle(event, false);
    expect(started).toEqual(['SCARE_01']);
    expect(marker).toEqual(['SCARE_01']);
    expect(out.played).toEqual(['fluorescentBuzz', 'louderClockTick']);
  });

  test('the real store: closing the passbook plays SCARE_01 once, and a second close plays nothing more', () => {
    const store = createStore(reachAct1());
    const { out, started } = wire(store);
    store.dispatch(openObj01Closeup());
    store.dispatch(closeObj01Closeup());
    store.dispatch(openObj01Closeup());
    store.dispatch(closeObj01Closeup());
    expect(started).toEqual(['SCARE_01']);
    expect(out.played).toEqual(['fluorescentBuzz', 'louderClockTick']);
  });

  test('the real store: the loan note plays SCARE_02 with thunder, then the rattle', () => {
    const store = createStore(reachAct1());
    const { timers, out, started } = wire(store);
    store.dispatch(pickUpLoanNote());
    expect(started).toEqual(['SCARE_02']);
    expect(out.played).toEqual([]);
    timers.advance(300);
    expect(out.played).toEqual(['lowThunder']);
    timers.advance(200);
    expect(out.played).toEqual(['lowThunder', 'windowRattle']);
  });

  test('SCARE_03 and SCARE_05 do nothing, and no other event kind does either (R1.4)', () => {
    const store = createStore(reachAct1());
    const { playback, timers, out, started, marker } = wire(store);
    const runId = getRunIdentity(store.getState());
    playback.handle(scareEvent('SCARE_03', runId, 1), false);
    playback.handle(scareEvent('SCARE_05', runId, 2), false);
    playback.handle({ kind: 'CLUE_COLLECTED', clueId: 'CLUE_01', id: { runId, seq: 3 } }, false);
    expect(started).toEqual([]);
    expect(marker).toEqual([]);
    expect(out.played).toEqual([]);
    expect(timers.size()).toBe(0);
  });

  test('every scare id has a plan only for the three this module plays', () => {
    for (const scare of SCARE_IDS) {
      const expected = worldScares.includes(scare as WorldScareId);
      expect(scarePlan(scare, false) !== null).toBe(expected);
      expect(scarePlan(scare, true) !== null).toBe(expected);
    }
  });

  test('an event of another Run is dropped when it arrives (R3.9)', () => {
    const store = createStore(reachAct1());
    const { playback, out, started, marker } = wire(store);
    const runId = getRunIdentity(store.getState());
    playback.handle(scareEvent('SCARE_01', runId + 1, 0), false);
    expect(started).toEqual([]);
    expect(marker).toEqual([]);
    expect(out.played).toEqual([]);
  });
});

describe('delayed parts and Run changes (R3.7, R3.9, R3.10, D-6)', () => {
  test('SCARE_04 darkens at once and knocks 3 s later in the same Run', () => {
    const store = createStore(reachPhoneUnlocked());
    const { timers, out, started } = wire(store);
    store.dispatch(openThread(2));
    expect(started).toEqual(['SCARE_04']);
    expect(out.played).toEqual([]);
    timers.advance(KNOCK_DELAY_MS - 1);
    expect(out.played).toEqual([]);
    timers.advance(1);
    expect(out.played).toEqual(['doorKnocks']);
  });

  test('a knock due after a Restart is dropped, with no sound and no output (R3.9)', () => {
    const store = createStore(reachPhoneUnlocked());
    const { timers, out } = wire(store);
    const before = getRunIdentity(store.getState());
    store.dispatch(openThread(2));
    expect(timers.size()).toBe(1);
    // The Run changes but nothing cancels the timer: the guard alone drops the knock.
    store.dispatch(requestRestart());
    store.dispatch(confirmRestart());
    expect(getRunIdentity(store.getState())).not.toBe(before);
    timers.advance(KNOCK_DELAY_MS + 500);
    expect(out.played).toEqual([]);
    expect(timers.size()).toBe(0);
  });

  test('the cleanup registered through channel.onRunReset cancels the pending knock on a Run change (R3.10)', () => {
    const store = createStore(reachPhoneUnlocked());
    const { channel } = createInteractionChannel(store);
    const { playback, timers, out } = wire(store);
    channel.onRunReset(() => playback.cancel());
    store.dispatch(openThread(2));
    expect(timers.size()).toBe(1);
    expect(out.stops()).toBe(0);
    store.dispatch(requestRestart());
    store.dispatch(confirmRestart());
    expect(timers.size()).toBe(0);
    expect(out.stops()).toBe(1);
    timers.advance(KNOCK_DELAY_MS + 500);
    expect(out.played).toEqual([]);
  });

  test('cancel forgets the played ids so a new Run starts clean', () => {
    const store = createStore(reachAct1());
    const { playback, started } = wire(store);
    const runId = getRunIdentity(store.getState());
    playback.handle(scareEvent('SCARE_01', runId, 0), false);
    playback.cancel();
    playback.handle(scareEvent('SCARE_01', runId, 0), false);
    expect(started).toEqual(['SCARE_01', 'SCARE_01']);
  });

  test('the guard drops a delayed part whose Run differs at the moment it acts, and counts pending parts', () => {
    const timers = fakeScheduler();
    let run = 1;
    const guard = createPlaybackGuard({ currentRunId: () => run, scheduler: timers.scheduler });
    const fired: string[] = [];
    expect(guard.accept({ runId: 1, seq: 0 })).toBe(true);
    guard.later({ runId: 1, seq: 0 }, 100, () => fired.push('same run'));
    guard.later({ runId: 1, seq: 0 }, 200, () => fired.push('after change'));
    expect(guard.pending()).toBe(2);
    timers.advance(100);
    run = 2;
    timers.advance(100);
    expect(fired).toEqual(['same run']);
    expect(guard.pending()).toBe(0);
    expect(guard.accept({ runId: 1, seq: 1 })).toBe(false);
  });

  test('cancelAll cancels every pending part', () => {
    const timers = fakeScheduler();
    const guard = createPlaybackGuard({ currentRunId: () => 1, scheduler: timers.scheduler });
    let fired = 0;
    guard.later({ runId: 1, seq: 0 }, 100, () => void (fired += 1));
    guard.later({ runId: 1, seq: 1 }, 300, () => void (fired += 1));
    guard.cancelAll();
    expect(guard.pending()).toBe(0);
    timers.advance(1000);
    expect(fired).toBe(0);
  });
});

describe('Reduce effects (R23.5, R23.10)', () => {
  test('both values start the same tracks at the same moment with the same sounds', () => {
    for (const scare of worldScares) {
      const full = scarePlan(scare, false);
      const reduced = scarePlan(scare, true);
      expect(full).not.toBeNull();
      expect(reduced).not.toBeNull();
      expect(Object.keys(reduced?.tracks ?? {}).sort()).toEqual(Object.keys(full?.tracks ?? {}).sort());
      expect(Object.keys(full?.tracks ?? {}).sort()).toEqual([...scareTracks(scare)].sort());
      expect(reduced?.sounds).toEqual(full?.sounds);
      for (const keys of Object.values(reduced?.tracks ?? {})) expect(keys[0].atMs).toBe(0);
    }
  });

  test('the same sounds play at the same moments with Reduce effects on', () => {
    const store = createStore(reachPhoneUnlocked());
    const { timers, out } = wire(store, { reduce: true });
    store.dispatch(openThread(2));
    timers.advance(KNOCK_DELAY_MS);
    expect(out.played).toEqual(['doorKnocks']);
  });

  test('with Reduce effects on, every change takes at least 0.5 s and nothing flashes', () => {
    for (const scare of worldScares) {
      for (const keys of Object.values(scarePlan(scare, true)?.tracks ?? {})) {
        expect(flashTimes(keys)).toEqual([]);
        for (let i = 1; i < keys.length; i += 1) {
          expect(keys[i].atMs - keys[i - 1].atMs).toBeGreaterThanOrEqual(REDUCED_RAMP_MS);
        }
      }
    }
  });

  test('SCARE_01 ends dim in both values, and SCARE_04 darkens to the same level', () => {
    for (const reduce of [false, true]) {
      const tube = scarePlan('SCARE_01', reduce)?.tracks.tube ?? [];
      expect(sampleTrack(tube, 100000)).toBe(TUBE_DIM);
      const darken = scarePlan('SCARE_04', reduce)?.tracks.darken ?? [];
      expect(sampleTrack(darken, 100000)).toBe(DARKEN_LEVEL);
      expect(sampleTrack(darken, 0)).toBe(0);
    }
  });
});

describe('flash schedule (R23.6)', () => {
  test('SCARE_01 flickers twice, then stays dim', () => {
    const tube = scarePlan('SCARE_01', false)?.tracks.tube ?? [];
    expect(flashTimes(tube)).toHaveLength(2);
    expect(sampleTrack(tube, 0)).toBe(1);
    expect(sampleTrack(tube, 60)).toBeLessThan(0.2);
    expect(sampleTrack(tube, 300)).toBe(1);
    expect(sampleTrack(tube, 480)).toBeLessThan(0.2);
    expect(sampleTrack(tube, 700)).toBe(1);
    expect(sampleTrack(tube, 5000)).toBe(TUBE_DIM);
  });

  test('no plan exceeds three flashes in any one-second period, even the three started together', () => {
    const all: number[] = [];
    for (const reduce of [false, true]) {
      for (const scare of worldScares) {
        const times = Object.values(scarePlan(scare, reduce)?.tracks ?? {}).flatMap(flashTimes);
        expect(maxInAnySecond(times)).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
        if (!reduce) all.push(...times);
      }
    }
    expect(maxInAnySecond(all)).toBeLessThanOrEqual(MAX_FLASHES_PER_SECOND);
  });

  test('each plan has increasing key times starting at 0, and values stay in 0..1', () => {
    for (const reduce of [false, true]) {
      for (const scare of worldScares) {
        for (const keys of Object.values(scarePlan(scare, reduce)?.tracks ?? {})) {
          expect(keys[0].atMs).toBe(0);
          for (let i = 1; i < keys.length; i += 1) expect(keys[i].atMs).toBeGreaterThan(keys[i - 1].atMs);
          for (const key of keys) {
            expect(key.value).toBeGreaterThanOrEqual(0);
            expect(key.value).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });

  test('sampleTrack interpolates linearly and clamps outside the keys', () => {
    const keys: Keyframe[] = [
      { atMs: 100, value: 0 },
      { atMs: 300, value: 1 },
    ];
    expect(sampleTrack(keys, 0)).toBe(0);
    expect(sampleTrack(keys, 200)).toBeCloseTo(0.5);
    expect(sampleTrack(keys, 999)).toBe(1);
    expect(sampleTrack([], 5)).toBe(0);
  });
});
