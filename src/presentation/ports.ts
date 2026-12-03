// The two ports of the presentation core (design "Ports"). `src/presentation`
// reaches time and sound only through these, so it needs no timer global, no
// clock global and no browser API, and a test can drive it with fakes.

/** Cancels one pending timer. Calling it again, or after the timer fired, does nothing. */
export type TimerHandle = { cancel(): void };

export interface Clock {
  /** Milliseconds, monotonic. */
  now(): number;
  setTimer(delayMs: number, cb: () => void): TimerHandle;
}

/**
 * The sounds this spec plays. There is no heartbeat: it is investigation-room's
 * single player, driven by `pressure`.
 */
export type CueId =
  | 'rewindCassette'
  | 'heavyBreathing'
  | 'ting'
  | 'messagePing'
  | 'phoneVibrate'
  | 'ringtone'
  | 'frozenThud';

export interface SoundHandle {
  pause(): void;
  resume(): void;
  stop(): void;
  /** Advances only while resumed. */
  readonly positionMs: number;
}

export interface AudioPort {
  play(cue: CueId, opts?: { loop?: boolean }): SoundHandle;
}

/**
 * The port RD-M1 passes (src/app, task 6.1): every handle does nothing and
 * `positionMs` stays 0.
 */
export function createSilentAudioPort(): AudioPort {
  return {
    play() {
      return {
        pause() {},
        resume() {},
        stop() {},
        positionMs: 0,
      };
    },
  };
}
