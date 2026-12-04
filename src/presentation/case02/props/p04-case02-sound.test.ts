// Feature: case-02-rewind-and-notebook, Property 4: Case02SoundPort pre-gesture gate and positionMs fidelity
//
// For every `Case02CueId` in `CASE02_CUE_IDS` and any sequence of `advance(ms)`,
// `pause()`, `resume()`, and `stop()`: before `AudioGate.unlock()` zero `AudioContext`
// instances are constructed while `positionMs` still tracks unpaused running time;
// after `unlock()`, `positionMs` advances strictly while playing, freezes on `pause()`,
// resumes remaining synthesis segments from `positionMs` without replaying elapsed
// segments on `resume()`, and never throws even if WebAudio nodes throw.
//
// **Validates: Requirements R5.3, R11.1, R11.2, R11.3, R11.4**
import { fc } from '@fast-check/vitest';
import { describe, expect, it, vi } from 'vitest';
import {
  CASE02_CUE_IDS,
  createCase02SoundPort,
  getCase02CueRecipe,
} from '../../../app/case02Sound';
import { createAudioGate } from '../../../app/sound';
import { createFakeClock } from '../__fixtures__/FakeClock';

type Cmd =
  | { readonly kind: 'advance'; readonly ms: number }
  | { readonly kind: 'pause' }
  | { readonly kind: 'resume' }
  | { readonly kind: 'stop' };

const cmdArb: fc.Arbitrary<Cmd> = fc.oneof(
  fc.record({ kind: fc.constant('advance' as const), ms: fc.integer({ min: 0, max: 900 }) }),
  fc.constant({ kind: 'pause' as const }),
  fc.constant({ kind: 'resume' as const }),
  fc.constant({ kind: 'stop' as const }),
);

const cueArb = fc.constantFrom(...CASE02_CUE_IDS);

function makeCountingAudioContext(throwEveryNth = 0) {
  let scheduledSources = 0;
  const makeParam = () => ({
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
    resume: () => Promise.resolve(),
    createOscillator: () => {
      scheduledSources += 1;
      if (throwEveryNth > 0 && scheduledSources % throwEveryNth === 0) {
        throw new Error('oscillator fault');
      }
      return {
        type: 'sine',
        frequency: makeParam(),
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
      };
    },
    createBufferSource: () => {
      scheduledSources += 1;
      if (throwEveryNth > 0 && scheduledSources % throwEveryNth === 0) {
        throw new Error('buffer source fault');
      }
      return {
        buffer: null,
        loop: false,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
      };
    },
    createGain: () => ({ gain: makeParam(), connect: vi.fn(), disconnect: vi.fn() }),
    createBiquadFilter: () => ({
      type: 'lowpass',
      frequency: makeParam(),
      Q: makeParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    }),
    createBuffer: (_ch: number, len: number, sr: number) => {
      const data = new Float32Array(len);
      return {
        length: len,
        sampleRate: sr,
        numberOfChannels: 1,
        duration: len / sr,
        getChannelData: () => data,
      } as unknown as AudioBuffer;
    },
  };

  return {
    ctx: ctx as unknown as AudioContext,
    getScheduledSources: () => scheduledSources,
  };
}

describe('Property 4: Case02SoundPort pre-gesture gate and positionMs fidelity', () => {
  it('constructs zero AudioContexts before unlock while tracking exact unpaused positionMs before and after unlock', () => {
    fc.assert(
      fc.property(
        cueArb,
        fc.boolean(),
        fc.boolean(),
        fc.array(cmdArb, { minLength: 1, maxLength: 16 }),
        (cue, reduceEffects, unlockFirst, commands) => {
          let createdContexts = 0;
          const stub = makeCountingAudioContext();
          const gate = createAudioGate(() => {
            createdContexts += 1;
            return stub.ctx;
          });
          const clock = createFakeClock();
          const port = createCase02SoundPort({ gate, clock });

          if (unlockFirst) {
            gate.unlock();
            expect(createdContexts).toBe(1);
          }

          const handle = port.play(cue, { loop: false, reduceEffects });
          if (!unlockFirst) {
            expect(createdContexts).toBe(0);
            expect(stub.getScheduledSources()).toBe(0);
          }

          let modelState: 'playing' | 'paused' | 'stopped' = 'playing';
          let expectedPosMs = 0;

          for (const cmd of commands) {
            if (cmd.kind === 'advance') {
              clock.advance(cmd.ms);
              if (modelState === 'playing') expectedPosMs += cmd.ms;
            } else if (cmd.kind === 'pause') {
              handle.pause();
              if (modelState === 'playing') modelState = 'paused';
            } else if (cmd.kind === 'resume') {
              const beforeSources = stub.getScheduledSources();
              handle.resume();
              if (modelState === 'paused') {
                modelState = 'playing';
                if (unlockFirst) {
                  const recipe = getCase02CueRecipe(cue, reduceEffects);
                  const expectedRemaining = recipe.segments.filter(
                    (s) => s.startMs + s.durationMs - Math.max(s.startMs, expectedPosMs) >= 5,
                  ).length;
                  const newlyScheduled = stub.getScheduledSources() - beforeSources;
                  expect(newlyScheduled).toBe(
                    expectedPosMs >= recipe.durationMs ? 0 : expectedRemaining,
                  );
                }
              }
            } else {
              handle.stop();
              modelState = 'stopped';
            }
            expect(handle.positionMs).toBe(expectedPosMs);
          }

          if (!unlockFirst) {
            expect(createdContexts).toBe(0);
          }
        },
      ),
      { numRuns: 150 },
    );
  });

  it('never throws across arbitrary command sequences even when WebAudio node creation faults', () => {
    fc.assert(
      fc.property(
        cueArb,
        fc.boolean(),
        fc.integer({ min: 1, max: 3 }),
        fc.array(cmdArb, { minLength: 1, maxLength: 12 }),
        (cue, reduceEffects, faultNth, commands) => {
          const stub = makeCountingAudioContext(faultNth);
          const gate = createAudioGate(() => stub.ctx);
          gate.unlock();
          const clock = createFakeClock();
          const port = createCase02SoundPort({ gate, clock });

          const handle = port.play(cue, { loop: true, reduceEffects });
          for (const cmd of commands) {
            if (cmd.kind === 'advance') clock.advance(cmd.ms);
            else if (cmd.kind === 'pause') handle.pause();
            else if (cmd.kind === 'resume') handle.resume();
            else handle.stop();
          }
          port.stopAll();
          expect(handle.positionMs).toBeGreaterThanOrEqual(0);
        },
      ),
      { numRuns: 120 },
    );
  });
});
