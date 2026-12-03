// Feature: rewind-and-debrief, Property 12: Stale contract values read as new-Run values
//
// For any play of ACT3 against the real Engine store and the real contract from
// `createPresentationContract()`, with Run changes at any point and the
// Interaction_Channel's reset listener subscribed before or after the
// controller (RD-M1 clauses, the `presentationStep` ones; the `pressure`
// clauses arrive with task 9.2):
//
// - every `presentationStep` value the controller writes is tagged with the Run
//   current at the write and is written only while `getPhase` is ACT3;
// - nothing is written during an Action that changes the Run or takes the Run
//   out of ACT3 (its listener round and its event delivery);
// - after each processed Action, `getStep(getRunIdentity())` returns `null`
//   unless the stored tag equals the current Run;
// - `readStep` returns `null` outside ACT3.
//
// **Validates: Requirements 2.5, 17.1**
//
// How the test works:
//
// - The oracle is the contract's own snapshot (`getSnapshot().presentationStep`
//   holds the tag and the value) and the Engine's Run_Identity, compared with
//   `getStep` and `readStep`. Expected values for the fixed scenarios are
//   literals.
// - A scenario is a start state, the order of the reset listener, and a list of
//   operations: timer advances, Reconstruct, a scripted play from the menu to
//   Reconstruct, Beat and Consequence Actions, restarts, pause, remount and
//   arbitrary Engine Actions. Every Engine Action goes through `send`, which
//   compares the Run, the Phase and the controller's step writes before and
//   after it.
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

/** Drives one scenario and collects every way it broke the clauses. */
function runScenario(start: HarnessStart, resetListener: 'before' | 'after', ops: readonly Op[]): string[] {
  const h = createHarness({ start, resetListener });
  const problems: string[] = [];
  let checkedWrites = 0;
  /** The read clauses; they hold after every processed Action and after every timer step. */
  function checkReads(where: string): void {
    const state = h.state();
    const run = getRunIdentity(state);
    const stored = h.bundle.contract.getSnapshot().presentationStep;
    const step = h.bundle.contract.getStep(run);
    if (stored.runId !== run) {
      if (step !== null) problems.push(`${where}: stored tag ${stored.runId} is not Run ${run} but getStep gave ${JSON.stringify(step)}`);
    } else if (JSON.stringify(step) !== JSON.stringify(stored.value)) {
      problems.push(`${where}: getStep ${JSON.stringify(step)} differs from the stored value ${JSON.stringify(stored.value)}`);
    }
    if (getPhase(state) !== 'ACT3' && readStep(state, h.bundle.contract) !== null) {
      problems.push(`${where}: readStep is not null in ${getPhase(state)}`);
    }
    for (const view of h.screens.views) {
      if (view.phase !== 'ACT3' && view.ref !== null) problems.push(`${where}: a screen read ${JSON.stringify(view.ref)} in ${view.phase}`);
    }
  }
  /** The write clauses for the writes made since the last call; `quiet` says none may exist. */
  function checkWrites(where: string, quiet: boolean): void {
    const fresh = h.stepWrites.slice(checkedWrites);
    checkedWrites = h.stepWrites.length;
    if (quiet && fresh.length > 0) {
      problems.push(`${where}: wrote ${JSON.stringify(fresh.map((write) => write.ref))} in a Run change or when leaving ACT3`);
    }
    for (const write of fresh) {
      if (write.phase !== 'ACT3') problems.push(`${where}: wrote in ${write.phase}`);
      if (write.runId !== getRunIdentity(h.state())) problems.push(`${where}: wrote tag ${write.runId}, current Run ${getRunIdentity(h.state())}`);
    }
  }
  const unsubscribe = h.store.subscribe(() => checkReads('in the listener round'));
  function act(where: string, run: () => void): void {
    const runBefore = getRunIdentity(h.state());
    const phaseBefore = getPhase(h.state());
    checkedWrites = h.stepWrites.length;
    run();
    const runAfter = getRunIdentity(h.state());
    const leftAct3 = phaseBefore === 'ACT3' && getPhase(h.state()) !== 'ACT3';
    checkWrites(where, runAfter !== runBefore || leftAct3);
    checkReads(where);
    if (runAfter !== runBefore && h.bundle.contract.getStep(runAfter) !== null) {
      problems.push(`${where}: the new Run ${runAfter} reads ${JSON.stringify(h.bundle.contract.getStep(runAfter))}, not null`);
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
        act(where, () => h.openPause());
        break;
      case 'closePause':
        act(where, () => h.closePause());
        break;
      case 'remount':
        act(where, () => h.remount());
        break;
    }
  });
  unsubscribe();
  h.dispose();
  return problems;
}

describe('Property 12: Stale contract values read as new-Run values', () => {
  test.prop([startArb, orderArb, fc.array(opArb, { maxLength: 40, size: 'max' })], { numRuns: 200 })(
    'step writes carry the current Run and happen only in ACT3; reads give null for a stale tag and outside ACT3',
    (start, resetListener, ops) => {
      expect(runScenario(start, resetListener, ops)).toEqual([]);
    },
    60_000,
  );

  describe.each(['before', 'after'] as const)('fixed scenarios, reset listener %s the controller', (resetListener) => {
    const writesOf = (h: Harness) => h.stepWrites.map((write) => ({ phase: write.phase, ref: write.ref }));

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
      expect(h.bundle.contract.getSnapshot().presentationStep).toEqual({ runId: h.runId(), value: null });
      expect(h.stepWrites).toHaveLength(writesBefore);
      h.advance(10_000);
      expect(h.stepWrites).toHaveLength(writesBefore);
      expect(writesOf(h).every((write) => write.phase === 'ACT3')).toBe(true);
      h.dispose();
    });

    it('leaving ACT3 for ACT4 keeps the stored value of the Run but readStep reads null', () => {
      const h = createHarness({ start: 'BEAT4_PRESENTED', resetListener });
      h.store.dispatch(choose('ANSWER'));
      h.advance(10_000);
      const runId = h.runId();
      expect(h.step()).toEqual({ kind: 'consequence', index: 1, status: 'done' });
      const writesBefore = h.stepWrites.length;

      h.store.dispatch(proceedFromConsequence());

      expect(getPhase(h.state())).toBe('ACT4');
      expect(h.runId()).toBe(runId);
      expect(h.bundle.contract.getStep(runId)).toEqual({ kind: 'consequence', index: 1, status: 'done' });
      expect(h.step()).toBeNull();
      expect(h.stepWrites).toHaveLength(writesBefore);
      h.dispose();
    });

    it('the scripted play from the menu reaches ACT3 and writes the rewind with the Run of the write', () => {
      const h = createHarness({ start: 'ACT2', resetListener });
      h.restart();
      const secondRun = h.runId();
      for (const action of PLAY_TO_RECONSTRUCT) h.store.dispatch(action);
      expect(getPhase(h.state())).toBe('ACT3');
      expect(h.runId()).toBe(secondRun);
      expect(h.stepWrites[0]).toMatchObject({ runId: secondRun, phase: 'ACT3', ref: { kind: 'rewind', index: -1, status: 'running' } });
      expect(h.step()).toEqual({ kind: 'rewind', index: 0, status: 'running' });
      h.dispose();
    });
  });
});
