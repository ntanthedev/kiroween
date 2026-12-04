// Presentation controller ACT3 `pressure` writes (task 9.1; R9.4, R2.5, R17.1;
// design "Controller" items 1, 4, 6, "Heartbeat and red border", DD-16).
// Real Engine store, real Presentation_Contract, FakeClock, FakeAudio.
import { describe, expect, it } from 'vitest';
import {
  advanceBeat,
  cancelRestart,
  choose,
  confirmRestart,
  confirmTestDeposit,
  getPhase,
  getRunIdentity,
  proceedFromConsequence,
  reportBeat4Presented,
  requestRestart,
  setLanguage,
  setReduceEffects,
  type EngineState,
} from '../engine';
import { applyAll, reachAct3, reachConsequence } from '../engine/__fixtures__/reach';
import type { PressureState } from '../interaction/presentationContract';
import { createHarness, type Harness, type HarnessOptions } from './__fixtures__/harness';

const click = { kind: 'click', detail: 1 } as const;

/** ACT3 Beat 3 through the normal play path; the next `advanceBeat()` starts Beat 4. */
const BEAT3: EngineState = applyAll(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat()]).state;

function intoBeat4(options: Omit<HarnessOptions, 'start'> = {}): Harness {
  const h = createHarness({ ...options, start: BEAT3 });
  h.store.dispatch(advanceBeat());
  return h;
}

describe('controller pressure writes in ACT3 (task 9.1, DD-16)', () => {
  it('writes nothing during rewind, Beat 1, beat1Result, Beat 2 and Beat 3, then turns on at beat4.enter', () => {
    const h = createHarness({ start: 'ACT2' });
    const runId = h.runId();
    h.reconstruct();
    h.advance(4000);
    h.store.dispatch(confirmTestDeposit());
    h.advance(10_000);
    h.store.dispatch(advanceBeat()); // Beat 2
    h.advance(10_000);
    h.store.dispatch(advanceBeat()); // Beat 3
    h.advance(10_000);

    expect(h.pressureWrites).toEqual([]);
    expect(h.bundle.contract.getPressure(runId)).toEqual({ on: false });

    // Entering Beat 4 reaches `beat4.enter` (index 0, atMs 0) immediately.
    h.store.dispatch(advanceBeat());
    expect(h.pressureWrites).toEqual([
      { runId, value: { on: true, periodMs: 450 }, phase: 'ACT3', atMs: h.clock.now() },
    ]);
    expect(h.bundle.contract.getPressure(runId)).toEqual({ on: true, periodMs: 450 });

    // Running through Beat 4 to `settled` keeps pressure on without extra writes.
    h.advance(6000);
    expect(h.pressureWrites).toHaveLength(1);
    expect(h.bundle.contract.getPressure(runId)).toEqual({ on: true, periodMs: 450 });
    h.dispose();
  });

  it.each(['TRANSFER', 'DECLINE', 'ANSWER'] as const)(
    'turns pressure off synchronously inside the %s choose dispatch, before the first Consequence render',
    (phoneAction) => {
      const h = intoBeat4();
      const runId = h.runId();
      h.advance(6000);
      expect(h.bundle.contract.getPressure(runId)).toEqual({ on: true, periodMs: 450 });

      // Observe pressure both from a store listener running inside `choose` and
      // from a screen subscriber rendering the very first Consequence frame.
      const pressureInChooseListener: PressureState[] = [];
      const unsubStore = h.store.subscribe(() => {
        pressureInChooseListener.push(h.bundle.contract.getPressure(getRunIdentity(h.state())));
      });
      const pressureAtFirstConsequenceRender: PressureState[] = [];
      const unsubView = h.bundle.contract.subscribe(() => {
        if (h.screens.view().screen?.kind === 'consequence') {
          pressureAtFirstConsequenceRender.push(h.bundle.contract.getPressure(runId));
        }
      });

      const result = h.controller.choiceGate.activate(phoneAction, click);
      unsubStore();
      unsubView();

      expect(result.kind).toBe('recorded');
      expect(pressureInChooseListener).toEqual([{ on: false }]);
      expect(pressureAtFirstConsequenceRender.length).toBeGreaterThan(0);
      expect(pressureAtFirstConsequenceRender.every((p) => !p.on)).toBe(true);
      expect(h.bundle.contract.getPressure(runId)).toEqual({ on: false });
      expect(h.pressureWrites).toEqual([
        { runId, value: { on: true, periodMs: 450 }, phase: 'ACT3', atMs: 0 },
        { runId, value: { on: false }, phase: 'ACT3', atMs: 6000 },
      ]);
      expect(h.pressureWrites.every((w) => w.phase === 'ACT3')).toBe(true);
      h.dispose();
    },
  );

  it('writes pressure on when adopting Beat 4 without a Final_Choice and plays no sound', () => {
    for (const start of ['BEAT4', 'BEAT4_PRESENTED'] as const) {
      const h = createHarness({ start });
      const runId = h.runId();
      expect(h.pressureWrites).toEqual([{ runId, value: { on: true, periodMs: 450 }, phase: 'ACT3', atMs: 0 }]);
      expect(h.bundle.contract.getPressure(runId)).toEqual({ on: true, periodMs: 450 });
      expect(h.audio.calls).toEqual([]);

      // Choosing turns adopted Beat 4 pressure off synchronously in ACT3.
      expect(h.controller.choiceGate.activate('ANSWER', click)).toEqual({ kind: 'recorded', choice: 'CHOICE_C' });
      expect(h.bundle.contract.getPressure(runId)).toEqual({ on: false });
      expect(h.pressureWrites).toEqual([
        { runId, value: { on: true, periodMs: 450 }, phase: 'ACT3', atMs: 0 },
        { runId, value: { on: false }, phase: 'ACT3', atMs: 0 },
      ]);
      h.dispose();
    }
  });

  it('writes no pressure when adopting Beat 1-3 or Consequence', () => {
    const beat1AfterConfirm = applyAll(reachAct3(), [confirmTestDeposit()]).state;
    for (const start of ['ACT3', beat1AfterConfirm, BEAT3, reachConsequence('CHOICE_B')] as const) {
      const h = createHarness({ start });
      expect(h.pressureWrites).toEqual([]);
      expect(h.bundle.contract.getPressure(h.runId())).toEqual({ on: false });
      h.dispose();
    }
  });

  it('reads off in ACT4 after proceedFromConsequence() and writes nothing in that dispatch', () => {
    const h = intoBeat4();
    const runId = h.runId();
    h.advance(6000);
    h.controller.choiceGate.activate('ANSWER', click);
    h.advance(1500);
    const writesBeforeProceed = h.pressureWrites.length;
    expect(writesBeforeProceed).toBe(2);

    h.store.dispatch(proceedFromConsequence());

    expect(getPhase(h.state())).toBe('ACT4');
    expect(h.runId()).toBe(runId);
    expect(h.bundle.contract.getPressure(runId)).toEqual({ on: false });
    expect(h.pressureWrites).toHaveLength(writesBeforeProceed);
    h.advance(60_000);
    expect(h.pressureWrites).toHaveLength(writesBeforeProceed);
    expect(h.pressureWrites.every((w) => w.phase === 'ACT3')).toBe(true);
    h.dispose();
  });

  it('never writes pressure on pauseOpen changes, Restart_Confirmation cancel, preferences or remount', () => {
    const h = intoBeat4();
    const runId = h.runId();
    expect(h.pressureWrites).toHaveLength(1);

    // Pause while Beat 4 is running.
    h.advance(2500);
    h.openPause();
    expect(h.pressureWrites).toHaveLength(1);
    expect(h.bundle.contract.getPressure(runId)).toEqual({ on: true, periodMs: 450 });
    h.store.dispatch(requestRestart());
    h.store.dispatch(cancelRestart());
    h.store.dispatch(setLanguage('EN'));
    h.store.dispatch(setReduceEffects(true));
    h.closePause();
    expect(h.pressureWrites).toHaveLength(1);
    expect(h.bundle.contract.getPressure(runId)).toEqual({ on: true, periodMs: 450 });

    // Pause after Beat 4 is done.
    h.advance(3500);
    h.openPause();
    h.remount();
    h.closePause();
    h.store.dispatch(setLanguage('VI'));
    h.store.dispatch(setReduceEffects(false));
    expect(h.pressureWrites).toHaveLength(1);
    expect(h.bundle.contract.getPressure(runId)).toEqual({ on: true, periodMs: 450 });
    h.dispose();
  });

  it('turns pressure off if choose arrives before Beat 4 settles', () => {
    const h = intoBeat4();
    const runId = h.runId();
    h.advance(2000);
    expect(h.bundle.contract.getPressure(runId)).toEqual({ on: true, periodMs: 450 });

    h.store.dispatch(reportBeat4Presented());
    h.store.dispatch(choose('DECLINE'));
    expect(h.bundle.contract.getPressure(runId)).toEqual({ on: false });
    expect(h.pressureWrites).toEqual([
      { runId, value: { on: true, periodMs: 450 }, phase: 'ACT3', atMs: 0 },
      { runId, value: { on: false }, phase: 'ACT3', atMs: 2000 },
    ]);
    h.advance(60_000);
    expect(h.pressureWrites).toHaveLength(2);
    expect(h.bundle.contract.getPressure(runId)).toEqual({ on: false });
    h.dispose();
  });

  describe.each(['before', 'after'] as const)('Restart from Beat 4 with reset listener %s controller', (resetListener) => {
    it.each([
      { label: 'running and unpaused', advanceMs: 2500, paused: false },
      { label: 'running and paused', advanceMs: 2500, paused: true },
      { label: 'done and unpaused', advanceMs: 6000, paused: false },
      { label: 'done and paused', advanceMs: 6000, paused: true },
    ])(
      'reads off right after confirmRestart() ($label) with zero pressure writes in that dispatch',
      ({ advanceMs, paused }) => {
        const h = intoBeat4({ resetListener });
        const oldRun = h.runId();
        h.advance(advanceMs);
        if (paused) h.openPause();
        expect(h.bundle.contract.getPressure(oldRun)).toEqual({ on: true, periodMs: 450 });

        const writesBefore = h.pressureWrites.length;
        expect(writesBefore).toBe(1);

        h.store.dispatch(requestRestart());
        h.store.dispatch(confirmRestart());

        const newRun = h.runId();
        expect(newRun).not.toBe(oldRun);
        expect(h.bundle.contract.getPressure(newRun)).toEqual({ on: false });
        expect(h.bundle.contract.getPressure(oldRun)).toEqual({ on: false });
        expect(h.pressureWrites).toHaveLength(writesBefore);

        h.closePause();
        h.advance(60_000);
        expect(h.pressureWrites).toHaveLength(writesBefore);
        expect(h.bundle.contract.getPressure(newRun)).toEqual({ on: false });
        expect(h.pressureWrites.every((w) => w.phase === 'ACT3')).toBe(true);
        h.dispose();
      },
    );
  });
});
