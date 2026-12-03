// Feature: rewind-and-debrief, Property 3: Nothing from a previous run fires
// For any interleaving of clock advances, pauses, resumes and a restart that
// changes the Run_Identity, once the run has changed no step callback,
// `reportBeat4Presented` dispatch, contract write tagged with the old run or
// audio `play` call from a sequence of the old run occurs, however far the
// clock advances. This holds whether the restart arrives while running or
// while held.
//
// **Validates: Requirements 9.15, 17.1, 17.2, 17.3, 17.4**
//
// How the test works:
//
// - A script has three parts: `before` (Operations on a Run that is being
//   played), one restart that is confirmed either while the Pause_Menu is
//   closed (`running`) or while it is open (`held`), and `after` (Operations
//   on the new Run, including a duplicate delivery of the old Run's SCARE_05).
// - `progress` plays the next step of the normal path (Reconstruct, test
//   deposit, next Beat, the Beat 4 answer, Continue), so scripts reach every
//   sequence kind through the same Actions a player sends. The start states
//   are ACT2, Beat 1, Beat 4 not yet reported and Beat 4 already reported.
// - What a step callback could do is observed through its three outputs: a
//   `step.set` write to the contract, an audio `play` call and a dispatch of
//   `reportBeat4Presented`. Each is counted at the restart and must not grow
//   afterwards. A timer that is still pending is what lets any of them fire,
//   so the number of pending timers must be 0 from the restart on.
// - The expected values are literals (0 pending timers, no stop-less sound,
//   an unchanged count). No production helper decides what the test expects.
// - Non-vacuity: the example tests below reach a restart with a running and a
//   held sequence and with Beat 4 awaiting its report; a final test checks
//   that the generated scripts also did.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  advanceBeat,
  cancelRestart,
  confirmTestDeposit,
  getBeat,
  getConsequence,
  getFinalChoice,
  getPhase,
  getTestDepositResult,
  proceedFromConsequence,
  requestRestart,
  type EngineEvent,
} from '../../engine';
import { createHarness, type Harness, type HarnessStart } from '../__fixtures__/harness';

type Op =
  | { readonly t: 'advance'; readonly ms: number }
  | { readonly t: 'open' }
  | { readonly t: 'close' }
  | { readonly t: 'progress' }
  | { readonly t: 'remount' }
  | { readonly t: 'cancelRestart' }
  | { readonly t: 'redeliver' };

type Script = {
  readonly start: HarnessStart;
  readonly order: 'before' | 'after';
  readonly before: readonly Op[];
  readonly mode: 'running' | 'held';
  readonly after: readonly Op[];
};

const advanceArb: fc.Arbitrary<Op> = fc.oneof(
  { weight: 5, arbitrary: fc.integer({ min: 0, max: 2500 }).map((ms): Op => ({ t: 'advance', ms })) },
  { weight: 1, arbitrary: fc.integer({ min: 0, max: 600_000 }).map((ms): Op => ({ t: 'advance', ms })) },
);

const opArb: fc.Arbitrary<Op> = fc.oneof(
  { weight: 4, arbitrary: advanceArb },
  { weight: 2, arbitrary: fc.constant<Op>({ t: 'open' }) },
  { weight: 2, arbitrary: fc.constant<Op>({ t: 'close' }) },
  { weight: 4, arbitrary: fc.constant<Op>({ t: 'progress' }) },
  { weight: 1, arbitrary: fc.constant<Op>({ t: 'remount' }) },
  { weight: 1, arbitrary: fc.constant<Op>({ t: 'cancelRestart' }) },
  { weight: 1, arbitrary: fc.constant<Op>({ t: 'redeliver' }) },
);

const scriptArb: fc.Arbitrary<Script> = fc.record({
  start: fc.constantFrom<HarnessStart>('ACT2', 'ACT3', 'BEAT4', 'BEAT4_PRESENTED'),
  order: fc.constantFrom<'before' | 'after'>('before', 'after'),
  before: fc.array(opArb, { maxLength: 14, size: 'max' }),
  mode: fc.constantFrom<'running' | 'held'>('running', 'held'),
  after: fc.array(opArb, { maxLength: 10, size: 'max' }),
});

/** The next step of the normal play path from the Harness's current state. */
function progress(h: Harness): void {
  const state = h.state();
  const phase = getPhase(state);
  if (phase === 'ACT2') {
    h.reconstruct();
    return;
  }
  if (phase !== 'ACT3') return;
  if (getConsequence(state) !== null) {
    h.store.dispatch(proceedFromConsequence());
    return;
  }
  const beat = getBeat(state);
  if (beat === 1 && getTestDepositResult(state) === null) {
    h.store.dispatch(confirmTestDeposit());
  } else if (beat === 1 || beat === 2 || beat === 3) {
    h.store.dispatch(advanceBeat());
  } else if (beat === 4 && getFinalChoice(state) === null) {
    h.controller.choiceGate.activate('ANSWER', { kind: 'key', repeat: false });
  }
}

function lastRewindEvent(h: Harness): EngineEvent | undefined {
  return [...h.events].reverse().find((event) => event.kind === 'SCARE' && event.scare === 'SCARE_05');
}

function run(h: Harness, op: Op): void {
  switch (op.t) {
    case 'advance':
      h.advance(op.ms);
      return;
    case 'open':
      h.openPause();
      return;
    case 'close':
      h.closePause();
      return;
    case 'progress':
      progress(h);
      return;
    case 'remount':
      h.remount();
      return;
    case 'cancelRestart':
      // A Restart_Confirmation that is opened and cancelled changes no Run.
      h.store.dispatch(requestRestart());
      h.store.dispatch(cancelRestart());
      return;
    case 'redeliver': {
      const event = lastRewindEvent(h);
      if (event !== undefined) h.deliverEvent(event);
      return;
    }
  }
}

/** How many scripts reached each situation at the restart. */
const seen = { running: 0, held: 0, awaitingReport: 0, soundsLive: 0, pending: 0 };

function playScript(script: Script): void {
  const h = createHarness({ start: script.start, resetListener: script.order });
  try {
    for (const op of script.before) run(h, op);

    // Put the Pause_Menu in the state the script asks for, then restart.
    if (script.mode === 'held') h.openPause();
    else h.closePause();
    const oldRun = h.runId();
    const stepsBefore = h.stepWrites.length;
    const awaitingReport = getBeat(h.state()) === 4 && h.reports() === 0;
    seen[script.mode] += 1;
    if (awaitingReport) seen.awaitingReport += 1;
    if (h.audio.handles.some((handle) => handle.state !== 'stopped')) seen.soundsLive += 1;
    if (h.clock.pendingCount > 0) seen.pending += 1;

    h.restart();
    expect(h.runId()).not.toBe(oldRun);

    // Immediately after the restart nothing of the old Run is left to fire.
    expect(h.clock.pendingCount).toBe(0);
    expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
    expect(h.controller.presentationClock.current()).toBeNull();
    expect(h.controller.presentationClock.elapsedMs()).toBe(0);
    expect(h.bundle.contract.getStep(h.runId())).toBeNull();
    expect(h.step()).toBeNull();

    // The restart dispatch itself already wrote nothing for the old Run.
    const stepWritesAtRestart = h.stepWrites.length;
    expect(stepWritesAtRestart).toBe(stepsBefore);
    const callsAtRestart = h.audio.calls.length;
    const dispatchedAtRestart = h.dispatched.length;
    const reportsAtRestart = h.reports();

    for (const op of script.after) {
      run(h, op);
      expect(h.clock.pendingCount).toBe(0);
    }
    h.advance(600_000);

    expect(h.stepWrites.slice(stepWritesAtRestart)).toEqual([]);
    expect(h.audio.calls.slice(callsAtRestart)).toEqual([]);
    expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
    expect(h.reports()).toBe(reportsAtRestart);
    expect(h.dispatched.slice(dispatchedAtRestart).filter((action) => action.type === 'REPORT_BEAT4_PRESENTED')).toEqual(
      [],
    );
    expect(h.step()).toBeNull();
    expect(h.clock.pendingCount).toBe(0);
  } finally {
    h.dispose();
  }
}

describe('Property 3: nothing from a previous run fires', () => {
  test.prop([scriptArb], { numRuns: 300 })(
    'no step, report, contract write or sound of the old Run after a restart',
    (script) => {
      playScript(script);
    },
    60_000,
  );

  it('a running rewind of the old Run fires nothing after a restart', () => {
    const h = createHarness({ start: 'ACT2' });
    h.reconstruct();
    h.advance(1100);
    expect(h.clock.pendingCount).toBe(1);
    expect(h.audio.handles).toHaveLength(2);
    const oldRun = h.runId();
    const writes = h.stepWrites.length;
    h.restart();
    h.advance(600_000);
    expect(h.runId()).not.toBe(oldRun);
    expect(h.stepWrites).toHaveLength(writes);
    expect(h.audio.calls.filter((call) => call.op === 'play')).toHaveLength(2);
    expect(h.clock.pendingCount).toBe(0);
    h.dispose();
  });

  it('a held sequence of the old Run is discarded, not resumed, by a restart', () => {
    const h = createHarness({ start: 'ACT2' });
    h.reconstruct();
    h.advance(1100);
    h.openPause();
    expect(h.step()?.status).toBe('held');
    const writes = h.stepWrites.length;
    h.restart();
    h.closePause();
    h.advance(600_000);
    expect(h.stepWrites).toHaveLength(writes);
    expect(h.audio.calls.filter((call) => call.op === 'resume')).toEqual([]);
    expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
    h.dispose();
  });

  it('the Beat 4 report of the old Run is never sent after a restart', () => {
    // Adoption at creation sends the one report of the old Run.
    const h = createHarness({ start: 'BEAT4' });
    expect(h.reports()).toBe(1);
    h.restart();
    h.openPause();
    h.closePause();
    h.advance(600_000);
    expect(h.reports()).toBe(1);
    h.dispose();
  });

  it('a duplicate SCARE_05 of the old Run plays no rewind after a restart', () => {
    const h = createHarness({ start: 'ACT2' });
    h.reconstruct();
    const event = lastRewindEvent(h);
    expect(event).toBeDefined();
    h.restart();
    const plays = h.audio.calls.filter((call) => call.op === 'play').length;
    if (event !== undefined) h.deliverEvent(event);
    h.advance(600_000);
    expect(h.audio.calls.filter((call) => call.op === 'play')).toHaveLength(plays);
    expect(h.clock.pendingCount).toBe(0);
    h.dispose();
  });

  it('non-vacuity: the generated scripts restarted with live timers, live sounds and an unreported Beat 4', () => {
    expect(seen.running).toBeGreaterThan(20);
    expect(seen.held).toBeGreaterThan(20);
    expect(seen.pending).toBeGreaterThan(20);
    expect(seen.soundsLive).toBeGreaterThan(10);
    expect(seen.awaitingReport).toBeGreaterThan(5);
  });
});
