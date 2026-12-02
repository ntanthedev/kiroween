// Feature: case-engine, Property 24: Phone_Actions enable exactly on the Beat 4 gate
// A choice Action outside Beat 4, or in Beat 4 before Beat4_Presented, leaves
// Run_State unchanged. The Phone_Actions are exposed as enabled exactly when Beat
// 4 is exposed and Beat4_Presented is recorded, and no Phone_Actions are exposed
// (Unavailable_Result) during Beats 1-3 or while the Consequence is exposed.
//
// **Validates: Requirements 11.3, 11.8, 11.9, 20.4**
//
// How the test works:
//
// - Two properties. The first starts in ACT3: Beat 1 (before and after Confirm),
//   Beat 2, Beat 3, Beat 4 before and after the report, and the Consequence of
//   each choice. Each start is asserted (Phase, exposed Beat, flags, Final_Choice,
//   no Restart_Confirmation) before a sequence is appended. The second starts
//   outside ACT3 (a Fresh_Run in START_MENU, ACT1, ACT2 with every Conclusion
//   solved, and ACT4), so it also walks into ACT3 through the Reconstruct_Action.
// - The appended sequence is a flashback-weighted mix followed by a `sequenceArb`
//   tail. A small model of the Beat rules (R10.2, R10.3, R11.1, R11.5, R11.7,
//   R15.6-R15.8, written in this file) tracks the exposed Beat, Beat4_Presented
//   and the Final_Choice for the first property; the second reads the exposed
//   Beat from `getBeat`.
// - In every state, the expected gate is: Phone_Actions exposed exactly while the
//   Phase is ACT3 and Beat 4 is exposed, `enabled` exactly when Beat4_Presented
//   is recorded, and the three captions are the literal keys
//   `choice.CHOICE_A.caption`, `choice.CHOICE_B.caption` and
//   `choice.CHOICE_C.caption` for TRANSFER, DECLINE and ANSWER. Anywhere else the
//   Selector returns `null`.
// - In every state the test also probes the gate: each of the three choice Actions
//   must be accepted, and record the mapped choice, exactly when the Phone_Actions
//   are exposed and enabled and no Restart_Confirmation is exposed; in every other
//   state it must leave Run_State unchanged (R11.3, R11.8).
// - A non-vacuity test checks that the sequences meet every kind of state: Beats 1
//   to 3, Beat 4 disabled and enabled, the Consequence, ACT4, and states outside
//   ACT3 that the second property walks into ACT3 from.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import {
  applyAll,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
} from '../__fixtures__/reach';
import {
  advanceBeat,
  cancelRestart,
  choose,
  closeDeductionBoard,
  confirmRestart,
  confirmTestDeposit,
  dispatch,
  getBeat,
  getPhoneActions,
  openDeductionBoard,
  pressReconstruct,
  proceedFromConsequence,
  reportBeat4Presented,
  requestRestart,
  type Action,
  type ChoiceId,
  type EngineState,
} from '../index';

/** R11.6, written as literals. */
const CHOICE_OF = { TRANSFER: 'CHOICE_A', DECLINE: 'CHOICE_B', ANSWER: 'CHOICE_C' } as const;
const PHONE_ACTIONS = ['TRANSFER', 'DECLINE', 'ANSWER'] as const;

/** The three Phone_Actions with their caption keys, as the Selector must expose them (R10.5, R11.6). */
const EXPECTED_ACTIONS = [
  { phoneAction: 'TRANSFER', choice: 'CHOICE_A', captionKey: 'choice.CHOICE_A.caption' },
  { phoneAction: 'DECLINE', choice: 'CHOICE_B', captionKey: 'choice.CHOICE_B.caption' },
  { phoneAction: 'ANSWER', choice: 'CHOICE_C', captionKey: 'choice.CHOICE_C.caption' },
];

// ---------------------------------------------------------------------------
// The gate, checked in one state
// ---------------------------------------------------------------------------

/** What the Selector must return in a state: nothing, or the Phone_Actions enabled or not. */
type Gate = 'none' | { enabled: boolean };

/**
 * Asserts the Selector against `gate`, then probes the gate with the three
 * choice Actions (the property's first sentence and R11.9).
 */
function expectGate(state: EngineState, gate: Gate): void {
  const view = getPhoneActions(state);
  if (gate === 'none') {
    expect(view).toBeNull();
  } else {
    expect(view).not.toBeNull();
    expect(view?.enabled).toBe(gate.enabled);
    expect([...(view?.actions ?? [])].sort((a, b) => a.choice.localeCompare(b.choice))).toEqual(EXPECTED_ACTIONS);
  }
  const accepted = gate !== 'none' && gate.enabled && !state.run.restartConfirmationVisible;
  for (const phoneAction of PHONE_ACTIONS) {
    const result = dispatch(state, choose(phoneAction));
    if (accepted) {
      expect(result.state.run.finalChoice).toBe(CHOICE_OF[phoneAction]);
      expect(result.state.run.beat).toBeNull();
      expect(getPhoneActions(result.state)).toBeNull();
    } else {
      expect(result.state).toEqual(state);
      expect(result.events).toEqual([]);
    }
  }
}

// ---------------------------------------------------------------------------
// ACT3 start states
// ---------------------------------------------------------------------------

type StartSpec = {
  name: string;
  /** The exposed Beat; `null` while the Consequence of `choice` is exposed. */
  beat: 1 | 2 | 3 | 4 | null;
  confirmed: boolean;
  presented: boolean;
  choice: ChoiceId | null;
};

const BEAT4_UNREPORTED: StartSpec = {
  name: 'Beat 4 before the report',
  beat: 4,
  confirmed: true,
  presented: false,
  choice: null,
};
const BEAT4_REPORTED: StartSpec = {
  name: 'Beat 4 after the report',
  beat: 4,
  confirmed: true,
  presented: true,
  choice: null,
};
const STARTS: readonly StartSpec[] = [
  { name: 'Beat 1 before Confirm', beat: 1, confirmed: false, presented: false, choice: null },
  { name: 'Beat 1 after Confirm', beat: 1, confirmed: true, presented: false, choice: null },
  { name: 'Beat 2', beat: 2, confirmed: true, presented: false, choice: null },
  { name: 'Beat 3', beat: 3, confirmed: true, presented: false, choice: null },
  BEAT4_UNREPORTED,
  BEAT4_REPORTED,
  { name: 'Consequence of CHOICE_A', beat: null, confirmed: true, presented: true, choice: 'CHOICE_A' },
  { name: 'Consequence of CHOICE_B', beat: null, confirmed: true, presented: true, choice: 'CHOICE_B' },
  { name: 'Consequence of CHOICE_C', beat: null, confirmed: true, presented: true, choice: 'CHOICE_C' },
];

const startCache = new Map<string, EngineState>();

/** The ACT3 state of `spec`, built through the reach helpers and asserted. */
function startOf(spec: StartSpec): EngineState {
  const cached = startCache.get(spec.name);
  if (cached !== undefined) return cached;
  let state: EngineState;
  if (spec.choice !== null) {
    state = reachConsequence(spec.choice);
  } else if (spec.beat === 4) {
    state = reachBeat4(spec.presented);
  } else {
    const path: Action[] = [];
    if (spec.confirmed) path.push(confirmTestDeposit());
    for (let beat = 1; beat < (spec.beat ?? 1); beat += 1) path.push(advanceBeat());
    state = applyAll(reachAct3(), path).state;
  }
  expect(state.run.phase).toBe('ACT3');
  expect(state.run.restartConfirmationVisible).toBe(false);
  expect(state.run.beat).toBe(spec.beat);
  expect(state.run.beat1Confirmed).toBe(spec.confirmed);
  expect(state.run.beat4Presented).toBe(spec.presented);
  expect(state.run.finalChoice).toBe(spec.choice);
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
  choice: spec.choice,
  confirmVisible: false,
});

/** The Beat rules of R10 and R11, one Action at a time. */
function stepFlash(m: Flash, action: Action): ModelStep {
  const same: ModelStep = { next: m, restarted: false, mayRestart: false };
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
      return { ...same, next: { ...m, beat: null, choice: CHOICE_OF[action.phoneAction] } };
    case 'PROCEED_FROM_CONSEQUENCE':
      return inAct3 && m.choice !== null ? { ...same, next: { ...m, phase: 'ACT4' } } : same;
    case 'RESTART_PLAY_AGAIN':
    case 'RESTART_TO_BOARD':
      return { ...same, mayRestart: m.phase === 'ACT4' };
    default:
      return same;
  }
}

/** The gate of R11.9 and R20.4 for a model state. */
function gateOf(m: Flash): Gate {
  return m.phase === 'ACT3' && m.beat === 4 ? { enabled: m.presented } : 'none';
}

type Summary = {
  statesInBeats1To3: number;
  disabledStates: number;
  enabledStates: number;
  consequenceStates: number;
  act4States: number;
  restartConfirmationStates: number;
  restarted: boolean;
};

/** Folds `actions` through the Engine and the model together, checking the gate in every state. */
function simulate(spec: StartSpec, actions: readonly Action[]): Summary {
  const start = startOf(spec);
  const startRunId = start.run.runId;
  const summary: Summary = {
    statesInBeats1To3: 0,
    disabledStates: 0,
    enabledStates: 0,
    consequenceStates: 0,
    act4States: 0,
    restartConfirmationStates: 0,
    restarted: false,
  };
  let state = start;
  let model = initialFlash(spec);
  expectGate(state, gateOf(model));

  for (const action of actions) {
    const step = stepFlash(model, action);
    state = dispatch(state, action).state;

    if (state.run.runId !== startRunId) {
      // The Run ended with a Restart; the new Run is outside ACT3.
      expect(step.restarted || step.mayRestart).toBe(true);
      expectGate(state, 'none');
      summary.restarted = true;
      break;
    }
    expect(step.restarted).toBe(false);

    model = step.next;
    const gate = gateOf(model);
    expectGate(state, gate);
    expect(state.run.beat4Presented).toBe(model.presented);

    if (model.phase === 'ACT4') summary.act4States += 1;
    else if (model.beat === null) summary.consequenceStates += 1;
    else if (model.beat < 4) summary.statesInBeats1To3 += 1;
    else if (model.presented) summary.enabledStates += 1;
    else summary.disabledStates += 1;
    if (model.confirmVisible) summary.restartConfirmationStates += 1;
  }
  return summary;
}

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

const startArb: fc.Arbitrary<StartSpec> = fc.constantFrom(...STARTS);

/** Mostly choices and the Beat 4 report; a few Restart Actions and some of the whole alphabet. */
const flashbackActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 6, arbitrary: fc.constant(choose('TRANSFER')) },
  { weight: 6, arbitrary: fc.constant(choose('DECLINE')) },
  { weight: 6, arbitrary: fc.constant(choose('ANSWER')) },
  { weight: 10, arbitrary: fc.constant(reportBeat4Presented()) },
  { weight: 8, arbitrary: fc.constant(advanceBeat()) },
  { weight: 5, arbitrary: fc.constant(confirmTestDeposit()) },
  { weight: 5, arbitrary: fc.constant(proceedFromConsequence()) },
  { weight: 3, arbitrary: actionArb },
  { weight: 1, arbitrary: fc.constant(requestRestart()) },
  { weight: 1, arbitrary: fc.constant(cancelRestart()) },
  { weight: 1, arbitrary: fc.constant(confirmRestart()) },
);

/**
 * A flashback-weighted prefix followed by a `sequenceArb` tail. The tail of half
 * the sequences has no CONFIRM_RESTART, so the Run is not cut short so often.
 */
const mixedSequenceArb: fc.Arbitrary<Action[]> = fc
  .tuple(fc.array(flashbackActionArb, { maxLength: 30, size: 'max' }), sequenceArb, fc.boolean())
  .map(([flashback, tail, allowRestart]) => {
    const all = [...flashback, ...tail];
    return allowRestart ? all : all.filter((action) => action.type !== 'CONFIRM_RESTART');
  });

// ---------------------------------------------------------------------------
// Start states outside ACT3
// ---------------------------------------------------------------------------

type OutsideStart = 'START_MENU' | 'ACT1' | 'ACT2' | 'ACT4';

const OUTSIDE_STARTS: readonly OutsideStart[] = ['START_MENU', 'ACT1', 'ACT2', 'ACT4'];

const outsideCache = new Map<OutsideStart, EngineState>();

/** The state outside ACT3 that `name` stands for, asserted before use. */
function outsideStartOf(name: OutsideStart): EngineState {
  const cached = outsideCache.get(name);
  if (cached !== undefined) return cached;
  const state = { START_MENU: freshEngineForTest, ACT1: reachAct1, ACT2: reachAllSolved, ACT4: reachAct4 }[name]();
  expect(state.run.phase).toBe(name);
  expect(state.run.restartConfirmationVisible).toBe(false);
  outsideCache.set(name, state);
  return state;
}

const outsideStartArb: fc.Arbitrary<OutsideStart> = fc.constantFrom(...OUTSIDE_STARTS);

/** Like `flashbackActionArb`, plus the Reconstruct_Action and the board, to walk from ACT2 into ACT3. */
const outsideActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 8, arbitrary: fc.constant(pressReconstruct()) },
  { weight: 2, arbitrary: fc.constant(openDeductionBoard()) },
  { weight: 2, arbitrary: fc.constant(closeDeductionBoard()) },
  { weight: 30, arbitrary: flashbackActionArb },
);

/** The Actions that take ACT2 (every Conclusion solved) through the Rewind to an enabled Beat 4. */
const WALK_IN: readonly Action[] = [
  pressReconstruct(),
  confirmTestDeposit(),
  advanceBeat(),
  advanceBeat(),
  advanceBeat(),
  reportBeat4Presented(),
];

/**
 * A random part of the walk into Beat 4 (a no-op outside ACT2), a flashback-weighted
 * prefix and a sequenceArb tail.
 */
const outsideSequenceArb: fc.Arbitrary<Action[]> = fc
  .tuple(
    fc.integer({ min: 0, max: WALK_IN.length }),
    fc.array(outsideActionArb, { maxLength: 40, size: 'max' }),
    sequenceArb,
  )
  .map(([walked, prefix, tail]) => [...WALK_IN.slice(0, walked), ...prefix, ...tail]);

type OutsideSummary = { outsideStates: number; act3States: number; enabledStates: number };

/** The gate in a state when only the Engine's own Phase and Beat are known (no model). */
function gateFromState(state: EngineState): Gate {
  return state.run.phase === 'ACT3' && getBeat(state) === 4 ? { enabled: state.run.beat4Presented } : 'none';
}

function simulateOutside(name: OutsideStart, actions: readonly Action[]): OutsideSummary {
  const summary: OutsideSummary = { outsideStates: 0, act3States: 0, enabledStates: 0 };
  let state = outsideStartOf(name);
  expectGate(state, 'none');
  for (const action of actions) {
    state = dispatch(state, action).state;
    const gate = gateFromState(state);
    expectGate(state, gate);
    if (state.run.phase === 'ACT3') summary.act3States += 1;
    else summary.outsideStates += 1;
    if (gate !== 'none' && gate.enabled) summary.enabledStates += 1;
  }
  return summary;
}

describe('Property 24: Phone_Actions enable exactly on the Beat 4 gate', () => {
  it.each(STARTS)('the start state "$name" is an ACT3 state with the gate the model expects', (spec) => {
    const state = startOf(spec);
    expectGate(state, gateOf(initialFlash(spec)));
  });

  it.each(OUTSIDE_STARTS)('the start state in %s exposes no Phone_Actions', (name) => {
    expectGate(outsideStartOf(name), 'none');
  });

  test.prop([startArb, mixedSequenceArb], { numRuns: 200 })(
    'in ACT3 the Phone_Actions are enabled exactly on the Beat 4 gate, from every Beat and from the Consequence',
    (spec, actions) => {
      simulate(spec, actions);
    },
    60_000,
  );

  test.prop([outsideStartArb, outsideSequenceArb], { numRuns: 200 })(
    'outside ACT3 there are no Phone_Actions, and on the way into ACT3 the gate holds',
    (name, actions) => {
      simulateOutside(name, actions);
    },
    60_000,
  );

  it('the generated sequences meet every kind of state', () => {
    const samples = fc.sample(fc.tuple(startArb, mixedSequenceArb), { numRuns: 300, seed: 24 });
    const summaries = samples.map(([spec, actions]) => simulate(spec, actions));
    const count = (predicate: (summary: Summary) => boolean): number => summaries.filter(predicate).length;
    expect(count((s) => s.statesInBeats1To3 > 0)).toBeGreaterThanOrEqual(100);
    expect(count((s) => s.disabledStates > 0)).toBeGreaterThanOrEqual(60);
    expect(count((s) => s.enabledStates > 0)).toBeGreaterThanOrEqual(60);
    expect(count((s) => s.consequenceStates > 0)).toBeGreaterThanOrEqual(100);
    expect(count((s) => s.act4States > 0)).toBeGreaterThanOrEqual(80);
    expect(count((s) => s.restartConfirmationStates > 0)).toBeGreaterThanOrEqual(80);
    expect(count((s) => s.restarted)).toBeGreaterThanOrEqual(20);

    const outside = fc.sample(fc.tuple(outsideStartArb, outsideSequenceArb), { numRuns: 300, seed: 24 });
    const outsideSummaries = outside.map(([name, actions]) => simulateOutside(name, actions));
    const outsideCount = (predicate: (summary: OutsideSummary) => boolean): number =>
      outsideSummaries.filter(predicate).length;
    expect(outsideCount((s) => s.outsideStates > 0)).toBeGreaterThanOrEqual(200);
    // From ACT2 with every Conclusion solved, many sequences press Reconstruct and reach an enabled Beat 4.
    const fromAct2 = outside.flatMap(([name], index) => (name === 'ACT2' ? [outsideSummaries[index]] : []));
    expect(fromAct2.filter((s) => s !== undefined && s.act3States > 0).length).toBeGreaterThanOrEqual(50);
    expect(fromAct2.filter((s) => s !== undefined && s.enabledStates > 0).length).toBeGreaterThanOrEqual(15);
  }, 60_000);

  it('Beat 4 before the report exposes the three captions disabled, and the report enables them (R11.9)', () => {
    const before = startOf(BEAT4_UNREPORTED);
    expect(getPhoneActions(before)).toEqual({ enabled: false, actions: EXPECTED_ACTIONS });
    const { state } = applyAll(before, [reportBeat4Presented()]);
    expect(getPhoneActions(state)).toEqual({ enabled: true, actions: EXPECTED_ACTIONS });
  });

  it('no Phone_Actions in Beats 1 to 3, in the Consequence and outside ACT3 (R20.4)', () => {
    for (const spec of STARTS.filter((candidate) => candidate.beat !== 4)) {
      expect(getPhoneActions(startOf(spec))).toBeNull();
    }
    for (const name of OUTSIDE_STARTS) {
      expect(getPhoneActions(outsideStartOf(name))).toBeNull();
    }
  });

  it('a choice before the report or outside Beat 4 changes nothing, and the same choice after the report records (R11.3, R11.8)', () => {
    for (const spec of STARTS.filter((candidate) => candidate !== BEAT4_REPORTED)) {
      const state = startOf(spec);
      for (const phoneAction of PHONE_ACTIONS) {
        expect(dispatch(state, choose(phoneAction)).state).toBe(state);
      }
    }
    const { state } = applyAll(startOf(BEAT4_UNREPORTED), [choose('ANSWER'), reportBeat4Presented(), choose('ANSWER')]);
    expect(state.run.finalChoice).toBe('CHOICE_C');
  });
});
