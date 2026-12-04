import { describe, expect, test, vi } from 'vitest';
import { createFakeClock } from '../presentation/case02/__fixtures__/FakeClock';
import {
  CASE02_CUE_IDS,
  CASE02_CUE_RECIPES,
  CASE02_POPUP_SIREN_REDUCED_RECIPE,
  CASE02_WORLD_SOUND_CUES,
  createCase02SoundPort,
  createCase02WorldSound,
  getCase02PinkNoiseBuffer,
  getCase02WhiteNoiseBuffer,
  scheduleCase02Cue,
} from './case02Sound';
import { createAudioGate } from './sound';

type FakeParam = {
  value: number;
  setValueAtTime: ReturnType<typeof vi.fn>;
  linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
};

type FakeOsc = {
  kind: 'oscillator';
  type: OscillatorType;
  frequency: FakeParam;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
};

type FakeBufferSrc = {
  kind: 'buffer';
  buffer: AudioBuffer | null;
  loop: boolean;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
};

function createStubAudioContext(opts: { throwOnOscillator?: number } = {}) {
  const oscillators: FakeOsc[] = [];
  const bufferSources: FakeBufferSrc[] = [];
  let oscCreated = 0;

  const makeParam = (): FakeParam => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });

  const ctx = {
    state: 'running' as AudioContextState,
    currentTime: 0,
    sampleRate: 8000,
    destination: { connect: vi.fn(), disconnect: vi.fn() },
    resume: vi.fn(() => Promise.resolve()),
    createOscillator: vi.fn(() => {
      oscCreated += 1;
      if (opts.throwOnOscillator === oscCreated) {
        throw new Error('synthetic oscillator failure');
      }
      const osc: FakeOsc = {
        kind: 'oscillator',
        type: 'sine',
        frequency: makeParam(),
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
      };
      oscillators.push(osc);
      return osc;
    }),
    createBufferSource: vi.fn(() => {
      const src: FakeBufferSrc = {
        kind: 'buffer',
        buffer: null,
        loop: false,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
      };
      bufferSources.push(src);
      return src;
    }),
    createGain: vi.fn(() => ({
      gain: makeParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createBiquadFilter: vi.fn(() => ({
      type: 'lowpass' as BiquadFilterType,
      frequency: makeParam(),
      Q: makeParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createBuffer: vi.fn((_channels: number, length: number, sampleRate: number) => {
      const data = new Float32Array(length);
      return {
        length,
        sampleRate,
        numberOfChannels: 1,
        duration: length / sampleRate,
        getChannelData: () => data,
      } as unknown as AudioBuffer;
    }),
  };

  return {
    ctx: ctx as unknown as AudioContext,
    oscillators,
    bufferSources,
  };
}

describe('case02Sound procedural WebAudio synthesizer (case-02-rewind-and-notebook/2.1)', () => {
  test('synthesizes all 11 cues with deterministic cached white & pink noise buffers', () => {
    const { ctx } = createStubAudioContext();
    const white1 = getCase02WhiteNoiseBuffer(ctx);
    const white2 = getCase02WhiteNoiseBuffer(ctx);
    const pink1 = getCase02PinkNoiseBuffer(ctx);
    const pink2 = getCase02PinkNoiseBuffer(ctx);

    expect(white1).toBe(white2);
    expect(pink1).toBe(pink2);
    expect(pink1.getChannelData(0).some((v) => v !== 0)).toBe(true);

    for (const cue of CASE02_CUE_IDS) {
      const built = scheduleCase02Cue(ctx, cue, 1.0, 0);
      expect(built.sources.length).toBeGreaterThan(0);
      expect(built.nodes.length).toBeGreaterThan(built.sources.length);
      expect(CASE02_CUE_RECIPES[cue].durationMs).toBeGreaterThan(0);
    }
  });

  test('verifies Grandfather Clock F2/C2 chime frequencies and popupSiren reduceEffects softening', () => {
    const chimeStub = createStubAudioContext();
    scheduleCase02Cue(chimeStub.ctx, 'transformerArcChime', 0, 0);
    const chimeStartHzs = chimeStub.oscillators.map(
      (o) => o.frequency.setValueAtTime.mock.calls[0]?.[0],
    );
    expect(chimeStartHzs).toEqual(expect.arrayContaining([87.31, 65.41, 261.63]));

    const fullSiren = createStubAudioContext();
    scheduleCase02Cue(fullSiren.ctx, 'popupSiren', 0, 0, { reduceEffects: false });
    expect(fullSiren.oscillators).toHaveLength(4);
    expect(fullSiren.oscillators.map((o) => o.type)).toEqual([
      'triangle',
      'triangle',
      'triangle',
      'triangle',
    ]);

    const reducedSiren = createStubAudioContext();
    scheduleCase02Cue(reducedSiren.ctx, 'popupSiren', 0, 0, { reduceEffects: true });
    expect(reducedSiren.oscillators).toHaveLength(1);
    expect(reducedSiren.oscillators[0]?.type).toBe('sine');
    expect(reducedSiren.oscillators[0]?.frequency.setValueAtTime).toHaveBeenCalledWith(440, 0);
    expect(CASE02_POPUP_SIREN_REDUCED_RECIPE.segments[0]?.peak).toBe(0.038);
  });

  test('respects first-gesture AudioGate, tracks positionMs on pause/resume, and isolates worldSound.stopAll()', () => {
    let factoryCalls = 0;
    const stub = createStubAudioContext();
    const gate = createAudioGate(() => {
      factoryCalls += 1;
      return stub.ctx;
    });
    const clock = createFakeClock();
    const port = createCase02SoundPort({ gate, clock });
    const worldSound = createCase02WorldSound(port);

    // Pre-gesture: zero AudioContext instances constructed, yet positionMs advances while resumed.
    const pre = port.play('tapeSeekSweep');
    expect(factoryCalls).toBe(0);
    expect(stub.oscillators).toHaveLength(0);
    clock.advance(400);
    expect(pre.positionMs).toBe(400);
    pre.pause();
    clock.advance(1000);
    expect(pre.positionMs).toBe(400);
    pre.resume();
    clock.advance(100);
    expect(pre.positionMs).toBe(500);
    pre.stop();

    // Unlock on first gesture.
    gate.unlock();
    expect(factoryCalls).toBe(1);

    // Play deadAirDisconnect (0..1150 hiss, 1180/1540/1900 SIT tones), pause at 1600 ms, resume -> only 1540 tail & 1900 scheduled.
    const disconnect = port.play('deadAirDisconnect');
    expect(stub.oscillators).toHaveLength(3);
    clock.advance(1600);
    disconnect.pause();
    expect(disconnect.positionMs).toBe(1600);

    const oscBeforeResume = stub.oscillators.length;
    disconnect.resume();
    const resumedOscCount = stub.oscillators.length - oscBeforeResume;
    // 1180..1510 ms has ended; 1540..1870 ms (270 ms remaining) and 1900..2230 ms remain -> 2 oscillators!
    expect(resumedOscCount).toBe(2);

    // World sound adapter plays all 7 world cues and stops only world handles on worldSound.stopAll().
    for (const cue of CASE02_WORLD_SOUND_CUES) {
      worldSound.play(cue);
    }
    const act3Handle = port.play('dialToneRewind');
    clock.advance(200);
    worldSound.stopAll();
    clock.advance(300);
    expect(act3Handle.positionMs).toBe(500); // ACT3 cue unaffected by worldSound.stopAll()!

    port.stopAll();
    clock.advance(300);
    expect(act3Handle.positionMs).toBe(500); // Stopped by port.stopAll().

    // Throwing WebAudio nodes never propagate out of play/resume.
    const throwingStub = createStubAudioContext({ throwOnOscillator: 2 });
    const throwingGate = createAudioGate(() => throwingStub.ctx);
    throwingGate.unlock();
    const safePort = createCase02SoundPort({ gate: throwingGate, clock });
    expect(() => safePort.play('transformerArcChime')).not.toThrow();
  });
});
