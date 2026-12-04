// Presentation controller, RD-M1 behavior (task 1.7): rewind trigger, Beat
// sequence triggers, adoption, pause hold and resume, Run change, ACT3-only
// writes. Real Engine store, real Presentation_Contract, FakeClock, FakeAudio.
import { describe, expect, it } from 'vitest';
import {
  advanceBeat,
  cancelRestart,
  choose,
  confirmRestart,
  confirmTestDeposit,
  getClockLabel,
  getPhase,
  proceedFromConsequence,
  requestRestart,
  type EngineEvent,
} from '../engine';
import { applyAll, reachAct3, reachConsequence } from '../engine/__fixtures__/reach';
import type { SequenceKind, StepRef } from '../interaction/presentationContract';
import { createHarness, type Harness } from './__fixtures__/harness';
import { act3ScreenFor } from './router';

/** The controller's step writes of one kind, as refs. */
function writesOf(h: Harness, kind: SequenceKind): StepRef[] {
  return h.stepWrites.flatMap((write) => (write.ref !== null && write.ref.kind === kind ? [write.ref] : []));
}

function scare05(h: Harness): Extract<EngineEvent, { kind: 'SCARE' }> {
  const event = h.events.find((candidate) => candidate.kind === 'SCARE' && candidate.scare === 'SCARE_05');
  if (event === undefined || event.kind !== 'SCARE') throw new Error('no SCARE_05 delivered');
  return event;
}

/** ACT2 -> rewind -> Beat 1 done, with the rewind left to finish. */
function reconstructed(resetListener: 'before' | 'after' = 'before'): Harness {
  const h = createHarness({ start: 'ACT2', resetListener });
  h.reconstruct();
  return h;
}

describe('rewind (item 2, DD-3)', () => {
  it('starts on the delivered SCARE_05 of the current Run, inside the Reconstruct dispatch', () => {
    const h = createHarness({ start: 'ACT2' });
    expect(h.stepWrites).toEqual([]);
    h.reconstruct();
    expect(getPhase(h.state())).toBe('ACT3');
    // The first ACT3 read already names the rewind, so no frame shows Beat 1 first.
    expect(h.step()).toEqual({ kind: 'rewind', index: 0, status: 'running' });
    expect(h.screens.views.filter((view) => view.phase === 'ACT3')[0]?.screen).toEqual({ kind: 'rewind' });
    expect(writesOf(h, 'rewind')[0]).toEqual({ kind: 'rewind', index: -1, status: 'running' });
    expect(h.controller.presentationClock.current()).toEqual({ runId: h.runId(), kind: 'rewind' });
  });

  it('lasts 4000 ms (within 2-6 s), reaches every step in order and ends done', () => {
    const h = reconstructed();
    h.advance(3999);
    expect(h.step()?.status).toBe('running');
    expect(h.screens.view().screen).toEqual({ kind: 'rewind' });
    h.advance(1);
    expect(h.step()).toEqual({ kind: 'rewind', index: 5, status: 'done' });
    expect(h.screens.view().screen).toEqual({ kind: 'beat', beat: 1 });
    expect(getClockLabel(h.state())).not.toBeNull();
    const times = h.stepWrites.filter((write) => write.ref?.kind === 'rewind').map((write) => write.atMs);
    expect(times).toEqual([0, 0, 300, 1000, 1600, 2800, 4000]);
    expect(writesOf(h, 'rewind').map((ref) => ref.index)).toEqual([-1, 0, 1, 2, 3, 4, 5]);
    expect(times[times.length - 1]).toBeGreaterThanOrEqual(2000);
    expect(times[times.length - 1]).toBeLessThanOrEqual(6000);
    expect(h.clock.pendingCount).toBe(0);
  });

  it('plays the cassette at cut and the breathing at breath, each once', () => {
    const h = reconstructed();
    h.advance(10_000);
    expect(h.audio.calls.filter((call) => call.op === 'play')).toEqual([
      { op: 'play', cue: 'rewindCassette', handleId: 0, atMs: 0 },
      { op: 'play', cue: 'heavyBreathing', handleId: 1, atMs: 1000 },
    ]);
  });

  it('drops a second delivery of the same EventId', () => {
    const h = reconstructed();
    h.advance(1000);
    const writes = h.stepWrites.length;
    h.deliverEvent(scare05(h));
    expect(h.stepWrites).toHaveLength(writes);
    expect(h.step()).toEqual({ kind: 'rewind', index: 2, status: 'running' });
    h.advance(10_000);
    expect(writesOf(h, 'rewind').filter((ref) => ref.index === -1)).toHaveLength(1);
    expect(h.audio.handles).toHaveLength(2);
  });

  it('drops a SCARE_05 tagged with another runId', () => {
    const h = createHarness({ start: 'ACT3' });
    const writes = h.stepWrites.length;
    h.deliverEvent({ kind: 'SCARE', scare: 'SCARE_05', id: { runId: h.runId() + 1, seq: 99 } });
    h.deliverEvent({ kind: 'SCARE', scare: 'SCARE_05', id: { runId: h.runId() - 1, seq: 0 } });
    expect(h.stepWrites).toHaveLength(writes);
    expect(h.controller.presentationClock.current()).toBeNull();
    expect(h.audio.calls).toEqual([]);
  });

  it('plays a new SCARE_05 id of the current Run once', () => {
    const h = createHarness({ start: 'ACT3' });
    const event: EngineEvent = { kind: 'SCARE', scare: 'SCARE_05', id: { runId: h.runId(), seq: 1234 } };
    h.deliverEvent(event);
    h.deliverEvent(event);
    expect(writesOf(h, 'rewind').filter((ref) => ref.status === 'running' && ref.index === -1)).toHaveLength(1);
  });

  it('ignores other Engine events', () => {
    const h = createHarness({ start: 'ACT3' });
    const writes = h.stepWrites.length;
    h.deliverEvent({ kind: 'SCARE', scare: 'SCARE_04', id: { runId: h.runId(), seq: 50 } });
    expect(h.stepWrites).toHaveLength(writes);
  });

  it('is not replayed by a remount, during the rewind or after it', () => {
    const h = reconstructed();
    h.advance(1200);
    h.remount();
    expect(h.screens.mounts).toBe(2);
    expect(h.screens.view().screen).toEqual({ kind: 'rewind' });
    expect(h.step()).toEqual({ kind: 'rewind', index: 2, status: 'running' });
    h.advance(10_000);
    h.remount();
    expect(h.screens.view().screen).toEqual({ kind: 'beat', beat: 1 });
    expect(writesOf(h, 'rewind').filter((ref) => ref.index === -1)).toHaveLength(1);
    expect(h.audio.handles).toHaveLength(2);
  });
});

describe('Beat sequences start on their Selector triggers (item 3)', () => {
  it('starts beat1Result on Confirm, beat2-4 on each Beat and consequence on the choice', () => {
    const h = reconstructed();
    h.advance(4000);
    const cases: [() => void, SequenceKind][] = [
      [() => h.store.dispatch(confirmTestDeposit()), 'beat1Result'],
      [() => h.store.dispatch(advanceBeat()), 'beat2'],
      [() => h.store.dispatch(advanceBeat()), 'beat3'],
      [() => h.store.dispatch(advanceBeat()), 'beat4'],
    ];
    for (const [act, kind] of cases) {
      act();
      expect(writesOf(h, kind)[0]).toEqual({ kind, index: -1, status: 'running' });
      expect(h.controller.presentationClock.current()).toEqual({ runId: h.runId(), kind });
      h.advance(10_000);
      expect(h.step()?.kind).toBe(kind);
      expect(h.step()?.status).toBe('done');
    }
    h.store.dispatch(choose('ANSWER'));
    expect(writesOf(h, 'consequence')[0]).toEqual({ kind: 'consequence', index: -1, status: 'running' });
    expect(h.step()).toEqual({ kind: 'consequence', index: 0, status: 'running' });
    h.advance(1500);
    expect(h.step()).toEqual({ kind: 'consequence', index: 1, status: 'done' });
  });

  it('writes the running ref of a new sequence before any of its steps', () => {
    const h = createHarness({ start: 'ACT3' });
    h.store.dispatch(confirmTestDeposit());
    h.store.dispatch(advanceBeat());
    const beat2 = writesOf(h, 'beat2');
    expect(beat2).toEqual([{ kind: 'beat2', index: -1, status: 'running' }]);
    expect(h.step()).toEqual({ kind: 'beat2', index: -1, status: 'running' });
    h.advance(400);
    expect(h.step()).toEqual({ kind: 'beat2', index: 0, status: 'running' });
  });

  it('replaces an earlier sequence that has not ended: no later step of it is written', () => {
    const h = reconstructed();
    h.advance(1000);
    h.advance(3000);
    h.store.dispatch(confirmTestDeposit());
    h.store.dispatch(advanceBeat());
    h.store.dispatch(advanceBeat());
    const beat2Writes = writesOf(h, 'beat2').length;
    h.advance(20_000);
    expect(writesOf(h, 'beat2')).toHaveLength(beat2Writes);
    expect(h.step()).toEqual({ kind: 'beat3', index: 3, status: 'done' });
  });

  it('cancels the timers and sounds of the sequence it replaces', () => {
    const h = reconstructed();
    h.advance(1100);
    h.store.dispatch(confirmTestDeposit());
    expect(h.audio.handles.map((handle) => `${handle.cue}:${handle.state}`)).toEqual([
      'rewindCassette:stopped',
      'heavyBreathing:stopped',
      'ting:playing',
    ]);
    expect(h.clock.pendingCount).toBe(1);
    h.advance(10_000);
    expect(writesOf(h, 'rewind').map((ref) => ref.index)).toEqual([-1, 0, 1, 2]);
    expect(h.step()).toEqual({ kind: 'beat1Result', index: 1, status: 'done' });
  });

  it('starts the consequence in the choose dispatch, so the next read is the Consequence', () => {
    const h = createHarness({ start: 'BEAT4_PRESENTED' });
    expect(h.controller.choiceGate.activate('DECLINE', { kind: 'click', detail: 1 })).toEqual({
      kind: 'recorded',
      choice: 'CHOICE_B',
    });
    expect(h.step()).toEqual({ kind: 'consequence', index: 0, status: 'running' });
    expect(h.screens.view().screen).toEqual({ kind: 'consequence' });
  });
});

describe('adoption at creation (item 4, DD-13)', () => {
  it('over ACT3 Beat 1 writes the rewind done ref, starts nothing and plays nothing', () => {
    const h = createHarness({ start: 'ACT3' });
    expect(h.stepWrites).toEqual([{ runId: h.runId(), ref: { kind: 'rewind', index: 5, status: 'done' }, phase: 'ACT3', atMs: 0 }]);
    expect(h.screens.view().screen).toEqual({ kind: 'beat', beat: 1 });
    expect(h.controller.presentationClock.current()).toBeNull();
    expect(h.controller.presentationClock.elapsedMs()).toBe(0);
    expect(h.clock.pendingCount).toBe(0);
    h.advance(60_000);
    expect(h.audio.calls).toEqual([]);
    expect(h.stepWrites).toHaveLength(1);
  });

  it('over Beat 1 after Confirm writes the beat1Result done ref', () => {
    const h = createHarness({ start: applyAll(reachAct3(), [confirmTestDeposit()]).state });
    expect(h.step()).toEqual({ kind: 'beat1Result', index: 1, status: 'done' });
    expect(h.audio.calls).toEqual([]);
  });

  it('over Beat 4 writes the beat4 done ref and plays no ringtone', () => {
    const h = createHarness({ start: 'BEAT4_PRESENTED' });
    expect(h.step()).toEqual({ kind: 'beat4', index: 5, status: 'done' });
    expect(h.screens.view().beat4).toBe('done');
    h.advance(60_000);
    expect(h.audio.calls).toEqual([]);
    expect(h.clock.pendingCount).toBe(0);
  });

  it('over the Consequence writes the consequence done ref', () => {
    const h = createHarness({ start: reachConsequence('CHOICE_A') });
    expect(h.step()).toEqual({ kind: 'consequence', index: 1, status: 'done' });
    expect(h.screens.view().screen).toEqual({ kind: 'consequence' });
    expect(h.audio.calls).toEqual([]);
  });

  it('gives the same screen as the router fallback with no ref', () => {
    for (const start of ['ACT3', 'BEAT4', 'BEAT4_PRESENTED'] as const) {
      const h = createHarness({ start });
      expect(h.screens.view().screen).toEqual(act3ScreenFor(h.state(), null));
      expect(h.screens.view().ref?.status).toBe('done');
    }
  });

  it('does not adopt outside ACT3', () => {
    const h = createHarness({ start: 'ACT2' });
    expect(h.stepWrites).toEqual([]);
    expect(h.step()).toBeNull();
  });


});

describe('pause hold and resume (item 5, R5.3)', () => {
  it('holds at the current step, freezes presentationClock and resumes with the remaining time', () => {
    const h = reconstructed();
    h.advance(1200);
    h.openPause();
    expect(h.step()).toEqual({ kind: 'rewind', index: 2, status: 'held' });
    expect(h.controller.presentationClock.elapsedMs()).toBe(1200);
    h.advance(30_000);
    expect(h.step()).toEqual({ kind: 'rewind', index: 2, status: 'held' });
    expect(h.controller.presentationClock.elapsedMs()).toBe(1200);
    h.closePause();
    expect(h.step()).toEqual({ kind: 'rewind', index: 2, status: 'running' });
    h.advance(399);
    expect(h.step()?.index).toBe(2);
    h.advance(1);
    expect(h.step()).toEqual({ kind: 'rewind', index: 3, status: 'running' });
    expect(h.controller.presentationClock.elapsedMs()).toBe(1600);
    h.advance(2400);
    expect(h.step()).toEqual({ kind: 'rewind', index: 5, status: 'done' });
    expect(writesOf(h, 'rewind').map((ref) => `${ref.index}:${ref.status}`)).toEqual([
      '-1:running',
      '0:running',
      '1:running',
      '2:running',
      '2:held',
      '2:running',
      '3:running',
      '4:running',
      '5:done',
    ]);
  });

  it('pauses the live sounds at their position and resumes the same handles', () => {
    const h = reconstructed();
    h.advance(1100);
    h.openPause();
    const breathing = h.audio.handles[1];
    expect(breathing?.cue).toBe('heavyBreathing');
    expect(breathing?.state).toBe('paused');
    expect(breathing?.positionMs).toBe(100);
    h.advance(5000);
    expect(breathing?.positionMs).toBe(100);
    h.closePause();
    expect(breathing?.state).toBe('playing');
    h.advance(50);
    expect(breathing?.positionMs).toBe(150);
    expect(h.audio.calls.filter((call) => call.op === 'play')).toHaveLength(2);
  });

  it('does nothing to a finished sequence', () => {
    const h = reconstructed();
    h.advance(4000);
    const writes = h.stepWrites.length;
    h.openPause();
    h.closePause();
    expect(h.stepWrites).toHaveLength(writes);
    expect(h.step()).toEqual({ kind: 'rewind', index: 5, status: 'done' });
    expect(h.controller.presentationClock.elapsedMs()).toBe(4000);
  });

  it('holds a sequence that starts while the Pause_Menu is open', () => {
    const h = createHarness({ start: 'ACT3' });
    h.openPause();
    h.store.dispatch(confirmTestDeposit());
    expect(h.step()).toEqual({ kind: 'beat1Result', index: 0, status: 'held' });
    h.advance(5000);
    expect(h.step()?.status).toBe('held');
    h.closePause();
    h.advance(900);
    expect(h.step()).toEqual({ kind: 'beat1Result', index: 1, status: 'done' });
  });
});

describe('Run change (item 1, R17.1-R17.4)', () => {
  for (const order of ['before', 'after'] as const) {
    describe(`with the reset listener subscribed ${order} the controller`, () => {
      it('cancels a running rewind: no step, cue or timer after the Restart', () => {
        const h = reconstructed(order);
        h.advance(500);
        const oldRun = h.runId();
        h.restart();
        expect(h.runId()).toBeGreaterThan(oldRun);
        expect(h.clock.pendingCount).toBe(0);
        expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
        expect(h.controller.presentationClock.current()).toBeNull();
        expect(h.controller.presentationClock.elapsedMs()).toBe(0);
        expect(h.bundle.contract.getStep(h.runId())).toBeNull();
        const writes = h.stepWrites.length;
        const calls = h.audio.calls.length;
        const dispatched = h.dispatched.length;
        h.advance(600_000);
        expect(h.stepWrites).toHaveLength(writes);
        expect(h.audio.calls).toHaveLength(calls);
        expect(h.dispatched).toHaveLength(dispatched);
      });

      it('discards a held sequence instead of resuming it', () => {
        const h = reconstructed(order);
        h.advance(1100);
        h.openPause();
        h.store.dispatch(requestRestart());
        h.store.dispatch(confirmRestart());
        expect(h.bundle.contract.getPauseOpen()).toBe(false);
        h.closePause();
        h.openPause();
        h.closePause();
        h.advance(600_000);
        expect(h.stepWrites.every((write) => write.runId !== h.runId())).toBe(true);
        expect(h.audio.calls.filter((call) => call.op === 'resume')).toEqual([]);
        expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
        expect(h.clock.pendingCount).toBe(0);
      });

      it('stops the sounds a finished sequence left playing, each once', () => {
        const h = reconstructed(order);
        h.advance(4000);
        expect(h.step()?.status).toBe('done');
        expect(h.audio.handles.map((handle) => handle.state)).toEqual(['playing', 'playing']);
        h.restart();
        expect(h.audio.handles.map((handle) => handle.state)).toEqual(['stopped', 'stopped']);
        const stops = h.audio.calls.filter((call) => call.op === 'stop').map((call) => call.handleId);
        expect(stops).toEqual([0, 1]);
      });

      it('stops each sound of a running sequence once', () => {
        const h = reconstructed(order);
        h.advance(1100);
        h.restart();
        const stops = h.audio.calls.filter((call) => call.op === 'stop').map((call) => call.handleId);
        expect(stops).toEqual([0, 1]);
      });

      it('writes nothing to the contract in the Restart dispatch', () => {
        const h = reconstructed(order);
        h.advance(500);
        const writes = h.stepWrites.length;
        h.restart();
        expect(h.stepWrites).toHaveLength(writes);
        expect(h.pressureWrites).toEqual([]);
      });

      it('clears the in-flight lock with the Run', () => {
        const h = createHarness({ start: 'BEAT4_PRESENTED', resetListener: order });
        expect(h.controller.choiceGate.activate('ANSWER', { kind: 'click', detail: 1 }).kind).toBe('recorded');
        expect(h.controller.choiceGate.getSnapshot().inFlight).toBe(true);
        h.restart();
        expect(h.controller.choiceGate.getSnapshot().inFlight).toBe(false);
      });

    });
  }

  it('starts nothing for a Run change seen first by the contract listener', () => {
    const h = reconstructed('before');
    h.advance(200);
    h.openPause();
    h.restart();
    expect(h.clock.pendingCount).toBe(0);
    expect(h.step()).toBeNull();
  });
});

describe('the contract is written only in ACT3 (item 7)', () => {
  it('writes nothing after ACT3 -> ACT4, even for a consequence still running', () => {
    const h = createHarness({ start: 'BEAT4_PRESENTED' });
    h.store.dispatch(choose('TRANSFER'));
    expect(h.step()?.kind).toBe('consequence');
    const writes = h.stepWrites.length;
    h.store.dispatch(proceedFromConsequence());
    expect(getPhase(h.state())).toBe('ACT4');
    h.advance(60_000);
    expect(h.stepWrites).toHaveLength(writes);
    expect(h.step()).toBeNull();
  });

  it('every step and pressure write of a whole ACT3 happens in ACT3 (Beat 4 pressure on/off)', () => {
    const h = reconstructed();
    const runId = h.runId();
    h.advance(4000);
    h.store.dispatch(confirmTestDeposit());
    for (let beat = 0; beat < 3; beat += 1) {
      h.advance(10_000);
      h.store.dispatch(advanceBeat());
    }
    h.advance(10_000);
    h.controller.choiceGate.activate('ANSWER', { kind: 'key', repeat: false });
    h.advance(10_000);
    h.store.dispatch(proceedFromConsequence());
    h.advance(10_000);
    h.restart();
    h.advance(10_000);
    expect(h.stepWrites.length).toBeGreaterThan(20);
    expect(h.stepWrites.every((write) => write.phase === 'ACT3')).toBe(true);
    expect(h.pressureWrites.every((write) => write.phase === 'ACT3')).toBe(true);
    expect(h.pressureWrites.map((write) => ({ runId: write.runId, value: write.value }))).toEqual([
      { runId, value: { on: true, periodMs: 450 } },
      { runId, value: { on: false } },
    ]);
  });

  it('a Restart_Confirmation cancelled in Beat 1 changes nothing', () => {
    const h = reconstructed();
    h.advance(4000);
    h.store.dispatch(requestRestart());
    h.store.dispatch(cancelRestart());
    expect(h.step()).toEqual({ kind: 'rewind', index: 5, status: 'done' });
    expect(h.reports()).toBe(0);
  });
});

describe('handles', () => {
  it('passes the pause handle on unchanged and never calls it', () => {
    const h = createHarness({ start: 'ACT3' });
    expect(h.controller.pause).toBe(h.bundle.pause);
    expect(h.bundle.contract.getPauseOpen()).toBe(false);
  });

  it('dispose cancels every sequence and stops listening', () => {
    const h = reconstructed();
    h.advance(1100);
    h.controller.dispose();
    expect(h.clock.pendingCount).toBe(0);
    expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
    const writes = h.stepWrites.length;
    h.store.dispatch(confirmTestDeposit());
    h.advance(10_000);
    expect(h.stepWrites).toHaveLength(writes);
  });

});
