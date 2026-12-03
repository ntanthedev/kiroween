// Presentation controller, Beat 4 (task 1.7): message order, the report at
// `settled`, its retries, adoption, and the cells of the design's "Beat 4
// states" table that RD-M1 covers. Real Engine store, real
// Presentation_Contract, FakeClock, FakeAudio.
import { describe, expect, it } from 'vitest';
import {
  advanceBeat,
  cancelRestart,
  confirmRestart,
  confirmTestDeposit,
  getPhoneActions,
  requestRestart,
  setLanguage,
  type Action,
  type EngineState,
} from '../engine';
import { applyAll, reachAct3, reachBeat4 } from '../engine/__fixtures__/reach';
import type { StepRef } from '../interaction/presentationContract';
import { createHarness, type Harness, type HarnessOptions } from './__fixtures__/harness';
import { BEAT4_SEQUENCE } from './sequences';

const click = { kind: 'click', detail: 1 } as const;

/** ACT3 Beat 3, reached through the normal play path. */
const BEAT3: EngineState = applyAll(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat()]).state;

/**
 * A controller adopted over Beat 3 (no sequencer, no sound), then Continue:
 * the beat4 sequence starts at clock 0 and every sound is a Beat 4 sound.
 */
function intoBeat4(options: Omit<HarnessOptions, 'start'> = {}): Harness {
  const h = createHarness({ ...options, start: BEAT3 });
  h.store.dispatch(advanceBeat());
  return h;
}

function beat4Writes(h: Harness): { ref: StepRef; atMs: number }[] {
  return h.stepWrites.flatMap((write) =>
    write.ref !== null && write.ref.kind === 'beat4' ? [{ ref: write.ref, atMs: write.atMs }] : [],
  );
}

function enabled(h: Harness): boolean {
  return getPhoneActions(h.state())?.enabled === true;
}

/** Drops the first `count` reports, as an Engine that did not record them. */
function dropReports(count: number): (action: Action) => boolean {
  let left = count;
  return (action) => {
    if (action.type !== 'REPORT_BEAT4_PRESENTED' || left === 0) return false;
    left -= 1;
    return true;
  };
}

/** Beat 4 not presented, with the Restart_Confirmation visible. */
function beat4WithConfirmation(): EngineState {
  return applyAll(reachBeat4(false), [requestRestart()]).state;
}

describe('Beat 4 order and the report at settled (R9.2, R9.5)', () => {
  it('reaches enter, officer, follow1, follow2, call, settled at their offsets, once each', () => {
    const h = intoBeat4();
    h.advance(60_000);
    expect(BEAT4_SEQUENCE.steps.map((step) => step.id)).toEqual([
      'enter',
      'officer',
      'follow1',
      'follow2',
      'call',
      'settled',
    ]);
    expect(beat4Writes(h)).toEqual([
      { ref: { kind: 'beat4', index: -1, status: 'running' }, atMs: 0 },
      { ref: { kind: 'beat4', index: 0, status: 'running' }, atMs: 0 },
      { ref: { kind: 'beat4', index: 1, status: 'running' }, atMs: 600 },
      { ref: { kind: 'beat4', index: 2, status: 'running' }, atMs: 2200 },
      { ref: { kind: 'beat4', index: 3, status: 'running' }, atMs: 3800 },
      { ref: { kind: 'beat4', index: 4, status: 'running' }, atMs: 5400 },
      { ref: { kind: 'beat4', index: 5, status: 'done' }, atMs: 6000 },
    ]);
  });

  it('sends one report at settled and none before it', () => {
    const h = intoBeat4();
    h.advance(5999);
    expect(h.reports()).toBe(0);
    expect(enabled(h)).toBe(false);
    expect(h.screens.view().beat4).toBe('running');
    h.advance(1);
    expect(h.reports()).toBe(1);
    expect(enabled(h)).toBe(true);
    expect(h.screens.view().beat4).toBe('done');
    h.advance(60_000);
    expect(h.reports()).toBe(1);
  });

  it('plays a ping and a vibration per officer message and the ringtone loop at call', () => {
    const h = intoBeat4();
    h.advance(6000);
    const plays = h.audio.calls.filter((call) => call.op === 'play').map((call) => `${call.cue}@${call.atMs}`);
    expect(plays).toEqual([
      'messagePing@600',
      'phoneVibrate@600',
      'messagePing@2200',
      'phoneVibrate@2200',
      'messagePing@3800',
      'phoneVibrate@3800',
      'ringtone@5400',
    ]);
    expect(h.audio.handles[6]?.loop).toBe(true);
  });

  it('does not report before settled on a pause close or a cancelled confirmation', () => {
    const h = intoBeat4();
    h.advance(3000);
    h.openPause();
    h.store.dispatch(requestRestart());
    h.store.dispatch(cancelRestart());
    h.closePause();
    expect(h.reports()).toBe(0);
    h.advance(2999);
    expect(h.reports()).toBe(0);
    h.advance(1);
    expect(h.reports()).toBe(1);
  });
});

describe('Beat 4 report retries (R9.6, DD-4)', () => {
  it('retries on pause close while enabled is false, once per close', () => {
    const h = intoBeat4({ drop: dropReports(2) });
    h.advance(6000);
    expect(h.reports()).toBe(1);
    expect(enabled(h)).toBe(false);
    h.openPause();
    expect(h.reports()).toBe(1);
    h.closePause();
    expect(h.reports()).toBe(2);
    expect(enabled(h)).toBe(false);
    h.openPause();
    h.closePause();
    expect(h.reports()).toBe(3);
    expect(enabled(h)).toBe(true);
    h.openPause();
    h.closePause();
    expect(h.reports()).toBe(3);
  });

  it('retries on a cancelled Restart_Confirmation while enabled is false', () => {
    const h = intoBeat4({ drop: dropReports(1) });
    h.advance(6000);
    h.store.dispatch(requestRestart());
    expect(h.reports()).toBe(1);
    h.store.dispatch(cancelRestart());
    expect(h.reports()).toBe(2);
    expect(enabled(h)).toBe(true);
    h.store.dispatch(requestRestart());
    h.store.dispatch(cancelRestart());
    expect(h.reports()).toBe(2);
  });

  it('retries on a cancel inside the Pause_Menu, which stays open', () => {
    const h = intoBeat4({ drop: dropReports(1) });
    h.advance(6000);
    h.openPause();
    h.store.dispatch(requestRestart());
    h.store.dispatch(cancelRestart());
    expect(h.bundle.contract.getPauseOpen()).toBe(true);
    expect(h.reports()).toBe(2);
    expect(enabled(h)).toBe(true);
    h.closePause();
    expect(h.reports()).toBe(2);
  });

  it('sends no report after a remount, a Language change or the Engine recording it', () => {
    const h = intoBeat4();
    h.advance(6000);
    expect(h.reports()).toBe(1);
    h.remount();
    h.store.dispatch(setLanguage('EN'));
    h.store.dispatch(setLanguage('VI'));
    h.openPause();
    h.closePause();
    h.store.dispatch(requestRestart());
    h.store.dispatch(cancelRestart());
    h.advance(60_000);
    expect(h.reports()).toBe(1);
  });
});

describe('Beat 4 adoption (item 4, R9.5, R9.10)', () => {
  it('sends the report once when created over Beat 4 with enabled false', () => {
    const h = createHarness({ start: 'BEAT4' });
    expect(h.reports()).toBe(1);
    expect(enabled(h)).toBe(true);
    expect(h.step()).toEqual({ kind: 'beat4', index: 5, status: 'done' });
    expect(h.audio.calls).toEqual([]);
    expect(h.controller.choiceGate.activate('ANSWER', click)).toEqual({ kind: 'recorded', choice: 'CHOICE_C' });
  });

  it('sends no report when created over Beat 4 already presented', () => {
    const h = createHarness({ start: 'BEAT4_PRESENTED' });
    expect(h.reports()).toBe(0);
    expect(h.controller.choiceGate.activate('TRANSFER', click)).toEqual({ kind: 'recorded', choice: 'CHOICE_A' });
  });

  it('waits while the Restart_Confirmation is visible, then reports on its cancel', () => {
    const h = createHarness({ start: beat4WithConfirmation() });
    expect(h.reports()).toBe(0);
    h.store.dispatch(cancelRestart());
    expect(h.reports()).toBe(1);
    expect(enabled(h)).toBe(true);
  });

  it('retries a dropped adoption report on pause close', () => {
    const h = createHarness({ start: 'BEAT4', drop: dropReports(1) });
    expect(h.reports()).toBe(1);
    expect(enabled(h)).toBe(false);
    h.openPause();
    h.closePause();
    expect(h.reports()).toBe(2);
    expect(enabled(h)).toBe(true);
  });
});

describe('Beat 4 state running', () => {
  it('remount: same ref, nothing replayed, the sequence goes on in the controller', () => {
    const h = intoBeat4();
    h.advance(2500);
    const plays = h.audio.handles.length;
    h.remount();
    expect(h.screens.view()).toMatchObject({ beat4: 'running', ref: { kind: 'beat4', index: 2, status: 'running' } });
    expect(h.audio.handles).toHaveLength(plays);
    h.advance(1300);
    expect(h.step()).toEqual({ kind: 'beat4', index: 3, status: 'running' });
    h.advance(10_000);
    expect(h.reports()).toBe(1);
    expect(beat4Writes(h).filter((write) => write.ref.index === -1)).toHaveLength(1);
  });

  it('pause: held at step i with sounds paused; close resumes the remaining time and shows no item again', () => {
    const h = intoBeat4();
    h.advance(2500);
    h.openPause();
    expect(h.screens.view()).toMatchObject({ beat4: 'running', ref: { kind: 'beat4', index: 2, status: 'held' } });
    expect(h.audio.handles.map((handle) => handle.state)).toEqual(['paused', 'paused', 'paused', 'paused']);
    const positions = h.audio.handles.map((handle) => handle.positionMs);
    expect(positions).toEqual([1900, 1900, 300, 300]);
    h.advance(20_000);
    expect(h.audio.handles.map((handle) => handle.positionMs)).toEqual(positions);
    expect(h.step()?.status).toBe('held');
    h.closePause();
    expect(h.audio.handles.map((handle) => handle.state)).toEqual(['playing', 'playing', 'playing', 'playing']);
    h.advance(1299);
    expect(h.step()).toEqual({ kind: 'beat4', index: 2, status: 'running' });
    h.advance(1);
    expect(h.step()).toEqual({ kind: 'beat4', index: 3, status: 'running' });
    h.advance(10_000);
    const reached = beat4Writes(h)
      .filter((write) => write.ref.status !== 'held')
      .map((write) => write.ref.index);
    // Index 2 appears twice: once reached, once on resume (running again); no step is reached twice.
    expect(reached).toEqual([-1, 0, 1, 2, 2, 3, 4, 5]);
    expect(h.audio.calls.filter((call) => call.op === 'play')).toHaveLength(7);
  });

  it('buttons: the gate refuses while not enabled, and a held Enter is refused', () => {
    const h = intoBeat4();
    h.advance(3000);
    expect(h.controller.choiceGate.activate('ANSWER', click)).toEqual({ kind: 'refused', reason: 'notEnabled' });
    expect(h.controller.choiceGate.activate('ANSWER', { kind: 'key', repeat: true })).toEqual({
      kind: 'refused',
      reason: 'repeat',
    });
    expect(h.dispatched.filter((action) => action.type === 'CHOOSE')).toEqual([]);
  });

  it('Language change: step, timers and sounds unchanged', () => {
    const h = intoBeat4();
    h.advance(2500);
    const step = h.step();
    const pending = h.clock.pendingCount;
    const calls = h.audio.calls.length;
    const writes = h.stepWrites.length;
    h.store.dispatch(setLanguage('EN'));
    expect(h.step()).toEqual(step);
    expect(h.clock.pendingCount).toBe(pending);
    expect(h.audio.calls).toHaveLength(calls);
    expect(h.stepWrites).toHaveLength(writes);
    h.advance(3500);
    expect(h.step()).toEqual({ kind: 'beat4', index: 5, status: 'done' });
    expect(h.reports()).toBe(1);
  });

  for (const order of ['before', 'after'] as const) {
    it(`Restart confirmed (reset listener ${order}): cancelled, sounds stopped, no report, no later step`, () => {
      const h = intoBeat4({ resetListener: order });
      h.advance(2500);
      h.restart();
      expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
      expect(h.clock.pendingCount).toBe(0);
      expect(h.step()).toBeNull();
      const writes = h.stepWrites.length;
      const calls = h.audio.calls.length;
      h.advance(600_000);
      h.openPause();
      h.closePause();
      expect(h.stepWrites).toHaveLength(writes);
      expect(h.audio.calls).toHaveLength(calls);
      expect(h.reports()).toBe(0);
    });

    it(`Restart confirmed while held (reset listener ${order}): discarded, not resumed`, () => {
      const h = intoBeat4({ resetListener: order });
      h.advance(4000);
      h.openPause();
      h.store.dispatch(requestRestart());
      h.store.dispatch(confirmRestart());
      const writes = h.stepWrites.length;
      h.closePause();
      h.advance(600_000);
      expect(h.stepWrites).toHaveLength(writes);
      expect(h.audio.calls.filter((call) => call.op === 'resume')).toEqual([]);
      expect(h.audio.calls.filter((call) => call.op === 'play')).toHaveLength(6);
      expect(h.reports()).toBe(0);
    });
  }
});

describe('Beat 4 state done', () => {
  it('remount: every item at once, no sound replayed, no report', () => {
    const h = intoBeat4();
    h.advance(6000);
    const calls = h.audio.calls.length;
    h.remount();
    expect(h.screens.view()).toMatchObject({ beat4: 'done', ref: { kind: 'beat4', index: 5, status: 'done' } });
    expect(h.audio.calls).toHaveLength(calls);
    expect(h.reports()).toBe(1);
  });

  it('buttons: one activation records the choice; the lock is held for the Run', () => {
    const h = intoBeat4();
    h.advance(6000);
    expect(h.controller.choiceGate.activate('DECLINE', click)).toEqual({ kind: 'recorded', choice: 'CHOICE_B' });
    expect(h.controller.choiceGate.getSnapshot().inFlight).toBe(true);
    expect(h.controller.choiceGate.activate('DECLINE', click).kind).toBe('refused');
    expect(h.dispatched.filter((action) => action.type === 'CHOOSE')).toHaveLength(1);
  });

  it('Language change: the buttons stay enabled and the lock untouched', () => {
    const h = intoBeat4();
    h.advance(6000);
    h.store.dispatch(setLanguage('EN'));
    expect(enabled(h)).toBe(true);
    expect(h.controller.choiceGate.getSnapshot().inFlight).toBe(false);
    expect(h.controller.choiceGate.activate('ANSWER', click)).toEqual({ kind: 'recorded', choice: 'CHOICE_C' });
  });

  for (const order of ['before', 'after'] as const) {
    it(`Restart confirmed (reset listener ${order}): Beat 4 Run cleared, no report or sound later`, () => {
      const h = intoBeat4({ resetListener: order, drop: dropReports(1) });
      h.advance(6000);
      expect(enabled(h)).toBe(false);
      h.restart();
      expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
      expect(h.controller.choiceGate.getSnapshot().inFlight).toBe(false);
      h.openPause();
      h.closePause();
      h.advance(600_000);
      expect(h.reports()).toBe(1);
      expect(h.step()).toBeNull();
    });
  }
});

describe('Beat 4 state chosen', () => {
  it('the choose dispatch starts the consequence; the gate refuses and no report follows', () => {
    const h = intoBeat4();
    h.advance(6000);
    h.controller.choiceGate.activate('TRANSFER', click);
    expect(h.screens.view()).toMatchObject({ beat4: 'chosen', screen: { kind: 'consequence' } });
    expect(h.step()).toEqual({ kind: 'consequence', index: 0, status: 'running' });
    expect(h.controller.choiceGate.activate('ANSWER', click).kind).toBe('refused');
    h.openPause();
    h.closePause();
    expect(h.reports()).toBe(1);
  });

  it('pause holds the consequence sequence and resumes it', () => {
    const h = createHarness({ start: 'BEAT4_PRESENTED' });
    h.controller.choiceGate.activate('ANSWER', click);
    h.advance(500);
    h.openPause();
    expect(h.step()).toEqual({ kind: 'consequence', index: 0, status: 'held' });
    h.advance(5000);
    h.closePause();
    h.advance(999);
    expect(h.step()?.status).toBe('running');
    h.advance(1);
    expect(h.step()).toEqual({ kind: 'consequence', index: 1, status: 'done' });
  });

  for (const order of ['before', 'after'] as const) {
    it(`Restart confirmed (reset listener ${order}): the consequence is cancelled`, () => {
      const h = createHarness({ start: 'BEAT4_PRESENTED', resetListener: order });
      h.controller.choiceGate.activate('ANSWER', click);
      h.advance(500);
      h.restart();
      const writes = h.stepWrites.length;
      h.advance(600_000);
      expect(h.stepWrites).toHaveLength(writes);
      expect(h.clock.pendingCount).toBe(0);
      expect(h.controller.choiceGate.getSnapshot().inFlight).toBe(false);
    });
  }
});
