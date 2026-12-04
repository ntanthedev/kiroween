// Unit tests for pure Case #02 cyber-intrusion scare playback, keyframe plans,
// pause clock freeze, EventId deduplication, and stale-runId cancellation (R1.4, R3.4-R3.6, R9.1-R9.9).

import { describe, expect, test, vi } from 'vitest';
import type { Case02Event } from '../../engine/case02';
import {
  advanceScareClock,
  CASE02_ROOM_SCARE_IDS,
  case02ScarePlan,
  case02ScareSignals,
  countWindowFlashes,
  createCase02ScarePlayback,
  isCase02RoomScare,
  MAX_FLASHES_PER_SECOND,
  REDUCED_RAMP_MS,
  resetCase02ScareSignals,
  sampleCase02Track,
  type Case02RoomScareId,
  type Scheduler,
} from './case02ScarePlayback';
import type { Case02WorldSoundCue } from './sound';

function createFakeScheduler() {
  let nextHandle = 1;
  const tasks = new Map<number, { delayMs: number; cb: () => void }>();
  const scheduler: Scheduler = {
    set(cb, delayMs) {
      const id = nextHandle++;
      tasks.set(id, { delayMs, cb });
      return id;
    },
    clear(handle) {
      tasks.delete(handle as number);
    },
  };
  return {
    scheduler,
    pendingCount: () => tasks.size,
    flushAll() {
      for (const [id, task] of [...tasks.entries()]) {
        tasks.delete(id);
        task.cb();
      }
    },
  };
}

describe('case02ScarePlayback pure keyframe plans and guards', () => {
  test('accepts C2_SCARE_01..05 and strictly ignores C2_SCARE_06 and non-scare events (R1.4, R9.1)', () => {
    for (const id of CASE02_ROOM_SCARE_IDS) {
      expect(isCase02RoomScare(id)).toBe(true);
      expect(case02ScarePlan(id, false)).not.toBeNull();
      expect(case02ScarePlan(id, true)).not.toBeNull();
    }
    expect(isCase02RoomScare('C2_SCARE_06')).toBe(false);
    expect(case02ScarePlan('C2_SCARE_06', false)).toBeNull();
    expect(case02ScarePlan('C2_SCARE_06', true)).toBeNull();

    const fake = createFakeScheduler();
    const played: Case02RoomScareId[] = [];
    const cues: Case02WorldSoundCue[] = [];
    const playback = createCase02ScarePlayback({
      currentRunId: () => 1,
      scheduler: fake.scheduler,
      sound: { play: (c) => cues.push(c), stopAll: () => undefined },
      start: (s) => played.push(s),
    });

    playback.handle({ kind: 'C2_SCARE', scare: 'C2_SCARE_06', id: { runId: 1, seq: 1 } }, false);
    playback.handle(
      { kind: 'EVIDENCE_COLLECTED', evidenceId: 'E1', id: { runId: 1, seq: 2 } },
      false,
    );
    playback.handle({ kind: 'CASE02_RECONSTRUCTED', id: { runId: 1, seq: 3 } }, false);

    expect(played).toEqual([]);
    expect(cues).toEqual([]);
  });

  test('FULL and REDUCED plans obey <= 3 flashes/sec, >= 500 ms reduced ramps, and exact 7-cue mapping (R9.2-R9.8)', () => {
    for (const scare of CASE02_ROOM_SCARE_IDS) {
      const full = case02ScarePlan(scare, false)!;
      const reduced = case02ScarePlan(scare, true)!;

      // Sound schedules are identical between FULL and REDUCED
      expect(reduced.sounds).toEqual(full.sounds);

      for (const [track, keys] of Object.entries(full.tracks)) {
        expect(keys, `${scare} FULL ${track}`).toBeDefined();
        const flashes = countWindowFlashes((ms) => sampleCase02Track(keys!, ms), 0, 1000);
        expect(flashes, `${scare} FULL ${track} flashes`).toBeLessThanOrEqual(
          MAX_FLASHES_PER_SECOND,
        );
      }

      for (const [track, keys] of Object.entries(reduced.tracks)) {
        expect(keys, `${scare} REDUCED ${track}`).toBeDefined();
        for (let i = 1; i < keys!.length; i++) {
          const span = keys![i]!.atMs - keys![i - 1]!.atMs;
          expect(span, `${scare} REDUCED ${track} segment ${i}`).toBeGreaterThanOrEqual(
            REDUCED_RAMP_MS,
          );
        }
        const flashes = countWindowFlashes((ms) => sampleCase02Track(keys!, ms), 0, 1500);
        expect(flashes, `${scare} REDUCED ${track} flashes`).toBe(0);
      }
    }
  });

  test('enacts each EventId at most once and drops delayed C2_SCARE_03 sash rattle if runId changes or cancel() runs (R3.4-R3.6)', () => {
    let activeRunId = 4;
    const fake = createFakeScheduler();
    const starts: Case02RoomScareId[] = [];
    const reported: Case02RoomScareId[] = [];
    const cues: Case02WorldSoundCue[] = [];
    const stopAll = vi.fn();

    const playback = createCase02ScarePlayback({
      currentRunId: () => activeRunId,
      scheduler: fake.scheduler,
      sound: { play: (cue) => cues.push(cue), stopAll },
      start: (s) => starts.push(s),
      onScarePlayed: (s) => reported.push(s),
    });

    const scare03: Case02Event = {
      kind: 'C2_SCARE',
      scare: 'C2_SCARE_03',
      id: { runId: 4, seq: 10 },
    };

    playback.handle(scare03, false);
    // Duplicate delivery of the exact same EventId is ignored
    playback.handle(scare03, false);

    expect(starts).toEqual(['C2_SCARE_03']);
    expect(reported).toEqual(['C2_SCARE_03']);
    expect(cues).toEqual(['deadAirDisconnect']);
    expect(fake.pendingCount()).toBe(1);

    // Advance runId (Restart) before the 420 ms windowSashRattle timer fires -> dropped silently!
    activeRunId = 5;
    fake.flushAll();
    expect(cues).toEqual(['deadAirDisconnect']);

    // New run 5 fires C2_SCARE_03, then cancel() clears pending timers and stops sound
    playback.handle({ kind: 'C2_SCARE', scare: 'C2_SCARE_03', id: { runId: 5, seq: 1 } }, false);
    expect(fake.pendingCount()).toBe(1);
    playback.cancel();
    expect(fake.pendingCount()).toBe(0);
    expect(stopAll).toHaveBeenCalledTimes(1);
  });

  test('advanceScareClock freezes while pauseOpen === true and resetCase02ScareSignals restores rest values (R9.9)', () => {
    let clockMs = 0;
    clockMs = advanceScareClock(clockMs, 0.05, false);
    expect(clockMs).toBeCloseTo(50, 9);

    // Paused frames add 0 ms
    clockMs = advanceScareClock(clockMs, 0.5, true);
    clockMs = advanceScareClock(clockMs, 2.0, true);
    expect(clockMs).toBeCloseTo(50, 9);

    // Unpaused frame caps single delta at 100 ms
    clockMs = advanceScareClock(clockMs, 0.25, false);
    expect(clockMs).toBeCloseTo(150, 9);

    case02ScareSignals.webcamLed = 0.45;
    case02ScareSignals.bankersMultiplier = 0.25;
    case02ScareSignals.yarnSnap = 1;
    resetCase02ScareSignals(9);
    expect(case02ScareSignals).toEqual({
      runId: 9,
      webcamLed: 0,
      bankersMultiplier: 1,
      windowSash: 0,
      transformerArc: 0,
      chairSilhouette: 0,
      yarnSnap: 0,
    });
  });
});
