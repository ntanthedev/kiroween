// Browser Web Audio implementation of `AudioPort` (rewind-and-debrief/10.1;
// design "`src/app`" — Web Audio port, R3.1, R6.3, R9.3, R9.12, R9.13, R18.5).
//
// Autoplay lifecycle:
// - No `AudioContext` is created before the Player's first gesture (`pointerdown`,
//   `keydown`, or `click` in capture phase on `globalThis`, or an explicit
//   `unlock()` call in tests).
// - Before unlock (or if context creation / `resume()` fails or is unavailable),
//   `play()` returns a silent `SoundHandle` whose `positionMs` still tracks running
//   time through the injected `Clock`, freezes on `pause()`, continues on `resume()`,
//   and ends on `stop()`.
// - After unlock, `pause()` immediately stops and disconnects live nodes and freezes
//   `positionMs`; `resume()` continues from `positionMs` (re-scheduling remaining
//   segments, or continuing the loop cycle when `loop: true`); `stop()` stops and
//   disconnects nodes immediately.
// - Never throws out of `play()`, `pause()`, `resume()`, or `stop()`, and takes no
//   `reduceEffects` input (R18.5: sounds stay identical with Reduce effects on/off).
import type { AudioPort, Clock, CueId, SoundHandle, TimerHandle } from '../presentation/ports';
import { CUE_RECIPES, disconnectBuilt, scheduleCue, stopBuilt, type CueBuilt } from './cues';

/** Creates the Web Audio context on first gesture, or returns `null` when unavailable. */
export type WebAudioContextFactory = () => AudioContext | null;

/** Minimal EventTarget surface used for first-gesture capture listeners. */
export type GestureEventTarget = {
  addEventListener(type: string, listener: () => void, options?: boolean | AddEventListenerOptions): void;
  removeEventListener(type: string, listener: () => void, options?: boolean | AddEventListenerOptions): void;
};

export type WebAudioPortOptions = {
  /** Clock for `positionMs` and loop timers; defaults to a call-time `globalThis` clock. */
  readonly clock?: Clock;
  /** Factory invoked once on the first Player gesture; defaults to `globalThis.AudioContext`. */
  readonly createContext?: WebAudioContextFactory;
  /**
   * Target receiving capture-phase `pointerdown`, `keydown` and `click` listeners.
   * Defaults to `globalThis` when it exposes `addEventListener`/`removeEventListener`.
   * Pass `null` to skip attaching listeners automatically.
   */
  readonly gestureTarget?: GestureEventTarget | null;
};

export interface WebAudioPort extends AudioPort {
  /** True once a first gesture (or `unlock()`) has run. */
  readonly unlocked: boolean;
  /** Manually performs the first-gesture unlock (idempotent; useful in tests). */
  unlock(): void;
  /** Detaches any gesture listeners and stops all active handles. */
  dispose(): void;
}

const GESTURE_EVENTS = ['pointerdown', 'keydown', 'click'] as const;

function createFallbackClock(): Clock {
  return {
    now(): number {
      return globalThis.performance.now();
    },
    setTimer(delayMs: number, cb: () => void): TimerHandle {
      let active = true;
      const id = globalThis.setTimeout(() => {
        if (!active) return;
        active = false;
        cb();
      }, delayMs);
      return {
        cancel(): void {
          if (!active) return;
          active = false;
          globalThis.clearTimeout(id);
        },
      };
    },
  };
}

function defaultAudioContextFactory(): AudioContext | null {
  const Ctor =
    typeof globalThis.AudioContext === 'function'
      ? globalThis.AudioContext
      : (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return typeof Ctor === 'function' ? new Ctor() : null;
}

function defaultGestureTarget(): GestureEventTarget | null {
  const target = globalThis as unknown as Partial<GestureEventTarget>;
  if (typeof target.addEventListener === 'function' && typeof target.removeEventListener === 'function') {
    return target as GestureEventTarget;
  }
  return null;
}

function isContextOpen(context: AudioContext | null): context is AudioContext {
  if (context === null) return false;
  try {
    return context.state !== 'closed';
  } catch {
    return false;
  }
}

type Voice = { stop(): void };

type ManagedHandle = {
  stop(): void;
  silenceOutput(): void;
};

type HandleState = 'playing' | 'paused' | 'stopped';

export function createWebAudioPort(opts: WebAudioPortOptions = {}): WebAudioPort {
  const clock = opts.clock ?? createFallbackClock();
  const createContext = opts.createContext ?? defaultAudioContextFactory;
  const gestureTarget = opts.gestureTarget === undefined ? defaultGestureTarget() : opts.gestureTarget;

  let ctx: AudioContext | null = null;
  let unlocked = false;
  let disposed = false;
  let listenersAttached = false;
  const liveHandles = new Set<ManagedHandle>();

  const onGesture = (): void => {
    unlock();
  };

  function detachListeners(): void {
    if (!listenersAttached || gestureTarget === null) return;
    listenersAttached = false;
    for (const type of GESTURE_EVENTS) {
      try {
        gestureTarget.removeEventListener(type, onGesture, true);
      } catch {
        // Ignore teardown errors on custom/stubbed targets.
      }
    }
  }

  function silenceAllActiveOutput(): void {
    for (const managed of [...liveHandles]) {
      managed.silenceOutput();
    }
  }

  function unlock(): void {
    if (unlocked || disposed) return;
    unlocked = true;
    detachListeners();
    try {
      const created = createContext();
      if (created === null || created === undefined || created.state === 'closed') {
        ctx = null;
        return;
      }
      ctx = created;
      const state = created.state as string;
      if ((state === 'suspended' || state === 'interrupted') && typeof created.resume === 'function') {
        const res = created.resume();
        if (res !== undefined && typeof res.catch === 'function') {
          void res.catch(() => {
            if (ctx === created) {
              ctx = null;
              silenceAllActiveOutput();
            }
          });
        }
      }
    } catch {
      ctx = null;
    }
  }

  if (gestureTarget !== null) {
    listenersAttached = true;
    for (const type of GESTURE_EVENTS) {
      try {
        gestureTarget.addEventListener(type, onGesture, true);
      } catch {
        // Ignore registration errors on stubbed targets.
      }
    }
  }

  function play(cue: CueId, playOpts?: { loop?: boolean }): SoundHandle {
    const loop = playOpts?.loop === true;
    const recipeDurationMs = CUE_RECIPES[cue]?.durationMs ?? 0;

    let state: HandleState = 'playing';
    let bankedMs = 0;
    let resumedAtMs = clock.now();
    // Handles started before the first gesture stay silent for their lifetime (R4.6).
    let audible = unlocked && !disposed && isContextOpen(ctx);
    const activeVoices = new Set<Voice>();
    let loopTimer: TimerHandle | null = null;

    function cancelLoopTimer(): void {
      if (loopTimer === null) return;
      const timer = loopTimer;
      loopTimer = null;
      try {
        timer.cancel();
      } catch {
        // Ignore cancel errors.
      }
    }

    function stopActiveAudio(): void {
      cancelLoopTimer();
      for (const voice of [...activeVoices]) voice.stop();
      activeVoices.clear();
    }

    function trackBuilt(built: CueBuilt): void {
      if (built.sources.length === 0) {
        if (built.nodes.length > 0) disconnectBuilt(built);
        return;
      }
      let remaining = built.sources.length;
      let ended = false;
      const voice: Voice = {
        stop() {
          if (ended) return;
          ended = true;
          activeVoices.delete(voice);
          stopBuilt(built);
        },
      };
      activeVoices.add(voice);
      for (const source of built.sources) {
        source.onended = () => {
          if (ended) return;
          remaining -= 1;
          if (remaining <= 0) {
            ended = true;
            activeVoices.delete(voice);
            disconnectBuilt(built);
          }
        };
      }
    }

    function scheduleLoopCycle(delayMs: number): void {
      if (!audible || disposed || state !== 'playing' || !isContextOpen(ctx)) return;
      const timer = clock.setTimer(delayMs, () => {
        if (loopTimer !== timer) return;
        loopTimer = null;
        if (state !== 'playing' || disposed || !audible || !isContextOpen(ctx)) return;
        try {
          trackBuilt(scheduleCue(ctx, cue, ctx.currentTime, 0));
        } catch {
          // Audio failures never propagate out of timers or playback.
        }
        if (recipeDurationMs > 0) {
          scheduleLoopCycle(recipeDurationMs);
        }
      });
      loopTimer = timer;
    }

    function scheduleOutputFrom(offsetMs: number): void {
      if (!audible || disposed || state !== 'playing' || !isContextOpen(ctx)) return;
      if (recipeDurationMs <= 0) return;
      if (loop) {
        const cycleOffsetMs = offsetMs % recipeDurationMs;
        const remainingInCycleMs = Math.max(1, recipeDurationMs - cycleOffsetMs);
        try {
          trackBuilt(scheduleCue(ctx, cue, ctx.currentTime, cycleOffsetMs));
        } catch {
          // Never throw out of play/resume.
        }
        scheduleLoopCycle(remainingInCycleMs);
      } else {
        if (offsetMs >= recipeDurationMs) return;
        try {
          trackBuilt(scheduleCue(ctx, cue, ctx.currentTime, offsetMs));
        } catch {
          // Never throw out of play/resume.
        }
      }
    }

    const managed: ManagedHandle = {
      stop() {
        handle.stop();
      },
      silenceOutput() {
        audible = false;
        stopActiveAudio();
      },
    };
    liveHandles.add(managed);

    const handle: SoundHandle = {
      get positionMs(): number {
        if (state !== 'playing') return bankedMs;
        return bankedMs + Math.max(0, clock.now() - resumedAtMs);
      },
      pause(): void {
        if (state !== 'playing') return;
        bankedMs += Math.max(0, clock.now() - resumedAtMs);
        state = 'paused';
        stopActiveAudio();
      },
      resume(): void {
        if (state !== 'paused') return;
        resumedAtMs = clock.now();
        state = 'playing';
        scheduleOutputFrom(bankedMs);
      },
      stop(): void {
        if (state === 'stopped') return;
        if (state === 'playing') {
          bankedMs += Math.max(0, clock.now() - resumedAtMs);
        }
        state = 'stopped';
        stopActiveAudio();
        liveHandles.delete(managed);
      },
    };

    scheduleOutputFrom(0);
    return handle;
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    detachListeners();
    for (const managed of [...liveHandles]) {
      managed.stop();
    }
    liveHandles.clear();
  }

  return {
    play,
    get unlocked(): boolean {
      return unlocked;
    },
    unlock,
    dispose,
  };
}
