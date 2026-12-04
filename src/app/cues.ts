// Synthesized Web Audio cues for ACT3 presentation sequences (rewind-and-debrief/10.1,
// R3.1, R6.3, R9.3, R18.5, R21.2).
//
// Every cue is built from oscillators and filtered noise so the Static_Build holds
// zero external audio files and makes zero network requests. There is no heartbeat
// cue: investigation-room's `HeartbeatPlayer` is the single heartbeat of the Game.
import type { CueId } from '../presentation/ports';

/** Sources to stop and every node to disconnect when a cue voice ends or pauses. */
export type CueBuilt = {
  readonly sources: AudioScheduledSourceNode[];
  readonly nodes: AudioNode[];
};

export type ToneSegment = {
  readonly kind: 'tone';
  /** Start offset inside the cue, in ms. */
  readonly startMs: number;
  /** Length of this segment, in ms. */
  readonly durationMs: number;
  readonly type: OscillatorType;
  readonly startHz: number;
  /** Optional target frequency for an exponential pitch sweep across the segment. */
  readonly endHz?: number;
  readonly peak: number;
  readonly attackMs?: number;
  readonly releaseMs?: number;
};

export type NoiseSegment = {
  readonly kind: 'noise';
  /** Start offset inside the cue, in ms. */
  readonly startMs: number;
  /** Length of this segment, in ms. */
  readonly durationMs: number;
  readonly filter: BiquadFilterType;
  readonly startHz: number;
  /** Optional target filter cutoff for an exponential sweep across the segment. */
  readonly endHz?: number;
  readonly q?: number;
  readonly peak: number;
  readonly attackMs?: number;
  readonly releaseMs?: number;
};

export type CueSegment = ToneSegment | NoiseSegment;

export type CueRecipe = {
  /** Nominal cue duration (or one cycle length when looped), in ms. */
  readonly durationMs: number;
  readonly segments: readonly CueSegment[];
};

/** Exhaustive list of the seven ACT3 cues (no heartbeat). */
export const CUE_IDS: readonly CueId[] = [
  'rewindCassette',
  'heavyBreathing',
  'ting',
  'messagePing',
  'phoneVibrate',
  'ringtone',
  'frozenThud',
];

/**
 * Recipes for all seven `CueId`s. Durations fit cleanly inside the step windows of
 * `src/presentation/sequences.ts` (`rewind` 4000 ms, `beat1Result` 900 ms, `beat2`
 * 1000 ms spacing, `beat3` `frozen` -> `gone` 1800 ms, `beat4` 1600 ms spacing and
 * looping `ringtone`).
 */
export const CUE_RECIPES: Readonly<Record<CueId, CueRecipe>> = {
  // SCARE_05 rewind: mechanical click, high-speed rising tape whirr + hiss, stop clack.
  rewindCassette: {
    durationMs: 1100,
    segments: [
      { kind: 'noise', startMs: 0, durationMs: 45, filter: 'bandpass', startHz: 2600, q: 2.2, peak: 0.14, attackMs: 4 },
      { kind: 'tone', startMs: 0, durationMs: 40, type: 'square', startHz: 1100, endHz: 680, peak: 0.05, attackMs: 3 },
      { kind: 'tone', startMs: 30, durationMs: 590, type: 'sawtooth', startHz: 240, endHz: 1350, peak: 0.055, attackMs: 40, releaseMs: 80 },
      { kind: 'tone', startMs: 620, durationMs: 400, type: 'sawtooth', startHz: 1350, endHz: 880, peak: 0.05, attackMs: 15, releaseMs: 90 },
      { kind: 'tone', startMs: 30, durationMs: 990, type: 'triangle', startHz: 480, endHz: 1900, peak: 0.03, attackMs: 50, releaseMs: 100 },
      { kind: 'noise', startMs: 20, durationMs: 1000, filter: 'bandpass', startHz: 1400, endHz: 3400, q: 1.4, peak: 0.07, attackMs: 40, releaseMs: 100 },
      { kind: 'noise', startMs: 1020, durationMs: 75, filter: 'bandpass', startHz: 1800, q: 2.0, peak: 0.14, attackMs: 4 },
      { kind: 'tone', startMs: 1020, durationMs: 65, type: 'square', startHz: 620, endHz: 340, peak: 0.045, attackMs: 3 },
    ],
  },

  // SCARE_05 transition into Ms. Lan's POV: two tense inhale/exhale swells of filtered breath noise.
  heavyBreathing: {
    durationMs: 2200,
    segments: [
      { kind: 'noise', startMs: 0, durationMs: 480, filter: 'bandpass', startHz: 620, endHz: 860, q: 1.8, peak: 0.085, attackMs: 160, releaseMs: 140 },
      { kind: 'noise', startMs: 540, durationMs: 520, filter: 'bandpass', startHz: 540, endHz: 380, q: 1.4, peak: 0.095, attackMs: 120, releaseMs: 220 },
      { kind: 'noise', startMs: 1160, durationMs: 460, filter: 'bandpass', startHz: 660, endHz: 900, q: 1.8, peak: 0.09, attackMs: 150, releaseMs: 130 },
      { kind: 'noise', startMs: 1680, durationMs: 520, filter: 'bandpass', startHz: 520, endHz: 350, q: 1.3, peak: 0.09, attackMs: 110, releaseMs: 240 },
    ],
  },

  // Beat 1 (+2,400,000 VND RECEIVED): cheerful ascending bell chime ("Ting!").
  ting: {
    durationMs: 650,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 320, type: 'sine', startHz: 1318.5, peak: 0.14, attackMs: 4 },
      { kind: 'tone', startMs: 0, durationMs: 220, type: 'triangle', startHz: 2637, peak: 0.045, attackMs: 4 },
      { kind: 'tone', startMs: 75, durationMs: 565, type: 'sine', startHz: 1975.5, peak: 0.15, attackMs: 5 },
      { kind: 'tone', startMs: 75, durationMs: 360, type: 'sine', startHz: 3951, peak: 0.04, attackMs: 5 },
    ],
  },

  // Beats 2 & 4 incoming chat messages: crisp two-note pop.
  messagePing: {
    durationMs: 280,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 115, type: 'sine', startHz: 880, endHz: 932.3, peak: 0.11, attackMs: 4 },
      { kind: 'tone', startMs: 70, durationMs: 205, type: 'sine', startHz: 1174.7, peak: 0.13, attackMs: 5 },
    ],
  },

  // Beats 2 & 4 phone vibrating on the desk: two short low mechanical buzz pulses.
  phoneVibrate: {
    durationMs: 380,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 150, type: 'sawtooth', startHz: 138, peak: 0.06, attackMs: 10, releaseMs: 25 },
      { kind: 'tone', startMs: 0, durationMs: 150, type: 'triangle', startHz: 69, peak: 0.09, attackMs: 10, releaseMs: 25 },
      { kind: 'noise', startMs: 0, durationMs: 150, filter: 'lowpass', startHz: 280, q: 1.2, peak: 0.08, attackMs: 10, releaseMs: 25 },
      { kind: 'tone', startMs: 210, durationMs: 165, type: 'sawtooth', startHz: 135, peak: 0.06, attackMs: 10, releaseMs: 30 },
      { kind: 'tone', startMs: 210, durationMs: 165, type: 'triangle', startHz: 67, peak: 0.09, attackMs: 10, releaseMs: 30 },
      { kind: 'noise', startMs: 210, durationMs: 165, filter: 'lowpass', startHz: 260, q: 1.2, peak: 0.08, attackMs: 10, releaseMs: 30 },
    ],
  },

  // Beat 4 Minh's incoming call: two warm dual-tone smartphone bursts, then silence in a 2.4 s cycle.
  ringtone: {
    durationMs: 2400,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 420, type: 'sine', startHz: 523.25, peak: 0.085, attackMs: 12, releaseMs: 50 },
      { kind: 'tone', startMs: 0, durationMs: 420, type: 'sine', startHz: 659.25, peak: 0.085, attackMs: 12, releaseMs: 50 },
      { kind: 'tone', startMs: 0, durationMs: 420, type: 'triangle', startHz: 1046.5, peak: 0.03, attackMs: 12, releaseMs: 60 },
      { kind: 'tone', startMs: 540, durationMs: 420, type: 'sine', startHz: 523.25, peak: 0.085, attackMs: 12, releaseMs: 60 },
      { kind: 'tone', startMs: 540, durationMs: 420, type: 'sine', startHz: 659.25, peak: 0.085, attackMs: 12, releaseMs: 60 },
      { kind: 'tone', startMs: 540, durationMs: 420, type: 'triangle', startHz: 1046.5, peak: 0.03, attackMs: 12, releaseMs: 70 },
    ],
  },

  // Beat 3 (ACCOUNT FROZEN — SYNTAX ERROR): heavy sub-bass drop + impact noise + cold error sting.
  frozenThud: {
    durationMs: 900,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 860, type: 'sine', startHz: 115, endHz: 36, peak: 0.24, attackMs: 6, releaseMs: 250 },
      { kind: 'noise', startMs: 0, durationMs: 300, filter: 'lowpass', startHz: 240, endHz: 90, q: 1.1, peak: 0.2, attackMs: 5 },
      { kind: 'tone', startMs: 10, durationMs: 350, type: 'sawtooth', startHz: 185, peak: 0.04, attackMs: 8, releaseMs: 120 },
      { kind: 'tone', startMs: 10, durationMs: 350, type: 'sawtooth', startHz: 196, peak: 0.04, attackMs: 8, releaseMs: 120 },
    ],
  },
};

const MIN_GAIN = 0.0001;
const MIN_REMAINING_MS = 5;
const STOP_TAIL_SEC = 0.02;

const noiseBuffers = new WeakMap<AudioContext, AudioBuffer>();

/** Deterministic 1-second white-noise buffer, created once per AudioContext. */
function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (buffer === undefined) {
    const sampleRate =
      Number.isFinite(ctx.sampleRate) && ctx.sampleRate > 0 ? Math.floor(ctx.sampleRate) : 44100;
    buffer = ctx.createBuffer(1, sampleRate, sampleRate);
    const data = buffer.getChannelData(0);
    // Deterministic xorshift32 PRNG for reproducible white noise across runs.
    let seed = 0x5f3759df;
    for (let i = 0; i < data.length; i += 1) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      data[i] = ((seed >>> 0) / 0xffffffff) * 2 - 1;
    }
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

function applyEnvelope(
  gain: AudioParam,
  whenSec: number,
  durSec: number,
  peak: number,
  attackMs: number | undefined,
  releaseMs: number | undefined,
  resumedMidSegment: boolean,
): void {
  const safePeak = Math.max(MIN_GAIN, peak);
  const rawAttackSec = resumedMidSegment ? 0.006 : (attackMs ?? 8) / 1000;
  const attackSec = Math.max(0.002, Math.min(rawAttackSec, durSec * 0.4));
  const attackEnd = whenSec + attackSec;
  const endTime = whenSec + durSec;

  gain.setValueAtTime(MIN_GAIN, whenSec);
  gain.linearRampToValueAtTime(safePeak, attackEnd);
  if (releaseMs !== undefined) {
    const maxRelease = Math.max(0.002, durSec - attackSec);
    const releaseSec = Math.max(0.002, Math.min(releaseMs / 1000, maxRelease));
    const sustainEnd = endTime - releaseSec;
    if (sustainEnd > attackEnd) {
      gain.setValueAtTime(safePeak, sustainEnd);
    }
  }
  gain.exponentialRampToValueAtTime(MIN_GAIN, endTime);
}

function applyFrequency(
  param: AudioParam,
  whenSec: number,
  durSec: number,
  startHz: number,
  endHz: number | undefined,
  elapsedRatio: number,
): void {
  const safeStart = Math.max(1, startHz);
  if (endHz !== undefined && endHz !== startHz) {
    const safeEnd = Math.max(1, endHz);
    const currentHz = Math.max(1, safeStart * Math.pow(safeEnd / safeStart, elapsedRatio));
    param.setValueAtTime(currentHz, whenSec);
    param.exponentialRampToValueAtTime(safeEnd, whenSec + durSec);
  } else {
    param.setValueAtTime(safeStart, whenSec);
  }
}

/** Disconnects every node in `built` without throwing. */
export function disconnectBuilt(built: CueBuilt): void {
  for (const node of built.nodes) {
    try {
      node.disconnect();
    } catch {
      // Node may already be disconnected.
    }
  }
}

/** Immediately stops every source and disconnects every node in `built` without throwing. */
export function stopBuilt(built: CueBuilt): void {
  for (const source of built.sources) {
    try {
      source.stop();
    } catch {
      // Source may have already ended or never started.
    }
  }
  disconnectBuilt(built);
}

/**
 * Schedules the remaining segments of `cue` starting from `offsetMs` (for pause/resume
 * continuation without replaying already-elapsed segments) at Web Audio time `atSec`.
 * Cleans up any partially constructed nodes if the context throws.
 */
export function scheduleCue(ctx: AudioContext, cue: CueId, atSec: number, offsetMs = 0): CueBuilt {
  const recipe = CUE_RECIPES[cue];
  const safeOffsetMs = Number.isFinite(offsetMs) && offsetMs > 0 ? offsetMs : 0;
  const safeAtSec = Number.isFinite(atSec) && atSec >= 0 ? atSec : 0;
  const built: CueBuilt = { sources: [], nodes: [] };

  if (safeOffsetMs >= recipe.durationMs) return built;

  try {
    for (const seg of recipe.segments) {
      const segEndMs = seg.startMs + seg.durationMs;
      if (segEndMs <= safeOffsetMs) continue;

      const clippedStartMs = Math.max(seg.startMs, safeOffsetMs);
      const remainingMs = segEndMs - clippedStartMs;
      if (remainingMs < MIN_REMAINING_MS) continue;

      const whenSec = safeAtSec + (clippedStartMs - safeOffsetMs) / 1000;
      const durSec = remainingMs / 1000;
      const elapsedRatio = seg.durationMs > 0 ? (clippedStartMs - seg.startMs) / seg.durationMs : 0;
      const resumedMidSegment = elapsedRatio > 0;

      if (seg.kind === 'tone') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = seg.type;
        applyFrequency(osc.frequency, whenSec, durSec, seg.startHz, seg.endHz, elapsedRatio);
        applyEnvelope(gain.gain, whenSec, durSec, seg.peak, seg.attackMs, seg.releaseMs, resumedMidSegment);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(whenSec);
        osc.stop(whenSec + durSec + STOP_TAIL_SEC);
        built.sources.push(osc);
        built.nodes.push(osc, gain);
      } else {
        const source = ctx.createBufferSource();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        source.buffer = getNoiseBuffer(ctx);
        source.loop = true;
        filter.type = seg.filter;
        filter.Q.value = seg.q ?? 1;
        applyFrequency(filter.frequency, whenSec, durSec, seg.startHz, seg.endHz, elapsedRatio);
        applyEnvelope(gain.gain, whenSec, durSec, seg.peak, seg.attackMs, seg.releaseMs, resumedMidSegment);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start(whenSec);
        source.stop(whenSec + durSec + STOP_TAIL_SEC);
        built.sources.push(source);
        built.nodes.push(source, filter, gain);
      }
    }
    return built;
  } catch (error) {
    stopBuilt(built);
    throw error;
  }
}
