// Feature: case-engine, Property 4: Final_Choice is the first valid choice and never changes
// For any sequence containing choice Actions (repeated, duplicated or differing,
// before and after Beat4_Presented), the recorded Final_Choice is the choice
// mapped from the first choice Action received in Beat 4 after Beat4_Presented,
// and changes no further.
//
// **Validates: Requirements 11.1, 11.2, 11.3, 11.6, 11.8**
//
// How the test works:
//
// - Start states are ACT3 states built by the reach helpers: Beat 1 (before and
//   after Confirm), Beat 2, Beat 3, Beat 4 before the presentation is reported
//   and Beat 4 after it. Each start is asserted (Phase, exposed Beat, flags, no
//   Final_Choice, no Restart_Confirmation) before a sequence is appended.
// - The appended sequence is a flashback-weighted mix (choices, the Beat 4
//   report, advance, Confirm, proceed, a few Restart Actions and some of the
//   whole `actionArb` alphabet) followed by a `sequenceArb` tail.
// - The oracle is a small model of the Beat rules written in this file (R10.2,
//   R10.3, R11.1, R11.5-R11.8, R15.6-R15.8), fed the same Actions. After every
//   Action the Engine must agree with it on the Phase, the exposed Beat and the
//   Final_Choice. A choice Action that the model rejects must leave the state
//   unchanged and emit no event; one it accepts must record the mapped choice.
//   The mapping TRANSFER -> CHOICE_A, DECLINE -> CHOICE_B, ANSWER -> CHOICE_C is
//   written out as literals.
// - A Run ends with a Restart: once the Run_Identity changes, the new Run must
//   hold no Final_Choice and the check for the old Run stops. A confirmed
//   Restart must change the Run_Identity.
// - A second property drops the model: from Beat 4 it appends only choice,
//   report, advance, Confirm and proceed Actions and compares the end state and
//   every prefix with "the first CHOOSE after the report" found by scanning the
//   list.
// - A non-vacuity test checks that the generated sequences reach the states the
//   property is about: a recorded choice, choices rejected before the report and
//   outside Beat 4, differing and repeated choices after the record, Restarts.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAct3, reachBeat4 } from '../__fixtures__/reach';
import {
  advanceBeat,
  cancelRestart,
  choose,
  confirmRestart,
  confirmTestDeposit,
  dispatch,
  getBeat,
  getConsequence,
  getFinalChoice,
  proceedFromConsequence,
  reportBeat4Presented,
  requestRestart,
  type Action,
  type ChoiceId,
  type EngineState,
} from '../index';

/** R11.6, written as literals. */
const CHOICE_OF = { TRANSFER: 'CHOICE_A', DECLINE: 'CHOICE_B', ANSWER: 'CHOICE_C' } as const;
/** The outcome of each choice (script section 9), written as literals. */
const OUTCOME_OF = { CHOICE_A: 'bad', CHOICE_B: 'neutral', CHOICE_C: 'best' } as const;

// ---------------------------------------------------------------------------
// Start states
// ---------------------------------------------------------------------------

type StartSpec = {
  name: string;
  beat: 1 | 2 | 3 | 4;
  confirmed: boolean;
  presented: boolean;
};

const BEAT4_UNREPORTED: StartSpec = { name: 'Beat 4 before the report', beat: 4, confirmed: true, presented: false };
const BEAT4_REPORTED: StartSpec = { name: 'Beat 4 after the report', beat: 4, confirmed: true, presented: true };
const STARTS: readonly StartSpec[] = [
  { name: 'Beat 1 before Confirm', beat: 1, confirmed: false, presented: false },
  { name: 'Beat 1 after Confirm', beat: 1, confirmed: true, presented: false },
  { name: 'Beat 2', beat: 2, confirmed: true, presented: false },
  { name: 'Beat 3', beat: 3, confirmed: true, presented: false },
  BEAT4_UNREPORTED,
  BEAT4_REPORTED,
];

const startCache = new Map<string, EngineState>();

/** The ACT3 state of `spec`, built through the reach helpers and asserted. */
function startOf(spec: StartSpec): EngineState {
  const cached = startCache.get(spec.name);
  if (cached !== undefined) return cached;
  let state: EngineState;
  if (spec.beat === 4) {
    state = reachBeat4(spec.presented);
  } else {
    const path: Action[] = [];
    if (spec.confirmed) path.push(confirmTestDeposit());
    for (let beat = 1; beat < spec.beat; beat += 1) path.push(advanceBeat());
    state = applyAll(reachAct3(), path).state;
  }
  expect(state.run.phase).toBe('ACT3');
  expect(state.run.restartConfirmationVisible).toBe(false);
  expect(state.run.beat).toBe(spec.beat);
  expect(state.run.beat1Confirmed).toBe(spec.confirmed);
  expect(state.run.beat4Presented).toBe(spec.presented);
  expect(state.run.finalChoice).toBeNull();
  startCache.set(spec.name, state);
  return state;
}

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

type Flash = {
  phase: 'ACT3' | 'ACT4';
  beat: 1 | 2 | 3 | 4 | null;
  confirmed: boolean;
  presented: boolean;
  choice: ChoiceId | null;
  confirmVisible: boolean;
};

type ModelStep = {
  next: Flash;
  /** A choice Action the rules accept (R11.1). */
  accepted: boolean;
  /** CONFIRM_RESTART with the Restart_Confirmation exposed: the Run must end (R15.6). */
  restarted: boolean;
  /** A debrief Restart in ACT4: the Engine may or may not have it yet (task 16.1). */
  mayRestart: boolean;
};

const initialFlash = (spec: StartSpec): Flash => ({
  phase: 'ACT3',
  beat: spec.beat,
  confirmed: spec.confirmed,
  presented: spec.presented,
  choice: null,
  confirmVisible: false,
});

/** The Beat rules of R10 and R11, one Action at a time. */
function stepFlash(m: Flash, action: Action): ModelStep {
  const same: ModelStep = { next: m, accepted: false, restarted: false, mayRestart: false };
  if (m.confirmVisible) {
    if (action.type === 'CONFIRM_RESTART') return { ...same, restarted: true };
    if (action.type === 'CANCEL_RESTART') return { ...same, next: { ...m, confirmVisible: false } };
    return same;
  }
  const inAct3 = m.phase === 'ACT3';
  switch (action.type) {
    case 'REQUEST_RESTART':
      return inAct3 ? { ...same, next: { ...m, confirmVisible: true } } : same;
    case 'CONFIRM_TEST_DEPOSIT':
      return inAct3 && m.beat === 1 && !m.confirmed ? { ...same, next: { ...m, confirmed: true } } : same;
    case 'ADVANCE_BEAT': {
      if (!inAct3) return same;
      if (m.beat === 1 && m.confirmed) return { ...same, next: { ...m, beat: 2 } };
      if (m.beat === 2) return { ...same, next: { ...m, beat: 3 } };
      if (m.beat === 3) return { ...same, next: { ...m, beat: 4 } };
      return same;
    }
    case 'REPORT_BEAT4_PRESENTED':
      return inAct3 && m.beat === 4 ? { ...same, next: { ...m, presented: true } } : same;
    case 'CHOOSE':
      if (!inAct3 || m.beat !== 4 || !m.presented) return same;
      return { ...same, accepted: true, next: { ...m, beat: null, choice: CHOICE_OF[action.phoneAction] } };
    case 'PROCEED_FROM_CONSEQUENCE':
      return inAct3 && m.choice !== null ? { ...same, next: { ...m, phase: 'ACT4' } } : same;
    case 'RESTART_PLAY_AGAIN':
    case 'RESTART_TO_BOARD':
      return { ...same, mayRestart: m.phase === 'ACT4' };
    default:
      return same;
  }
}

// ---------------------------------------------------------------------------
// Running a sequence against the model
// ---------------------------------------------------------------------------

type Summary = {
  recorded: ChoiceId | null;
  rejectedBeforeReport: number;
  rejectedOutsideBeat4: number;
  repeatedAfterRecord: number;
  differingAfterRecord: number;
  restarted: boolean;
};

/** Folds `actions` through the Engine and the model together, asserting after every Action. */
function simulate(spec: StartSpec, actions: readonly Action[]): Summary {
  const start = startOf(spec);
  const startRunId = start.run.runId;
  const summary: Summary = {
    recorded: null,
    rejectedBeforeReport: 0,
    rejectedOutsideBeat4: 0,
    repeatedAfterRecord: 0,
    differingAfterRecord: 0,
    restarted: false,
  };
  let state = start;
  let model = initialFlash(spec);
  let first: ChoiceId | null = null;

  for (const action of actions) {
    const before = state;
    const step = stepFlash(model, action);
    const result = dispatch(before, action);
    state = result.state;

    if (state.run.runId !== startRunId) {
      // The Run ended: only a Restart does that, and the new Run holds no choice.
      expect(step.restarted || step.mayRestart).toBe(true);
      expect(getFinalChoice(state)).toBeNull();
      expect(state.run.finalChoice).toBeNull();
      summary.restarted = true;
      break;
    }
    expect(step.restarted).toBe(false);

    if (action.type === 'CHOOSE') {
      if (step.accepted) {
        expect(before.run.finalChoice).toBeNull();
        expect(state.run.finalChoice).toBe(CHOICE_OF[action.phoneAction]);
      } else {
        // A rejected choice leaves Run_State unchanged (R11.2, R11.3, R11.8).
        expect(state).toEqual(before);
        expect(result.events).toEqual([]);
        if (!model.confirmVisible) {
          if (model.choice !== null) {
            if (CHOICE_OF[action.phoneAction] === model.choice) summary.repeatedAfterRecord += 1;
            else summary.differingAfterRecord += 1;
          } else if (model.beat === 4) {
            summary.rejectedBeforeReport += 1;
          } else {
            summary.rejectedOutsideBeat4 += 1;
          }
        }
      }
    }

    model = step.next;
    if (first === null) first = model.choice;
    else expect(model.choice).toBe(first);

    // The Engine agrees with the model on the Phase, the Beat and the Final_Choice.
    expect(state.run.phase).toBe(model.phase);
    expect(state.run.beat).toBe(model.beat);
    expect(getBeat(state)).toBe(model.phase === 'ACT3' ? model.beat : null);
    expect(state.run.finalChoice).toBe(model.choice);
    expect(getFinalChoice(state)).toBe(model.choice);
    if (model.choice !== null && model.phase === 'ACT3') {
      // R11.1: Beat 4 is no longer exposed and the Consequence of the choice is.
      expect(getConsequence(state)?.outcome).toBe(OUTCOME_OF[model.choice]);
    } else {
      expect(getConsequence(state)).toBeNull();
    }
  }
  summary.recorded = first;
  return summary;
}

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

const startArb: fc.Arbitrary<StartSpec> = fc.constantFrom(...STARTS);

/** Mostly choices and the Beat 4 report; a few Restart Actions and some of the whole alphabet. */
const flashbackActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 8, arbitrary: fc.constant(choose('TRANSFER')) },
  { weight: 8, arbitrary: fc.constant(choose('DECLINE')) },
  { weight: 8, arbitrary: fc.constant(choose('ANSWER')) },
  { weight: 12, arbitrary: fc.constant(reportBeat4Presented()) },
  { weight: 8, arbitrary: fc.constant(advanceBeat()) },
  { weight: 5, arbitrary: fc.constant(confirmTestDeposit()) },
  { weight: 6, arbitrary: fc.constant(proceedFromConsequence()) },
  { weight: 3, arbitrary: actionArb },
  { weight: 1, arbitrary: fc.constant(requestRestart()) },
  { weight: 1, arbitrary: fc.constant(cancelRestart()) },
  { weight: 1, arbitrary: fc.constant(confirmRestart()) },
);

/**
 * A flashback-weighted prefix followed by a sequenceArb tail. The tail of half
 * the sequences has no CONFIRM_RESTART, so the Run is not cut short so often.
 */
const mixedSequenceArb: fc.Arbitrary<Action[]> = fc
  .tuple(fc.array(flashbackActionArb, { maxLength: 30, size: 'max' }), sequenceArb, fc.boolean())
  .map(([flashback, noise, allowRestart]) => {
    const all = [...flashback, ...noise];
    return allowRestart ? all : all.filter((action) => action.type !== 'CONFIRM_RESTART');
  });

describe('Property 4: Final_Choice is the first valid choice and never changes', () => {
  it.each(STARTS)('the start state "$name" is an ACT3 state with no Final_Choice', (spec) => {
    const state = startOf(spec);
    expect(state.run.phase).toBe('ACT3');
    expect(state.run.restartConfirmationVisible).toBe(false);
    expect(getBeat(state)).toBe(spec.beat);
    expect(getFinalChoice(state)).toBeNull();
  });

  test.prop([startArb, mixedSequenceArb], { numRuns: 200 })(
    'the Engine and the model agree after every Action, from every Beat',
    (spec, actions) => {
      simulate(spec, actions);
    },
    60_000,
  );

  test.prop(
    [
      fc.boolean(),
      fc.array(
        fc.oneof(
          { weight: 3, arbitrary: fc.constant(choose('TRANSFER')) },
          { weight: 3, arbitrary: fc.constant(choose('DECLINE')) },
          { weight: 3, arbitrary: fc.constant(choose('ANSWER')) },
          { weight: 2, arbitrary: fc.constant(reportBeat4Presented()) },
          { weight: 1, arbitrary: fc.constant(advanceBeat()) },
          { weight: 1, arbitrary: fc.constant(confirmTestDeposit()) },
          { weight: 1, arbitrary: fc.constant(proceedFromConsequence()) },
        ),
        { minLength: 1, maxLength: 40, size: 'max' },
      ),
    ],
    { numRuns: 300 },
  )(
    'from Beat 4 the recorded choice is the mapping of the first CHOOSE after the report',
    (presentedAtStart, actions) => {
      const start = startOf(presentedAtStart ? BEAT4_REPORTED : BEAT4_UNREPORTED);
      const reportIndex = actions.findIndex((action) => action.type === 'REPORT_BEAT4_PRESENTED');
      const gate = presentedAtStart ? 0 : reportIndex === -1 ? Infinity : reportIndex + 1;
      const firstValidIndex = actions.findIndex((action, index) => action.type === 'CHOOSE' && index >= gate);
      const firstValid = firstValidIndex === -1 ? undefined : actions[firstValidIndex];
      const expected = firstValid?.type === 'CHOOSE' ? CHOICE_OF[firstValid.phoneAction] : null;

      let state = start;
      actions.forEach((action, index) => {
        state = dispatch(state, action).state;
        const recordedByNow = firstValidIndex !== -1 && index >= firstValidIndex;
        expect(state.run.finalChoice).toBe(recordedByNow ? expected : null);
      });
      expect(getFinalChoice(state)).toBe(expected);
    },
  );

  it('the generated sequences record choices, reject others in every way, and sometimes end the Run', () => {
    const samples = fc.sample(fc.tuple(startArb, mixedSequenceArb), { numRuns: 300, seed: 4 });
    const summaries = samples.map(([spec, actions]) => simulate(spec, actions));
    const count = (predicate: (summary: Summary) => boolean): number => summaries.filter(predicate).length;
    expect(count((s) => s.recorded !== null)).toBeGreaterThanOrEqual(100);
    expect(new Set(summaries.map((s) => s.recorded).filter((choice) => choice !== null)).size).toBe(3);
    expect(count((s) => s.rejectedBeforeReport > 0)).toBeGreaterThanOrEqual(40);
    expect(count((s) => s.rejectedOutsideBeat4 > 0)).toBeGreaterThanOrEqual(80);
    expect(count((s) => s.repeatedAfterRecord > 0)).toBeGreaterThanOrEqual(40);
    expect(count((s) => s.differingAfterRecord > 0)).toBeGreaterThanOrEqual(50);
    expect(count((s) => s.restarted)).toBeGreaterThanOrEqual(20);
    // Runs that start in Beat 1 walk through the Beats to a choice.
    const fromBeat1 = samples.filter(([spec], index) => spec.beat === 1 && summaries[index]?.recorded != null);
    expect(fromBeat1.length).toBeGreaterThanOrEqual(5);
  }, 60_000);

  it.each([
    { phoneAction: 'TRANSFER', choice: 'CHOICE_A', outcome: 'bad' },
    { phoneAction: 'DECLINE', choice: 'CHOICE_B', outcome: 'neutral' },
    { phoneAction: 'ANSWER', choice: 'CHOICE_C', outcome: 'best' },
  ] as const)('$phoneAction in Beat 4 after the report records $choice and exposes the $outcome Consequence (R11.1, R11.6)', ({ phoneAction, choice, outcome }) => {
    const { state } = applyAll(startOf(BEAT4_REPORTED), [choose(phoneAction)]);
    expect(getFinalChoice(state)).toBe(choice);
    expect(state.run.phase).toBe('ACT3');
    expect(getBeat(state)).toBeNull();
    expect(getConsequence(state)?.outcome).toBe(outcome);
  });

  it('a choice before the report changes nothing, and the first choice after it stays (R11.2, R11.8)', () => {
    const beforeReport = startOf(BEAT4_UNREPORTED);
    expect(dispatch(beforeReport, choose('TRANSFER')).state).toBe(beforeReport);
    const { state } = applyAll(beforeReport, [
      choose('ANSWER'),
      reportBeat4Presented(),
      choose('DECLINE'),
      choose('DECLINE'),
      choose('ANSWER'),
      choose('TRANSFER'),
    ]);
    expect(getFinalChoice(state)).toBe('CHOICE_B');
  });

  it('a choice in Beats 1 to 3 changes nothing (R11.3)', () => {
    for (const spec of STARTS.filter((candidate) => candidate.beat < 4)) {
      const state = startOf(spec);
      for (const phoneAction of ['TRANSFER', 'DECLINE', 'ANSWER'] as const) {
        expect(dispatch(state, choose(phoneAction)).state).toBe(state);
      }
    }
  });
});
