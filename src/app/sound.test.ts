// The Web Audio ports (R4.6, R23.1-R23.4, R26.3): a recording fake AudioContext stands
// in for the browser, so the tests see what a port creates, starts and stops.
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { UiSoundCue } from '../ui/sound';
import type { WorldSoundCue } from '../world/sound';
import { createHeartbeatAudio } from './heartbeatAudio';
import { createAudioGate, createUiSound, createWorldSound } from './sound';

type FakeSource = {
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
  loop: boolean;
};

type FakeFilter = {
  type: string;
  frequency: { value: number };
  Q: { value: number };
};

/** A recording stand-in for the AudioContext members the ports use. */
function fakeAudioContext() {
  const sources: FakeSource[] = [];
  const filters: FakeFilter[] = [];
  const buffers: Float32Array[] = [];
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
  const source = () => {
    const made = { ...node(), start: vi.fn(), stop: vi.fn(), onended: null, loop: false, type: '', buffer: null, frequency: param() };
    sources.push(made as unknown as FakeSource);
    return made;
  };
  const ctx = {
    state: 'running',
    currentTime: 0,
    sampleRate: 8000,
    destination: node(),
    resume: vi.fn(() => Promise.resolve()),
    createOscillator: source,
    createBufferSource: source,
    createGain: () => ({ ...node(), gain: param() }),
    createBiquadFilter: () => {
      const made = { ...node(), type: '', frequency: param(), Q: param() };
      filters.push(made);
      return made;
    },
    createBuffer: () => {
      const data = new Float32Array(8000);
      buffers.push(data);
      return { getChannelData: () => data };
    },
  };
  const factory = vi.fn(() => ctx as unknown as AudioContext);
  /** The `stop()` calls with no argument are the ports' own stop; scheduled stops pass a time. */
  const portStops = (s: FakeSource) => s.stop.mock.calls.filter((call) => call.length === 0).length;
  return { factory, sources, filters, buffers, portStops };
}

const UI_CUES: UiSoundCue[] = ['callRingWithRain', 'doorLockClick', 'rain', 'staticBurst'];
const WORLD_CUES: WorldSoundCue[] = ['fluorescentBuzz', 'louderClockTick', 'lowThunder', 'windowRattle', 'doorKnocks'];

afterEach(() => {
  vi.useRealTimers();
});

describe('AudioGate (R4.6)', () => {
  test('creates no context until the first gesture unlocks it, and then exactly one', () => {
    const { factory } = fakeAudioContext();
    const gate = createAudioGate(factory);
    expect(factory).not.toHaveBeenCalled();
    expect(gate.unlocked).toBe(false);
    expect(gate.context()).toBeNull();
    gate.unlock();
    gate.unlock();
    expect(factory).toHaveBeenCalledTimes(1);
    expect(gate.unlocked).toBe(true);
    expect(gate.context()).not.toBeNull();
  });

  test('a browser with no Web Audio, or a factory that throws, leaves the ports silent', () => {
    const none = createAudioGate(() => null);
    none.unlock();
    expect(none.context()).toBeNull();
    const broken = createAudioGate(() => {
      throw new Error('no audio');
    });
    expect(() => broken.unlock()).not.toThrow();
    expect(broken.context()).toBeNull();
    expect(() => createUiSound(broken).play('rain')).not.toThrow();
  });
});

describe('UiSound and WorldSound', () => {
  test('every cue is silent before the first gesture and creates nothing', () => {
    const { factory, sources } = fakeAudioContext();
    const gate = createAudioGate(factory);
    const ui = createUiSound(gate);
    const world = createWorldSound(gate);
    for (const cue of UI_CUES) ui.play(cue);
    for (const cue of WORLD_CUES) world.play(cue);
    expect(factory).not.toHaveBeenCalled();
    expect(sources).toHaveLength(0);
  });

  test.each(UI_CUES)('UiSound %s starts every source it creates, after the gesture', (cue) => {
    const { factory, sources } = fakeAudioContext();
    const gate = createAudioGate(factory);
    gate.unlock();
    createUiSound(gate).play(cue);
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) expect(source.start).toHaveBeenCalledTimes(1);
  });

  test.each(WORLD_CUES)('WorldSound %s starts every source it creates, after the gesture', (cue) => {
    const { factory, sources } = fakeAudioContext();
    const gate = createAudioGate(factory);
    gate.unlock();
    createWorldSound(gate).play(cue);
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) expect(source.start).toHaveBeenCalledTimes(1);
  });

  test('stopAll ends every sound the port started, including the rain loop that has no end time', () => {
    const { factory, sources, portStops } = fakeAudioContext();
    const gate = createAudioGate(factory);
    gate.unlock();
    const ui = createUiSound(gate);
    ui.play('rain');
    ui.play('callRingWithRain');
    const looping = sources.filter((source) => source.stop.mock.calls.length === 0);
    expect(looping.length).toBeGreaterThan(0);
    ui.stopAll();
    for (const source of sources) expect(portStops(source)).toBe(1);
    ui.stopAll();
    for (const source of sources) expect(portStops(source)).toBe(1);
  });

  test('the briefing call keeps ringing past 30 s and creates no ring after stopAll (R6.2)', () => {
    vi.useFakeTimers();
    const { factory, sources } = fakeAudioContext();
    const gate = createAudioGate(factory);
    gate.unlock();
    const ui = createUiSound(gate);
    ui.play('callRingWithRain');
    const afterFirstCycle = sources.length;
    vi.advanceTimersByTime(30_000);
    const after30s = sources.length;
    expect(after30s).toBeGreaterThan(afterFirstCycle);
    vi.advanceTimersByTime(3_000);
    expect(sources.length).toBeGreaterThan(after30s);
    ui.stopAll();
    const afterStop = sources.length;
    vi.advanceTimersByTime(60_000);
    expect(sources).toHaveLength(afterStop);
  });

  test('a port stops only its own sounds', () => {
    const { factory, sources, portStops } = fakeAudioContext();
    const gate = createAudioGate(factory);
    gate.unlock();
    const ui = createUiSound(gate);
    const world = createWorldSound(gate);
    ui.play('rain');
    const uiCount = sources.length;
    world.play('lowThunder');
    world.stopAll();
    expect(sources.slice(0, uiCount).every((source) => portStops(source) === 0)).toBe(true);
    expect(sources.slice(uiCount).every((source) => portStops(source) === 1)).toBe(true);
  });

  test('a sound that ended by itself is not stopped again', () => {
    const { factory, sources, portStops } = fakeAudioContext();
    const gate = createAudioGate(factory);
    gate.unlock();
    const world = createWorldSound(gate);
    world.play('doorKnocks');
    for (const source of sources) source.onended?.();
    world.stopAll();
    // The voice ended itself once (its own stop), and stopAll found nothing left.
    for (const source of sources) expect(portStops(source)).toBe(1);
  });

  test('no cue reads an audio file or the network (R26.3)', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    try {
      const { factory } = fakeAudioContext();
      const gate = createAudioGate(factory);
      gate.unlock();
      for (const cue of UI_CUES) createUiSound(gate).play(cue);
      for (const cue of WORLD_CUES) createWorldSound(gate).play(cue);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('rain uses warm filter bands (<= 2500 Hz) and fills a normalized non-zero rain buffer', () => {
    const { factory, filters, buffers } = fakeAudioContext();
    const gate = createAudioGate(factory);
    gate.unlock();
    createUiSound(gate).play('rain');

    expect(filters.length).toBeGreaterThan(0);
    for (const filter of filters) {
      expect(filter.frequency.value).toBeLessThanOrEqual(2500);
    }

    expect(buffers.length).toBeGreaterThan(0);
    const rainData = buffers[0];
    let maxAbs = 0;
    let nonZero = 0;
    for (let i = 0; i < rainData.length; i += 1) {
      const abs = Math.abs(rainData[i]);
      if (abs > 0) nonZero += 1;
      if (abs > maxAbs) maxAbs = abs;
    }
    expect(nonZero).toBeGreaterThan(rainData.length / 2);
    expect(maxAbs).toBeGreaterThan(0.5);
    expect(maxAbs).toBeLessThanOrEqual(0.71);
  });

  test('rain schedules recurring distant thunder over time and stops cleanly on stopAll', () => {
    vi.useFakeTimers();
    const { factory, sources, portStops } = fakeAudioContext();
    const gate = createAudioGate(factory);
    gate.unlock();
    const ui = createUiSound(gate);
    ui.play('rain');

    const initialCount = sources.length;
    vi.advanceTimersByTime(11_000);
    const afterFirstThunder = sources.length;
    expect(afterFirstThunder).toBeGreaterThan(initialCount);

    vi.advanceTimersByTime(11_000);
    expect(sources.length).toBeGreaterThan(afterFirstThunder);

    ui.stopAll();
    const afterStop = sources.length;
    for (const source of sources) expect(portStops(source)).toBe(1);

    vi.advanceTimersByTime(30_000);
    expect(sources).toHaveLength(afterStop);
  });
});

describe('HeartbeatAudio', () => {
  function setUp() {
    vi.useFakeTimers();
    const fake = fakeAudioContext();
    const gate = createAudioGate(fake.factory);
    gate.unlock();
    return { ...fake, gate, audio: createHeartbeatAudio(gate) };
  }

  test('start beats at once and then every period', () => {
    const { audio, sources } = setUp();
    audio.start(600);
    const first = sources.length;
    expect(first).toBeGreaterThan(0);
    vi.advanceTimersByTime(599);
    expect(sources.length).toBe(first);
    vi.advanceTimersByTime(1);
    expect(sources.length).toBe(first * 2);
    vi.advanceTimersByTime(600);
    expect(sources.length).toBe(first * 3);
    audio.stop();
  });

  test('pause holds the time left to the next beat and resume continues from it', () => {
    const { audio, sources } = setUp();
    audio.start(600);
    const perBeat = sources.length;
    vi.advanceTimersByTime(250);
    audio.pause();
    vi.advanceTimersByTime(10_000);
    expect(sources.length).toBe(perBeat);
    audio.resume();
    vi.advanceTimersByTime(349);
    expect(sources.length).toBe(perBeat);
    vi.advanceTimersByTime(1);
    expect(sources.length).toBe(perBeat * 2);
    audio.stop();
  });

  test('stop ends the sounds and the loop', () => {
    const { audio, sources, portStops } = setUp();
    audio.start(600);
    vi.advanceTimersByTime(650);
    const count = sources.length;
    audio.stop();
    for (const source of sources) expect(portStops(source)).toBe(1);
    vi.advanceTimersByTime(5000);
    expect(sources.length).toBe(count);
  });

  test('a new period restarts the loop at the new rhythm', () => {
    const { audio, sources } = setUp();
    audio.start(600);
    const perBeat = sources.length;
    audio.start(450);
    expect(sources.length).toBe(perBeat * 2);
    vi.advanceTimersByTime(450);
    expect(sources.length).toBe(perBeat * 3);
    audio.stop();
  });

  test('is silent before the first gesture, and pause or resume without a start do nothing', () => {
    vi.useFakeTimers();
    const { factory, sources } = fakeAudioContext();
    const audio = createHeartbeatAudio(createAudioGate(factory));
    audio.pause();
    audio.resume();
    audio.start(600);
    vi.advanceTimersByTime(3000);
    expect(factory).not.toHaveBeenCalled();
    expect(sources).toHaveLength(0);
    audio.stop();
  });
});
