// Procedural WebAudio synthesizer for all 11 Case #02 cues + WorldSound adapter
// (case-02-rewind-and-notebook/2.1; design §5, DD-6, R7.3, R11.1–R11.4, R18.2, R21.1).
//
// Zero external audio files and zero network requests. Shares the session `AudioGate`
// from `src/app/sound.ts` so no `AudioContext` is constructed before the player's
// first gesture, synthesizes deterministic white-noise (xorshift32) and Paul Kellet
// 7-pole pink-noise buffers per `AudioContext`, supports exact `positionMs`
// pause/resume segment continuation, softens `popupSiren` when `reduceEffects` is
// `true`, and never throws out of `play`, `pause`, `resume`, `stop`, or `stopAll`.
import {
  CASE02_CUE_IDS,
  CASE02_WORLD_SOUND_CUES,
  type Case02AudioPort,
  type Case02CueId,
  type Case02PlayOptions,
  type Case02WorldSoundCue,
  type Clock,
  type SoundHandle,
  type TimerHandle,
} from '../presentation/case02/ports';
import type { AudioGate } from './sound';

export { CASE02_CUE_IDS, CASE02_WORLD_SOUND_CUES };
export type { Case02CueId, Case02PlayOptions, Case02WorldSoundCue };

export type Case02CueBuilt = {
  readonly sources: AudioScheduledSourceNode[];
  readonly nodes: AudioNode[];
};

export type Case02ToneSegment = {
  readonly kind: 'tone';
  readonly startMs: number;
  readonly durationMs: number;
  readonly type: OscillatorType;
  readonly startHz: number;
  readonly endHz?: number;
  readonly peak: number;
  readonly attackMs?: number;
  readonly releaseMs?: number;
};

export type Case02NoiseSegment = {
  readonly kind: 'noise';
  readonly noiseKind?: 'white' | 'pink';
  readonly startMs: number;
  readonly durationMs: number;
  readonly filter: BiquadFilterType;
  readonly startHz: number;
  readonly endHz?: number;
  readonly q?: number;
  readonly peak: number;
  readonly attackMs?: number;
  readonly releaseMs?: number;
};

export type Case02CueSegment = Case02ToneSegment | Case02NoiseSegment;

export type Case02CueRecipe = {
  readonly durationMs: number;
  readonly segments: readonly Case02CueSegment[];
};

/** Softened `popupSiren` recipe used when `opts?.reduceEffects === true` (design §5, R7.3, R18.2). */
export const CASE02_POPUP_SIREN_REDUCED_RECIPE: Case02CueRecipe = Object.freeze({
  durationMs: 320,
  segments: Object.freeze([
    Object.freeze({
      kind: 'tone' as const,
      startMs: 0,
      durationMs: 320,
      type: 'sine' as const,
      startHz: 440,
      peak: 0.038,
      attackMs: 14,
      releaseMs: 120,
    }),
  ]),
});

export const CASE02_CUE_RECIPES: Readonly<Record<Case02CueId, Case02CueRecipe>> = Object.freeze({
  // F Investigator Penlight toggle: crisp brass micro-switch click (25 ms).
  penlightClick: {
    durationMs: 25,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 12, type: 'square', startHz: 2200, endHz: 1150, peak: 0.08, attackMs: 2 },
      { kind: 'noise', noiseKind: 'white', startMs: 0, durationMs: 25, filter: 'bandpass', startHz: 3600, q: 3.5, peak: 0.14, attackMs: 2 },
    ],
  },

  // C2_SCARE_01: webcam mechanical reed relay click + faint release (220 ms).
  webcamRelayClick: {
    durationMs: 220,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 28, type: 'square', startHz: 1850, endHz: 920, peak: 0.07, attackMs: 2 },
      { kind: 'noise', noiseKind: 'white', startMs: 0, durationMs: 35, filter: 'bandpass', startHz: 3200, q: 3.2, peak: 0.16, attackMs: 2 },
      { kind: 'tone', startMs: 140, durationMs: 60, type: 'square', startHz: 1120, endHz: 760, peak: 0.05, attackMs: 2 },
      { kind: 'noise', noiseKind: 'white', startMs: 140, durationMs: 60, filter: 'bandpass', startHz: 2400, q: 2.6, peak: 0.06, attackMs: 2 },
    ],
  },

  // C2_SCARE_02: Privacy-Curtain sub-bass blank + 6 HDD voice-coil seeks + 5 phantom keystrokes (1450 ms).
  privacyCurtainSeek: {
    durationMs: 1450,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 280, type: 'sine', startHz: 96, endHz: 38, peak: 0.20, attackMs: 6, releaseMs: 120 },
      { kind: 'noise', noiseKind: 'pink', startMs: 180, durationMs: 28, filter: 'bandpass', startHz: 1650, endHz: 2350, q: 4.0, peak: 0.12, attackMs: 2 },
      { kind: 'noise', noiseKind: 'pink', startMs: 290, durationMs: 28, filter: 'bandpass', startHz: 2600, endHz: 1850, q: 4.0, peak: 0.12, attackMs: 2 },
      { kind: 'noise', noiseKind: 'pink', startMs: 360, durationMs: 28, filter: 'bandpass', startHz: 1950, endHz: 2900, q: 4.0, peak: 0.13, attackMs: 2 },
      { kind: 'noise', noiseKind: 'pink', startMs: 520, durationMs: 28, filter: 'bandpass', startHz: 2850, endHz: 1750, q: 4.0, peak: 0.12, attackMs: 2 },
      { kind: 'noise', noiseKind: 'pink', startMs: 690, durationMs: 28, filter: 'bandpass', startHz: 1700, endHz: 2650, q: 4.0, peak: 0.12, attackMs: 2 },
      { kind: 'noise', noiseKind: 'pink', startMs: 840, durationMs: 28, filter: 'bandpass', startHz: 2450, endHz: 1650, q: 4.0, peak: 0.11, attackMs: 2 },
      { kind: 'noise', noiseKind: 'white', startMs: 420, durationMs: 18, filter: 'highpass', startHz: 3800, q: 1.4, peak: 0.11, attackMs: 2 },
      { kind: 'noise', noiseKind: 'white', startMs: 610, durationMs: 18, filter: 'highpass', startHz: 4100, q: 1.4, peak: 0.10, attackMs: 2 },
      { kind: 'noise', noiseKind: 'white', startMs: 780, durationMs: 18, filter: 'highpass', startHz: 3850, q: 1.4, peak: 0.11, attackMs: 2 },
      { kind: 'noise', noiseKind: 'white', startMs: 980, durationMs: 18, filter: 'highpass', startHz: 4200, q: 1.4, peak: 0.10, attackMs: 2 },
      { kind: 'noise', noiseKind: 'white', startMs: 1190, durationMs: 18, filter: 'highpass', startHz: 3900, q: 1.4, peak: 0.10, attackMs: 2 },
    ],
  },

  // C2_SCARE_03: PSTN telephone dead-air hiss + 3 North American SIT disconnect tones (2300 ms).
  deadAirDisconnect: {
    durationMs: 2300,
    segments: [
      { kind: 'noise', noiseKind: 'pink', startMs: 0, durationMs: 1150, filter: 'bandpass', startHz: 1150, q: 0.85, peak: 0.075, attackMs: 25, releaseMs: 60 },
      { kind: 'tone', startMs: 1180, durationMs: 330, type: 'sine', startHz: 950, peak: 0.11, attackMs: 6, releaseMs: 35 },
      { kind: 'tone', startMs: 1540, durationMs: 330, type: 'sine', startHz: 1400, peak: 0.11, attackMs: 6, releaseMs: 35 },
      { kind: 'tone', startMs: 1900, durationMs: 330, type: 'sine', startHz: 1800, peak: 0.11, attackMs: 6, releaseMs: 35 },
    ],
  },

  // C2_SCARE_03: 4 damped wooden storm-sash shudder bursts + frame thump (180 ms).
  windowSashRattle: {
    durationMs: 180,
    segments: [
      { kind: 'noise', noiseKind: 'pink', startMs: 0, durationMs: 90, filter: 'lowpass', startHz: 180, q: 1.1, peak: 0.07, attackMs: 4 },
      { kind: 'noise', noiseKind: 'pink', startMs: 0, durationMs: 32, filter: 'bandpass', startHz: 820, q: 4.2, peak: 0.13, attackMs: 2 },
      { kind: 'noise', noiseKind: 'pink', startMs: 42, durationMs: 32, filter: 'bandpass', startHz: 960, q: 4.2, peak: 0.13, attackMs: 2 },
      { kind: 'noise', noiseKind: 'pink', startMs: 88, durationMs: 32, filter: 'bandpass', startHz: 1100, q: 4.2, peak: 0.12, attackMs: 2 },
      { kind: 'noise', noiseKind: 'pink', startMs: 136, durationMs: 32, filter: 'bandpass', startHz: 1240, q: 4.2, peak: 0.11, attackMs: 2 },
    ],
  },

  // C2_SCARE_04: distant transformer arc + 1920s Grandfather Clock tubular chime F2/C2 (2600 ms).
  transformerArcChime: {
    durationMs: 2600,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 580, type: 'sawtooth', startHz: 60, peak: 0.08, attackMs: 10, releaseMs: 140 },
      { kind: 'tone', startMs: 0, durationMs: 580, type: 'sawtooth', startHz: 120, peak: 0.06, attackMs: 10, releaseMs: 140 },
      { kind: 'noise', noiseKind: 'white', startMs: 0, durationMs: 580, filter: 'bandpass', startHz: 2400, q: 2.5, peak: 0.12, attackMs: 6, releaseMs: 120 },
      { kind: 'tone', startMs: 420, durationMs: 2100, type: 'sine', startHz: 87.31, peak: 0.19, attackMs: 8 },
      { kind: 'tone', startMs: 420, durationMs: 2150, type: 'triangle', startHz: 65.41, peak: 0.14, attackMs: 10 },
      { kind: 'tone', startMs: 420, durationMs: 1400, type: 'sine', startHz: 261.63, peak: 0.05, attackMs: 6 },
    ],
  },

  // C2_SCARE_05: Corkboard yarn snap + cork pushpin rattle (340 ms).
  yarnSnap: {
    durationMs: 340,
    segments: [
      { kind: 'noise', noiseKind: 'white', startMs: 0, durationMs: 26, filter: 'bandpass', startHz: 2100, q: 2.8, peak: 0.18, attackMs: 2 },
      { kind: 'tone', startMs: 0, durationMs: 95, type: 'triangle', startHz: 420, endHz: 155, peak: 0.12, attackMs: 2 },
      { kind: 'noise', noiseKind: 'pink', startMs: 130, durationMs: 40, filter: 'bandpass', startHz: 1450, q: 2.4, peak: 0.09, attackMs: 2 },
    ],
  },

  // C2_SCARE_06 @ power_hum (350 ms): magnetic tape/HDD capstan seek sweep + oxide hiss (1550 ms).
  tapeSeekSweep: {
    durationMs: 1550,
    segments: [
      { kind: 'noise', noiseKind: 'white', startMs: 0, durationMs: 40, filter: 'bandpass', startHz: 2500, q: 2.2, peak: 0.13, attackMs: 2 },
      { kind: 'tone', startMs: 0, durationMs: 40, type: 'square', startHz: 1050, endHz: 640, peak: 0.05, attackMs: 2 },
      { kind: 'tone', startMs: 40, durationMs: 920, type: 'sawtooth', startHz: 220, endHz: 1480, peak: 0.065, attackMs: 35, releaseMs: 60 },
      { kind: 'tone', startMs: 960, durationMs: 560, type: 'sawtooth', startHz: 1480, endHz: 410, peak: 0.055, attackMs: 15, releaseMs: 90 },
      { kind: 'tone', startMs: 40, durationMs: 920, type: 'triangle', startHz: 330, endHz: 1960, peak: 0.035, attackMs: 40, releaseMs: 60 },
      { kind: 'tone', startMs: 960, durationMs: 560, type: 'triangle', startHz: 1960, endHz: 540, peak: 0.03, attackMs: 15, releaseMs: 90 },
      { kind: 'noise', noiseKind: 'pink', startMs: 30, durationMs: 930, filter: 'bandpass', startHz: 1300, endHz: 3600, q: 1.5, peak: 0.08, attackMs: 35, releaseMs: 60 },
      { kind: 'noise', noiseKind: 'pink', startMs: 960, durationMs: 570, filter: 'bandpass', startHz: 3600, endHz: 1500, q: 1.5, peak: 0.075, attackMs: 15, releaseMs: 95 },
    ],
  },

  // C2_SCARE_06 @ dial_rewind (1050 ms): 350+440 Hz dial tone warping downward (1400 ms).
  dialToneRewind: {
    durationMs: 1400,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 450, type: 'sine', startHz: 350, peak: 0.08, attackMs: 10, releaseMs: 20 },
      { kind: 'tone', startMs: 0, durationMs: 450, type: 'sine', startHz: 440, peak: 0.08, attackMs: 10, releaseMs: 20 },
      { kind: 'tone', startMs: 450, durationMs: 910, type: 'sine', startHz: 350, endHz: 195, peak: 0.08, attackMs: 8, releaseMs: 140 },
      { kind: 'tone', startMs: 450, durationMs: 910, type: 'sine', startHz: 440, endHz: 245, peak: 0.08, attackMs: 8, releaseMs: 140 },
      { kind: 'noise', noiseKind: 'pink', startMs: 450, durationMs: 940, filter: 'bandpass', startHz: 900, endHz: 480, q: 1.8, peak: 0.045, attackMs: 20, releaseMs: 160 },
    ],
  },

  // ACT3 BEAT_1 @ hijack_lockup (550 ms): 2 alternating 880/1320 Hz lockup pulses (960 ms).
  popupSiren: {
    durationMs: 960,
    segments: [
      { kind: 'tone', startMs: 0, durationMs: 210, type: 'triangle', startHz: 880, peak: 0.095, attackMs: 6, releaseMs: 25 },
      { kind: 'tone', startMs: 220, durationMs: 210, type: 'triangle', startHz: 1320, peak: 0.095, attackMs: 6, releaseMs: 25 },
      { kind: 'tone', startMs: 480, durationMs: 210, type: 'triangle', startHz: 880, peak: 0.095, attackMs: 6, releaseMs: 25 },
      { kind: 'tone', startMs: 700, durationMs: 210, type: 'triangle', startHz: 1320, peak: 0.095, attackMs: 6, releaseMs: 25 },
    ],
  },

  // ACT4 *The Notebook* @ ink_stroke (0 ms): 4 nib-on-cotton-paper strokes + blotter warmth (980 ms).
  fountainPenScratch: {
    durationMs: 980,
    segments: [
      { kind: 'noise', noiseKind: 'pink', startMs: 0, durationMs: 210, filter: 'bandpass', startHz: 2400, endHz: 3100, q: 2.4, peak: 0.065, attackMs: 12, releaseMs: 45 },
      { kind: 'noise', noiseKind: 'pink', startMs: 250, durationMs: 180, filter: 'bandpass', startHz: 2550, endHz: 3300, q: 2.4, peak: 0.065, attackMs: 10, releaseMs: 40 },
      { kind: 'noise', noiseKind: 'pink', startMs: 490, durationMs: 230, filter: 'bandpass', startHz: 2400, endHz: 3200, q: 2.4, peak: 0.065, attackMs: 12, releaseMs: 50 },
      { kind: 'noise', noiseKind: 'pink', startMs: 760, durationMs: 200, filter: 'bandpass', startHz: 2500, endHz: 2950, q: 2.4, peak: 0.060, attackMs: 10, releaseMs: 55 },
      { kind: 'noise', noiseKind: 'pink', startMs: 0, durationMs: 960, filter: 'lowpass', startHz: 320, q: 0.8, peak: 0.025, attackMs: 20, releaseMs: 100 },
    ],
  },
});

export function getCase02CueRecipe(
  cue: Case02CueId,
  reduceEffects = false,
): Case02CueRecipe {
  if (cue === 'popupSiren' && reduceEffects) {
    return CASE02_POPUP_SIREN_REDUCED_RECIPE;
  }
  return CASE02_CUE_RECIPES[cue];
}

const MIN_GAIN = 0.0001;
const MIN_REMAINING_MS = 5;
const STOP_TAIL_SEC = 0.02;

const whiteNoiseBuffers = new WeakMap<AudioContext, AudioBuffer>();
const pinkNoiseBuffers = new WeakMap<AudioContext, AudioBuffer>();

function resolveSampleRate(ctx: AudioContext): number {
  return Number.isFinite(ctx.sampleRate) && ctx.sampleRate > 0
    ? Math.floor(ctx.sampleRate)
    : 44100;
}

/** Deterministic 1-second xorshift32 white-noise buffer cached per AudioContext. */
export function getCase02WhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
  let buffer = whiteNoiseBuffers.get(ctx);
  if (buffer === undefined) {
    const sr = resolveSampleRate(ctx);
    buffer = ctx.createBuffer(1, sr, sr);
    const data = buffer.getChannelData(0);
    let seed = 0x5f3759df;
    for (let i = 0; i < data.length; i += 1) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      data[i] = ((seed >>> 0) / 0xffffffff) * 2 - 1;
    }
    whiteNoiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

/** Deterministic 2-second Paul Kellet 7-pole pink-noise buffer cached per AudioContext. */
export function getCase02PinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  let buffer = pinkNoiseBuffers.get(ctx);
  if (buffer === undefined) {
    const sr = resolveSampleRate(ctx);
    const length = sr * 2;
    buffer = ctx.createBuffer(1, length, sr);
    const data = buffer.getChannelData(0);
    let seed = 0x9e3779b9;
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let maxAbs = 0;

    for (let i = 0; i < data.length; i += 1) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const white = ((seed >>> 0) / 0xffffffff) * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
      data[i] = pink;
      const abs = Math.abs(pink);
      if (abs > maxAbs) maxAbs = abs;
    }

    if (maxAbs > 0) {
      const norm = 0.85 / maxAbs;
      for (let i = 0; i < data.length; i += 1) {
        data[i]! *= norm;
      }
    }
    pinkNoiseBuffers.set(ctx, buffer);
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
  const rawAttackSec = resumedMidSegment ? 0.005 : (attackMs ?? 6) / 1000;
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

export function disconnectCase02Built(built: Case02CueBuilt): void {
  for (const node of built.nodes) {
    try {
      node.disconnect();
    } catch {
      // Ignore already-disconnected nodes.
    }
  }
}

export function stopCase02Built(built: Case02CueBuilt): void {
  for (const source of built.sources) {
    try {
      source.stop();
    } catch {
      // Ignore already-stopped sources.
    }
  }
  disconnectCase02Built(built);
}

/**
 * Schedules unelapsed synthesis segments of `cue` starting at `offsetMs` into WebAudio
 * time `atSec`. Cleans up partially constructed nodes if any WebAudio API call throws.
 */
export function scheduleCase02Cue(
  ctx: AudioContext,
  cue: Case02CueId,
  atSec: number,
  offsetMs = 0,
  opts?: Case02PlayOptions,
): Case02CueBuilt {
  const recipe = getCase02CueRecipe(cue, opts?.reduceEffects === true);
  const safeOffsetMs = Number.isFinite(offsetMs) && offsetMs > 0 ? offsetMs : 0;
  const safeAtSec = Number.isFinite(atSec) && atSec >= 0 ? atSec : 0;
  const built: Case02CueBuilt = { sources: [], nodes: [] };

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
      const elapsedRatio =
        seg.durationMs > 0 ? (clippedStartMs - seg.startMs) / seg.durationMs : 0;
      const resumedMidSegment = elapsedRatio > 0;

      if (seg.kind === 'tone') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = seg.type;
        applyFrequency(osc.frequency, whenSec, durSec, seg.startHz, seg.endHz, elapsedRatio);
        applyEnvelope(
          gain.gain,
          whenSec,
          durSec,
          seg.peak,
          seg.attackMs,
          seg.releaseMs,
          resumedMidSegment,
        );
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
        source.buffer =
          seg.noiseKind === 'pink'
            ? getCase02PinkNoiseBuffer(ctx)
            : getCase02WhiteNoiseBuffer(ctx);
        source.loop = true;
        filter.type = seg.filter;
        filter.Q.value = seg.q ?? 1;
        applyFrequency(
          filter.frequency,
          whenSec,
          durSec,
          seg.startHz,
          seg.endHz,
          elapsedRatio,
        );
        applyEnvelope(
          gain.gain,
          whenSec,
          durSec,
          seg.peak,
          seg.attackMs,
          seg.releaseMs,
          resumedMidSegment,
        );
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
    stopCase02Built(built);
    throw error;
  }
}

export interface Case02SoundPort extends Case02AudioPort {
  /** Immediately stops all active voices and loop timers across the port. */
  stopAll(): void;
}

export type CreateCase02SoundPortArgs = {
  readonly gate: AudioGate;
  readonly clock?: Clock;
};

export interface Case02WorldSound {
  play(cue: Case02WorldSoundCue): void;
  stopAll(): void;
}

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

function resolveOpenContext(gate: AudioGate): AudioContext | null {
  try {
    if (!gate.unlocked) return null;
    const ctx = gate.context();
    if (ctx === null || ctx.state === 'closed') return null;
    return ctx;
  } catch {
    return null;
  }
}

type Voice = { stop(): void };
type HandleState = 'playing' | 'paused' | 'stopped';

export function createCase02SoundPort(args: CreateCase02SoundPortArgs): Case02SoundPort {
  const { gate } = args;
  const clock = args.clock ?? createFallbackClock();
  const liveHandles = new Set<SoundHandle>();

  function play(cue: Case02CueId, playOpts?: Case02PlayOptions): SoundHandle {
    const loop = playOpts?.loop === true;
    const reduceEffects = playOpts?.reduceEffects === true;
    const recipe = getCase02CueRecipe(cue, reduceEffects);
    const recipeDurationMs = recipe.durationMs;

    let state: HandleState = 'playing';
    let bankedMs = 0;
    let resumedAtMs = clock.now();
    // Handles created before the first user gesture stay silent for their lifetime (R11.2).
    const audible = resolveOpenContext(gate) !== null;
    const activeVoices = new Set<Voice>();
    let loopTimer: TimerHandle | null = null;

    function cancelLoopTimer(): void {
      if (loopTimer === null) return;
      const timer = loopTimer;
      loopTimer = null;
      try {
        timer.cancel();
      } catch {
        // Ignore timer cancel errors.
      }
    }

    function stopActiveAudio(): void {
      cancelLoopTimer();
      for (const voice of [...activeVoices]) voice.stop();
      activeVoices.clear();
    }

    function trackBuilt(built: Case02CueBuilt): void {
      if (built.sources.length === 0) {
        if (built.nodes.length > 0) disconnectCase02Built(built);
        return;
      }
      let remaining = built.sources.length;
      let ended = false;
      const voice: Voice = {
        stop() {
          if (ended) return;
          ended = true;
          activeVoices.delete(voice);
          stopCase02Built(built);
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
            disconnectCase02Built(built);
          }
        };
      }
    }

    function scheduleLoopCycle(delayMs: number): void {
      const ctx = audible ? resolveOpenContext(gate) : null;
      if (ctx === null || state !== 'playing') return;
      const timer = clock.setTimer(delayMs, () => {
        if (loopTimer !== timer) return;
        loopTimer = null;
        const activeCtx = audible ? resolveOpenContext(gate) : null;
        if (state !== 'playing' || activeCtx === null) return;
        try {
          trackBuilt(
            scheduleCase02Cue(activeCtx, cue, activeCtx.currentTime, 0, {
              loop,
              reduceEffects,
            }),
          );
        } catch {
          // Never throw out of WebAudio playback.
        }
        if (recipeDurationMs > 0) {
          scheduleLoopCycle(recipeDurationMs);
        }
      });
      loopTimer = timer;
    }

    function scheduleOutputFrom(offsetMs: number): void {
      const ctx = audible ? resolveOpenContext(gate) : null;
      if (ctx === null || state !== 'playing' || recipeDurationMs <= 0) return;
      if (loop) {
        const cycleOffsetMs = offsetMs % recipeDurationMs;
        const remainingInCycleMs = Math.max(1, recipeDurationMs - cycleOffsetMs);
        try {
          trackBuilt(
            scheduleCase02Cue(ctx, cue, ctx.currentTime, cycleOffsetMs, {
              loop,
              reduceEffects,
            }),
          );
        } catch {
          // Never throw out of play/resume.
        }
        scheduleLoopCycle(remainingInCycleMs);
      } else {
        if (offsetMs >= recipeDurationMs) return;
        try {
          trackBuilt(
            scheduleCase02Cue(ctx, cue, ctx.currentTime, offsetMs, {
              loop,
              reduceEffects,
            }),
          );
        } catch {
          // Never throw out of play/resume.
        }
      }
    }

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
        liveHandles.delete(handle);
      },
    };

    liveHandles.add(handle);
    scheduleOutputFrom(0);
    return handle;
  }

  function stopAll(): void {
    for (const handle of [...liveHandles]) {
      try {
        handle.stop();
      } catch {
        // Ignore stop errors.
      }
    }
    liveHandles.clear();
  }

  return { play, stopAll };
}

/**
 * Adapts the 7 `Case02WorldSoundCue`s for ACT1/ACT2 (`C2I` penlight & `C2_SCARE_01`–`05`).
 * `stopAll()` stops only handles started via this world adapter so ACT2 -> ACT3 handoff
 * cleanup never interrupts ACT3 `C2_SCARE_06` cues on the shared `Case02SoundPort`.
 */
export function createCase02WorldSound(port: Case02SoundPort): Case02WorldSound {
  const worldHandles = new Set<SoundHandle>();
  return {
    play(cue: Case02WorldSoundCue): void {
      const handle = port.play(cue);
      worldHandles.add(handle);
    },
    stopAll(): void {
      for (const handle of [...worldHandles]) {
        try {
          handle.stop();
        } catch {
          // Ignore stop errors.
        }
      }
      worldHandles.clear();
    },
  };
}
