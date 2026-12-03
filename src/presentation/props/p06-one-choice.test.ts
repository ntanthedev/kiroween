// Feature: rewind-and-debrief, Property 6: At most one choice per run
// For any sequence of activation attempts on the three Phone_Actions (clicks
// with any `detail`, key activations with and without `repeat`), changes of the
// enabled state, pause open and close, Restart_Confirmation open and cancel,
// Language changes, remounts, clock advances and Run changes, driven against the
// real Engine store: `choiceGate.activate` dispatches `choose` only for an
// attempt at which every R10.4 precondition holds and no lock is held; it
// dispatches at most one `choose` per Run and at most one per attempt; nothing
// but an attempt dispatches `choose`; the recorded Final_Choice is the one that
// maps from the first dispatched `choose`, or none; and whenever `activate`
// returns, the lock is held exactly when a Final_Choice is recorded in the
// current Run.
//
// **Validates: Requirements 10.2, 10.3, 10.4, 10.7, 10.11, 12.2**
//
// How the test works:
//
// - Every scenario builds the presentation harness (real Engine store, real
//   Presentation_Contract, FakeClock, FakeAudio, the real controller and its
//   choice gate) over a Beat 4 start reached through the normal play path:
//   Beat 4 started by Continue (not yet presented, enabled by the clock at
//   6000 ms), Beat 4 adopted with the Engine already presented, adopted before
//   the report was recorded, and adopted behind a visible Restart_Confirmation
//   (enabled only after it is cancelled).
// - The oracle is a small model written in this file. At each attempt it reads
//   the preconditions straight from the real Engine selectors and the real
//   contract (`getPhoneActions`, `getFinalChoice`, `getRestartConfirmation`,
//   `getRunIdentity`, `getPauseOpen`), takes "key repeat", "click detail > 1" and
//   "listed" from the attempt itself, and holds its own lock record per Run. The
//   gate's own refusal order and reasons are not the oracle. The mapping
//   TRANSFER -> CHOICE_A, DECLINE -> CHOICE_B, ANSWER -> CHOICE_C is written
//   out as literals.
// - A Run change is a confirmed Restart followed by a replay of the clues, the
//   three Conclusions, the Reconstruct_Action and the four Beat steps, so the
//   new Run gets its own Beat 4 and its own single choice.
// - A non-vacuity test runs the same scenarios over a fixed seed and checks the
//   sequences reach what the property is about: accepted attempts for each
//   Phone_Action, refusals of every kind, a choice in a second Run, and
//   attempts after a choice.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case01 } from '../../cases';
import {
  acceptCase,
  advanceBeat,
  cancelRestart,
  checkDomain,
  closeObj01Closeup,
  closeVerify,
  confirmTestDeposit,
  examineObj03,
  getFinalChoice,
  getPhoneActions,
  getRestartConfirmation,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  requestRestart,
  setLanguage,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type ChoiceId,
  type EngineState,
} from '../../engine';
import { applyAll, reachAct3, reachBeat4 } from '../../engine/__fixtures__/reach';
import { createHarness, type Harness } from '../__fixtures__/harness';
import type { ActivationInput } from '../choiceGate';

/** R11.6, written as literals. */
const CHOICE_OF = { TRANSFER: 'CHOICE_A', DECLINE: 'CHOICE_B', ANSWER: 'CHOICE_C' } as const;
const LISTED = ['TRANSFER', 'DECLINE', 'ANSWER'] as const;
type Listed = (typeof LISTED)[number];
/** A Phone_Action the Selector never lists. */
const UNLISTED = 'HANG_UP';

// ---------------------------------------------------------------------------
// Start states
// ---------------------------------------------------------------------------

type StartName = 'continue' | 'presented' | 'adopted' | 'adoptedBehindConfirmation';

/** ACT3 Beat 3, reached through the normal play path; Continue starts Beat 4. */
const BEAT3: EngineState = applyAll(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat()]).state;
const BEHIND_CONFIRMATION: EngineState = applyAll(reachBeat4(false), [requestRestart()]).state;
const BEAT4_PRESENTED: EngineState = reachBeat4(true);
const BEAT4_NOT_PRESENTED: EngineState = reachBeat4(false);

function startStateOf(name: StartName): EngineState {
  switch (name) {
    case 'continue':
      return BEAT3;
    case 'presented':
      return BEAT4_PRESENTED;
    case 'adopted':
      return BEAT4_NOT_PRESENTED;
    case 'adoptedBehindConfirmation':
      return BEHIND_CONFIRMATION;
  }
}

/**
 * The Actions of one whole play to Beat 4, from CASE_BRIEFING: accept the case,
 * collect the seven clues, solve the three Conclusions, press Reconstruct, and
 * go on through Beats 1 to 4. The same path a player takes in the new Run.
 */
function replayToBeat4(): Action[] {
  const exact = (id: string): Action => {
    const ded = case01.deductions.find((entry) => entry.id === id);
    if (ded === undefined) throw new Error(`replayToBeat4: ${id} is not in Case #01`);
    return submitCombination(ded.requiredClues);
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
    exact('DED_01'),
    exact('DED_02'),
    exact('DED_03'),
    pressReconstruct(),
    confirmTestDeposit(),
    advanceBeat(),
    advanceBeat(),
    advanceBeat(),
  ];
}

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

type Op =
  | { kind: 'attempt'; phoneAction: Listed | typeof UNLISTED; input: ActivationInput }
  | { kind: 'advance'; ms: number }
  | { kind: 'openPause' }
  | { kind: 'closePause' }
  | { kind: 'requestRestart' }
  | { kind: 'cancelRestart' }
  | { kind: 'language'; language: 'VI' | 'EN' }
  | { kind: 'remount' }
  | { kind: 'restart' };

const inputArb: fc.Arbitrary<ActivationInput> = fc.oneof(
  { weight: 4, arbitrary: fc.constant<ActivationInput>({ kind: 'click', detail: 1 }) },
  { weight: 1, arbitrary: fc.integer({ min: 0, max: 4 }).map((detail): ActivationInput => ({ kind: 'click', detail })) },
  { weight: 2, arbitrary: fc.boolean().map((repeat): ActivationInput => ({ kind: 'key', repeat })) },
);

const phoneActionArb: fc.Arbitrary<Listed | typeof UNLISTED> = fc.oneof(
  { weight: 12, arbitrary: fc.constantFrom<Listed>(...LISTED) },
  { weight: 1, arbitrary: fc.constant(UNLISTED) },
);

const advanceMsArb: fc.Arbitrary<number> = fc.oneof(
  fc.integer({ min: 0, max: 7000 }),
  fc.constantFrom(0, 1, 599, 600, 5999, 6000, 60_000),
);

const opArb: fc.Arbitrary<Op> = fc.oneof(
  {
    weight: 8,
    arbitrary: fc.record({ kind: fc.constant('attempt' as const), phoneAction: phoneActionArb, input: inputArb }),
  },
  { weight: 4, arbitrary: advanceMsArb.map((ms): Op => ({ kind: 'advance', ms })) },
  { weight: 2, arbitrary: fc.constant<Op>({ kind: 'openPause' }) },
  { weight: 2, arbitrary: fc.constant<Op>({ kind: 'closePause' }) },
  { weight: 1, arbitrary: fc.constant<Op>({ kind: 'requestRestart' }) },
  { weight: 2, arbitrary: fc.constant<Op>({ kind: 'cancelRestart' }) },
  { weight: 1, arbitrary: fc.constantFrom<'VI' | 'EN'>('VI', 'EN').map((language): Op => ({ kind: 'language', language })) },
  { weight: 1, arbitrary: fc.constant<Op>({ kind: 'remount' }) },
  { weight: 1, arbitrary: fc.constant<Op>({ kind: 'restart' }) },
);

const startArb: fc.Arbitrary<StartName> = fc.constantFrom<StartName>(
  'continue',
  'presented',
  'adopted',
  'adoptedBehindConfirmation',
);
const resetListenerArb = fc.constantFrom<'before' | 'after'>('before', 'after');
const opsArb = fc.array(opArb, { minLength: 1, maxLength: 40, size: 'max' });

// ---------------------------------------------------------------------------
// The scenario runner and its oracle
// ---------------------------------------------------------------------------

type Stats = {
  attempts: number;
  accepted: number;
  acceptedBy: Record<Listed, number>;
  /** Refusals by the first reason the model finds, in the model's own order. */
  refusedBy: Record<'repeat' | 'multiClick' | 'afterChoice' | 'notEnabled' | 'paused' | 'confirmation' | 'unlisted', number>;
  restarts: number;
  /** Runs, counted by Run identity, in which a choice was recorded. */
  runsWithChoice: number;
  /** Attempts made after a choice that no key repeat or multi-click already refuses, so only the lock or the Engine's own state can refuse them. */
  chosenRunsWithLaterAttempt: number;
  remounts: number;
  languageChanges: number;
};

function emptyStats(): Stats {
  return {
    attempts: 0,
    accepted: 0,
    acceptedBy: { TRANSFER: 0, DECLINE: 0, ANSWER: 0 },
    refusedBy: { repeat: 0, multiClick: 0, afterChoice: 0, notEnabled: 0, paused: 0, confirmation: 0, unlisted: 0 },
    restarts: 0,
    runsWithChoice: 0,
    chosenRunsWithLaterAttempt: 0,
    remounts: 0,
    languageChanges: 0,
  };
}

function chooseCount(h: Harness): number {
  return h.dispatched.filter((action) => action.type === 'CHOOSE').length;
}

function runScenario(start: StartName, resetListener: 'before' | 'after', ops: readonly Op[]): Stats {
  const stats = emptyStats();
  const h = createHarness({ start: startStateOf(start), resetListener });
  try {
    if (start === 'continue') h.store.dispatch(advanceBeat());

    // The model: per Run, the lock the gate must hold, the choice that must be
    // recorded and the number of `choose` Actions that may have been sent.
    let beat4Run = h.runId();
    const lockedRuns = new Set<number>();
    const chosenInRun = new Map<number, ChoiceId>();
    const chooseInRun = new Map<number, number>();
    let totalChoose = 0;

    const checkInvariants = (where: string): void => {
      expect(chooseCount(h), `${where}: dispatched choose count`).toBe(totalChoose);
      for (const [runId, count] of chooseInRun) {
        expect(count, `${where}: choose in Run ${runId}`).toBeLessThanOrEqual(1);
      }
      const runId = h.runId();
      const recorded = getFinalChoice(h.state());
      expect(recorded, `${where}: Final_Choice of the current Run`).toBe(chosenInRun.get(runId) ?? null);
      const snapshot = h.controller.choiceGate.getSnapshot();
      expect(snapshot.runId, `${where}: snapshot Run`).toBe(runId);
      expect(snapshot.inFlight, `${where}: lock held exactly when a Final_Choice is recorded`).toBe(recorded !== null);
      expect(h.screens.view().inFlight, `${where}: what a mounted screen reads`).toBe(recorded !== null);
    };

    checkInvariants('start');

    ops.forEach((op, index) => {
      const where = `op ${index} ${JSON.stringify(op)}`;
      const before = chooseCount(h);
      switch (op.kind) {
        case 'attempt': {
          const state = h.state();
          const runId = h.runId();
          const phoneActions = getPhoneActions(state);
          const pauseOpen = h.bundle.contract.getPauseOpen();
          const confirmation = getRestartConfirmation(state);
          const repeat = op.input.kind === 'key' && op.input.repeat;
          const multiClick = op.input.kind === 'click' && op.input.detail > 1;
          const locked = lockedRuns.has(runId);
          const enabled = phoneActions?.enabled === true;
          const listed = (LISTED as readonly string[]).includes(op.phoneAction);
          const alreadyChosen = getFinalChoice(state) !== null;
          const expectAccept =
            !repeat &&
            !multiClick &&
            !locked &&
            enabled &&
            !alreadyChosen &&
            !pauseOpen &&
            !confirmation &&
            beat4Run === runId &&
            listed;

          stats.attempts += 1;
          if (locked && !repeat && !multiClick) stats.chosenRunsWithLaterAttempt += 1;
          const result = h.controller.choiceGate.activate(op.phoneAction as Listed, op.input);

          if (expectAccept) {
            const phoneAction = op.phoneAction as Listed;
            expect(result, `${where}: result`).toEqual({ kind: 'recorded', choice: CHOICE_OF[phoneAction] });
            expect(chooseCount(h), `${where}: one choose for the attempt`).toBe(before + 1);
            expect(h.dispatched[h.dispatched.length - 1], `${where}: the choose sent`).toEqual({
              type: 'CHOOSE',
              phoneAction,
            });
            totalChoose += 1;
            chooseInRun.set(runId, (chooseInRun.get(runId) ?? 0) + 1);
            lockedRuns.add(runId);
            chosenInRun.set(runId, CHOICE_OF[phoneAction]);
            stats.accepted += 1;
            stats.acceptedBy[phoneAction] += 1;
            if (chosenInRun.size > stats.runsWithChoice) stats.runsWithChoice = chosenInRun.size;
          } else {
            expect(result.kind, `${where}: result`).toBe('refused');
            expect(chooseCount(h), `${where}: no choose for a refused attempt`).toBe(before);
            if (repeat) stats.refusedBy.repeat += 1;
            else if (multiClick) stats.refusedBy.multiClick += 1;
            else if (locked || alreadyChosen) stats.refusedBy.afterChoice += 1;
            else if (!enabled) stats.refusedBy.notEnabled += 1;
            else if (pauseOpen) stats.refusedBy.paused += 1;
            else if (confirmation) stats.refusedBy.confirmation += 1;
            else if (!listed) stats.refusedBy.unlisted += 1;
          }
          break;
        }
        case 'advance':
          h.advance(op.ms);
          break;
        case 'openPause':
          h.openPause();
          break;
        case 'closePause':
          h.closePause();
          break;
        case 'requestRestart':
          h.store.dispatch(requestRestart());
          break;
        case 'cancelRestart':
          h.store.dispatch(cancelRestart());
          break;
        case 'language':
          h.store.dispatch(setLanguage(op.language));
          stats.languageChanges += 1;
          break;
        case 'remount':
          h.remount();
          stats.remounts += 1;
          break;
        case 'restart': {
          const oldRun = h.runId();
          h.restart();
          expect(h.runId(), `${where}: a confirmed Restart changes the Run`).not.toBe(oldRun);
          expect(chooseCount(h), `${where}: a Restart sends no choose`).toBe(before);
          checkInvariants(`${where} (restarted)`);
          for (const action of replayToBeat4()) h.store.dispatch(action);
          const state = h.state();
          expect(getPhoneActions(state) !== null, `${where}: the new Run is at Beat 4`).toBe(true);
          expect(getFinalChoice(state), `${where}: the new Run has no Final_Choice`).toBeNull();
          beat4Run = h.runId();
          stats.restarts += 1;
          break;
        }
      }
      if (op.kind !== 'attempt') {
        expect(chooseCount(h), `${where}: nothing but an attempt dispatches choose`).toBe(before);
      }
      checkInvariants(where);
    });
    return stats;
  } finally {
    h.dispose();
  }
}

// ---------------------------------------------------------------------------
// The property
// ---------------------------------------------------------------------------

let propertyRuns = 0;

describe('Property 6: at most one choice per run', () => {
  test.prop([startArb, resetListenerArb, opsArb], { numRuns: 150 })(
    'dispatches choose only for an attempt that meets R10.4 and holds the lock exactly while a choice is recorded',
    (start, resetListener, ops) => {
      propertyRuns += 1;
      runScenario(start, resetListener, ops);
    },
  );

  it('ran the property at least 100 times', () => {
    expect(propertyRuns).toBeGreaterThanOrEqual(100);
  });
});

// ---------------------------------------------------------------------------
// Non-vacuity
// ---------------------------------------------------------------------------

describe('Property 6 generators reach the states the property is about', () => {
  it('covers accepted attempts, every refusal, attempts after a choice, restarts and a second choice', () => {
    const samples = fc.sample(fc.tuple(startArb, resetListenerArb, opsArb), { numRuns: 300, seed: 6 });
    const total = emptyStats();
    for (const [start, resetListener, ops] of samples) {
      const stats = runScenario(start, resetListener, ops);
      total.attempts += stats.attempts;
      total.accepted += stats.accepted;
      for (const key of LISTED) total.acceptedBy[key] += stats.acceptedBy[key];
      for (const key of Object.keys(total.refusedBy) as (keyof Stats['refusedBy'])[]) {
        total.refusedBy[key] += stats.refusedBy[key];
      }
      total.restarts += stats.restarts;
      total.chosenRunsWithLaterAttempt += stats.chosenRunsWithLaterAttempt;
      total.remounts += stats.remounts;
      total.languageChanges += stats.languageChanges;
      if (stats.runsWithChoice >= 2) total.runsWithChoice += 1;
    }
    expect(total.accepted).toBeGreaterThan(20);
    for (const key of LISTED) expect(total.acceptedBy[key], `accepted ${key}`).toBeGreaterThan(0);
    for (const key of Object.keys(total.refusedBy) as (keyof Stats['refusedBy'])[]) {
      expect(total.refusedBy[key], `refused ${key}`).toBeGreaterThan(0);
    }
    expect(total.chosenRunsWithLaterAttempt).toBeGreaterThan(20);
    expect(total.restarts).toBeGreaterThan(20);
    expect(total.runsWithChoice, 'scenarios with a choice in two Runs').toBeGreaterThan(0);
    expect(total.remounts).toBeGreaterThan(20);
    expect(total.languageChanges).toBeGreaterThan(20);
  });
});
