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
//   on the new Run, including a duplicate delivery of the old Run's SCARE_05
//   while the new Run is still outside ACT3).
// - `progress` plays the next step of the normal path (Reconstruct, test
//   deposit, next Beat, the Beat 4 answer, Continue), so scripts reach every
//   sequence kind through the same Actions a player sends. The start states
//   are ACT2, Beat 1, Beat 4 not yet reported and Beat 4 already reported.
// - What a step callback could do is observed through its four outputs: a
//   `step.set` write and a `pressure.set` write to the contract, an audio
//   `play` call and a dispatch of `reportBeat4Presented`. Each is counted at
//   the restart and must not grow afterwards. A timer that is still pending is
//   what lets any of them fire, so the number of pending timers must be 0 from
//   the restart on.
// - The expected values are literals (0 pending timers, every sound stopped,
//   an unchanged count). No production helper decides what the test expects.
// - The examples below restart from ACT3 while the Beat 4 sequence runs, or is
//   held, with its report still pending, and replay the new Run back into ACT3
//   through the Actions a player sends before an old SCARE_05 is delivered.
// - The `redeliver` Operation stays outside ACT3 after the restart, so the
//   phase check refuses it. The Run guard on a SCARE_05 that arrives in the new
//   Run's ACT3 is covered by the last example.
// - Non-vacuity: a separate test plays scripts from a fixed seed and counts
//   what they reached at the restart (a running sequence, a held sequence, a
//   Beat 4 sequence whose report is pending), so the counts do not vary.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case01 } from '../../cases';
import {
  DED_IDS,
  acceptCase,
  advanceBeat,
  cancelRestart,
  checkDomain,
  closeObj01Closeup,
  closeVerify,
  confirmRestart,
  confirmTestDeposit,
  examineObj03,
  getBeat,
  getConsequence,
  getFinalChoice,
  getPhase,
  getPhoneActions,
  getTestDepositResult,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  proceedFromConsequence,
  requestRestart,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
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
type Seen = {
  running: number;
  held: number;
  /** A sequence's step was `running` / `held` just before the restart. */
  stepRunning: number;
  stepHeld: number;
  /** Beat 4 had its sequence started and the Engine had no report yet. */
  awaitingReport: number;
  awaitingReportHeld: number;
  soundsLive: number;
  pending: number;
};

const newSeen = (): Seen => ({
  running: 0,
  held: 0,
  stepRunning: 0,
  stepHeld: 0,
  awaitingReport: 0,
  awaitingReportHeld: 0,
  soundsLive: 0,
  pending: 0,
});

const plays = (h: Harness): number => h.audio.calls.filter((call) => call.op === 'play').length;

function playScript(script: Script, seen: Seen): void {
  const h = createHarness({ start: script.start, resetListener: script.order });
  try {
    for (const op of script.before) run(h, op);

    // Put the Pause_Menu in the state the script asks for, then restart.
    if (script.mode === 'held') h.openPause();
    else h.closePause();
    const oldRun = h.runId();
    // The Run_Identity changes inside the restart dispatch, and the controller
    // reacts to that dispatch (a held sequence is released when the Pause_Menu
    // closes with it). Every output is therefore counted before the dispatch.
    const stepsBefore = h.stepWrites.length;
    const pressureBefore = h.pressureWrites.length;
    const callsBefore = h.audio.calls.length;
    const playsBefore = plays(h);
    const dispatchedBefore = h.dispatched.length;
    const reportsBefore = h.reports();
    const stepStatus = h.step()?.status;
    const awaitingReport =
      getBeat(h.state()) === 4 &&
      getPhoneActions(h.state())?.enabled === false &&
      h.controller.presentationClock.current()?.kind === 'beat4' &&
      stepStatus !== 'done';
    seen[script.mode] += 1;
    if (stepStatus === 'running') seen.stepRunning += 1;
    if (stepStatus === 'held') seen.stepHeld += 1;
    if (awaitingReport) seen.awaitingReport += 1;
    if (awaitingReport && stepStatus === 'held') seen.awaitingReportHeld += 1;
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
    expect(h.bundle.contract.getStep(oldRun)).toBeNull();

    // The restart dispatch itself already fired nothing for the old Run: no
    // write, no report, no `play` and no `resume`. Only `stop` calls (and the
    // restart Actions themselves) are allowed in that window.
    const stepWritesAtRestart = h.stepWrites.length;
    expect(stepWritesAtRestart).toBe(stepsBefore);
    const pressureAtRestart = h.pressureWrites.length;
    expect(pressureAtRestart).toBe(pressureBefore);
    expect(plays(h)).toBe(playsBefore);
    expect(h.audio.calls.slice(callsBefore).filter((call) => call.op !== 'stop')).toEqual([]);
    expect(h.reports()).toBe(reportsBefore);
    expect(
      h.dispatched.slice(dispatchedBefore).filter((action) => action.type === 'REPORT_BEAT4_PRESENTED'),
    ).toEqual([]);
    const callsAtRestart = h.audio.calls.length;
    const dispatchedAtRestart = h.dispatched.length;
    const reportsAtRestart = h.reports();

    for (const op of script.after) {
      run(h, op);
      expect(h.clock.pendingCount).toBe(0);
    }
    h.advance(600_000);

    expect(h.stepWrites.slice(stepWritesAtRestart)).toEqual([]);
    expect(h.pressureWrites.slice(pressureAtRestart)).toEqual([]);
    expect(h.audio.calls.slice(callsAtRestart)).toEqual([]);
    expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
    expect(h.reports()).toBe(reportsAtRestart);
    expect(h.dispatched.slice(dispatchedAtRestart).filter((action) => action.type === 'REPORT_BEAT4_PRESENTED')).toEqual(
      [],
    );
    expect(h.clock.pendingCount).toBe(0);
  } finally {
    h.dispose();
  }
}

/**
 * The Actions a player sends from the briefing of a restarted Run to ACT3
 * Beat 1: accept the case, collect the seven clues, solve the three
 * Conclusions, press Reconstruct (the same path as `reachAct3`).
 */
function replayToAct3(): readonly Action[] {
  const requiredOf = (ded: (typeof DED_IDS)[number]): readonly string[] => {
    const found = case01.deductions.find((candidate) => candidate.id === ded);
    if (found === undefined) throw new Error(`${ded} is not in Case #01`);
    return found.requiredClues;
  };
  return [
    acceptCase(),
    openObj01Closeup(),
    closeObj01Closeup(),
    pickUpLoanNote(),
    examineObj03(),
    checkDomain(),
    markTab2Anomaly('SIX_FINGER'),
    markTab2Anomaly('CERT_TEXT'),
    openPhone(),
    submitPin(case01.phonePin),
    xrayThread1(),
    openThread(2),
    closeVerify(),
    markOfficerFinding('INSIGNIA'),
    openDeductionBoard(),
    ...DED_IDS.map((ded) => submitCombination(requiredOf(ded))),
    pressReconstruct(),
  ];
}

/** From ACT3 Beat 1: confirm the test deposit and advance to Beat 4, which starts its sequence. */
function playToBeat4(h: Harness): void {
  h.store.dispatch(confirmTestDeposit());
  h.store.dispatch(advanceBeat());
  h.store.dispatch(advanceBeat());
  h.store.dispatch(advanceBeat());
}

describe('Property 3: nothing from a previous run fires', () => {
  test.prop([scriptArb], { numRuns: 300 })(
    'no step, report, contract write or sound of the old Run after a restart',
    (script) => {
      playScript(script, newSeen());
    },
    120_000,
  );

  it('the generated scripts restart in the situations the property is about', () => {
    // Non-vacuity on a fixed seed, so the counts do not depend on the run.
    const seen = newSeen();
    for (const script of fc.sample(scriptArb, { numRuns: 300, seed: 3 })) playScript(script, seen);
    expect(seen.running).toBeGreaterThan(20);
    expect(seen.held).toBeGreaterThan(20);
    expect(seen.pending).toBeGreaterThan(20);
    expect(seen.soundsLive).toBeGreaterThan(10);
    expect(seen.stepRunning).toBeGreaterThan(5);
    expect(seen.stepHeld).toBeGreaterThan(5);
    expect(seen.awaitingReport).toBeGreaterThan(5);
    expect(seen.awaitingReportHeld).toBeGreaterThan(1);
  }, 120_000);

  it('a held restart with the Beat 4 report refused and the Restart_Confirmation visible fires nothing', () => {
    // `settled` is reached while the Pause_Menu is open, so the report is
    // refused; the restart is then confirmed from the held state.
    const h = createHarness({ start: 'ACT3' });
    playToBeat4(h);
    h.advance(3000);
    h.openPause();
    h.advance(600_000);
    expect(h.reports()).toBe(0);
    expect(h.step()?.status).toBe('held');
    h.store.dispatch(requestRestart());
    const pressure = h.pressureWrites.length;
    const writes = h.stepWrites.length;
    const callsBefore = h.audio.calls.length;
    const oldRun = h.runId();

    h.store.dispatch(confirmRestart());
    expect(h.runId()).not.toBe(oldRun);
    expect(h.reports()).toBe(0);
    expect(h.pressureWrites).toHaveLength(pressure);
    expect(h.stepWrites).toHaveLength(writes);
    expect(h.audio.calls.slice(callsBefore).filter((call) => call.op !== 'stop')).toEqual([]);
    h.closePause();
    h.advance(600_000);
    expect(h.reports()).toBe(0);
    expect(h.pressureWrites).toHaveLength(pressure);
    expect(h.stepWrites).toHaveLength(writes);
    expect(h.audio.calls.slice(callsBefore).filter((call) => call.op !== 'stop')).toEqual([]);
    expect(h.clock.pendingCount).toBe(0);
    h.dispose();
  });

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

  it.each([
    { name: 'running', held: false },
    { name: 'held', held: true },
  ])('the Beat 4 sequence of the old Run, $name with its report pending, fires nothing after a restart', ({ held }) => {
    const h = createHarness({ start: 'ACT3' });
    playToBeat4(h);
    // Before `settled` (6000 ms): the sequence is live and the Engine has no report.
    h.advance(3000);
    expect(getBeat(h.state())).toBe(4);
    expect(getPhoneActions(h.state())?.enabled).toBe(false);
    expect(h.controller.presentationClock.current()?.kind).toBe('beat4');
    expect(h.reports()).toBe(0);
    if (held) h.openPause();
    expect(h.step()?.status).toBe(held ? 'held' : 'running');
    if (!held) expect(h.clock.pendingCount).toBeGreaterThan(0);
    const oldRun = h.runId();
    expect(plays(h)).toBeGreaterThan(0);

    h.restart();
    expect(h.runId()).not.toBe(oldRun);
    expect(h.clock.pendingCount).toBe(0);
    const writes = h.stepWrites.length;
    const pressure = h.pressureWrites.length;
    const calls = h.audio.calls.length;

    h.advance(600_000);
    h.openPause();
    h.closePause();
    h.advance(600_000);
    expect(h.reports()).toBe(0);
    expect(h.stepWrites).toHaveLength(writes);
    expect(h.pressureWrites).toHaveLength(pressure);
    expect(h.audio.calls).toHaveLength(calls);
    expect(h.audio.handles.every((handle) => handle.state === 'stopped')).toBe(true);
    expect(h.clock.pendingCount).toBe(0);
    h.dispose();
  });

  it('the old Beat 4 report does not add a second report to the new Run once it plays its own Beat 4', () => {
    const h = createHarness({ start: 'ACT3' });
    playToBeat4(h);
    h.advance(3000);
    expect(h.reports()).toBe(0);
    h.restart();
    h.advance(600_000);
    expect(h.reports()).toBe(0);

    for (const action of replayToAct3()) h.store.dispatch(action);
    expect(getPhase(h.state())).toBe('ACT3');
    h.advance(600_000);
    playToBeat4(h);
    h.advance(600_000);
    // The new Run reports its own Beat 4 once; nothing comes from the old Run.
    expect(h.reports()).toBe(1);
    expect(getPhoneActions(h.state())?.enabled).toBe(true);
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

  it('a SCARE_05 of the old Run plays no rewind in the new Run, even when it arrives in the new Run ACT3', () => {
    const h = createHarness({ start: 'ACT2' });
    h.reconstruct();
    h.advance(1100);
    expect(plays(h)).toBe(2);
    const event = lastRewindEvent(h);
    expect(event).toBeDefined();
    if (event === undefined) return;
    const oldRun = h.runId();
    h.restart();
    expect(h.runId()).not.toBe(oldRun);

    // A duplicate delivery outside ACT3.
    h.deliverEvent(event);
    h.advance(600_000);
    expect(plays(h)).toBe(2);

    // The new Run plays back into ACT3 and its own rewind plays once.
    for (const action of replayToAct3()) h.store.dispatch(action);
    expect(getPhase(h.state())).toBe('ACT3');
    h.advance(600_000);
    const afterOwnRewind = plays(h);
    expect(afterOwnRewind).toBe(4);
    const writes = h.stepWrites.length;

    // The old Run's event, as delivered again and with a seq the new Run has
    // not played: both must be ignored because they carry the old Run.
    h.deliverEvent(event);
    h.deliverEvent({ ...event, id: { runId: event.id.runId, seq: event.id.seq + 1000 } });
    h.advance(600_000);
    expect(plays(h)).toBe(afterOwnRewind);
    expect(h.stepWrites).toHaveLength(writes);
    expect(h.clock.pendingCount).toBe(0);
    h.dispose();
  });
});
