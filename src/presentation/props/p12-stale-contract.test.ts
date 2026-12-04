// Feature: rewind-and-debrief, Property 12: Stale contract values read as new-Run values
//
// For any play of ACT3 against the real Engine store and the real contract from
// `createPresentationContract()`, with Run changes at any point and the
// Interaction_Channel's reset listener subscribed either before or after the
// controller:
//
// - every `pressure` and `presentationStep` value the controller writes is
//   tagged with the Run current at the write and is written only while
//   `getPhase` is ACT3, with no exception;
// - neither is written during the listener round of a Run change or of the
//   Action that takes the Run out of ACT3;
// - after each processed Action, `getPressure(getRunIdentity())` and
//   `getStep(getRunIdentity())` return `off` and `null` unless the stored tag
//   equals the current Run, whichever listener ran first;
// - `getPressure(getRunIdentity())` is off whenever `getPhase` is ACT4;
// - `readStep` returns `null` outside ACT3.
//
// **Validates: Requirements 2.5, 9.4, 17.1**
//
// How the test works:
//
// - The oracle is the contract's own snapshot (`getSnapshot().presentationStep`
//   and `getSnapshot().pressure` hold the tag and the value) and the Engine's
//   Run_Identity, compared with `getStep`, `getPressure` and `readStep`.
//   Expected values for the fixed scenarios are literals.
// - A scenario is a start state, the order of the reset listener, and a list of
//   operations: timer advances, Reconstruct, a scripted play from the menu to
//   Reconstruct, Beat and Consequence Actions, restarts, pause, remount and
//   arbitrary Engine Actions. Every Engine Action goes through `act`, which
//   compares the Run, the Phase and both `step` and `pressure` writes before
//   and after it.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case01 } from '../../cases';
import {
  DED_IDS,
  acceptCase,
  advanceBeat,
  cancelRestart,
  checkDomain,
  choose,
  closeObj01Closeup,
  closeVerify,
  confirmRestart,
  confirmTestDeposit,
  examineObj03,
  getPhase,
  getRunIdentity,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  proceedFromConsequence,
  reportBeat4Presented,
  requestRestart,
  restartPlayAgain,
  selectCase,
  startGame,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
} from '../../engine';
import { actionArb } from '../../engine/__fixtures__/arbitraries';
import { createHarness, type Harness, type HarnessStart } from '../__fixtures__/harness';
import { readStep } from '../router';

/** Case #01 from the menu to the Reconstruct_Action, as a player plays it. */
function requiredCluesOf(ded: string): string[] {
  const found = case01.deductions.find((candidate) => candidate.id === ded);
  if (found === undefined) throw new Error(`${ded} is not in Case #01`);
  return [...found.requiredClues];
}
const PLAY_TO_RECONSTRUCT: readonly Action[] = [
  startGame(),
  selectCase('case_01_dem_xe_so'),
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
  ...DED_IDS.map((ded) => submitCombination(requiredCluesOf(ded))),
  pressReconstruct(),
];

type Op =
  | { readonly kind: 'advance'; readonly ms: number }
  | { readonly kind: 'send'; readonly action: Action }
  | { readonly kind: 'playToReconstruct' }
  | { readonly kind: 'restart' }
  | { readonly kind: 'openPause' }
  | { readonly kind: 'closePause' }
  | { readonly kind: 'remount' };

const send = (action: Action): fc.Arbitrary<Op> => fc.constant({ kind: 'send', action });

const opArb: fc.Arbitrary<Op> = fc.oneof(
  { weight: 8, arbitrary: fc.constantFrom(0, 1, 299, 300, 700, 900, 1400, 2200, 4000, 6000).map((ms): Op => ({ kind: 'advance', ms })) },
  { weight: 2, arbitrary: fc.integer({ min: 0, max: 7000 }).map((ms): Op => ({ kind: 'advance', ms })) },
  { weight: 3, arbitrary: send(pressReconstruct()) },
  { weight: 3, arbitrary: fc.constant<Op>({ kind: 'playToReconstruct' }) },
  { weight: 4, arbitrary: send(confirmTestDeposit()) },
  { weight: 6, arbitrary: send(advanceBeat()) },
  { weight: 2, arbitrary: send(reportBeat4Presented()) },
  {
    weight: 3,
    arbitrary: fc.constantFrom('TRANSFER', 'DECLINE', 'ANSWER').map((phoneAction): Op => ({ kind: 'send', action: choose(phoneAction) })),
  },
  { weight: 3, arbitrary: send(proceedFromConsequence()) },
  { weight: 2, arbitrary: send(requestRestart()) },
  { weight: 1, arbitrary: send(cancelRestart()) },
  { weight: 1, arbitrary: send(confirmRestart()) },
  { weight: 2, arbitrary: send(restartPlayAgain()) },
  { weight: 3, arbitrary: fc.constant<Op>({ kind: 'restart' }) },
  { weight: 2, arbitrary: fc.constant<Op>({ kind: 'openPause' }) },
  { weight: 2, arbitrary: fc.constant<Op>({ kind: 'closePause' }) },
  { weight: 1, arbitrary: fc.constant<Op>({ kind: 'remount' }) },
  { weight: 2, arbitrary: actionArb.map((action): Op => ({ kind: 'send', action })) },
);

const startArb: fc.Arbitrary<HarnessStart> = fc.constantFrom<HarnessStart>('ACT2', 'ACT3', 'BEAT4', 'BEAT4_PRESENTED');
const orderArb = fc.constantFrom<'before' | 'after'>('before', 'after');

type Stats = {
  pressureOnWrites: number;
  pressureOffWrites: number;
  restartsWithPressureOn: number;
  act4Checks: number;
};

function emptyStats(): Stats {
  return { pressureOnWrites: 0, pressureOffWrites: 0, restartsWithPressureOn: 0, act4Checks: 0 };
}

/** Drives one scenario and collects every way it broke the clauses. */
function runScenario(
  start: HarnessStart,
  resetListener: 'before' | 'after',
  ops: readonly Op[],
  stats: Stats = emptyStats(),
): string[] {
  const h = createHarness({ start, resetListener });
  const problems: string[] = [];
  let checkedStepWrites = 0;
  let checkedPressureWrites = 0;

  /** The read clauses; they hold after every processed Action and after every timer step. */
  function checkReads(where: string): void {
    const state = h.state();
    const run = getRunIdentity(state);
    const phase = getPhase(state);

    const storedStep = h.bundle.contract.getSnapshot().presentationStep;
    const step = h.bundle.contract.getStep(run);
    if (storedStep.runId !== run) {
      if (step !== null) {
        problems.push(`${where}: stored step tag ${storedStep.runId} is not Run ${run} but getStep gave ${JSON.stringify(step)}`);
      }
    } else if (JSON.stringify(step) !== JSON.stringify(storedStep.value)) {
      problems.push(`${where}: getStep ${JSON.stringify(step)} differs from the stored value ${JSON.stringify(storedStep.value)}`);
    }

    const storedPressure = h.bundle.contract.getSnapshot().pressure;
    const pressure = h.bundle.contract.getPressure(run);
    if (storedPressure.runId !== run) {
      if (pressure.on) {
        problems.push(`${where}: stored pressure tag ${storedPressure.runId} is not Run ${run} but getPressure gave ${JSON.stringify(pressure)}`);
      }
    } else if (JSON.stringify(pressure) !== JSON.stringify(storedPressure.value)) {
      problems.push(`${where}: getPressure ${JSON.stringify(pressure)} differs from the stored value ${JSON.stringify(storedPressure.value)}`);
    }

    if (phase === 'ACT4') {
      stats.act4Checks += 1;
      if (pressure.on) {
        problems.push(`${where}: getPressure is on in ACT4: ${JSON.stringify(pressure)}`);
      }
    }
    if (phase !== 'ACT3' && readStep(state, h.bundle.contract) !== null) {
      problems.push(`${where}: readStep is not null in ${phase}`);
    }
    for (const view of h.screens.views) {
      if (view.phase !== 'ACT3' && view.ref !== null) {
        problems.push(`${where}: a screen read ${JSON.stringify(view.ref)} in ${view.phase}`);
      }
    }
  }

  /** The write clauses for writes made since the last call; `quiet` says neither field may be written. */
  function checkWrites(where: string, quiet: boolean, forbidPressureWrite = false): void {
    const freshSteps = h.stepWrites.slice(checkedStepWrites);
    checkedStepWrites = h.stepWrites.length;
    if (quiet && freshSteps.length > 0) {
      problems.push(`${where}: wrote step ${JSON.stringify(freshSteps.map((write) => write.ref))} in a Run change or when leaving ACT3`);
    }
    for (const write of freshSteps) {
      if (write.phase !== 'ACT3') problems.push(`${where}: wrote step in ${write.phase}`);
      if (write.runId !== getRunIdentity(h.state())) {
        problems.push(`${where}: wrote step tag ${write.runId}, current Run ${getRunIdentity(h.state())}`);
      }
    }

    const freshPressure = h.pressureWrites.slice(checkedPressureWrites);
    checkedPressureWrites = h.pressureWrites.length;
    if ((quiet || forbidPressureWrite) && freshPressure.length > 0) {
      problems.push(
        `${where}: wrote pressure ${JSON.stringify(freshPressure.map((write) => write.value))} when pressure writes are forbidden`,
      );
    }
    for (const write of freshPressure) {
      if (write.value.on) stats.pressureOnWrites += 1;
      else stats.pressureOffWrites += 1;
      if (write.phase !== 'ACT3') problems.push(`${where}: wrote pressure in ${write.phase}`);
      if (write.runId !== getRunIdentity(h.state())) {
        problems.push(`${where}: wrote pressure tag ${write.runId}, current Run ${getRunIdentity(h.state())}`);
      }
    }
  }

  // Verify any creation-time adoption writes before driving ops.
  checkWrites('at creation', false);
  checkReads('at creation');

  const unsubscribe = h.store.subscribe(() => checkReads('in the listener round'));
  function act(where: string, run: () => void, forbidPressureWrite = false): void {
    const runBefore = getRunIdentity(h.state());
    const phaseBefore = getPhase(h.state());
    const pressureWasOn = h.bundle.contract.getPressure(runBefore).on;
    checkedStepWrites = h.stepWrites.length;
    checkedPressureWrites = h.pressureWrites.length;
    run();
    const runAfter = getRunIdentity(h.state());
    const leftAct3 = phaseBefore === 'ACT3' && getPhase(h.state()) !== 'ACT3';
    if (runAfter !== runBefore && pressureWasOn) stats.restartsWithPressureOn += 1;
    checkWrites(where, runAfter !== runBefore || leftAct3, forbidPressureWrite);
    checkReads(where);
    if (runAfter !== runBefore) {
      if (h.bundle.contract.getStep(runAfter) !== null) {
        problems.push(`${where}: the new Run ${runAfter} reads step ${JSON.stringify(h.bundle.contract.getStep(runAfter))}, not null`);
      }
      if (h.bundle.contract.getPressure(runAfter).on) {
        problems.push(`${where}: the new Run ${runAfter} reads pressure ${JSON.stringify(h.bundle.contract.getPressure(runAfter))}, not off`);
      }
    }
  }

  ops.forEach((op, index) => {
    const where = `op ${index} ${op.kind}`;
    switch (op.kind) {
      case 'advance':
        act(where, () => h.advance(op.ms));
        break;
      case 'send':
        act(`${where} ${op.action.type}`, () => h.store.dispatch(op.action));
        break;
      case 'playToReconstruct':
        PLAY_TO_RECONSTRUCT.forEach((action, step) => act(`${where} #${step} ${action.type}`, () => h.store.dispatch(action)));
        break;
      case 'restart':
        if (getPhase(h.state()) === 'ACT4') {
          act(where, () => h.store.dispatch(restartPlayAgain()));
        } else {
          act(`${where} request`, () => h.store.dispatch(requestRestart()));
          act(`${where} confirm`, () => h.store.dispatch(confirmRestart()));
        }
        break;
      case 'openPause':
        act(where, () => h.openPause(), true);
        break;
      case 'closePause':
        act(where, () => h.closePause(), true);
        break;
      case 'remount':
        act(where, () => h.remount(), true);
        break;
    }
  });

  unsubscribe();
  h.dispose();
  return problems;
}

describe('Property 12: Stale contract values read as new-Run values', () => {
  test.prop([startArb, orderArb, fc.array(opArb, { maxLength: 40, size: 'max' })], { numRuns: 200 })(
    'step and pressure writes carry the current Run and happen only in ACT3; reads give null/off for a stale tag and outside ACT3',
    (start, resetListener, ops) => {
      expect(runScenario(start, resetListener, ops)).toEqual([]);
    },
    60_000,
  );

  it('the generated scenarios cover Beat 4 pressure on/off writes, restarts with pressure on and ACT4 checks', () => {
    const stats = emptyStats();
    for (const [start, resetListener, ops] of fc.sample(
      fc.tuple(startArb, orderArb, fc.array(opArb, { maxLength: 40, size: 'max' })),
      { numRuns: 200, seed: 12 },
    )) {
      expect(runScenario(start, resetListener, ops, stats)).toEqual([]);
    }
    expect(stats.pressureOnWrites).toBeGreaterThan(50);
    expect(stats.pressureOffWrites).toBeGreaterThan(20);
    expect(stats.restartsWithPressureOn).toBeGreaterThan(20);
    expect(stats.act4Checks).toBeGreaterThan(20);
  }, 60_000);

  describe.each(['before', 'after'] as const)('fixed scenarios, reset listener %s the controller', (resetListener) => {
    const stepWritesOf = (h: Harness) => h.stepWrites.map((write) => ({ phase: write.phase, ref: write.ref }));

    it('a restart in the middle of the rewind leaves nothing readable from the old Run and writes nothing', () => {
      const h = createHarness({ start: 'ACT2', resetListener });
      const oldRun = h.runId();
      h.reconstruct();
      h.advance(1000);
      expect(h.step()).toEqual({ kind: 'rewind', index: 2, status: 'running' });
      expect(h.bundle.contract.getSnapshot().presentationStep.runId).toBe(oldRun);
      const writesBefore = h.stepWrites.length;
      expect(writesBefore).toBe(4);

      h.restart();

      expect(getPhase(h.state())).toBe('CASE_BRIEFING');
      expect(h.runId()).not.toBe(oldRun);
      expect(h.step()).toBeNull();
      expect(h.bundle.contract.getStep(h.runId())).toBeNull();
      expect(h.bundle.contract.getPressure(h.runId())).toEqual({ on: false });
      expect(h.bundle.contract.getSnapshot().presentationStep).toEqual({ runId: h.runId(), value: null });
      expect(h.bundle.contract.getSnapshot().pressure).toEqual({ runId: h.runId(), value: { on: false } });
      expect(h.stepWrites).toHaveLength(writesBefore);
      expect(h.pressureWrites).toEqual([]);
      h.advance(10_000);
      expect(h.stepWrites).toHaveLength(writesBefore);
      expect(h.pressureWrites).toEqual([]);
      expect(stepWritesOf(h).every((write) => write.phase === 'ACT3')).toBe(true);
      h.dispose();
    });

    it('a restart during Beat 4 with pressure on leaves pressure off and writes nothing in the restart dispatch', () => {
      const h = createHarness({ start: 'BEAT4', resetListener });
      const oldRun = h.runId();
      expect(h.bundle.contract.getPressure(oldRun)).toEqual({ on: true, periodMs: 450 });
      expect(h.bundle.contract.getSnapshot().pressure).toEqual({ runId: oldRun, value: { on: true, periodMs: 450 } });
      const stepWritesBefore = h.stepWrites.length;
      const pressureWritesBefore = h.pressureWrites.length;
      expect(pressureWritesBefore).toBe(1);

      h.openPause();
      h.restart();

      expect(getPhase(h.state())).toBe('CASE_BRIEFING');
      expect(h.runId()).not.toBe(oldRun);
      expect(h.bundle.contract.getPressure(h.runId())).toEqual({ on: false });
      expect(h.bundle.contract.getPressure(oldRun)).toEqual({ on: false });
      expect(h.bundle.contract.getSnapshot().pressure).toEqual({ runId: h.runId(), value: { on: false } });
      expect(h.stepWrites).toHaveLength(stepWritesBefore);
      expect(h.pressureWrites).toHaveLength(pressureWritesBefore);

      h.closePause();
      h.advance(10_000);
      expect(h.stepWrites).toHaveLength(stepWritesBefore);
      expect(h.pressureWrites).toHaveLength(pressureWritesBefore);
      h.dispose();
    });

    it('leaving ACT3 for ACT4 keeps the stored step value of the Run, reads null/off, and writes neither field', () => {
      const h = createHarness({ start: 'BEAT4_PRESENTED', resetListener });
      const runId = h.runId();
      expect(h.bundle.contract.getPressure(runId)).toEqual({ on: true, periodMs: 450 });
      h.store.dispatch(choose('ANSWER'));
      expect(h.bundle.contract.getPressure(runId)).toEqual({ on: false });
      h.advance(10_000);
      expect(h.step()).toEqual({ kind: 'consequence', index: 1, status: 'done' });
      const stepWritesBefore = h.stepWrites.length;
      const pressureWritesBefore = h.pressureWrites.length;
      expect(pressureWritesBefore).toBe(2);

      h.store.dispatch(proceedFromConsequence());

      expect(getPhase(h.state())).toBe('ACT4');
      expect(h.runId()).toBe(runId);
      expect(h.bundle.contract.getStep(runId)).toEqual({ kind: 'consequence', index: 1, status: 'done' });
      expect(h.bundle.contract.getPressure(runId)).toEqual({ on: false });
      expect(h.step()).toBeNull();
      expect(h.stepWrites).toHaveLength(stepWritesBefore);
      expect(h.pressureWrites).toHaveLength(pressureWritesBefore);
      expect(h.pressureWrites.every((write) => write.phase === 'ACT3' && write.runId === runId)).toBe(true);
      h.dispose();
    });

    it('the scripted play from the menu reaches ACT3 and tags step and Beat 4 pressure writes with the second Run', () => {
      const h = createHarness({ start: 'ACT2', resetListener });
      h.restart();
      const secondRun = h.runId();
      for (const action of PLAY_TO_RECONSTRUCT) h.store.dispatch(action);
      expect(getPhase(h.state())).toBe('ACT3');
      expect(h.runId()).toBe(secondRun);
      expect(h.stepWrites[0]).toMatchObject({ runId: secondRun, phase: 'ACT3', ref: { kind: 'rewind', index: -1, status: 'running' } });
      expect(h.step()).toEqual({ kind: 'rewind', index: 0, status: 'running' });
      expect(h.pressureWrites).toEqual([]);

      h.advance(4000);
      h.store.dispatch(confirmTestDeposit());
      h.advance(1000);
      h.store.dispatch(advanceBeat());
      h.advance(5000);
      h.store.dispatch(advanceBeat());
      h.advance(6000);
      h.store.dispatch(advanceBeat());
      expect(h.pressureWrites).toEqual([
        { runId: secondRun, value: { on: true, periodMs: 450 }, phase: 'ACT3', atMs: h.clock.now() },
      ]);
      expect(h.bundle.contract.getPressure(secondRun)).toEqual({ on: true, periodMs: 450 });
      h.dispose();
    });
  });
});
