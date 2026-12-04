// Presentation controller sound hold, ringtone takeover and Run-change audio
// cleanup (task 9.1; R9.3, R9.12, R9.13, R12.4, R17.1, R17.6, R22.14; design
// "Controller" items 1, 4, 5, 6, "Sequencer", "Beat 4 states").
// Real Engine store, real Presentation_Contract, FakeClock, FakeAudio.
import { describe, expect, it } from 'vitest';
import {
  advanceBeat,
  choose,
  confirmRestart,
  confirmTestDeposit,
  createStore,
  proceedFromConsequence,
  reportBeat4Presented,
  requestRestart,
  setLanguage,
  setReduceEffects,
  type EngineState,
} from '../engine';
import { applyAll, reachAct3 } from '../engine/__fixtures__/reach';
import { createPresentationContract } from '../interaction/presentationContract';
import { createFakeAudio } from './__fixtures__/FakeAudio';
import { createFakeClock } from './__fixtures__/FakeClock';
import { createHarness, type Harness, type HarnessOptions } from './__fixtures__/harness';
import { createPresentationController } from './controller';
import type { AudioPort } from './ports';

const click = { kind: 'click', detail: 1 } as const;

/** ACT3 Beat 3 through the normal play path; the next `advanceBeat()` starts Beat 4. */
const BEAT3: EngineState = applyAll(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat()]).state;

function intoBeat4(options: Omit<HarnessOptions, 'start'> = {}): Harness {
  const h = createHarness({ ...options, start: BEAT3 });
  h.store.dispatch(advanceBeat());
  return h;
}

function ringtoneOf(h: Harness) {
  const handle = h.audio.handles.find((candidate) => candidate.cue === 'ringtone');
  if (handle === undefined) throw new Error('expected ringtone handle');
  return handle;
}

describe('controller audio playback across ACT3 (task 9.1)', () => {
  it('plays each cue once at its scheduled offset: rewind, Beats 1-3, Beat 4 messages and ringtone', () => {
    const h = createHarness({ start: 'ACT2' });
    h.reconstruct();
    h.advance(4000);
    h.store.dispatch(confirmTestDeposit());
    h.advance(900);
    h.store.dispatch(advanceBeat()); // Beat 2
    h.advance(4400);
    h.store.dispatch(advanceBeat()); // Beat 3
    h.advance(5200);
    h.store.dispatch(advanceBeat()); // Beat 4
    h.advance(6000);

    const plays = h.audio.calls.filter((call) => call.op === 'play');
    expect(plays.map((call) => call.cue)).toEqual([
      'rewindCassette',
      'heavyBreathing',
      'ting',
      'messagePing',
      'phoneVibrate',
      'messagePing',
      'phoneVibrate',
      'messagePing',
      'phoneVibrate',
      'messagePing',
      'phoneVibrate',
      'frozenThud',
      'messagePing',
      'phoneVibrate',
      'messagePing',
      'phoneVibrate',
      'messagePing',
      'phoneVibrate',
      'ringtone',
    ]);
    // Every cue was started once (unique handleId per play call).
    expect(new Set(plays.map((call) => call.handleId)).size).toBe(plays.length);
    const ringtone = ringtoneOf(h);
    expect(ringtone.loop).toBe(true);
    expect(ringtone.state).toBe('playing');
    h.dispose();
  });

  it('plays one vibration and one ping per Beat 4 officer message and starts the ringtone loop at call', () => {
    const h = intoBeat4();
    h.advance(6000);

    const plays = h.audio.calls
      .filter((call) => call.op === 'play')
      .map((call) => `${call.cue}@${call.atMs}`);
    expect(plays).toEqual([
      'messagePing@600',
      'phoneVibrate@600',
      'messagePing@2200',
      'phoneVibrate@2200',
      'messagePing@3800',
      'phoneVibrate@3800',
      'ringtone@5400',
    ]);

    const ringtone = ringtoneOf(h);
    expect(ringtone.loop).toBe(true);
    expect(ringtone.state).toBe('playing');
    expect(ringtone.positionMs).toBe(600);

    // Waiting after settled keeps the ringtone playing with no new cue (R12.4).
    const playCount = h.audio.calls.filter((call) => call.op === 'play').length;
    h.advance(10_000);
    expect(ringtone.state).toBe('playing');
    expect(ringtone.positionMs).toBe(10_600);
    expect(h.audio.calls.filter((call) => call.op === 'play')).toHaveLength(playCount);
    h.dispose();
  });
});

describe('controller sound pause and resume, including held ringtone (R9.12, R9.13)', () => {
  it('holds every live handle including ringtone while Beat 4 is running and resumes from exact positionMs', () => {
    const h = intoBeat4();
    // Advance past `call` (5400 ms) but before `settled` (6000 ms).
    h.advance(5700);
    const ringtone = ringtoneOf(h);
    expect(ringtone.state).toBe('playing');
    expect(ringtone.positionMs).toBe(300);

    const positionsBeforePause = h.audio.handles.map((handle) => handle.positionMs);
    expect(positionsBeforePause).toEqual([5100, 5100, 3500, 3500, 1900, 1900, 300]);

    h.openPause();
    expect(h.audio.handles.every((handle) => handle.state === 'paused')).toBe(true);

    // Position does not advance while paused.
    h.advance(15_000);
    expect(h.audio.handles.map((handle) => handle.positionMs)).toEqual(positionsBeforePause);

    // Resuming continues the exact same handles with zero new plays.
    const playsBefore = h.audio.calls.filter((call) => call.op === 'play').length;
    h.closePause();
    expect(h.audio.handles.every((handle) => handle.state === 'playing')).toBe(true);
    expect(h.audio.calls.filter((call) => call.op === 'play')).toHaveLength(playsBefore);

    h.advance(300);
    expect(h.step()).toEqual({ kind: 'beat4', index: 5, status: 'done' });
    expect(ringtone.positionMs).toBe(600);
    expect(ringtone.state).toBe('playing');
    h.dispose();
  });

  it('takes over the ringtone after Beat 4 is done, pauses and resumes it at its positionMs across multiple pauses', () => {
    const h = intoBeat4();
    h.advance(6500);
    expect(h.step()).toEqual({ kind: 'beat4', index: 5, status: 'done' });

    const ringtone = ringtoneOf(h);
    expect(ringtone.state).toBe('playing');
    expect(ringtone.positionMs).toBe(1100);

    const playsBefore = h.audio.calls.filter((call) => call.op === 'play').length;

    // First pause/resume in `done` state.
    h.openPause();
    expect(ringtone.state).toBe('paused');
    expect(ringtone.positionMs).toBe(1100);
    h.advance(20_000);
    expect(ringtone.positionMs).toBe(1100);

    h.closePause();
    expect(ringtone.state).toBe('playing');
    expect(ringtone.positionMs).toBe(1100);
    h.advance(400);
    expect(ringtone.positionMs).toBe(1500);

    // Second pause/resume in `done` state.
    h.openPause();
    expect(ringtone.state).toBe('paused');
    expect(ringtone.positionMs).toBe(1500);
    h.advance(5000);
    expect(ringtone.positionMs).toBe(1500);

    h.closePause();
    expect(ringtone.state).toBe('playing');
    h.advance(250);
    expect(ringtone.positionMs).toBe(1750);

    // No cue was replayed across either pause.
    expect(h.audio.calls.filter((call) => call.op === 'play')).toHaveLength(playsBefore);
    const ringtoneCalls = h.audio.calls
      .filter((call) => call.handleId === ringtone.id)
      .map((call) => call.op);
    expect(ringtoneCalls).toEqual(['play', 'pause', 'resume', 'pause', 'resume']);
    h.dispose();
  });

  it('leaves ringtone position and playback untouched across remount, Language and Reduce effects changes', () => {
    const h = intoBeat4();
    h.advance(6200);
    const ringtone = ringtoneOf(h);
    const callsBefore = h.audio.calls.length;

    h.remount();
    h.store.dispatch(setLanguage('EN'));
    h.store.dispatch(setReduceEffects(true));
    h.store.dispatch(setLanguage('VI'));
    h.store.dispatch(setReduceEffects(false));

    expect(h.audio.calls).toHaveLength(callsBefore);
    expect(ringtone.state).toBe('playing');
    h.advance(300);
    expect(ringtone.positionMs).toBe(1100);
    h.dispose();
  });

  it('plays no sound on Beat 4 adoption and stays silent across pause/resume/choose', () => {
    const h = createHarness({ start: 'BEAT4_PRESENTED' });
    h.openPause();
    h.advance(5000);
    h.closePause();
    h.controller.choiceGate.activate('ANSWER', click);
    h.advance(5000);
    expect(h.audio.calls).toEqual([]);
    h.dispose();
  });
});

describe('ringtone stop on Final_Choice and Run-change cleanup (R9.3, R17.1, R17.4)', () => {
  it.each(['TRANSFER', 'DECLINE', 'ANSWER'] as const)(
    'stops the held ringtone synchronously inside the %s choose dispatch and never resumes it on later pauses',
    (phoneAction) => {
      const h = intoBeat4();
      h.advance(7000);
      const ringtone = ringtoneOf(h);
      expect(ringtone.state).toBe('playing');
      expect(ringtone.positionMs).toBe(1600);

      let stateInsideChooseDispatch: string | null = null;
      const unsub = h.store.subscribe(() => {
        stateInsideChooseDispatch = ringtone.state;
      });

      const result = h.controller.choiceGate.activate(phoneAction, click);
      unsub();

      expect(result.kind).toBe('recorded');
      expect(stateInsideChooseDispatch).toBe('stopped');
      expect(ringtone.state).toBe('stopped');
      expect(ringtone.positionMs).toBe(1600);

      // Pause/resume during Consequence does not touch the stopped ringtone.
      const ringtoneCallsAfterChoose = h.audio.calls.filter((call) => call.handleId === ringtone.id).length;
      h.openPause();
      h.advance(3000);
      h.closePause();
      h.advance(5000);
      h.store.dispatch(proceedFromConsequence());
      expect(h.audio.calls.filter((call) => call.handleId === ringtone.id)).toHaveLength(ringtoneCallsAfterChoose);

      // Restarting after ACT4 stops remaining one-shots and never double-stops the ringtone.
      h.restart();
      expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
      const ringtoneStops = h.audio.calls.filter(
        (call) => call.handleId === ringtone.id && call.op === 'stop',
      );
      expect(ringtoneStops).toHaveLength(1);
      h.dispose();
    },
  );

  it('stops the ringtone immediately if choose arrives while Beat 4 is still running past call', () => {
    const h = intoBeat4();
    h.advance(5600);
    const ringtone = ringtoneOf(h);
    expect(ringtone.state).toBe('playing');

    h.store.dispatch(reportBeat4Presented());
    h.store.dispatch(choose('ANSWER'));

    expect(ringtone.state).toBe('stopped');
    const callsAfterChoose = h.audio.calls.length;
    h.advance(60_000);
    expect(h.audio.calls).toHaveLength(callsAfterChoose);
    h.dispose();
  });

  describe.each(['before', 'after'] as const)(
    'Restart confirmed from Beat 4 with reset listener %s controller',
    (resetListener) => {
      it('stops every handle including the held ringtone when unpaused, with no play afterwards', () => {
        const h = intoBeat4({ resetListener });
        h.advance(7500);
        const ringtone = ringtoneOf(h);
        expect(ringtone.state).toBe('playing');

        h.restart();

        expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
        const callsAfterRestart = h.audio.calls.length;
        // Each handle was stopped exactly once.
        for (const handle of h.audio.handles) {
          expect(h.audio.calls.filter((call) => call.handleId === handle.id && call.op === 'stop')).toHaveLength(1);
        }

        h.advance(600_000);
        expect(h.audio.calls).toHaveLength(callsAfterRestart);
        h.dispose();
      });

      it('stops a paused held ringtone instead of resuming it on Restart confirmed while paused (R17.4)', () => {
        const h = intoBeat4({ resetListener });
        h.advance(7500);
        const ringtone = ringtoneOf(h);
        h.openPause();
        expect(ringtone.state).toBe('paused');

        const resumesBefore = h.audio.calls.filter((call) => call.op === 'resume').length;
        h.store.dispatch(requestRestart());
        h.store.dispatch(confirmRestart());

        expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
        expect(h.audio.calls.filter((call) => call.op === 'resume')).toHaveLength(resumesBefore);

        const callsAfterRestart = h.audio.calls.length;
        h.closePause();
        h.openPause();
        h.closePause();
        h.advance(600_000);
        expect(h.audio.calls).toHaveLength(callsAfterRestart);
        h.dispose();
      });
    },
  );

  it('swallows errors from throwing SoundHandle methods without breaking Beat 4 or cleanup', () => {
    const store = createStore(BEAT3);
    const bundle = createPresentationContract();
    const clock = createFakeClock();
    const inner = createFakeAudio(clock);
    const flakyAudio: AudioPort = {
      play(cue, opts) {
        const handle = inner.play(cue, opts);
        if (cue !== 'ringtone') return handle;
        return {
          get positionMs() {
            return handle.positionMs;
          },
          pause() {
            handle.pause();
            throw new Error('pause failed');
          },
          resume() {
            handle.resume();
            throw new Error('resume failed');
          },
          stop() {
            handle.stop();
            throw new Error('stop failed');
          },
        };
      },
    };
    const controller = createPresentationController({
      store,
      contract: bundle.contract,
      pause: bundle.pause,
      pressure: bundle.pressure,
      step: bundle.step,
      clock,
      audio: flakyAudio,
    });

    store.dispatch(advanceBeat());
    clock.advance(6000);
    expect(() => bundle.pause.open()).not.toThrow();
    expect(() => bundle.pause.close()).not.toThrow();
    expect(() => controller.choiceGate.activate('ANSWER', click)).not.toThrow();
    expect(() => controller.dispose()).not.toThrow();
  });
});
