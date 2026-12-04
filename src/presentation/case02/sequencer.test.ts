import { describe, expect, test } from 'vitest';
import { createFakeCase02Audio } from './__fixtures__/FakeCase02Audio';
import { createFakeClock } from './__fixtures__/FakeClock';
import type { Case02AudioPort, Clock } from './ports';
import { createCase02Sequencer } from './sequencer';
import { CASE02_SEQUENCES, type Case02SequenceDef } from './sequences';

describe('Case02Sequencer (case-02-rewind-and-notebook/1.3)', () => {
  test('walks C2_SCARE_06 rewind steps in exact order and plays cues with reduceEffects flag', () => {
    const clock = createFakeClock();
    const audio = createFakeCase02Audio(clock);
    const steps: Array<[number, string, number]> = [];
    let reduce = true;

    const seq = createCase02Sequencer({
      def: CASE02_SEQUENCES.rewind,
      runId: 3,
      isCurrentRun: (id) => id === 3,
      getReduceEffects: () => reduce,
      clock,
      audio,
      onStep: (index, step) => steps.push([index, step.id, seq.elapsedMs()]),
    });

    expect(seq.status).toBe('idle');
    expect(seq.reached).toBe(-1);

    seq.start();
    seq.start(); // duplicate start is a no-op
    expect(steps).toEqual([[0, 'cut', 0]]);
    expect(seq.status).toBe('running');

    clock.advance(350);
    expect(steps.at(-1)).toEqual([1, 'power_hum', 350]);
    expect(audio.calls.at(-1)).toMatchObject({
      op: 'play',
      cue: 'tapeSeekSweep',
      atMs: 350,
      loop: false,
      reduceEffects: true,
    });

    reduce = false;
    clock.advance(700);
    expect(steps.at(-1)).toEqual([2, 'dial_rewind', 1050]);
    expect(audio.calls.at(-1)).toMatchObject({
      op: 'play',
      cue: 'dialToneRewind',
      atMs: 1050,
      loop: false,
      reduceEffects: false,
    });

    clock.advance(3150);
    expect(steps.map(([, id]) => id)).toEqual([
      'cut',
      'power_hum',
      'dial_rewind',
      'receipt_vanish',
      'flashback_seat',
      'done',
    ]);
    expect(seq.status).toBe('done');
    expect(seq.elapsedMs()).toBe(4200);
    expect(clock.pendingCount).toBe(0);
  });

  test('pauses and resumes timers and live SoundHandles with zero drift', () => {
    const clock = createFakeClock();
    const audio = createFakeCase02Audio(clock);
    const reached: string[] = [];

    const seq = createCase02Sequencer({
      def: CASE02_SEQUENCES.beat1,
      runId: 1,
      isCurrentRun: () => true,
      getReduceEffects: () => false,
      clock,
      audio,
      onStep: (_idx, step) => reached.push(step.id),
    });

    seq.start();
    expect(reached).toEqual(['article']);

    clock.advance(600); // 50 ms past hijack_lockup @ 550 ms
    expect(reached).toEqual(['article', 'hijack_lockup']);
    const sirenHandle = audio.handles[0]!;
    expect(sirenHandle.positionMs).toBe(50);

    seq.pause();
    expect(seq.status).toBe('held');
    expect(clock.pendingCount).toBe(0);
    expect(sirenHandle.state).toBe('paused');

    clock.advance(10_000);
    expect(seq.elapsedMs()).toBe(600);
    expect(sirenHandle.positionMs).toBe(50);
    expect(reached).toEqual(['article', 'hijack_lockup']);

    seq.resume();
    expect(seq.status).toBe('running');
    expect(sirenHandle.state).toBe('playing');

    clock.advance(599);
    expect(reached).toEqual(['article', 'hijack_lockup']);
    clock.advance(1);
    expect(reached).toEqual(['article', 'hijack_lockup', 'ready']);
    expect(seq.status).toBe('done');
  });

  test('handles early timer fires, late throttled catch-up, thrown audio errors, outlivingLoops, and runId mismatch', () => {
    // 1. Early fire reschedules remaining delay; late fire catches up all due steps.
    let nowMs = 0;
    const holder: { cb: (() => void) | null } = { cb: null };
    const customClock: Clock = {
      now: () => nowMs,
      setTimer(_delay, cb) {
        holder.cb = cb;
        return {
          cancel() {
            if (holder.cb === cb) holder.cb = null;
          },
        };
      },
    };
    const throwingAudio: Case02AudioPort = {
      play() {
        throw new Error('blocked AudioContext');
      },
    };
    const reached: string[] = [];
    let activeRun = 7;

    const seq = createCase02Sequencer({
      def: CASE02_SEQUENCES.beat1,
      runId: 7,
      isCurrentRun: (id) => id === activeRun,
      clock: customClock,
      audio: throwingAudio,
      onStep: (_idx, step) => reached.push(step.id),
    });

    seq.start();
    expect(reached).toEqual(['article']);

    // Early timer fire at 200 ms (< 550 ms): reaches nothing and reschedules.
    nowMs = 200;
    holder.cb?.();
    expect(reached).toEqual(['article']);
    expect(holder.cb).not.toBeNull();

    // Late timer fire at 1300 ms: catches up both hijack_lockup (swallowing audio throw) and ready.
    nowMs = 1300;
    holder.cb?.();
    expect(reached).toEqual(['article', 'hijack_lockup', 'ready']);
    expect(seq.status).toBe('done');

    // 2. Outliving loops and stale runId cancellation on resume.
    const fClock = createFakeClock();
    const fAudio = createFakeCase02Audio(fClock);
    const loopDef: Case02SequenceDef = {
      kind: 'decision',
      steps: [
        {
          id: 's0',
          atMs: 0,
          cues: [
            { cue: 'popupSiren', loop: true, stopAt: 'sequenceEnd' },
            { cue: 'tapeSeekSweep', loop: true, stopAt: 'never' },
          ],
        },
        { id: 's1', atMs: 500 },
      ],
    };

    const seq2 = createCase02Sequencer({
      def: loopDef,
      runId: 7,
      isCurrentRun: (id) => id === activeRun,
      clock: fClock,
      audio: fAudio,
      onStep: () => {},
    });
    seq2.start();
    expect(seq2.outlivingLoops()).toHaveLength(1);
    fClock.advance(500);
    expect(seq2.status).toBe('done');
    expect(fAudio.handles[0]?.state).toBe('stopped'); // stopAt: 'sequenceEnd'
    expect(fAudio.handles[1]?.state).toBe('playing'); // stopAt: 'never'
    expect(seq2.outlivingLoops()).toHaveLength(1);

    seq2.cancel();
    expect(fAudio.handles[1]?.state).toBe('stopped');
    expect(seq2.outlivingLoops()).toHaveLength(0);

    // Held sequence cancelled on resume when runId changed while paused (R17.4).
    const seq3 = createCase02Sequencer({
      def: CASE02_SEQUENCES.beat2,
      runId: 7,
      isCurrentRun: (id) => id === activeRun,
      clock: fClock,
      audio: fAudio,
      onStep: () => {},
    });
    seq3.start();
    seq3.pause();
    activeRun = 8;
    seq3.resume();
    expect(seq3.status).toBe('cancelled');
  });
});
