import { describe, expect, it } from 'vitest';
import type { AudioPort, Clock, CueId, TimerHandle } from './ports';
import { createSequencer, type SequenceDef, type Sequencer, type StepDef } from './sequencer';
import { BEAT2_SEQUENCE, BEAT4_SEQUENCE, REWIND_SEQUENCE } from './sequences';
import { createFakeAudio } from './__fixtures__/FakeAudio';
import { createFakeClock } from './__fixtures__/FakeClock';

type Reached = { readonly index: number; readonly id: string; readonly atClock: number };

/** A test-local clock that fires a timer when the test says so, early or late. */
function createManualClock(options: { ignoreCancel?: boolean } = {}) {
  let current = 0;
  let nextSeq = 0;
  let pending: { seq: number; due: number; cb: () => void }[] = [];
  const clock: Clock = {
    now: () => current,
    setTimer(delayMs, cb): TimerHandle {
      const timer = { seq: nextSeq++, due: current + delayMs, cb };
      pending.push(timer);
      return {
        cancel() {
          if (options.ignoreCancel === true) return;
          pending = pending.filter((candidate) => candidate !== timer);
        },
      };
    },
  };
  return {
    clock,
    setNow(ms: number) {
      current = ms;
    },
    /** Fires the earliest pending timer at the current time, whatever its due time. */
    fireNext() {
      const sorted = [...pending].sort((a, b) => a.due - b.due || a.seq - b.seq);
      const timer = sorted[0];
      if (timer === undefined) throw new Error('no pending timer');
      pending = pending.filter((candidate) => candidate !== timer);
      timer.cb();
    },
    get dueTimes() {
      return pending.map((timer) => timer.due).sort((a, b) => a - b);
    },
  };
}

function setup(def: SequenceDef, isCurrentRun: (runId: number) => boolean = () => true) {
  const clock = createFakeClock();
  const audio = createFakeAudio(clock);
  const reached: Reached[] = [];
  const sequencer = createSequencer({
    def,
    runId: 7,
    isCurrentRun,
    clock,
    audio,
    onStep: (index, step) => reached.push({ index, id: step.id, atClock: clock.now() }),
  });
  return { clock, audio, reached, sequencer };
}

const ids = (reached: readonly Reached[]): string[] => reached.map((entry) => entry.id);

describe('sequencer steps', () => {
  it('reaches the steps in order, once each, at their offsets', () => {
    const { clock, reached, sequencer } = setup(BEAT2_SEQUENCE);
    sequencer.start();
    expect(reached).toEqual([]);
    expect(sequencer.reached).toBe(-1);
    clock.advance(10_000);
    expect(reached).toEqual([
      { index: 0, id: 'g1', atClock: 400 },
      { index: 1, id: 'g2', atClock: 1400 },
      { index: 2, id: 'g3', atClock: 2400 },
      { index: 3, id: 'g4', atClock: 3400 },
      { index: 4, id: 'explanation', atClock: 4400 },
    ]);
    expect(sequencer.reached).toBe(4);
    expect(sequencer.status).toBe('done');
    expect(clock.pendingCount).toBe(0);
  });

  it('reaches a step at offset 0 inside start()', () => {
    const { audio, reached, sequencer } = setup(REWIND_SEQUENCE);
    sequencer.start();
    expect(ids(reached)).toEqual(['cut']);
    expect(audio.calls.map((call) => `${call.op}:${call.cue}`)).toEqual(['play:rewindCassette']);
    expect(sequencer.status).toBe('running');
  });

  it('keeps one timer for the next due step and none before start', () => {
    const { clock, sequencer } = setup(BEAT2_SEQUENCE);
    expect(clock.pendingCount).toBe(0);
    sequencer.start();
    expect(clock.pendingCount).toBe(1);
    clock.advance(400);
    expect(clock.pendingCount).toBe(1);
  });

  it('starts each cue exactly when its step is reached', () => {
    const { clock, audio, sequencer } = setup(BEAT2_SEQUENCE);
    sequencer.start();
    clock.advance(10_000);
    expect(audio.calls.map((call) => `${call.atMs}:${call.op}:${call.cue}`)).toEqual([
      '400:play:messagePing',
      '400:play:phoneVibrate',
      '1400:play:messagePing',
      '1400:play:phoneVibrate',
      '2400:play:messagePing',
      '2400:play:phoneVibrate',
      '3400:play:messagePing',
      '3400:play:phoneVibrate',
    ]);
  });

  it('ignores a duplicate start()', () => {
    const { clock, audio, reached, sequencer } = setup(REWIND_SEQUENCE);
    sequencer.start();
    sequencer.start();
    expect(ids(reached)).toEqual(['cut']);
    expect(audio.calls.filter((call) => call.op === 'play')).toHaveLength(1);
    expect(clock.pendingCount).toBe(1);
    clock.advance(10_000);
    sequencer.start();
    expect(ids(reached)).toEqual(['cut', 'noise', 'breath', 'switch', 'relight', 'done']);
    expect(audio.calls.filter((call) => call.op === 'play')).toHaveLength(2);
  });

  it('is done at once for a sequence with no steps', () => {
    const { clock, sequencer } = setup({ kind: 'consequence', steps: [] });
    sequencer.start();
    expect(sequencer.status).toBe('done');
    expect(sequencer.reached).toBe(-1);
    expect(clock.pendingCount).toBe(0);
  });

  it('shows status done to onStep of the last step', () => {
    const clock = createFakeClock();
    const seen: string[] = [];
    const sequencer: Sequencer = createSequencer({
      def: { kind: 'consequence', steps: [{ id: 'a', atMs: 0 }, { id: 'b', atMs: 100 }] },
      runId: 1,
      isCurrentRun: () => true,
      clock,
      audio: createFakeAudio(clock),
      onStep: (_index, step) => seen.push(`${step.id}:${sequencer.status}`),
    });
    sequencer.start();
    clock.advance(100);
    expect(seen).toEqual(['a:running', 'b:done']);
  });
});

describe('late and early timers', () => {
  it('a late timer reaches every due step, in order, and nothing is replayed', () => {
    const manual = createManualClock();
    const reached: string[] = [];
    const sequencer = createSequencer({
      def: BEAT2_SEQUENCE,
      runId: 7,
      isCurrentRun: () => true,
      clock: manual.clock,
      audio: createFakeAudio(createFakeClock()),
      onStep: (_index, step) => reached.push(step.id),
    });
    sequencer.start();
    manual.setNow(2500);
    manual.fireNext();
    expect(reached).toEqual(['g1', 'g2', 'g3']);
    expect(sequencer.reached).toBe(2);
    expect(manual.dueTimes).toEqual([2500 + 900]);
    manual.setNow(9000);
    manual.fireNext();
    expect(reached).toEqual(['g1', 'g2', 'g3', 'g4', 'explanation']);
    expect(sequencer.status).toBe('done');
    expect(manual.dueTimes).toEqual([]);
  });

  it('an early timer reaches no step and reschedules the remainder', () => {
    const manual = createManualClock();
    const reached: string[] = [];
    const sequencer = createSequencer({
      def: BEAT2_SEQUENCE,
      runId: 7,
      isCurrentRun: () => true,
      clock: manual.clock,
      audio: createFakeAudio(createFakeClock()),
      onStep: (_index, step) => reached.push(step.id),
    });
    sequencer.start();
    expect(manual.dueTimes).toEqual([400]);
    manual.setNow(150);
    manual.fireNext();
    expect(reached).toEqual([]);
    expect(sequencer.reached).toBe(-1);
    expect(manual.dueTimes).toEqual([400]);
    manual.setNow(400);
    manual.fireNext();
    expect(reached).toEqual(['g1']);
  });
});

describe('pause and resume', () => {
  it('reaches no step while held and continues with the remaining time', () => {
    const { clock, reached, sequencer } = setup(BEAT2_SEQUENCE);
    sequencer.start();
    clock.advance(1000);
    sequencer.pause();
    expect(sequencer.status).toBe('held');
    expect(clock.pendingCount).toBe(0);
    clock.advance(60_000);
    expect(ids(reached)).toEqual(['g1']);
    expect(sequencer.elapsedMs()).toBe(1000);
    sequencer.resume();
    expect(sequencer.status).toBe('running');
    clock.advance(399);
    expect(ids(reached)).toEqual(['g1']);
    clock.advance(1);
    expect(reached.map((entry) => `${entry.id}@${entry.atClock}`)).toEqual(['g1@400', 'g2@61400']);
    expect(sequencer.elapsedMs()).toBe(1400);
  });

  it('pauses and resumes the same handles and starts no cue again', () => {
    const { clock, audio, sequencer } = setup(BEAT4_SEQUENCE);
    sequencer.start();
    clock.advance(5600);
    const ringtone = audio.handles.find((handle) => handle.cue === 'ringtone');
    expect(ringtone?.state).toBe('playing');
    const playsBefore = audio.calls.filter((call) => call.op === 'play').length;
    sequencer.pause();
    expect(audio.handles.every((handle) => handle.state === 'paused')).toBe(true);
    const heldAt = ringtone?.positionMs;
    clock.advance(30_000);
    expect(ringtone?.positionMs).toBe(heldAt);
    sequencer.resume();
    expect(audio.handles.every((handle) => handle.state === 'playing')).toBe(true);
    expect(audio.calls.filter((call) => call.op === 'play')).toHaveLength(playsBefore);
    clock.advance(400);
    expect(sequencer.status).toBe('done');
    expect(ringtone?.positionMs).toBe(heldAt === undefined ? undefined : heldAt + 400);
  });

  it('keeps elapsedMs() frozen while held and after the end', () => {
    const { clock, sequencer } = setup(BEAT2_SEQUENCE);
    expect(sequencer.elapsedMs()).toBe(0);
    sequencer.start();
    clock.advance(700);
    expect(sequencer.elapsedMs()).toBe(700);
    sequencer.pause();
    clock.advance(5000);
    expect(sequencer.elapsedMs()).toBe(700);
    sequencer.resume();
    clock.advance(10_000);
    expect(sequencer.status).toBe('done');
    const final = sequencer.elapsedMs();
    clock.advance(5000);
    expect(sequencer.elapsedMs()).toBe(final);
  });

  it('ignores pause and resume when they do not apply', () => {
    const { clock, reached, sequencer } = setup(BEAT2_SEQUENCE);
    sequencer.pause();
    sequencer.resume();
    expect(sequencer.status).toBe('idle');
    sequencer.start();
    sequencer.resume();
    expect(sequencer.status).toBe('running');
    sequencer.pause();
    sequencer.pause();
    sequencer.resume();
    sequencer.resume();
    clock.advance(10_000);
    expect(ids(reached)).toEqual(['g1', 'g2', 'g3', 'g4', 'explanation']);
    sequencer.pause();
    expect(sequencer.status).toBe('done');
  });

  it('a timer that fires after pause() does nothing', () => {
    const manual = createManualClock({ ignoreCancel: true });
    const reached: string[] = [];
    const sequencer = createSequencer({
      def: BEAT2_SEQUENCE,
      runId: 7,
      isCurrentRun: () => true,
      clock: manual.clock,
      audio: createFakeAudio(createFakeClock()),
      onStep: (_index, step) => reached.push(step.id),
    });
    sequencer.start();
    sequencer.pause();
    manual.setNow(5000);
    manual.fireNext();
    expect(reached).toEqual([]);
    expect(sequencer.status).toBe('held');
  });

  it('holds when onStep pauses, and resume reaches the steps that were already due', () => {
    const clock = createFakeClock();
    const reached: string[] = [];
    const sequencer: Sequencer = createSequencer({
      def: { kind: 'beat2', steps: [{ id: 'a', atMs: 100 }, { id: 'b', atMs: 100 }, { id: 'c', atMs: 200 }] },
      runId: 1,
      isCurrentRun: () => true,
      clock,
      audio: createFakeAudio(clock),
      onStep: (_index, step) => {
        reached.push(step.id);
        if (step.id === 'a') sequencer.pause();
      },
    });
    sequencer.start();
    clock.advance(500);
    expect(reached).toEqual(['a']);
    sequencer.resume();
    expect(reached).toEqual(['a', 'b']);
    clock.advance(100);
    expect(reached).toEqual(['a', 'b', 'c']);
  });
});

describe('a stale run', () => {
  it('produces no step, no cue and no onStep when the run changed before the timer fired', () => {
    let current = true;
    const { clock, audio, reached, sequencer } = setup(BEAT2_SEQUENCE, () => current);
    sequencer.start();
    clock.advance(1000);
    expect(ids(reached)).toEqual(['g1']);
    const playsBefore = audio.calls.filter((call) => call.op === 'play').length;
    current = false;
    clock.advance(10_000);
    expect(ids(reached)).toEqual(['g1']);
    expect(audio.calls.filter((call) => call.op === 'play')).toHaveLength(playsBefore);
    expect(sequencer.status).toBe('cancelled');
    expect(sequencer.reached).toBe(0);
  });

  it('stops the sounds it started when the stale timer fires', () => {
    let current = true;
    const { clock, audio, sequencer } = setup(BEAT4_SEQUENCE, () => current);
    sequencer.start();
    clock.advance(5400);
    expect(audio.handles.some((handle) => handle.cue === 'ringtone' && handle.state === 'playing')).toBe(true);
    current = false;
    clock.advance(1);
    clock.advance(10_000);
    expect(audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
  });

  it('produces nothing when start() is called for a run that is no longer current', () => {
    const { clock, audio, reached, sequencer } = setup(REWIND_SEQUENCE, () => false);
    sequencer.start();
    clock.advance(10_000);
    expect(reached).toEqual([]);
    expect(audio.calls).toEqual([]);
    expect(sequencer.status).toBe('cancelled');
    expect(clock.pendingCount).toBe(0);
  });

  it('does not resume a held sequence of an old run and stops its held sounds', () => {
    let current = true;
    const { clock, audio, reached, sequencer } = setup(BEAT4_SEQUENCE, () => current);
    sequencer.start();
    clock.advance(1000);
    sequencer.pause();
    current = false;
    sequencer.resume();
    clock.advance(10_000);
    expect(sequencer.status).toBe('cancelled');
    expect(ids(reached)).toEqual(['enter', 'officer']);
    expect(audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
    expect(audio.calls.filter((call) => call.op === 'resume')).toEqual([]);
  });

  it('stops a step that becomes stale during a late catch-up', () => {
    const manual = createManualClock();
    let current = true;
    const reached: string[] = [];
    const sequencer = createSequencer({
      def: BEAT2_SEQUENCE,
      runId: 7,
      isCurrentRun: () => current,
      clock: manual.clock,
      audio: createFakeAudio(createFakeClock()),
      onStep: (_index, step) => {
        reached.push(step.id);
        if (step.id === 'g2') current = false;
      },
    });
    sequencer.start();
    manual.setNow(9000);
    manual.fireNext();
    expect(reached).toEqual(['g1', 'g2']);
    expect(sequencer.status).toBe('cancelled');
    expect(manual.dueTimes).toEqual([]);
  });
});

describe('cancel', () => {
  it('stops every handle including a loop, and no further step arrives', () => {
    const { clock, audio, reached, sequencer } = setup(BEAT4_SEQUENCE);
    sequencer.start();
    clock.advance(5400);
    expect(ids(reached)).toEqual(['enter', 'officer', 'follow1', 'follow2', 'call']);
    expect(audio.handles.map((handle) => handle.cue)).toEqual([
      'messagePing',
      'phoneVibrate',
      'messagePing',
      'phoneVibrate',
      'messagePing',
      'phoneVibrate',
      'ringtone',
    ]);
    sequencer.cancel();
    expect(sequencer.status).toBe('cancelled');
    expect(audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
    expect(clock.pendingCount).toBe(0);
    clock.advance(10_000);
    expect(ids(reached)).toEqual(['enter', 'officer', 'follow1', 'follow2', 'call']);
    expect(sequencer.outlivingLoops()).toEqual([]);
  });

  it('stops the ringtone that outlived a finished sequence', () => {
    const { clock, audio, sequencer } = setup(BEAT4_SEQUENCE);
    sequencer.start();
    clock.advance(6000);
    expect(sequencer.status).toBe('done');
    const ringtone = audio.handles.find((handle) => handle.cue === 'ringtone');
    expect(ringtone?.state).toBe('playing');
    sequencer.cancel();
    expect(ringtone?.state).toBe('stopped');
  });

  it('is safe to call twice and before start', () => {
    const { clock, reached, sequencer } = setup(BEAT2_SEQUENCE);
    sequencer.cancel();
    sequencer.cancel();
    sequencer.start();
    clock.advance(10_000);
    expect(reached).toEqual([]);
    expect(sequencer.status).toBe('cancelled');
  });
});

describe('audio failure', () => {
  function throwingAudio(inner: AudioPort, failing: CueId): AudioPort {
    return {
      play(cue, opts) {
        if (cue === failing) throw new Error('audio context blocked');
        return inner.play(cue, opts);
      },
    };
  }

  it('skips a cue whose play throws and still reaches the step and the rest of the schedule', () => {
    const clock = createFakeClock();
    const fake = createFakeAudio(clock);
    const reached: string[] = [];
    const sequencer = createSequencer({
      def: BEAT2_SEQUENCE,
      runId: 7,
      isCurrentRun: () => true,
      clock,
      audio: throwingAudio(fake, 'messagePing'),
      onStep: (_index, step) => reached.push(step.id),
    });
    sequencer.start();
    clock.advance(10_000);
    expect(reached).toEqual(['g1', 'g2', 'g3', 'g4', 'explanation']);
    expect(fake.handles.map((handle) => handle.cue)).toEqual(['phoneVibrate', 'phoneVibrate', 'phoneVibrate', 'phoneVibrate']);
    expect(sequencer.status).toBe('done');
  });

  it('survives handles whose pause, resume and stop throw', () => {
    const clock = createFakeClock();
    const broken: AudioPort = {
      play: () => ({
        pause() {
          throw new Error('pause failed');
        },
        resume() {
          throw new Error('resume failed');
        },
        stop() {
          throw new Error('stop failed');
        },
        positionMs: 0,
      }),
    };
    const reached: string[] = [];
    const sequencer = createSequencer({
      def: BEAT2_SEQUENCE,
      runId: 7,
      isCurrentRun: () => true,
      clock,
      audio: broken,
      onStep: (_index, step) => reached.push(step.id),
    });
    sequencer.start();
    clock.advance(500);
    sequencer.pause();
    sequencer.resume();
    clock.advance(10_000);
    expect(reached).toEqual(['g1', 'g2', 'g3', 'g4', 'explanation']);
    expect(() => sequencer.cancel()).not.toThrow();
  });
});

describe('outlivingLoops', () => {
  it('holds the ringtone after the sequence ends and no one-shot handle', () => {
    const { clock, audio, sequencer } = setup(BEAT4_SEQUENCE);
    sequencer.start();
    expect(sequencer.outlivingLoops()).toEqual([]);
    clock.advance(5400);
    expect(sequencer.outlivingLoops()).toHaveLength(1);
    clock.advance(600);
    expect(sequencer.status).toBe('done');
    const ringtone = audio.handles.find((handle) => handle.cue === 'ringtone');
    expect(sequencer.outlivingLoops()).toEqual([ringtone]);
    expect(ringtone?.loop).toBe(true);
    expect(ringtone?.state).toBe('playing');
  });

  it('stops a loop that ends with its sequence and leaves a finishing one-shot alone', () => {
    const def: SequenceDef = {
      kind: 'beat3',
      steps: [
        { id: 'a', atMs: 0, cues: [{ cue: 'heavyBreathing', loop: true }, { cue: 'ting' }] },
        { id: 'b', atMs: 100 },
      ],
    };
    const { clock, audio, sequencer } = setup(def);
    sequencer.start();
    clock.advance(100);
    const [loop, oneShot] = audio.handles;
    expect(loop?.state).toBe('stopped');
    expect(oneShot?.state).toBe('playing');
    expect(sequencer.outlivingLoops()).toEqual([]);
  });

  it('returns a copy that the caller cannot use to change the live set', () => {
    const { clock, sequencer } = setup(BEAT4_SEQUENCE);
    sequencer.start();
    clock.advance(6000);
    const first = sequencer.outlivingLoops() as unknown[];
    first.length = 0;
    expect(sequencer.outlivingLoops()).toHaveLength(1);
  });
});

describe('a throwing onStep', () => {
  it('leaves the schedule valid for the next timer', () => {
    const clock = createFakeClock();
    const reached: string[] = [];
    const sequencer = createSequencer({
      def: BEAT2_SEQUENCE,
      runId: 7,
      isCurrentRun: () => true,
      clock,
      audio: createFakeAudio(clock),
      onStep: (_index, step: StepDef) => {
        reached.push(step.id);
        if (step.id === 'g1') throw new Error('listener failed');
      },
    });
    sequencer.start();
    expect(() => clock.advance(400)).toThrow('listener failed');
    expect(sequencer.reached).toBe(0);
    clock.advance(10_000);
    expect(reached).toEqual(['g1', 'g2', 'g3', 'g4', 'explanation']);
  });
});
