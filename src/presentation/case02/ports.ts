// Time and audio ports for Case #02 ACT3/ACT4 presentation (case-02-rewind-and-notebook/1.1;
// design §2.1, R2.1, R11.1–R11.4, R18.3).
//
// `src/presentation/case02` reaches time and sound exclusively through these ports:
// zero React, Three, DOM, timer, or clock globals.

/** Cancels one pending timer. Repeated calls or calls after firing are safe no-ops. */
export type TimerHandle = { cancel(): void };

export interface Clock {
  /** Monotonic milliseconds. */
  now(): number;
  setTimer(delayMs: number, cb: () => void): TimerHandle;
}

/** Room/scare cues triggered by ACT1/ACT2 (`C2I` penlight and `C2_SCARE_01`–`05`). */
export type Case02WorldSoundCue =
  | 'penlightClick'
  | 'webcamRelayClick'
  | 'privacyCurtainSeek'
  | 'deadAirDisconnect'
  | 'windowSashRattle'
  | 'transformerArcChime'
  | 'yarnSnap';

/** Full 11-cue vocabulary synthesized by `src/app/case02Sound.ts`. */
export type Case02CueId =
  | Case02WorldSoundCue
  | 'tapeSeekSweep'
  | 'dialToneRewind'
  | 'popupSiren'
  | 'fountainPenScratch';

export const CASE02_WORLD_SOUND_CUES: readonly Case02WorldSoundCue[] = Object.freeze([
  'penlightClick',
  'webcamRelayClick',
  'privacyCurtainSeek',
  'deadAirDisconnect',
  'windowSashRattle',
  'transformerArcChime',
  'yarnSnap',
]);

export const CASE02_CUE_IDS: readonly Case02CueId[] = Object.freeze([
  ...CASE02_WORLD_SOUND_CUES,
  'tapeSeekSweep',
  'dialToneRewind',
  'popupSiren',
  'fountainPenScratch',
]);

export interface SoundHandle {
  pause(): void;
  resume(): void;
  stop(): void;
  /** Advances strictly while resumed. */
  readonly positionMs: number;
}

export type Case02PlayOptions = {
  readonly loop?: boolean;
  readonly reduceEffects?: boolean;
};

export interface Case02AudioPort {
  play(cue: Case02CueId, opts?: Case02PlayOptions): SoundHandle;
}

/** Silent fallback port for isolated unit tests that do not inspect audio calls. */
export function createSilentCase02AudioPort(): Case02AudioPort {
  return {
    play(): SoundHandle {
      return {
        pause() {},
        resume() {},
        stop() {},
        positionMs: 0,
      };
    },
  };
}
