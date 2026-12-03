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

/** One second of white noise, made once per context. */
function noiseBuffer(ctx: AudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (buffer === undefined) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

/** Filtered noise: a burst of `durationS`, or a loop (fading in over `fadeInS`) until it is stopped. */
export function addNoise(
  ctx: AudioContext,
  built: Built,
  spec: {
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
  source.buffer = noiseBuffer(ctx);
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

function rain(ctx: AudioContext, at: number, built: Built = emptyBuilt()): Built {
  addNoise(ctx, built, { filter: 'bandpass', hz: 5500, q: 0.4, at, durationS: 0, peak: 0.05, loop: true, fadeInS: 1.5 });
  addNoise(ctx, built, { filter: 'lowpass', hz: 700, q: 0.7, at, durationS: 0, peak: 0.04, loop: true, fadeInS: 1.5 });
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

const UI_REPEATS: Partial<Record<UiSoundCue, Repeat>> = {
  callRingWithRain: { everyS: RING_CYCLE_S, build: (ctx, at) => ringCycle(ctx, at) },
};

const UI_BUILDERS: Record<UiSoundCue, Builder> = {
  callRingWithRain(ctx, at) {
    // The rain and the first ring cycle; the port schedules the later cycles (UI_REPEATS).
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
  lowThunder(ctx, at) {
    const built = emptyBuilt();
    addNoise(ctx, built, { filter: 'lowpass', hz: 140, q: 0.8, at, durationS: 2.8, peak: 0.8, fadeInS: 0.15 });
    addTone(ctx, built, { type: 'sine', hz: 45, at, durationS: 2.4, peak: 0.3 });
    return built;
  },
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
