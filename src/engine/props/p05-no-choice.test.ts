// Feature: case-engine, Property 5: No choice means no ending
// For any sequence without a choice Action in Beat 4 after Beat4_Presented, no
// Final_Choice is recorded, no Consequence is exposed and the Phase never reaches
// ACT4.
//
// **Validates: Requirements 10.6, 11.4, 11.8, 11.13**
//
// How the test works:
//
// - Start states are ACT3 states built by the reach helpers: Beat 1 (before and
//   after Confirm), Beat 2, Beat 3, Beat 4 before the presentation is reported
//   and Beat 4 after it. Each start is asserted (Phase, exposed Beat, flags, no
//   Final_Choice, no Restart_Confirmation) before a sequence is appended.
// - The appended sequence is a flashback-weighted mix (choices, the Beat 4
//   report, advance, Confirm, proceed, a few Restart Actions and some of the
//   whole `actionArb` alphabet) followed by a `sequenceArb` tail. Then every
//   choice Action that a small model of the Beat rules (R10.2, R10.3, R11.7,
//   R11.8, R15.6-R15.8, written in this file) calls valid, that is one in Beat 4
//   after the report, is removed. What is left is a sequence without a choice
//   Action in Beat 4 after Beat4_Presented. Choices in Beats 1 to 3, in Beat 4
//   before the report and under a Restart_Confirmation stay in, and the Engine
//   must ignore them.
// - After every Action the Engine must hold no Final_Choice, expose no
//   Consequence, stay in ACT3 and expose the Beat the model expects (so Beat 4
//   does not end on its own, R10.6). In every one of those states, and in the
//   start state, PROCEED_FROM_CONSEQUENCE must leave the state unchanged and
//   emit no event (R11.13). A confirmed Restart must change the Run_Identity;
//   the new Run holds no choice and the check stops there.
// - A second property needs no model: it appends no CHOOSE at all (a
//   flashback-weighted mix without choices, then a `sequenceArb` tail without
//   them) and checks the same facts.
// - A non-vacuity test checks that the sequences visit every Beat, include
//   rejected choices of each kind, and call PROCEED_FROM_CONSEQUENCE.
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
  type EngineState,
} from '../index';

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
// The model: the Beats before any choice
// ---------------------------------------------------------------------------

type Beats = {
  beat: 1 | 2 | 3 | 4;
  confirmed: boolean;
  presented: boolean;
  confirmVisible: boolean;
};

type ModelStep = {
  next: Beats;
  /** A choice Action the rules would accept: in Beat 4 after the report, no Restart_Confirmation (R11.1). */
  validChoice: boolean;
  /** CONFIRM_RESTART with the Restart_Confirmation exposed: the Run must end (R15.6). */
  restarted: boolean;
};

const initialBeats = (spec: StartSpec): Beats => ({
  beat: spec.beat,
  confirmed: spec.confirmed,
  presented: spec.presented,
  confirmVisible: false,
});

/** The Beat rules of R10 and R11 up to the first valid choice, one Action at a time. */
function stepBeats(m: Beats, action: Action): ModelStep {
  const same: ModelStep = { next: m, validChoice: false, restarted: false };
  if (m.confirmVisible) {
    if (action.type === 'CONFIRM_RESTART') return { ...same, restarted: true };
    if (action.type === 'CANCEL_RESTART') return { ...same, next: { ...m, confirmVisible: false } };
    return same;
  }
  switch (action.type) {
    case 'REQUEST_RESTART':
      return { ...same, next: { ...m, confirmVisible: true } };
    case 'CONFIRM_TEST_DEPOSIT':
      return m.beat === 1 && !m.confirmed ? { ...same, next: { ...m, confirmed: true } } : same;
    case 'ADVANCE_BEAT':
      if (m.beat === 1 && m.confirmed) return { ...same, next: { ...m, beat: 2 } };
      if (m.beat === 2) return { ...same, next: { ...m, beat: 3 } };
      if (m.beat === 3) return { ...same, next: { ...m, beat: 4 } };
      return same;
    case 'REPORT_BEAT4_PRESENTED':
      return m.beat === 4 ? { ...same, next: { ...m, presented: true } } : same;
    case 'CHOOSE':
      return { ...same, validChoice: m.beat === 4 && m.presented };
    default:
      return same;
  }
}

/**
 * Drops every choice Action that the model calls valid, and ends the sequence at
 * the first confirmed Restart. What is left has no choice Action in Beat 4 after
 * Beat4_Presented.
 */
function withoutValidChoices(spec: StartSpec, actions: readonly Action[]): Action[] {
  const kept: Action[] = [];
  let model = initialBeats(spec);
  for (const action of actions) {
    const step = stepBeats(model, action);
    if (step.validChoice) continue;
    kept.push(action);
    if (step.restarted) break;
    model = step.next;
  }
  return kept;
}

// ---------------------------------------------------------------------------
// What must hold in every state
// ---------------------------------------------------------------------------

/** No ending: no Final_Choice, no Consequence, still ACT3; PROCEED_FROM_CONSEQUENCE does nothing (R11.4, R11.13). */
function expectNoEnding(state: EngineState): void {
  expect(state.run.finalChoice).toBeNull();
  expect(getFinalChoice(state)).toBeNull();
  expect(getConsequence(state)).toBeNull();
  expect(state.run.phase).toBe('ACT3');
  const proceeded = dispatch(state, proceedFromConsequence());
  expect(proceeded.state).toEqual(state);
  expect(proceeded.events).toEqual([]);
}

type Summary = {
  /** States seen in each Beat (after each Action). */
  stepsInBeat: Record<1 | 2 | 3 | 4, number>;
  /** States seen in Beat 4 with Beat4_Presented recorded. */
  presentedSteps: number;
  rejectedBeforeReport: number;
  rejectedOutsideBeat4: number;
  rejectedUnderRestartConfirmation: number;
  proceedActions: number;
  restarted: boolean;
};

/** Folds `actions` through the Engine and the model together, asserting after every Action. */
function simulate(spec: StartSpec, actions: readonly Action[]): Summary {
  const start = startOf(spec);
  const startRunId = start.run.runId;
  const summary: Summary = {
    stepsInBeat: { 1: 0, 2: 0, 3: 0, 4: 0 },
    presentedSteps: 0,
    rejectedBeforeReport: 0,
    rejectedOutsideBeat4: 0,
    rejectedUnderRestartConfirmation: 0,
    proceedActions: 0,
    restarted: false,
  };
  let state = start;
  let model = initialBeats(spec);
  expectNoEnding(state);

  for (const action of actions) {
    const step = stepBeats(model, action);
    expect(step.validChoice).toBe(false);
    state = dispatch(state, action).state;

    if (state.run.runId !== startRunId) {
      // Only a confirmed Restart ends the Run, and the new Run holds no choice.
      expect(step.restarted).toBe(true);
      expect(getFinalChoice(state)).toBeNull();
      expect(getConsequence(state)).toBeNull();
      expect(state.run.phase).not.toBe('ACT4');
      summary.restarted = true;
      break;
    }
    expect(step.restarted).toBe(false);

    if (action.type === 'CHOOSE') {
      if (model.confirmVisible) summary.rejectedUnderRestartConfirmation += 1;
      else if (model.beat === 4) summary.rejectedBeforeReport += 1;
      else summary.rejectedOutsideBeat4 += 1;
    }
    if (action.type === 'PROCEED_FROM_CONSEQUENCE') summary.proceedActions += 1;

    model = step.next;
    expectNoEnding(state);
    // The Beat stays exposed as the model says: Beat 4 does not end on its own (R10.6).
    expect(getBeat(state)).toBe(model.beat);
    expect(state.run.beat4Presented).toBe(model.presented);
    summary.stepsInBeat[model.beat] += 1;
    if (model.beat === 4 && model.presented) summary.presentedSteps += 1;
  }
  return summary;
}

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

const startArb: fc.Arbitrary<StartSpec> = fc.constantFrom(...STARTS);

/** Weighted towards the flashback Actions; `withChoices` decides whether CHOOSE is drawn. */
function flashbackActionArb(withChoices: boolean): fc.Arbitrary<Action> {
  const weighted: fc.WeightedArbitrary<Action>[] = [
    { weight: 8, arbitrary: fc.constant(reportBeat4Presented()) },
    { weight: 8, arbitrary: fc.constant(advanceBeat()) },
    { weight: 6, arbitrary: fc.constant(confirmTestDeposit()) },
    { weight: 10, arbitrary: fc.constant(proceedFromConsequence()) },
    { weight: 3, arbitrary: withChoices ? actionArb : actionArb.filter((action) => action.type !== 'CHOOSE') },
    { weight: 1, arbitrary: fc.constant(requestRestart()) },
    { weight: 1, arbitrary: fc.constant(cancelRestart()) },
    { weight: 1, arbitrary: fc.constant(confirmRestart()) },
  ];
  if (withChoices) {
    weighted.push(
      { weight: 6, arbitrary: fc.constant(choose('TRANSFER')) },
      { weight: 6, arbitrary: fc.constant(choose('DECLINE')) },
      { weight: 6, arbitrary: fc.constant(choose('ANSWER')) },
    );
  }
  return fc.oneof(...weighted);
}

/** A flashback-weighted prefix followed by a `sequenceArb` tail. */
function mixedSequenceArb(withChoices: boolean): fc.Arbitrary<Action[]> {
  return fc
    .tuple(
      fc.array(flashbackActionArb(withChoices), { maxLength: 30, size: 'max' }),
      withChoices ? sequenceArb : sequenceArb.map((tail) => tail.filter((action) => action.type !== 'CHOOSE')),
    )
    .map(([flashback, tail]) => [...flashback, ...tail]);
}

/** A start state and a sequence with no choice Action in Beat 4 after Beat4_Presented. */
const noValidChoiceArb: fc.Arbitrary<[StartSpec, Action[]]> = fc
  .tuple(startArb, mixedSequenceArb(true))
  .map(([spec, actions]): [StartSpec, Action[]] => [spec, withoutValidChoices(spec, actions)]);

describe('Property 5: no choice means no ending', () => {
  it.each(STARTS)('the start state "$name" is an ACT3 state with no choice and no ending', (spec) => {
    const state = startOf(spec);
    expect(state.run.phase).toBe('ACT3');
    expect(state.run.restartConfirmationVisible).toBe(false);
    expect(getBeat(state)).toBe(spec.beat);
    expectNoEnding(state);
  });

  test.prop([noValidChoiceArb], { numRuns: 300 })(
    'a sequence without a valid choice gives no choice, no Consequence and no ACT4, from every Beat',
    ([spec, actions]) => {
      simulate(spec, actions);
    },
    60_000,
  );

  test.prop([startArb, mixedSequenceArb(false)], { numRuns: 200 })(
    'a sequence with no choice Action at all gives no choice, no Consequence and no ACT4',
    (spec, actions) => {
      let state = startOf(spec);
      const startRunId = state.run.runId;
      expectNoEnding(state);
      for (const action of actions) {
        state = dispatch(state, action).state;
        if (state.run.runId !== startRunId) {
          // A Restart ended the Run; the new Run holds no choice either.
          expect(getFinalChoice(state)).toBeNull();
          expect(getConsequence(state)).toBeNull();
          expect(state.run.phase).not.toBe('ACT4');
          return;
        }
        expectNoEnding(state);
      }
    },
    60_000,
  );

  it('the generated sequences visit every Beat, reject every kind of choice and try to proceed', () => {
    const samples = fc.sample(noValidChoiceArb, { numRuns: 300, seed: 5 });
    const summaries = samples.map(([spec, actions]) => simulate(spec, actions));
    const count = (predicate: (summary: Summary) => boolean): number => summaries.filter(predicate).length;
    for (const beat of [1, 2, 3, 4] as const) {
      expect(count((s) => s.stepsInBeat[beat] > 0)).toBeGreaterThanOrEqual(50);
    }
    expect(count((s) => s.presentedSteps > 0)).toBeGreaterThanOrEqual(80);
    expect(count((s) => s.rejectedBeforeReport > 0)).toBeGreaterThanOrEqual(40);
    expect(count((s) => s.rejectedOutsideBeat4 > 0)).toBeGreaterThanOrEqual(100);
    expect(count((s) => s.rejectedUnderRestartConfirmation > 0)).toBeGreaterThanOrEqual(30);
    expect(count((s) => s.proceedActions > 0)).toBeGreaterThanOrEqual(150);
    expect(count((s) => s.restarted)).toBeGreaterThanOrEqual(40);
    // The filter removes the valid choices that the generator draws, so it is not a no-op.
    const dropped = fc
      .sample(fc.tuple(startArb, mixedSequenceArb(true)), { numRuns: 300, seed: 5 })
      .filter(([spec, actions]) => withoutValidChoices(spec, actions).length < actions.length);
    expect(dropped.length).toBeGreaterThanOrEqual(100);
  }, 60_000);

  it('PROCEED_FROM_CONSEQUENCE does nothing in any Beat, whatever has been tried before (R11.13)', () => {
    for (const spec of STARTS) {
      const state = startOf(spec);
      expect(dispatch(state, proceedFromConsequence()).state).toBe(state);
    }
    const { state } = applyAll(startOf(BEAT4_REPORTED), [proceedFromConsequence(), advanceBeat(), proceedFromConsequence()]);
    expect(state.run.phase).toBe('ACT3');
    expect(state.run.beat).toBe(4);
    expect(state.run.finalChoice).toBeNull();
  });

  it('Beat 4 stays exposed until a choice: advancing, confirming and proceeding do not end it (R10.6, R11.4)', () => {
    for (const spec of [BEAT4_UNREPORTED, BEAT4_REPORTED]) {
      const state = startOf(spec);
      for (const action of [advanceBeat(), confirmTestDeposit(), proceedFromConsequence()]) {
        expect(dispatch(state, action).state).toBe(state);
      }
    }
  });

  it('a choice before the report, or in Beats 1 to 3, records nothing (R11.8)', () => {
    for (const spec of STARTS.filter((candidate) => !candidate.presented)) {
      const state = startOf(spec);
      for (const phoneAction of ['TRANSFER', 'DECLINE', 'ANSWER'] as const) {
        const next = dispatch(state, choose(phoneAction)).state;
        expect(next).toBe(state);
        expect(getFinalChoice(next)).toBeNull();
      }
    }
  });
});
