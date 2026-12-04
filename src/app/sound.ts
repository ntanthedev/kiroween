// The Web Audio ports (R23.1-R23.4, R26.3, R4.6): the UiSound port of src/ui and the
// WorldSound port of src/world. Every sound is synthesized here from oscillators and
// noise, so the Static_Build holds no audio file and nothing leaves it (R26.3).
//
// Nothing sounds before the Player's first click or key press of the Session: the
// AudioContext is created by `AudioGate.unlock()`, which `DomPorts` calls from that
// first gesture (R4.6). A cue requested before then is dropped, not queued.
import type { UiSound, UiSoundCue } from '../ui/sound';
import type { WorldSound, WorldSoundCue } from '../world/sound';

/** Creates the one AudioContext of the Session, or null when the browser has none. */
export type AudioContextFactory = () => AudioContext | null;

/** Holds the Session's one AudioContext, created only by the first gesture. */
export interface AudioGate {
  /** True once a gesture has created the context. */
  readonly unlocked: boolean;
  /** Called by the first-gesture listener; later calls do nothing. */
  unlock(): void;
  /** The context, or null before the first gesture or when the browser has no Web Audio. */
  context(): AudioContext | null;
}

function browserAudioContext(): AudioContext | null {
  return typeof globalThis.AudioContext === 'function' ? new globalThis.AudioContext() : null;
}

export function createAudioGate(factory: AudioContextFactory = browserAudioContext): AudioGate {
  let ctx: AudioContext | null = null;
  let unlocked = false;
  return {
    get unlocked() {
      return unlocked;
    },
    unlock() {
      if (unlocked) return;
      unlocked = true;
      try {
        ctx = factory();
        if (ctx !== null && ctx.state === 'suspended') void ctx.resume();
      } catch {
        ctx = null;
      }
    },
    context: () => ctx,
  };
}

// --- Voices: every sound a port started, so `stopAll()` can end them --------

type Voice = { stop(): void };

export type VoiceSet = {
  /** Starts tracking sources and nodes as one voice that ends when its last source ends. */
  add(sources: readonly AudioScheduledSourceNode[], nodes: readonly AudioNode[]): void;
  stopAll(): void;
};

export function createVoiceSet(): VoiceSet {
  const voices = new Set<Voice>();
  return {
    add(sources, nodes) {
      let stopped = false;
      let live = sources.length;
      const voice: Voice = {
        stop() {
          if (stopped) return;
          stopped = true;
          voices.delete(voice);
          for (const source of sources) {
            try {
              source.stop();
            } catch {
              // Already stopped or never started: nothing left to end.
            }
          }
          for (const node of nodes) node.disconnect();
        },
      };
      voices.add(voice);
      for (const source of sources) {
        source.onended = () => {
          live -= 1;
          if (live <= 0) voice.stop();
        };
      }
    },
    stopAll() {
      for (const voice of [...voices]) voice.stop();
    },
  };
}

// --- Synthesis helpers -------------------------------------------------------

/** What a builder created: the sources to end and every node to disconnect. */
export type Built = { sources: AudioScheduledSourceNode[]; nodes: AudioNode[] };

export function emptyBuilt(): Built {
  return { sources: [], nodes: [] };
}

/** One enveloped oscillator note: a quick attack, then a decay to silence over `durationS`. */
export function addTone(
  ctx: AudioContext,
  built: Built,
  spec: { type: OscillatorType; hz: number; at: number; durationS: number; peak: number },
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = spec.type;
  osc.frequency.value = spec.hz;
  gain.gain.setValueAtTime(0, spec.at);
  gain.gain.linearRampToValueAtTime(spec.peak, spec.at + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, spec.at + spec.durationS);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(spec.at);
  osc.stop(spec.at + spec.durationS + 0.02);
  built.sources.push(osc);
  built.nodes.push(osc, gain);
}

const noiseBuffers = new WeakMap<AudioContext, AudioBuffer>();
const rainBuffers = new WeakMap<AudioContext, AudioBuffer>();

/** One second of white noise, made once per context. */
function noiseBuffer(ctx: AudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (buffer === undefined) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const len = data.length;
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

/** Four seconds of Paul Kellet pink-noise rain with brownian warmth and sparse droplet patter. */
function rainBuffer(ctx: AudioContext): AudioBuffer {
  let buffer = rainBuffers.get(ctx);
  if (buffer === undefined) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const len = data.length;
    const sr = Math.max(1, ctx.sampleRate);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let brown = 0;
    let dropEnv = 0;
    let dropDecay = 0.95;
    let dropPhase = 0;
    let dropStep = 0;

    const nextSample = () => {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;

      brown = (brown + 0.02 * white) / 1.02;

      if (Math.random() < 18 / sr) {
        const dropSamples = ((2 + Math.random() * 4) / 1000) * sr;
        dropDecay = Math.exp(-3 / Math.max(1, dropSamples));
        dropEnv = 0.35 + Math.random() * 0.55;
        dropStep = (2 * Math.PI * (1200 + Math.random() * 1800)) / sr;
        dropPhase = 0;
      }
      const droplet = dropEnv * (0.65 * Math.cos(dropPhase) + 0.35 * white);
      dropPhase += dropStep;
      dropEnv *= dropDecay;

      return pink * 0.78 + brown * 1.4 + droplet * 0.45;
    };

    for (let i = 0; i < len; i += 1) {
      data[i] = nextSample();
    }

    // Crossfade the loop head with the natural continuation of the tail so wrapping has no click.
    const fade = Math.min(512, Math.floor(len / 8));
    for (let i = 0; i < fade; i += 1) {
      const t = i / fade;
      data[i] = nextSample() * (1 - t) + data[i] * t;
    }

    let maxAbs = 0;
    for (let i = 0; i < len; i += 1) {
      const abs = Math.abs(data[i]);
      if (abs > maxAbs) maxAbs = abs;
    }
    if (maxAbs > 0) {
      const norm = 0.7 / maxAbs;
      for (let i = 0; i < len; i += 1) data[i] *= norm;
    }

    rainBuffers.set(ctx, buffer);
  }
  return buffer;
}

/** Filtered noise: a burst of `durationS`, or a loop (fading in over `fadeInS`) until it is stopped. */
export function addNoise(
  ctx: AudioContext,
  built: Built,
  spec: {
    buffer?: AudioBuffer;
    filter: BiquadFilterType;
    hz: number;
    q?: number;
    at: number;
    durationS: number;
    peak: number;
    loop?: boolean;
    fadeInS?: number;
  },
): void {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = spec.buffer ?? noiseBuffer(ctx);
  source.loop = spec.loop === true;
  filter.type = spec.filter;
  filter.frequency.value = spec.hz;
  filter.Q.value = spec.q ?? 1;
  gain.gain.setValueAtTime(0, spec.at);
  gain.gain.linearRampToValueAtTime(spec.peak, spec.at + (spec.fadeInS ?? 0.005));
  if (spec.loop !== true) {
    gain.gain.exponentialRampToValueAtTime(0.0001, spec.at + spec.durationS);
  }
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(spec.at);
  if (spec.loop !== true) source.stop(spec.at + spec.durationS + 0.02);
  built.sources.push(source);
  built.nodes.push(source, filter, gain);
}

type Builder = (ctx: AudioContext, at: number) => Built;

const RING_CYCLE_S = 3;
const RAIN_THUNDER_CYCLE_S = 11;

/** Distant rolling thunder: two lowpass swells plus a downward sub-bass boom. */
export function distantThunder(ctx: AudioContext, at: number, built: Built = emptyBuilt(), scale = 1): Built {
  addNoise(ctx, built, {
    buffer: rainBuffer(ctx),
    filter: 'lowpass',
    hz: 220,
    q: 0.85,
    at,
    durationS: 3.2,
    peak: 0.2 * scale,
    fadeInS: 0.28,
  });
  addNoise(ctx, built, {
    filter: 'lowpass',
    hz: 115,
    q: 0.9,
    at: at + 0.75,
    durationS: 3.65,
    peak: 0.24 * scale,
    fadeInS: 0.45,
  });

  const boomAt = at + 0.08;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(58, boomAt);
  osc.frequency.exponentialRampToValueAtTime(28, at + 3.4);
  gain.gain.setValueAtTime(0, boomAt);
  gain.gain.linearRampToValueAtTime(0.14 * scale, boomAt + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 3.5);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(boomAt);
  osc.stop(at + 3.5 + 0.02);
  built.sources.push(osc);
  built.nodes.push(osc, gain);
  return built;
}

function rain(ctx: AudioContext, at: number, built: Built = emptyBuilt()): Built {
  const buffer = rainBuffer(ctx);
  addNoise(ctx, built, { buffer, filter: 'lowpass', hz: 1100, q: 0.55, at, durationS: 0, peak: 0.09, loop: true, fadeInS: 1.4 });
  addNoise(ctx, built, { buffer, filter: 'bandpass', hz: 420, q: 0.65, at, durationS: 0, peak: 0.055, loop: true, fadeInS: 1.6 });
  addNoise(ctx, built, { buffer, filter: 'bandpass', hz: 1850, q: 0.8, at, durationS: 0, peak: 0.022, loop: true, fadeInS: 1.8 });
  distantThunder(ctx, at + 1.5, built, 0.85);
  return built;
}

/** A two-ring phone call: 440 Hz and 480 Hz together, two bursts then a pause. */
function ringCycle(ctx: AudioContext, at: number, built: Built = emptyBuilt()): Built {
  for (const offset of [0, 0.6]) {
    addTone(ctx, built, { type: 'sine', hz: 440, at: at + offset, durationS: 0.45, peak: 0.12 });
    addTone(ctx, built, { type: 'sine', hz: 480, at: at + offset, durationS: 0.45, peak: 0.12 });
  }
  return built;
}

/** Cues that go on until stopAll(): the port schedules the next cycle again every few seconds. */
type Repeat = { everyS: number; build: Builder };

let callRingCycle = 0;

const UI_REPEATS: Partial<Record<UiSoundCue, Repeat>> = {
  callRingWithRain: {
    everyS: RING_CYCLE_S,
    build(ctx, at) {
      callRingCycle += 1;
      const built = ringCycle(ctx, at);
      if (callRingCycle % 4 === 0) distantThunder(ctx, at + 0.4, built, 0.75);
      return built;
    },
  },
  rain: {
    everyS: RAIN_THUNDER_CYCLE_S,
    build: (ctx, at) => distantThunder(ctx, at, emptyBuilt(), 0.85),
  },
};

const UI_BUILDERS: Record<UiSoundCue, Builder> = {
  callRingWithRain(ctx, at) {
    // The rain and the first ring cycle; the port schedules the later cycles (UI_REPEATS).
    callRingCycle = 0;
    return ringCycle(ctx, at, rain(ctx, at));
  },
  doorLockClick(ctx, at) {
    const built = emptyBuilt();
    addNoise(ctx, built, { filter: 'bandpass', hz: 3000, q: 2, at, durationS: 0.04, peak: 0.3 });
    addTone(ctx, built, { type: 'square', hz: 1200, at, durationS: 0.03, peak: 0.1 });
    addTone(ctx, built, { type: 'square', hz: 700, at: at + 0.12, durationS: 0.05, peak: 0.12 });
    addNoise(ctx, built, { filter: 'bandpass', hz: 2000, q: 2, at: at + 0.12, durationS: 0.05, peak: 0.25 });
    return built;
  },
  rain: (ctx, at) => rain(ctx, at),
  staticBurst(ctx, at) {
    const built = emptyBuilt();
    addNoise(ctx, built, { filter: 'highpass', hz: 1500, q: 0.7, at, durationS: 0.3, peak: 0.35 });
    return built;
  },
};

const WORLD_BUILDERS: Record<WorldSoundCue, Builder> = {
  fluorescentBuzz(ctx, at) {
    const built = emptyBuilt();
    addTone(ctx, built, { type: 'sawtooth', hz: 100, at, durationS: 1.4, peak: 0.05 });
    addTone(ctx, built, { type: 'triangle', hz: 300, at, durationS: 1.4, peak: 0.03 });
    addNoise(ctx, built, { filter: 'highpass', hz: 4000, at, durationS: 1.4, peak: 0.03 });
    return built;
  },
  louderClockTick(ctx, at) {
    const built = emptyBuilt();
    for (let tick = 0; tick < 4; tick += 1) {
      const start = at + tick;
      addNoise(ctx, built, { filter: 'bandpass', hz: 2500, q: 3, at: start, durationS: 0.04, peak: 0.3 });
      addTone(ctx, built, { type: 'square', hz: 900, at: start, durationS: 0.02, peak: 0.08 });
    }
    return built;
  },
  lowThunder: (ctx, at) => distantThunder(ctx, at, emptyBuilt(), 1.35),
  windowRattle(ctx, at) {
    const built = emptyBuilt();
    for (let rattle = 0; rattle < 8; rattle += 1) {
      addNoise(ctx, built, { filter: 'bandpass', hz: 900 + (rattle % 3) * 180, q: 4, at: at + rattle * 0.1, durationS: 0.07, peak: 0.14 });
    }
    return built;
  },
  doorKnocks(ctx, at) {
    const built = emptyBuilt();
    for (const offset of [0, 0.55, 1.1]) {
      addTone(ctx, built, { type: 'sine', hz: 90, at: at + offset, durationS: 0.14, peak: 0.8 });
      addNoise(ctx, built, { filter: 'lowpass', hz: 400, at: at + offset, durationS: 0.09, peak: 0.5 });
    }
    return built;
  },
};

function createPort<Cue extends string>(
  gate: AudioGate,
  builders: Record<Cue, Builder>,
  repeats: Partial<Record<Cue, Repeat>> = {},
): { play(cue: Cue): void; stopAll(): void } {
  const voices = createVoiceSet();
  const timers = new Map<Cue, ReturnType<typeof setInterval>>();
  const stopTimer = (cue: Cue) => {
    const timer = timers.get(cue);
    if (timer === undefined) return;
    clearInterval(timer);
    timers.delete(cue);
  };
  return {
    play(cue) {
      const ctx = gate.context();
      if (ctx === null) return;
      const built = builders[cue](ctx, ctx.currentTime);
      voices.add(built.sources, built.nodes);
      const repeat = repeats[cue];
      if (repeat === undefined) return;
      stopTimer(cue);
      timers.set(
        cue,
        setInterval(() => {
          const again = gate.context();
          if (again === null) return;
          const next = repeat.build(again, again.currentTime);
          voices.add(next.sources, next.nodes);
        }, repeat.everyS * 1000),
      );
    },
    stopAll() {
      for (const cue of [...timers.keys()]) stopTimer(cue);
      voices.stopAll();
    },
  };
}
/** The sounds of src/ui: the briefing call, the entry transition and the laptop glitch. */
export function createUiSound(gate: AudioGate): UiSound {
  return createPort(gate, UI_BUILDERS, UI_REPEATS);
}

/** The sounds of src/world: the light scares. */
export function createWorldSound(gate: AudioGate): WorldSound {
  return createPort(gate, WORLD_BUILDERS);
}
