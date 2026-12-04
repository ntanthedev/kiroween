// Deterministic once-per-EventId playback of Case #02's five psychological
// cyber-intrusion scares (design §3, R1.4, R3.4-R3.6, R9.1-R9.9, DD-6, DD-7).
// Pure TypeScript: zero React, Three, or system clock imports so unit and property
// tests drive virtual time and fake schedulers directly in Node.

import type { Case02Event, Case02EventId, Case02ScareId } from '../../engine/case02';
import type { Scheduler } from '../scares/playback';
import type { Case02WorldSound, Case02WorldSoundCue } from './sound';

export type { Scheduler };

export type Case02RoomScareId =
  | 'C2_SCARE_01'
  | 'C2_SCARE_02'
  | 'C2_SCARE_03'
  | 'C2_SCARE_04'
  | 'C2_SCARE_05';

export const CASE02_ROOM_SCARE_IDS: readonly Case02RoomScareId[] = [
  'C2_SCARE_01',
  'C2_SCARE_02',
  'C2_SCARE_03',
  'C2_SCARE_04',
  'C2_SCARE_05',
];

export type Case02ScareTrack =
  | 'webcamLed' // 0..1 emissive intensity on OBJ_04 AllInOneMonitor3D green LED
  | 'bankersDip' // multiplier 0.25..1.0 on point-bankers-desk & BankersLamp3D shade
  | 'windowSash' // 0..1 sash vibration & sheer curtain gust on BayWindowAlcove
  | 'transformerArc' // 0..1 cyan-white surge on point-bay-storm & exterior pole silhouette
  | 'chairSilhouette' // 0..1 opacity on wet bay-glass reflection silhouette mesh
  | 'yarnSnap'; // 0..1 slack/recoil factor on CorkPinboard3D H3 yarn tube

export const CASE02_SCARE_TRACKS: readonly Case02ScareTrack[] = [
  'webcamLed',
  'bankersDip',
  'windowSash',
  'transformerArc',
  'chairSilhouette',
  'yarnSnap',
];

export type Keyframe = { readonly atMs: number; readonly value: number };
export type PlannedCase02Sound = { readonly atMs: number; readonly cue: Case02WorldSoundCue };
export type Case02ScarePlan = {
  readonly tracks: Readonly<Partial<Record<Case02ScareTrack, readonly Keyframe[]>>>;
  readonly sounds: readonly PlannedCase02Sound[];
};

/** Shared mutable signal snapshot read each frame by Case02PresentScene & C2A art props. */
export type Case02ScareSignals = {
  runId: number;
  webcamLed: number; // rest 0 -> settles at 0.45 after C2_SCARE_01
  bankersMultiplier: number; // rest 1 -> dips to 0.25 then settles at 0.85 after C2_SCARE_02
  windowSash: number; // rest 0
  transformerArc: number; // rest 0
  chairSilhouette: number; // rest 0
  yarnSnap: number; // rest 0 -> settles at 1.0 once H3 yarn snaps on C2_SCARE_05
};

export const DEFAULT_CASE02_SCARE_SIGNALS: Readonly<Omit<Case02ScareSignals, 'runId'>> =
  Object.freeze({
    webcamLed: 0,
    bankersMultiplier: 1,
    windowSash: 0,
    transformerArc: 0,
    chairSilhouette: 0,
    yarnSnap: 0,
  });

export const case02ScareSignals: Case02ScareSignals = {
  runId: 0,
  ...DEFAULT_CASE02_SCARE_SIGNALS,
};

export function resetCase02ScareSignals(runId = 0): void {
  case02ScareSignals.runId = runId;
  case02ScareSignals.webcamLed = DEFAULT_CASE02_SCARE_SIGNALS.webcamLed;
  case02ScareSignals.bankersMultiplier = DEFAULT_CASE02_SCARE_SIGNALS.bankersMultiplier;
  case02ScareSignals.windowSash = DEFAULT_CASE02_SCARE_SIGNALS.windowSash;
  case02ScareSignals.transformerArc = DEFAULT_CASE02_SCARE_SIGNALS.transformerArc;
  case02ScareSignals.chairSilhouette = DEFAULT_CASE02_SCARE_SIGNALS.chairSilhouette;
  case02ScareSignals.yarnSnap = DEFAULT_CASE02_SCARE_SIGNALS.yarnSnap;
}

export const REDUCED_RAMP_MS = 500;
export const MAX_FLASHES_PER_SECOND = 3;
export const FLASH_MIN_RISE = 0.3;
export const FLASH_RISE_MS = 200;
export const MAX_SCARE_FRAME_SEC = 0.1;

const k = (atMs: number, value: number): Keyframe => ({ atMs, value });

export function isCase02RoomScare(scare: Case02ScareId): scare is Case02RoomScareId {
  return (
    scare === 'C2_SCARE_01' ||
    scare === 'C2_SCARE_02' ||
    scare === 'C2_SCARE_03' ||
    scare === 'C2_SCARE_04' ||
    scare === 'C2_SCARE_05'
  );
}

const FULL_PLANS: Readonly<Record<Case02RoomScareId, Case02ScarePlan>> = {
  C2_SCARE_01: {
    tracks: {
      webcamLed: [k(0, 0), k(50, 1), k(140, 0.08), k(340, 1), k(460, 0.12), k(760, 0.45)],
    },
    sounds: [{ atMs: 0, cue: 'webcamRelayClick' }],
  },
  C2_SCARE_02: {
    tracks: {
      bankersDip: [k(0, 1), k(90, 0.25), k(260, 0.54), k(440, 0.28), k(1100, 0.85)],
    },
    sounds: [{ atMs: 0, cue: 'privacyCurtainSeek' }],
  },
  C2_SCARE_03: {
    tracks: {
      windowSash: [k(0, 0), k(180, 0.85), k(520, 0.35), k(900, 0)],
    },
    sounds: [
      { atMs: 0, cue: 'deadAirDisconnect' },
      { atMs: 420, cue: 'windowSashRattle' },
    ],
  },
  C2_SCARE_04: {
    tracks: {
      transformerArc: [k(0, 0), k(60, 1), k(200, 0.35), k(720, 0)],
      chairSilhouette: [k(0, 0), k(140, 0.72), k(680, 0.72), k(1090, 0)],
    },
    sounds: [{ atMs: 0, cue: 'transformerArcChime' }],
  },
  C2_SCARE_05: {
    tracks: {
      yarnSnap: [k(0, 0), k(110, 1.0)],
    },
    sounds: [{ atMs: 0, cue: 'yarnSnap' }],
  },
};

const REDUCED_PLANS: Readonly<Record<Case02RoomScareId, Case02ScarePlan>> = {
  C2_SCARE_01: {
    tracks: {
      webcamLed: [k(0, 0), k(600, 0.45)],
    },
    sounds: FULL_PLANS.C2_SCARE_01.sounds,
  },
  C2_SCARE_02: {
    tracks: {
      bankersDip: [k(0, 1), k(650, 0.85)],
    },
    sounds: FULL_PLANS.C2_SCARE_02.sounds,
  },
  C2_SCARE_03: {
    tracks: {
      windowSash: [k(0, 0), k(600, 0.25), k(1200, 0)],
    },
    sounds: FULL_PLANS.C2_SCARE_03.sounds,
  },
  C2_SCARE_04: {
    tracks: {
      transformerArc: [k(0, 0), k(600, 0.32), k(1200, 0)],
      chairSilhouette: [k(0, 0), k(600, 0.45), k(1200, 0)],
    },
    sounds: FULL_PLANS.C2_SCARE_04.sounds,
  },
  C2_SCARE_05: {
    tracks: {
      yarnSnap: [k(0, 0), k(750, 1.0)],
    },
    sounds: FULL_PLANS.C2_SCARE_05.sounds,
  },
};

export function case02ScarePlan(
  scare: Case02ScareId,
  reduceEffects: boolean,
): Case02ScarePlan | null {
  if (!isCase02RoomScare(scare)) return null;
  return reduceEffects ? REDUCED_PLANS[scare] : FULL_PLANS[scare];
}

export function case02ScareTracks(scare: Case02RoomScareId): readonly Case02ScareTrack[] {
  return Object.keys(FULL_PLANS[scare].tracks) as Case02ScareTrack[];
}

export function sampleCase02Track(keys: readonly Keyframe[], elapsedMs: number): number {
  const first = keys[0];
  if (first === undefined) return 0;
  if (elapsedMs <= first.atMs) return first.value;
  for (let i = 1; i < keys.length; i += 1) {
    const to = keys[i]!;
    const from = keys[i - 1]!;
    if (elapsedMs <= to.atMs) {
      const span = to.atMs - from.atMs;
      return span <= 0
        ? to.value
        : from.value + ((to.value - from.value) * (elapsedMs - from.atMs)) / span;
    }
  }
  return keys[keys.length - 1]!.value;
}

/**
 * Advances a scare's virtual elapsed clock in milliseconds only while `!pauseOpen` (R9.9, DD-7).
 */
export function advanceScareClock(
  currentMs: number,
  deltaSec: number,
  pauseOpen: boolean,
): number {
  if (pauseOpen || !Number.isFinite(deltaSec) || !(deltaSec > 0)) return currentMs;
  return currentMs + Math.min(deltaSec, MAX_SCARE_FRAME_SEC) * 1000;
}

/**
 * Counts upward flash transitions (`>= FLASH_MIN_RISE` within `FLASH_RISE_MS`) on a sampled
 * keyframe curve across `[windowStartMs, windowStartMs + 1000]`.
 */
export function countWindowFlashes(
  sampleAt: (ms: number) => number,
  windowStartMs: number,
  windowDurationMs = 1000,
  stepMs = 10,
): number {
  let flashes = 0;
  let anchorMs = windowStartMs;
  let minSinceAnchor = sampleAt(windowStartMs);

  for (let t = windowStartMs + stepMs; t <= windowStartMs + windowDurationMs; t += stepMs) {
    // Slide min-anchor forward if older than FLASH_RISE_MS
    if (t - anchorMs > FLASH_RISE_MS) {
      anchorMs = t - FLASH_RISE_MS;
      minSinceAnchor = sampleAt(anchorMs);
      for (let s = anchorMs + stepMs; s < t; s += stepMs) {
        const v = sampleAt(s);
        if (v < minSinceAnchor) {
          minSinceAnchor = v;
          anchorMs = s;
        }
      }
    }

    const cur = sampleAt(t);
    if (cur < minSinceAnchor) {
      minSinceAnchor = cur;
      anchorMs = t;
    } else if (cur - minSinceAnchor >= FLASH_MIN_RISE - 1e-9) {
      flashes += 1;
      // Advance past the current rising peak before counting another distinct flash
      while (t + stepMs <= windowStartMs + windowDurationMs && sampleAt(t + stepMs) >= sampleAt(t)) {
        t += stepMs;
      }
      anchorMs = t;
      minSinceAnchor = sampleAt(t);
    }
  }
  return flashes;
}

export type Case02PlaybackGuard = {
  accept(id: Case02EventId): boolean;
  later(id: Case02EventId, delayMs: number, callback: () => void): void;
  cancelAll(): void;
  pending(): number;
};

const eventKey = (id: Case02EventId): string => `${id.runId}:${id.seq}`;

export function createCase02PlaybackGuard(deps: {
  currentRunId: () => number;
  scheduler: Scheduler;
}): Case02PlaybackGuard {
  const played = new Set<string>();
  const handles = new Set<unknown>();

  return {
    accept(id) {
      if (id.runId !== deps.currentRunId()) return false;
      const key = eventKey(id);
      if (played.has(key)) return false;
      played.add(key);
      return true;
    },
    later(id, delayMs, callback) {
      const handle: unknown = deps.scheduler.set(() => {
        handles.delete(handle);
        if (id.runId !== deps.currentRunId()) return;
        callback();
      }, delayMs);
      handles.add(handle);
    },
    cancelAll() {
      for (const handle of handles) deps.scheduler.clear(handle);
      handles.clear();
      played.clear();
    },
    pending: () => handles.size,
  };
}

export type Case02ScarePlaybackDeps = {
  currentRunId: () => number;
  scheduler: Scheduler;
  sound: Case02WorldSound;
  start: (scare: Case02RoomScareId) => void;
  onScarePlayed?: ((scare: Case02RoomScareId) => void) | undefined;
};

export type Case02ScarePlayback = {
  handle(event: Case02Event, reduceEffects: boolean): void;
  cancel(): void;
};

export function createCase02ScarePlayback(deps: Case02ScarePlaybackDeps): Case02ScarePlayback {
  const guard = createCase02PlaybackGuard(deps);

  return {
    handle(event, reduceEffects) {
      if (event.kind !== 'C2_SCARE' || !isCase02RoomScare(event.scare)) return;
      const plan = case02ScarePlan(event.scare, reduceEffects);
      if (plan === null || !guard.accept(event.id)) return;

      const scare = event.scare;
      deps.start(scare);
      deps.onScarePlayed?.(scare);

      for (const { atMs, cue } of plan.sounds) {
        if (atMs <= 0) {
          deps.sound.play(cue);
        } else {
          guard.later(event.id, atMs, () => deps.sound.play(cue));
        }
      }
    },
    cancel() {
      guard.cancelAll();
      deps.sound.stopAll();
    },
  };
}
