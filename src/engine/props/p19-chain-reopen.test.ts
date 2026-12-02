// Feature: case-engine, Property 19: The chain and Reconstruct survive reopening the board
// From any state with Phase ACT2, no Restart_Confirmation exposed, all three
// Conclusions solved and no Rewind, closing the Deduction_Board gives the
// Reconstruct Stage with the Reconstruct_Action unavailable, and reopening it
// exposes the Conclusion_Chain and an available Reconstruct_Action again.
//
// **Validates: Requirements 9.7, 9.8, 9.9**
//
// How the test works:
//
// - The start states come from `reachSolved`: ACT2 with all seven clues
//   collected and DED_01, DED_02 and DED_03 solved in each of the six possible
//   orders. The test asserts the precondition on every start state (ACT2, all
//   three solved, no Rewind, no Restart_Confirmation) before it appends a
//   generated sequence.
// - The sequence is folded through the pure reducer. The start state and every
//   state the fold passes through that still meets the precondition is a
//   "state with the precondition": the generated Actions may close and reopen
//   the board, change a Preference, expose and cancel the Restart_Confirmation,
//   press the Reconstruct_Action (that ends the precondition) and so on. In each
//   such state the test closes the board and reopens it, k = 1..3 times in a row:
//   - After the close: Phase ACT1, the Reconstruct Stage with its objective
//     pointing to the board (R9.8), the Reconstruct_Action unavailable (the
//     Selector returns its Unavailable_Result outside ACT2, and pressing it
//     changes nothing and emits no event, R9.9), and nothing else changed.
//   - After the reopen: the very same Run_State as before the close (equal
//     `runId`, `seq` and every field), the Conclusion_Chain with the three
//     cards in DED order and the Reconstruct_Action available (R9.7); pressing it
//     then does the Rewind, so "available" is not only what the Selector says.
// - Expected values are literals: the chain's Text_Keys, the Stage keys and the
//   lead-line key are written out here, not read from the Engine.
// - A separate example fails if the generated sequences stop reaching such
//   states after at least one generated Action, and after a board close and
//   reopen that the sequence itself made.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { sequenceArb } from '../__fixtures__/arbitraries';
import { reachSolved } from '../__fixtures__/reach';
import {
  closeDeductionBoard,
  dispatch,
  getConclusionChain,
  getPhase,
  getReconstruct,
  getStage,
  openDeductionBoard,
  pressReconstruct,
  type Action,
  type DedId,
  type EngineState,
} from '../index';

/** The six orders in which a player can solve the three Conclusions (R8.6). */
const ORDERS: readonly (readonly DedId[])[] = [
  ['DED_01', 'DED_02', 'DED_03'],
  ['DED_01', 'DED_03', 'DED_02'],
  ['DED_02', 'DED_01', 'DED_03'],
  ['DED_02', 'DED_03', 'DED_01'],
  ['DED_03', 'DED_01', 'DED_02'],
  ['DED_03', 'DED_02', 'DED_01'],
];

/** The Conclusion_Chain whatever the solve order: DED_01, DED_02, DED_03 (R9.3, R9.6). */
const CHAIN = [
  { ded: 'DED_01', headingKey: 'ded.DED_01.heading', textKey: 'ded.DED_01.text' },
  { ded: 'DED_02', headingKey: 'ded.DED_02.heading', textKey: 'ded.DED_02.text' },
  { ded: 'DED_03', headingKey: 'ded.DED_03.heading', textKey: 'ded.DED_03.text' },
];

/** The precondition of Property 19, stated from Run_State fields. */
const hasPrecondition = (state: EngineState): boolean =>
  state.run.phase === 'ACT2' &&
  !state.run.restartConfirmationVisible &&
  state.run.solvedConclusions.join() === 'DED_01,DED_02,DED_03' &&
  !state.run.rewindHappened;

/**
 * Closes the board and reopens it `rounds` times from `state`, which has the
 * precondition, and checks every statement of Property 19 on the way.
 */
function closeAndReopen(state: EngineState, rounds: number): void {
  let current = state;
  for (let round = 0; round < rounds; round += 1) {
    const closed = dispatch(current, closeDeductionBoard());
    expect(closed.events).toEqual([]);
    expect(getPhase(closed.state)).toBe('ACT1');
    // Closing keeps the Run as it is, apart from the Phase (R8.9).
    expect(closed.state.run).toEqual({ ...current.run, phase: 'ACT1' });
    // The Reconstruct Stage points back to the board (R9.8) ...
    expect(getStage(closed.state)).toEqual({
      stage: 'reconstruct',
      objectiveKey: 'hud.stage.reconstruct.objective',
      questionKey: 'hud.stage.reconstruct.question',
    });
    // ... and the Reconstruct_Action is unavailable in ACT1 (R9.9).
    expect(getReconstruct(closed.state)).toBeNull();
    expect(getConclusionChain(closed.state)).toBeNull();
    expect(dispatch(closed.state, pressReconstruct())).toEqual({ state: closed.state, events: [] });

    const reopened = dispatch(closed.state, openDeductionBoard());
    expect(reopened.events).toEqual([]);
    expect(getPhase(reopened.state)).toBe('ACT2');
    // The same Run_State, including `runId` and `seq`.
    expect(reopened.state).toEqual(current);
    expect(getConclusionChain(reopened.state)).toEqual(CHAIN);
    expect(getReconstruct(reopened.state)).toEqual({ available: true, leadLineKey: 'reconstruct.leadLine' });
    current = reopened.state;
  }
  // "Available" also means the Rewind happens: ACT3, Beat 1, recorded once (R9.4).
  const pressed = dispatch(current, pressReconstruct());
  expect(pressed.state.run).toMatchObject({ phase: 'ACT3', beat: 1, rewindHappened: true });
}

type Tally = {
  /** States with the precondition that were checked, the start states included. */
  checked: number;
  /** ... reached after at least one generated Action. */
  checkedAfterAction: number;
  /** ... reached after the generated Actions closed the board and opened it again. */
  checkedAfterOwnReopen: number;
  /** Folds whose last state no longer has the precondition (Rewind, Restart, ...). */
  endedWithoutPrecondition: number;
};
const noTally = (): Tally => ({
  checked: 0,
  checkedAfterAction: 0,
  checkedAfterOwnReopen: 0,
  endedWithoutPrecondition: 0,
});

/** Folds `actions` from `start` and checks Property 19 in every state that has the precondition. */
function foldAndCheck(
  start: EngineState,
  actions: readonly Action[],
  rounds: number,
  tally: Tally = noTally(),
): void {
  expect(hasPrecondition(start)).toBe(true);
  let state = start;
  let steps = 0;
  let closedByPlayer = false;
  let reopenedByPlayer = false;
  const visit = (): void => {
    if (!hasPrecondition(state)) return;
    tally.checked += 1;
    if (steps > 0) tally.checkedAfterAction += 1;
    if (reopenedByPlayer) tally.checkedAfterOwnReopen += 1;
    closeAndReopen(state, rounds);
  };
  visit();
  for (const action of actions) {
    const before = state.run.phase;
    state = dispatch(state, action).state;
    steps += 1;
    if (before === 'ACT2' && state.run.phase === 'ACT1') closedByPlayer = true;
    if (closedByPlayer && before === 'ACT1' && state.run.phase === 'ACT2') reopenedByPlayer = true;
    visit();
  }
  if (!hasPrecondition(state)) tally.endedWithoutPrecondition += 1;
}

describe('Property 19: the chain and Reconstruct survive reopening the board', () => {
  it.each(ORDERS.map((order) => ({ order })))(
    'the start state solved in the order $order is in ACT2 with all three solved and no Rewind',
    ({ order }) => {
      const start = reachSolved(order);
      expect(start.run.phase).toBe('ACT2');
      expect(start.run.restartConfirmationVisible).toBe(false);
      expect(start.run.solvedConclusions).toEqual(['DED_01', 'DED_02', 'DED_03']);
      expect(start.run.rewindHappened).toBe(false);
      expect(hasPrecondition(start)).toBe(true);
    },
  );

  test.prop([fc.constantFrom(...ORDERS), fc.integer({ min: 1, max: 3 })], { numRuns: 100 })(
    'closing and reopening the board from each start state exposes the chain and an available Reconstruct_Action',
    (order, rounds) => {
      closeAndReopen(reachSolved(order), rounds);
    },
  );

  test.prop([fc.constantFrom(...ORDERS), sequenceArb, fc.integer({ min: 1, max: 3 })], { numRuns: 300 })(
    'the same holds in every state with the precondition that a generated sequence passes through',
    (order, actions, rounds) => {
      foldAndCheck(reachSolved(order), actions, rounds);
    },
    30_000,
  );

  it('the generated sequences keep reaching states with the precondition, after Actions and after their own reopen', () => {
    const tally = noTally();
    const samples = fc.sample(fc.tuple(fc.constantFrom(...ORDERS), sequenceArb, fc.integer({ min: 1, max: 3 })), {
      numRuns: 200,
      seed: 19,
    });
    for (const [order, actions, rounds] of samples) foldAndCheck(reachSolved(order), actions, rounds, tally);
    expect(tally.checkedAfterAction).toBeGreaterThanOrEqual(1000);
    expect(tally.checkedAfterOwnReopen).toBeGreaterThanOrEqual(20);
    expect(tally.endedWithoutPrecondition).toBeGreaterThanOrEqual(70);
  });

  it('a Rewind ends the precondition: no board to reopen, and the Reconstruct_Action stays unavailable (R9.5)', () => {
    const start = reachSolved(['DED_01', 'DED_02', 'DED_03']);
    const rewound = dispatch(start, pressReconstruct());
    expect(rewound.state.run.phase).toBe('ACT3');
    expect(hasPrecondition(rewound.state)).toBe(false);
    expect(getReconstruct(rewound.state)).toBeNull();
    expect(dispatch(rewound.state, openDeductionBoard())).toEqual({ state: rewound.state, events: [] });
    expect(dispatch(rewound.state, pressReconstruct())).toEqual({ state: rewound.state, events: [] });
  });
});
