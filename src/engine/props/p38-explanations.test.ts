// Feature: case-engine, Property 38: Beat explanations and the chosen Consequence only
// In every state of every sequence in ACT3, a Beat explanation Text_Key is exposed
// exactly for Beat 1 after Confirm, Beat 2 and Beat 3; none in Beat 4; and while the
// Consequence is exposed, only the Consequence of the recorded Final_Choice is exposed.
//
// **Validates: Requirements 10.10, 10.11, 10.12, 11.12, 11.14**
//
// How the test works:
//
// - Start states are ACT3 states built through the real reducer: Beat 1 (`reachAct3`),
//   Beat 4 before and after the presentation report (`reachBeat4`) and the Consequence
//   of each outcome (`reachConsequence`). The test asserts Phase ACT3 with no
//   Restart_Confirmation on each one, and that the model below agrees with it, before
//   it appends a sequence.
// - A small model written in this file, independent of the Engine, follows the exposed
//   Beat, the Confirm, the Beat 4 report and the Final_Choice from the Actions alone
//   (Confirm once in Beat 1; advance 2 to 3, 3 to 4 and 1 to 2 after Confirm; the report
//   and a choice only in Beat 4, a choice only after the report). It moves only while
//   the Phase is ACT3 with no Restart_Confirmation, and stops at a Restart.
// - In every ACT3 state the test collects every Text_Key the flashback Selectors expose
//   (Beat content, explanation, deposit result, Phone_Action captions, Consequence). The
//   exposed explanation keys must be exactly `beat.1.explanation` in Beat 1 after Confirm,
//   `beat.2.explanation` in Beat 2, `beat.3.explanation` in Beat 3 and none otherwise;
//   `beat.1.depositResult` is exposed in Beat 1 after Confirm and never elsewhere; and once
//   the model has a Final_Choice, the Consequence Selector and the exposed `consequence.*`
//   keys are exactly the title, text and money keys of that choice's outcome, with no key
//   of the other two outcomes (CHOICE_A bad, CHOICE_B neutral, CHOICE_C best).
// - Sequences are weighted towards the flashback Actions, mixed with Restart_Confirmation
//   Actions and `sequenceArb` noise. A separate example fails if the weighting stops
//   reaching each Beat, each explanation and each outcome.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import { reachAct3, reachBeat4, reachConsequence } from '../__fixtures__/reach';
import {
  advanceBeat,
  cancelRestart,
  choose,
  confirmTestDeposit,
  dispatch,
  getBeat,
  getBeatContentKeys,
  getConsequence,
  getPhoneActions,
  getTestDepositResult,
  proceedFromConsequence,
  reportBeat4Presented,
  requestRestart,
  type Action,
  type EngineState,
} from '../index';

type StartName =
  | 'BEAT_1'
  | 'BEAT_4_NOT_PRESENTED'
  | 'BEAT_4_PRESENTED'
  | 'CONSEQUENCE_A'
  | 'CONSEQUENCE_B'
  | 'CONSEQUENCE_C';

const startCache = new Map<StartName, EngineState>();

/** The start state a name stands for, built once through the reach helpers. */
function startState(name: StartName): EngineState {
  const cached = startCache.get(name);
  if (cached !== undefined) return cached;
  const built = ((): EngineState => {
    switch (name) {
      case 'BEAT_1':
        return reachAct3();
      case 'BEAT_4_NOT_PRESENTED':
        return reachBeat4(false);
      case 'BEAT_4_PRESENTED':
        return reachBeat4(true);
      case 'CONSEQUENCE_A':
        return reachConsequence('CHOICE_A');
      case 'CONSEQUENCE_B':
        return reachConsequence('CHOICE_B');
      case 'CONSEQUENCE_C':
        return reachConsequence('CHOICE_C');
    }
  })();
  startCache.set(name, built);
  return built;
}

const startNameArb: fc.Arbitrary<StartName> = fc.oneof(
  { weight: 4, arbitrary: fc.constant<StartName>('BEAT_1') },
  { weight: 2, arbitrary: fc.constant<StartName>('BEAT_4_NOT_PRESENTED') },
  { weight: 2, arbitrary: fc.constant<StartName>('BEAT_4_PRESENTED') },
  { weight: 1, arbitrary: fc.constantFrom<StartName>('CONSEQUENCE_A', 'CONSEQUENCE_B', 'CONSEQUENCE_C') },
);

type ChoiceName = 'CHOICE_A' | 'CHOICE_B' | 'CHOICE_C';

/** The Phone_Action to Final_Choice mapping of R11.6, written out. */
const CHOICE_OF = { TRANSFER: 'CHOICE_A', DECLINE: 'CHOICE_B', ANSWER: 'CHOICE_C' } as const;

/** The Consequence each Final_Choice must expose, key by key (R11.10, R11.14). */
const CONSEQUENCE_OF: Record<ChoiceName, { outcome: string; titleKey: string; textKey: string; moneyKey: string }> = {
  CHOICE_A: {
    outcome: 'bad',
    titleKey: 'consequence.bad.title',
    textKey: 'consequence.bad.text',
    moneyKey: 'consequence.bad.money',
  },
  CHOICE_B: {
    outcome: 'neutral',
    titleKey: 'consequence.neutral.title',
    textKey: 'consequence.neutral.text',
    moneyKey: 'consequence.neutral.money',
  },
  CHOICE_C: {
    outcome: 'best',
    titleKey: 'consequence.best.title',
    textKey: 'consequence.best.text',
    moneyKey: 'consequence.best.money',
  },
};

/** What the Beats and the choice look like from the Actions alone. */
type Model = { beat: 1 | 2 | 3 | 4 | null; confirmed: boolean; presented: boolean; choice: ChoiceName | null };

const MODEL_OF: Record<StartName, Model> = {
  BEAT_1: { beat: 1, confirmed: false, presented: false, choice: null },
  BEAT_4_NOT_PRESENTED: { beat: 4, confirmed: true, presented: false, choice: null },
  BEAT_4_PRESENTED: { beat: 4, confirmed: true, presented: true, choice: null },
  CONSEQUENCE_A: { beat: null, confirmed: true, presented: true, choice: 'CHOICE_A' },
  CONSEQUENCE_B: { beat: null, confirmed: true, presented: true, choice: 'CHOICE_B' },
  CONSEQUENCE_C: { beat: null, confirmed: true, presented: true, choice: 'CHOICE_C' },
};

/** One Action applied to the model, for an Action that reaches the flashback (R10.2, R10.3, R10.9, R11.1, R11.7). */
function modelStep(model: Model, action: Action): Model {
  switch (action.type) {
    case 'CONFIRM_TEST_DEPOSIT':
      return model.beat === 1 && !model.confirmed ? { ...model, confirmed: true } : model;
    case 'ADVANCE_BEAT':
      if (model.beat === 1) return model.confirmed ? { ...model, beat: 2 } : model;
      if (model.beat === 2) return { ...model, beat: 3 };
      if (model.beat === 3) return { ...model, beat: 4 };
      return model;
    case 'REPORT_BEAT4_PRESENTED':
      return model.beat === 4 && !model.presented ? { ...model, presented: true } : model;
    case 'CHOOSE':
      return model.beat === 4 && model.presented ? { ...model, beat: null, choice: CHOICE_OF[action.phoneAction] } : model;
    default:
      return model;
  }
}

/** The explanation key the model says must be exposed: none, or one (R10.10-R10.12). */
function expectedExplanations(model: Model): string[] {
  if (model.beat === 1 && model.confirmed) return ['beat.1.explanation'];
  if (model.beat === 2) return ['beat.2.explanation'];
  if (model.beat === 3) return ['beat.3.explanation'];
  return [];
}

/** Every Text_Key the flashback Selectors expose in this state. */
function exposedKeys(state: EngineState): string[] {
  const content = getBeatContentKeys(state);
  const deposit = getTestDepositResult(state);
  const phone = getPhoneActions(state);
  const consequence = getConsequence(state);
  return [
    ...(content === null ? [] : content.contentKeys),
    ...(content === null || content.explanationKey === null ? [] : [content.explanationKey]),
    ...(deposit === null ? [] : [deposit]),
    ...(phone === null ? [] : phone.actions.map((entry) => entry.captionKey)),
    ...(consequence === null ? [] : [consequence.titleKey, consequence.textKey, consequence.moneyKey]),
  ];
}

/** Mostly flashback Actions; a Restart_Confirmation and the whole alphabet now and then. */
const flashbackActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 4, arbitrary: fc.constant(confirmTestDeposit()) },
  { weight: 9, arbitrary: fc.constant(advanceBeat()) },
  { weight: 5, arbitrary: fc.constant(reportBeat4Presented()) },
  { weight: 6, arbitrary: fc.constantFrom(choose('TRANSFER'), choose('DECLINE'), choose('ANSWER')) },
  { weight: 3, arbitrary: fc.constant(proceedFromConsequence()) },
  { weight: 1, arbitrary: fc.constant(requestRestart()) },
  { weight: 2, arbitrary: fc.constant(cancelRestart()) },
  { weight: 3, arbitrary: actionArb },
);
const flashbackSequenceArb: fc.Arbitrary<Action[]> = fc.array(flashbackActionArb, { maxLength: 60, size: 'max' });

/** Weighted flashback runs, whole-alphabet runs, and a flashback run followed by a whole-alphabet run. */
const mixedSequenceArb: fc.Arbitrary<Action[]> = fc.oneof(
  { weight: 4, arbitrary: flashbackSequenceArb },
  { weight: 1, arbitrary: sequenceArb },
  {
    weight: 2,
    arbitrary: fc.tuple(flashbackSequenceArb, sequenceArb).map(([flashback, noise]) => [...flashback, ...noise]),
  },
);

type Tally = {
  beat1BeforeConfirm: number;
  beat1AfterConfirm: number;
  beat2: number;
  beat3: number;
  beat4: number;
  consequence: Record<ChoiceName, number>;
  explanationStates: number;
};
const noTally = (): Tally => ({
  beat1BeforeConfirm: 0,
  beat1AfterConfirm: 0,
  beat2: 0,
  beat3: 0,
  beat4: 0,
  consequence: { CHOICE_A: 0, CHOICE_B: 0, CHOICE_C: 0 },
  explanationStates: 0,
});

/** Checks Property 38 in one ACT3 state against the model. */
function checkState(state: EngineState, model: Model, tally: Tally): void {
  const keys = exposedKeys(state);
  const content = getBeatContentKeys(state);
  expect(getBeat(state), 'the exposed Beat').toBe(model.beat);

  // Beat explanations: exactly Beat 1 after Confirm, Beat 2 and Beat 3; none in Beat 4 (R10.10-R10.12).
  const explanations = keys.filter((key) => key.endsWith('.explanation'));
  expect(explanations, `explanation keys in Beat ${String(model.beat)}`).toEqual(expectedExplanations(model));
  expect(content === null, 'Beat content exposed exactly while a Beat is').toBe(model.beat === null);
  expect(content?.explanationKey ?? null).toEqual(expectedExplanations(model)[0] ?? null);
  if (explanations.length > 0) tally.explanationStates += 1;

  // The deposit result: with the Beat 1 explanation, after Confirm only (R10.2, R10.10).
  const deposit = model.beat === 1 && model.confirmed ? 'beat.1.depositResult' : null;
  expect(getTestDepositResult(state)).toBe(deposit);
  expect(keys.filter((key) => key === 'beat.1.depositResult')).toEqual(deposit === null ? [] : [deposit]);

  // The Consequence: the recorded choice's outcome and no other (R11.12, R11.14).
  const consequenceKeys = keys.filter((key) => key.startsWith('consequence.'));
  if (model.choice === null) {
    expect(getConsequence(state)).toBeNull();
    expect(consequenceKeys).toEqual([]);
  } else {
    const expected = CONSEQUENCE_OF[model.choice];
    expect(getConsequence(state)).toEqual(expected);
    expect(consequenceKeys).toEqual([expected.titleKey, expected.textKey, expected.moneyKey]);
    expect(explanations).toEqual([]);
    expect(getPhoneActions(state)).toBeNull();
    tally.consequence[model.choice] += 1;
  }

  if (model.beat === 1) tally[model.confirmed ? 'beat1AfterConfirm' : 'beat1BeforeConfirm'] += 1;
  else if (model.beat === 2) tally.beat2 += 1;
  else if (model.beat === 3) tally.beat3 += 1;
  else if (model.beat === 4) tally.beat4 += 1;
}

/** Asserts the start state, folds `actions`, and checks Property 38 in every ACT3 state on the way. */
function foldAndCheck(start: StartName, actions: readonly Action[], tally: Tally = noTally()): void {
  let state = startState(start);
  expect(state.run.phase).toBe('ACT3');
  expect(state.run.restartConfirmationVisible).toBe(false);
  let model: Model | null = MODEL_OF[start];
  checkState(state, model, tally);
  for (const action of actions) {
    const before = state;
    state = dispatch(before, action).state;
    if (model === null || state.run.runId !== before.run.runId) {
      model = null; // a Restart builds a new Run (P6, P22)
      continue;
    }
    if (before.run.phase === 'ACT3' && !before.run.restartConfirmationVisible) model = modelStep(model, action);
    if (state.run.phase === 'ACT3') checkState(state, model, tally);
  }
}

describe('Property 38: Beat explanations and the chosen Consequence only', () => {
  it.each<StartName>(Object.keys(MODEL_OF) as StartName[])('the %s start state is in ACT3 and agrees with the model', (name) => {
    const state = startState(name);
    expect(state.run.phase).toBe('ACT3');
    expect(state.run.restartConfirmationVisible).toBe(false);
    checkState(state, MODEL_OF[name], noTally());
  });

  test.prop([startNameArb, mixedSequenceArb], { numRuns: 300 })(
    'every ACT3 state exposes the explanation of its Beat and only the chosen Consequence',
    (start, actions) => {
      foldAndCheck(start, actions);
    },
    30_000,
  );

  test.prop([startNameArb, sequenceArb], { numRuns: 100 })(
    'the same holds over sequences of the whole alphabet',
    (start, actions) => {
      foldAndCheck(start, actions);
    },
    30_000,
  );

  it('the weighted sequences reach every Beat, each explanation and each outcome', () => {
    const tally = noTally();
    for (const [start, actions] of fc.sample(fc.tuple(startNameArb, mixedSequenceArb), { numRuns: 300, seed: 38 })) {
      foldAndCheck(start, actions, tally);
    }
    expect(tally.beat1BeforeConfirm).toBeGreaterThanOrEqual(700);
    expect(tally.beat1AfterConfirm).toBeGreaterThanOrEqual(250);
    expect(tally.beat2).toBeGreaterThanOrEqual(250);
    expect(tally.beat3).toBeGreaterThanOrEqual(150);
    expect(tally.beat4).toBeGreaterThanOrEqual(1000);
    for (const choice of ['CHOICE_A', 'CHOICE_B', 'CHOICE_C'] as const) {
      expect(tally.consequence[choice], choice).toBeGreaterThanOrEqual(250);
    }
    expect(tally.explanationStates).toBeGreaterThanOrEqual(600);
  });

  it('the model and the Engine agree on a hand-made Beat 1 to Beat 4 walk', () => {
    const tally = noTally();
    const walk = [confirmTestDeposit(), advanceBeat(), advanceBeat(), advanceBeat(), reportBeat4Presented(), choose('ANSWER')];
    foldAndCheck('BEAT_1', walk, tally);
    expect(tally).toMatchObject({ beat1BeforeConfirm: 1, beat1AfterConfirm: 1, beat2: 1, beat3: 1, beat4: 2 });
    expect(tally.consequence).toEqual({ CHOICE_A: 0, CHOICE_B: 0, CHOICE_C: 1 });
  });
});
