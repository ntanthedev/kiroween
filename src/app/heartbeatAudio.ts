// The HeartbeatAudio port that `HeartbeatPlayer` drives (R23.11, DD-14, DD-20). The
// only heartbeat sound of the Game: a synthesized "lub-dub" every `periodMs`, with no
// audio file (R26.3). It is silent until the first gesture (R4.6) because it makes
// sound only through the AudioGate's context. `pause()` holds the time left until the
// next beat and `resume()` continues from it, so a Pause_Menu hold keeps the rhythm.
import type { HeartbeatAudio } from '../ui/effects/HeartbeatPlayer';
import { addTone, createVoiceSet, emptyBuilt, type AudioGate } from './sound';

/** The "dub" follows the "lub" by this long, capped to part of the period. */
const DUB_AFTER_MS = 160;
const MIN_PERIOD_MS = 200;

export type HeartbeatClock = {
  now(): number;
  setTimer(run: () => void, delayMs: number): unknown;
  clearTimer(handle: unknown): void;
};

const realClock: HeartbeatClock = {
  now: () => Date.now(),
  setTimer: (run, delayMs) => globalThis.setTimeout(run, delayMs),
  clearTimer: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export function createHeartbeatAudio(gate: AudioGate, clock: HeartbeatClock = realClock): HeartbeatAudio {
  const voices = createVoiceSet();
  let status: 'idle' | 'running' | 'paused' = 'idle';
  let periodMs = MIN_PERIOD_MS;
  let timer: unknown = null;
  let nextBeatAt = 0;
  let heldRemainingMs = 0;

  function beat(): void {
    const ctx = gate.context();
    if (ctx === null) return;
    const at = ctx.currentTime;
    const built = emptyBuilt();
    addTone(ctx, built, { type: 'sine', hz: 55, at, durationS: 0.16, peak: 0.7 });
    const dubS = Math.min(DUB_AFTER_MS, periodMs * 0.4) / 1000;
    addTone(ctx, built, { type: 'sine', hz: 45, at: at + dubS, durationS: 0.14, peak: 0.5 });
    voices.add(built.sources, built.nodes);
  }

  function schedule(delayMs: number): void {
    nextBeatAt = clock.now() + delayMs;
    timer = clock.setTimer(() => {
      timer = null;
      beat();
      schedule(periodMs);
    }, delayMs);
  }

  function clearTimer(): void {
    if (timer !== null) clock.clearTimer(timer);
    timer = null;
  }

  return {
    start(period) {
      clearTimer();
      voices.stopAll();
      periodMs = Math.max(MIN_PERIOD_MS, period);
      status = 'running';
      beat();
      schedule(periodMs);
    },
    pause() {
      if (status !== 'running') return;
      clearTimer();
      heldRemainingMs = Math.max(0, nextBeatAt - clock.now());
      status = 'paused';
    },
    resume() {
      if (status !== 'paused') return;
      status = 'running';
      schedule(heldRemainingMs);
    },
    stop() {
      clearTimer();
      voices.stopAll();
      status = 'idle';
      heldRemainingMs = 0;
    },
  };
}
