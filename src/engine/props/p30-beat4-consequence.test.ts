// Feature: case-engine, Property 30: Beat 4 and Consequence are never both exposed
// In every state of every sequence, Beat 4 and the Consequence are never both exposed.
// Once a Final_Choice is recorded, no Beat is exposed for the rest of the Run, the
// Consequence is exposed while the Phase is ACT3, and every later choice or
// advance-beat Action leaves Run_State unchanged.
//
// **Validates: Requirements 10.4, 10.5, 11.1, 11.2, 11.12**
//
// How the test works:
//
// - Start states are ACT3 states built through the real reducer: Beat 1 (`reachAct3`),
//   Beat 4 before and after the presentation report (`reachBeat4`) and the Consequence
//   of each outcome (`reachConsequence`). The test asserts Phase ACT3 with no
//   Restart_Confirmation on each one before it appends a sequence.
// - Sequences are weighted towards the flashback Actions (Confirm, advance-beat, the
//   Beat 4 report, the three choices, proceed) with a little Restart_Confirmation and
//   whole-alphabet noise, or are plain `sequenceArb` runs, or a flashback run followed
//   by `sequenceArb`. A separate example fails if the weighting stops reaching Beat 4,
//   a choice made from each start, and Actions after the choice.
// - In every state (the start and the state after each Action) the exposure rules are
//   read through the public Selectors: `getPhoneActions` and `getConsequence` are never
//   both non-null; `getBeat` is null whenever `getConsequence` is non-null; in ACT3
//   exactly one of "a Beat" and "the Consequence" is exposed; while Beat 4 is exposed
//   the officer message, Minh's call and the three captions are exposed (R10.5).
// - After every Action of the same Run (a Restart makes a new Run), the Final_Choice
//   recorded before is still recorded, no Beat is exposed, the Phase is still ACT3
//   unless the Action is the proceed, and CHOOSE and ADVANCE_BEAT leave the whole
//   state unchanged with no event (R11.2). ADVANCE_BEAT in Beat 4 does too (R10.4). A
//   CHOOSE that meets R11.1 (Beat 4, presented, no choice, no Restart_Confirmation)
//   records the choice, hides Beat 4 and exposes the Consequence in ACT3.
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
  getFinalChoice,
  getPhoneActions,
  getTestDepositResult,
  proceedFromConsequence,
  reportBeat4Presented,
  requestRestart,
  type Action,
  type EngineEvent,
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

/** The Phone_Action to Final_Choice mapping of R11.6, written out. */
const CHOICE_OF = { TRANSFER: 'CHOICE_A', DECLINE: 'CHOICE_B', ANSWER: 'CHOICE_C' } as const;

/** The three Phone_Actions with their caption keys, in the order of the Beat 4 screen (R10.5, R11.6). */
const PHONE_ACTIONS = [
  { phoneAction: 'TRANSFER', choice: 'CHOICE_A', captionKey: 'choice.CHOICE_A.caption' },
  { phoneAction: 'DECLINE', choice: 'CHOICE_B', captionKey: 'choice.CHOICE_B.caption' },
  { phoneAction: 'ANSWER', choice: 'CHOICE_C', captionKey: 'choice.CHOICE_C.caption' },
];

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
  states: number;
  beat4Exposed: number;
  consequenceExposed: Record<'CHOICE_A' | 'CHOICE_B' | 'CHOICE_C', number>;
  acceptedChoose: Record<StartName, number>;
  laterChoose: number;
  laterAdvance: number;
  beat4Advance: number;
  afterProceed: number;
};
const noTally = (): Tally => ({
  states: 0,
  beat4Exposed: 0,
  consequenceExposed: { CHOICE_A: 0, CHOICE_B: 0, CHOICE_C: 0 },
  acceptedChoose: {
    BEAT_1: 0,
    BEAT_4_NOT_PRESENTED: 0,
    BEAT_4_PRESENTED: 0,
    CONSEQUENCE_A: 0,
    CONSEQUENCE_B: 0,
    CONSEQUENCE_C: 0,
  },
  laterChoose: 0,
  laterAdvance: 0,
  beat4Advance: 0,
  afterProceed: 0,
});

/** The exposure rules that must hold in every state (R10.5, R11.1, R11.12). */
function checkExposure(state: EngineState, tally: Tally): void {
  const { run } = state;
  const beat = getBeat(state);
  const consequence = getConsequence(state);
  const phoneActions = getPhoneActions(state);
  tally.states += 1;

  // Never both (R11.12), through the Selectors and in the raw fields.
  expect(beat === 4 && consequence !== null, 'Beat 4 and the Consequence are both exposed').toBe(false);
  expect(phoneActions !== null && consequence !== null, 'Phone_Actions and the Consequence are both exposed').toBe(false);
  expect(run.beat !== null && run.finalChoice !== null, 'run.beat and run.finalChoice are both set').toBe(false);

  if (consequence !== null) {
    expect(beat).toBeNull();
    expect(getBeatContentKeys(state)).toBeNull();
    expect(getTestDepositResult(state)).toBeNull();
    tally.consequenceExposed[run.finalChoice as 'CHOICE_A' | 'CHOICE_B' | 'CHOICE_C'] += 1;
  }

  // In ACT3 exactly one of a Beat and the Consequence is exposed (R10.1, R11.1, R11.12).
  if (run.phase === 'ACT3') {
    expect(beat !== null, `ACT3 with beat ${String(run.beat)} and finalChoice ${String(run.finalChoice)}`).toBe(
      consequence === null,
    );
  }

  // While Beat 4 is exposed, so are the officer message, Minh's call and the three Phone_Actions (R10.5).
  if (beat === 4) {
    tally.beat4Exposed += 1;
    expect(getBeatContentKeys(state)?.contentKeys).toEqual(['beat.4.officerMessage', 'beat.4.incomingCall']);
    expect(phoneActions?.actions).toEqual(PHONE_ACTIONS);
  }
}

/** The rules about what one Action may do, from `before` to `after` (R10.4, R11.1, R11.2). */
function checkStep(
  start: StartName,
  before: EngineState,
  action: Action,
  after: EngineState,
  events: readonly EngineEvent[],
  tally: Tally,
): void {
  if (after.run.runId !== before.run.runId) return; // a Restart builds a new Run (P6, P22)
  const exposesChoice =
    before.run.phase === 'ACT3' &&
    !before.run.restartConfirmationVisible &&
    before.run.beat === 4 &&
    before.run.beat4Presented &&
    before.run.finalChoice === null;

  if (before.run.finalChoice !== null) {
    // The Final_Choice stays, no Beat comes back, and the Consequence stays exposed in ACT3 (R11.1, R11.12).
    expect(after.run.finalChoice).toBe(before.run.finalChoice);
    expect(after.run.beat).toBeNull();
    expect(getBeat(after)).toBeNull();
    if (before.run.phase === 'ACT3' && action.type !== 'PROCEED_FROM_CONSEQUENCE') {
      expect(after.run.phase).toBe('ACT3');
      expect(getConsequence(after)).not.toBeNull();
    }
    if (after.run.phase === 'ACT4') tally.afterProceed += 1;
    // A later choice or advance-beat Action changes nothing (R11.2, R10.4).
    if (action.type === 'CHOOSE' || action.type === 'ADVANCE_BEAT') {
      expect(after).toEqual(before);
      expect(events).toEqual([]);
      if (action.type === 'CHOOSE') tally.laterChoose += 1;
      else tally.laterAdvance += 1;
    }
  }

  // Advance-beat in Beat 4 does not end it (R10.4).
  if (action.type === 'ADVANCE_BEAT' && before.run.beat === 4 && before.run.phase === 'ACT3') {
    expect(after).toEqual(before);
    expect(events).toEqual([]);
    tally.beat4Advance += 1;
  }

  // A choice that meets R11.1 records the Final_Choice and swaps Beat 4 for the Consequence in ACT3.
  if (action.type === 'CHOOSE' && exposesChoice) {
    tally.acceptedChoose[start] += 1;
    expect(after.run.phase).toBe('ACT3');
    expect(getFinalChoice(after)).toBe(CHOICE_OF[action.phoneAction]);
    expect(getBeat(after)).toBeNull();
    expect(getPhoneActions(after)).toBeNull();
    expect(getConsequence(after)).not.toBeNull();
  }
}

/** Asserts the start state meets the precondition, then folds `actions` and checks Property 30 on the way. */
function foldAndCheck(start: StartName, actions: readonly Action[], tally: Tally = noTally()): void {
  let state = startState(start);
  expect(state.run.phase).toBe('ACT3');
  expect(state.run.restartConfirmationVisible).toBe(false);
  checkExposure(state, tally);
  for (const action of actions) {
    const before = state;
    const { state: after, events } = dispatch(before, action);
    checkStep(start, before, action, after, events, tally);
    checkExposure(after, tally);
    state = after;
  }
}

describe('Property 30: Beat 4 and Consequence are never both exposed', () => {
  it.each<[StartName, number | null, boolean | null]>([
    ['BEAT_1', 1, null],
    ['BEAT_4_NOT_PRESENTED', 4, false],
    ['BEAT_4_PRESENTED', 4, true],
    ['CONSEQUENCE_A', null, null],
    ['CONSEQUENCE_B', null, null],
    ['CONSEQUENCE_C', null, null],
  ])('the %s start state is in ACT3 with the expected Beat', (name, beat, presented) => {
    const { run } = startState(name);
    expect(run.phase).toBe('ACT3');
    expect(run.restartConfirmationVisible).toBe(false);
    expect(run.beat).toBe(beat);
    if (presented !== null) expect(run.beat4Presented).toBe(presented);
    expect(run.finalChoice === null).toBe(beat !== null);
  });

  test.prop([startNameArb, mixedSequenceArb], { numRuns: 300 })(
    'Beat 4 and the Consequence are never both exposed, and nothing re-exposes a Beat after the choice',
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

  it('the weighted sequences reach Beat 4, a choice from each start, each outcome and Actions after the choice', () => {
    const tally = noTally();
    for (const [start, actions] of fc.sample(fc.tuple(startNameArb, mixedSequenceArb), { numRuns: 300, seed: 30 })) {
      foldAndCheck(start, actions, tally);
    }
    expect(tally.beat4Exposed).toBeGreaterThanOrEqual(1000);
    for (const outcome of ['CHOICE_A', 'CHOICE_B', 'CHOICE_C'] as const) {
      expect(tally.consequenceExposed[outcome], outcome).toBeGreaterThanOrEqual(250);
    }
    expect(tally.acceptedChoose.BEAT_1).toBeGreaterThanOrEqual(20);
    expect(tally.acceptedChoose.BEAT_4_NOT_PRESENTED).toBeGreaterThanOrEqual(20);
    expect(tally.acceptedChoose.BEAT_4_PRESENTED).toBeGreaterThanOrEqual(20);
    expect(tally.laterChoose).toBeGreaterThanOrEqual(300);
    expect(tally.laterAdvance).toBeGreaterThanOrEqual(400);
    expect(tally.beat4Advance).toBeGreaterThanOrEqual(200);
    expect(tally.afterProceed).toBeGreaterThanOrEqual(1000);
  });

  it('a choice in a presented Beat 4 swaps Beat 4 for the Consequence of that choice, and nothing swaps it back (R11.1, R11.2)', () => {
    const beat4 = reachBeat4(true);
    expect(getBeat(beat4)).toBe(4);
    expect(getConsequence(beat4)).toBeNull();
    const chosen = dispatch(beat4, choose('DECLINE')).state;
    expect(chosen.run.phase).toBe('ACT3');
    expect(getBeat(chosen)).toBeNull();
    expect(getPhoneActions(chosen)).toBeNull();
    expect(getConsequence(chosen)).toMatchObject({ outcome: 'neutral' });
    for (const action of [advanceBeat(), choose('TRANSFER'), choose('ANSWER'), choose('DECLINE'), reportBeat4Presented()]) {
      expect(dispatch(chosen, action)).toEqual({ state: chosen, events: [] });
    }
  });
});
