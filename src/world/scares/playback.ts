// Once-per-event playback of the 3D Scare_Effects (design "Light scares and
// Pressure_State", DD-7; R3.6, R3.7, R3.9, R3.10, R23.1, R23.2, R23.4-R23.7).
// Pure TypeScript: no React, Three or clock. The scheduler is injected, so the
// tests drive time by hand and the component passes the browser timers.
//
// Rules kept here:
// - an EventId plays at most once;
// - a part of an effect whose Run_Identity differs from the current one at the
//   moment it acts is dropped, with no output (R3.9);
// - every pending delayed part is cancelled by `cancel()`, which the component
//   registers through `channel.onRunReset` (R3.10);
// - SCARE_03 (the UI's) and SCARE_05 (rewind-and-debrief's) are ignored (R1.4).
import type { EngineEvent, EventId, ScareId } from '../../engine';
import type { WorldSound, WorldSoundCue } from '../sound';
/** What the 3D Room animates: the tube light, the lightning light, the curtain shadow and the darkening. */
export type Track = 'tube' | 'lightning' | 'shadow' | 'darken';
/** One point of a track: its `value` at `atMs` after the start, linear in between. */
export type Keyframe = { readonly atMs: number; readonly value: number };
export type PlannedSound = { readonly atMs: number; readonly cue: WorldSoundCue };
export type ScarePlan = {
  readonly tracks: Readonly<Partial<Record<Track, readonly Keyframe[]>>>;
  readonly sounds: readonly PlannedSound[];
};
/** The scares this module plays (R1.4: every other id is ignored). */
export type WorldScareId = 'SCARE_01' | 'SCARE_02' | 'SCARE_04';
export function isWorldScare(scare: ScareId): scare is WorldScareId {
  return scare === 'SCARE_01' || scare === 'SCARE_02' || scare === 'SCARE_04';
}
/** The tube light's brightness once SCARE_01 has played, as a fraction of its base. */
export const TUBE_DIM = 0.35;
/** How dark the room veil gets after SCARE_04, as the veil's opacity. */
export const DARKEN_LEVEL = 0.45;
/** SCARE_04: the door knocks 3 s after the darkening starts (§8). */
export const KNOCK_DELAY_MS = 3000;
/** A reduced-effects change takes at least this long (R23.5). */
export const REDUCED_RAMP_MS = 500;
/** R23.6: no effect exceeds this many flashes in any one-second period. */
export const MAX_FLASHES_PER_SECOND = 3;
/** A rise of at least this much within `FLASH_RISE_MS` is a flash (R23.6). */
export const FLASH_MIN_RISE = 0.3;
export const FLASH_RISE_MS = 200;
const k = (atMs: number, value: number): Keyframe => ({ atMs, value });
// Full effects. SCARE_01 has two flashes (the two flickers), SCARE_02 has one
// (the lightning); the three together stay within R23.6 even when started at
// the same instant.
const FULL: Readonly<Record<WorldScareId, ScarePlan>> = {
  SCARE_01: {
    tracks: {
      tube: [k(0, 1), k(60, 0.1), k(160, 1), k(420, 1), k(480, 0.1), k(580, 1), k(900, 1), k(1500, TUBE_DIM)],
    },
    sounds: [
      { atMs: 0, cue: 'fluorescentBuzz' },
      { atMs: 0, cue: 'louderClockTick' },
    ],
  },
  SCARE_02: {
    tracks: {
      lightning: [k(0, 0), k(40, 1), k(160, 0.5), k(600, 0)],
      shadow: [k(0, 0), k(150, 0), k(450, 0.7), k(900, 0.7), k(1300, 0)],
    },
    sounds: [
      { atMs: 300, cue: 'lowThunder' },
      { atMs: 500, cue: 'windowRattle' },
    ],
  },
  SCARE_04: {
    tracks: { darken: [k(0, 0), k(600, DARKEN_LEVEL)] },
    sounds: [{ atMs: KNOCK_DELAY_MS, cue: 'doorKnocks' }],
  },
};
// Reduce effects: the same start moment and the same sounds, each flicker or
// flash replaced by one gradual change of at least 0.5 s (R23.5, R23.13).
const REDUCED: Readonly<Record<WorldScareId, ScarePlan>> = {
  SCARE_01: {
    tracks: { tube: [k(0, 1), k(REDUCED_RAMP_MS + 100, TUBE_DIM)] },
    sounds: FULL.SCARE_01.sounds,
  },
  SCARE_02: {
    tracks: {
      lightning: [k(0, 0), k(600, 0.35), k(1200, 0)],
      shadow: [k(0, 0), k(600, 0.5), k(1200, 0.5), k(1800, 0)],
    },
    sounds: FULL.SCARE_02.sounds,
  },
  SCARE_04: {
    tracks: { darken: FULL.SCARE_04.tracks.darken ?? [] },
    sounds: FULL.SCARE_04.sounds,
  },
};
/** The plan for one scare in the current Reduce effects value, or `null` for a scare this module ignores. */
export function scarePlan(scare: ScareId, reduceEffects: boolean): ScarePlan | null {
  if (!isWorldScare(scare)) return null;
  return reduceEffects ? REDUCED[scare] : FULL[scare];
}
/** The tracks a scare animates (the same in both Reduce effects values). */
export function scareTracks(scare: WorldScareId): readonly Track[] {
  return Object.keys(FULL[scare].tracks) as Track[];
}
/** The track's value `tMs` after the start. Before the first key it is the first value, after the last key the last value. */
export function sampleTrack(keys: readonly Keyframe[], tMs: number): number {
  const first = keys[0];
  if (first === undefined) return 0;
  if (tMs <= first.atMs) return first.value;
  for (let i = 1; i < keys.length; i += 1) {
    const to = keys[i];
    const from = keys[i - 1];
    if (tMs <= to.atMs) {
      const span = to.atMs - from.atMs;
      return span <= 0 ? to.value : from.value + ((to.value - from.value) * (tMs - from.atMs)) / span;
    }
  }
  return keys[keys.length - 1].value;
}
/** The timers the playback uses; the component passes the browser's, the tests a fake. */
export type Scheduler = {
  set(run: () => void, delayMs: number): unknown;
  clear(handle: unknown): void;
};
export type PlaybackGuard = {
  /** True once per EventId, and only while the event belongs to the current Run (R3.6, R3.9). */
  accept(id: EventId): boolean;
  /** Runs `part` after `delayMs`, unless the Run changed by then (dropped, no output, R3.9) or `cancelAll` ran. */
  later(id: EventId, delayMs: number, part: () => void): void;
  /** Cancels every pending part and forgets the played ids (R3.10). */
  cancelAll(): void;
  /** How many delayed parts are waiting. */
  pending(): number;
};
const keyOf = (id: EventId): string => `${id.runId}:${id.seq}`;
export function createPlaybackGuard(deps: { currentRunId: () => number; scheduler: Scheduler }): PlaybackGuard {
  const played = new Set<string>();
  const timers = new Set<unknown>();
  return {
    accept(id) {
      if (id.runId !== deps.currentRunId()) return false;
      const key = keyOf(id);
      if (played.has(key)) return false;
      played.add(key);
      return true;
    },
    later(id, delayMs, part) {
      const handle: unknown = deps.scheduler.set(() => {
        timers.delete(handle);
        if (id.runId !== deps.currentRunId()) return;
        part();
      }, delayMs);
      timers.add(handle);
    },
    cancelAll() {
      for (const handle of timers) deps.scheduler.clear(handle);
      timers.clear();
      played.clear();
    },
    pending: () => timers.size,
  };
}
export type ScarePlayback = {
  /** Plays a delivered Engine_Event once; events that are not SCARE_01, SCARE_02 or SCARE_04 do nothing. */
  handle(event: EngineEvent, reduceEffects: boolean): void;
  /** The Run changed: cancel the pending parts and stop the sounds (R3.10). */
  cancel(): void;
};
export type ScarePlaybackDeps = {
  currentRunId: () => number;
  scheduler: Scheduler;
  sound: WorldSound;
  /** Starts the scare's tracks; the component samples them every frame. */
  start: (scare: WorldScareId) => void;
  /** Called once when a scare starts, for the observation-only `data-last-scare` marker (R27.7). */
  onScarePlayed?: ((scare: WorldScareId) => void) | undefined;
};
export function createScarePlayback(deps: ScarePlaybackDeps): ScarePlayback {
  const guard = createPlaybackGuard(deps);
  return {
    handle(event, reduceEffects) {
      if (event.kind !== 'SCARE' || !isWorldScare(event.scare)) return;
      const plan = scarePlan(event.scare, reduceEffects);
      if (plan === null || !guard.accept(event.id)) return;
      const scare = event.scare;
      deps.start(scare);
      deps.onScarePlayed?.(scare);
      for (const { atMs, cue } of plan.sounds) {
        if (atMs <= 0) deps.sound.play(cue);
        else guard.later(event.id, atMs, () => deps.sound.play(cue));
      }
    },
    cancel() {
      guard.cancelAll();
      deps.sound.stopAll();
    },
  };
}
