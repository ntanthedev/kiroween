// Feature: case-engine, Property 2: Reconstruct availability and the fixed chain
// For every one of the six solve orders of DED_01-DED_03, interleaved with
// arbitrary other Actions including closing and reopening the Deduction_Board,
// the Reconstruct_Action is available exactly when the Phase is ACT2, all three
// Conclusions are solved and no Rewind has happened, and the exposed
// Conclusion_Chain is always DED_01, DED_02, DED_03.
//
// **Validates: Requirements 8.6, 8.7, 9.1, 9.2, 9.3, 9.6, 9.9**
//
// How the test works:
//
// - The first property starts in ACT1 with all seven clues collected. A solve
//   order (one of the six permutations) is interleaved with a random sequence,
//   either `sequenceArb` or one weighted towards the board and the
//   Reconstruct_Action so the Rewind is reached often: at three cut points of
//   that sequence the program opens the board and submits the exact clue list
//   of the next Conclusion of the order, so the random Actions land before,
//   between and after the solves. Because `sequenceArb` also holds Restarts, a
//   Run can end early; the checks hold in every state, so a Restart only
//   shortens the interesting part.
// - The second property starts in ACT2 with all three Conclusions solved, in
//   each of the six orders, and appends the same kinds of random sequences, so
//   closing and reopening the board, the Rewind and Restarts are exercised from
//   a state where the Reconstruct_Action is available.
// - After every Action both properties check the state against a model written
//   here from the property's own words: availability is `phase === 'ACT2'`, three
//   Conclusions solved, no Rewind. The model reads only plain state fields. It is
//   compared with `getReconstruct`, with `getConclusionChain` (literal Text_Keys
//   in DED order, `null` unless ACT2 and all three solved) and with what a
//   PRESS_RECONSTRUCT really does when it is dispatched from that state: the
//   Rewind (ACT3, Beat 1, one SCARE_05) when available, nothing at all when not.
//   While a Restart_Confirmation is exposed a press does nothing (R15.11), which
//   the model includes. The Rewind may only come from such a press.
// - Examples walk each of the six orders one Conclusion at a time and check the
//   board after each step (R8.6, R8.7, R9.3), and the ACT1 case (R9.9).
// - A non-vacuity test counts how often the sampled programs reach the states
//   the property is about.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAllClues, reachSolved } from '../__fixtures__/reach';
import {
  closeDeductionBoard,
  dispatch,
  getConclusionChain,
  getReconstruct,
  getSolvedCount,
  openDeductionBoard,
  pressReconstruct,
  submitCombination,
  type Action,
  type DedId,
  type EngineEvent,
  type EngineState,
} from '../index';

/** The winning Combination of each Conclusion (the requiredClues of Case #01). */
const WINNING: Readonly<Record<DedId, readonly string[]>> = {
  DED_01: ['CLUE_01', 'CLUE_05', 'CLUE_06'],
  DED_02: ['CLUE_03', 'CLUE_04'],
  DED_03: ['CLUE_02', 'CLUE_07'],
};

/** The six orders in which the three Conclusions can be solved. */
const SOLVE_ORDERS: readonly (readonly DedId[])[] = [
  ['DED_01', 'DED_02', 'DED_03'],
  ['DED_01', 'DED_03', 'DED_02'],
  ['DED_02', 'DED_01', 'DED_03'],
  ['DED_02', 'DED_03', 'DED_01'],
  ['DED_03', 'DED_01', 'DED_02'],
  ['DED_03', 'DED_02', 'DED_01'],
];
const solveOrderArb = fc.constantFrom(...SOLVE_ORDERS);

/** The chain the board must expose once all three are solved, whatever the solve order. */
const EXPECTED_CHAIN = [
  { ded: 'DED_01', headingKey: 'ded.DED_01.heading', textKey: 'ded.DED_01.text' },
  { ded: 'DED_02', headingKey: 'ded.DED_02.heading', textKey: 'ded.DED_02.text' },
  { ded: 'DED_03', headingKey: 'ded.DED_03.heading', textKey: 'ded.DED_03.text' },
];
const LEAD_LINE_KEY = 'reconstruct.leadLine';

/** Opens the board and submits the exact Combination of `ded`, as one step of a solve order. */
const solveStep = (ded: DedId): Action[] => [openDeductionBoard(), submitCombination([...WINNING[ded]])];

/**
 * `noise` with the three solve steps of `order` placed at the three cut points,
 * in order. A cut point past the end of `noise` is clamped to its end.
 */
function interleave(order: readonly DedId[], noise: readonly Action[], cuts: readonly number[]): Action[] {
  const at = [...cuts].sort((a, b) => a - b).map((cut) => Math.min(cut, noise.length));
  const program: Action[] = [];
  let from = 0;
  order.forEach((ded, index) => {
    program.push(...noise.slice(from, at[index]), ...solveStep(ded));
    from = at[index];
  });
  program.push(...noise.slice(from));
  return program;
}

/**
 * Mostly the Actions that matter to the property: pressing the Reconstruct_Action
 * and closing or reopening the board, with the whole alphabet now and then.
 */
const boardActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 3, arbitrary: fc.constant(pressReconstruct()) },
  { weight: 3, arbitrary: fc.constantFrom(openDeductionBoard(), closeDeductionBoard()) },
  { weight: 1, arbitrary: actionArb },
);
const boardSequenceArb: fc.Arbitrary<Action[]> = fc.array(boardActionArb, { maxLength: 60, size: 'max' });

/** The generic sequence, or one weighted towards the board and the Reconstruct_Action. */
const noiseArb: fc.Arbitrary<Action[]> = fc.oneof(sequenceArb, boardSequenceArb);

const programArb: fc.Arbitrary<Action[]> = fc
  .tuple(solveOrderArb, noiseArb, fc.tuple(fc.nat(60), fc.nat(60), fc.nat(60)))
  .map(([order, noise, cuts]) => interleave(order, noise, cuts));

/** The property's own words, over plain state fields. */
const modelAvailable = (state: EngineState): boolean =>
  state.run.phase === 'ACT2' && state.run.solvedConclusions.length === 3 && !state.run.rewindHappened;

type Tally = {
  steps: number;
  availableInBoard: number;
  reopenedAvailable: number;
  partialInBoard: number;
  allSolvedInAct1: number;
  rewinds: number;
  pressesAfterRewind: number;
};
const noTally = (): Tally => ({
  steps: 0,
  availableInBoard: 0,
  reopenedAvailable: 0,
  partialInBoard: 0,
  allSolvedInAct1: 0,
  rewinds: 0,
  pressesAfterRewind: 0,
});

/** The five facts of Property 2, checked in one state. */
function checkState(state: EngineState, tally: Tally): void {
  const { phase, solvedConclusions, restartConfirmationVisible } = state.run;
  const available = modelAvailable(state);
  tally.steps += 1;

  // The Reconstruct_Action as the board exposes it (R9.1, R9.2, R9.9).
  const view = getReconstruct(state);
  if (phase === 'ACT2') {
    expect(view).toEqual({ available, leadLineKey: LEAD_LINE_KEY });
  } else {
    expect(view).toBeNull();
  }

  // The Conclusion_Chain: all three in DED order, only on the board with all three solved (R9.3, R9.6).
  const chain = getConclusionChain(state);
  if (phase === 'ACT2' && solvedConclusions.length === 3) {
    expect(chain).toEqual(EXPECTED_CHAIN);
  } else {
    expect(chain).toBeNull();
  }
  expect(getSolvedCount(state)).toBe(solvedConclusions.length);

  // What a press really does from this state.
  const pressed = dispatch(state, pressReconstruct());
  if (available && !restartConfirmationVisible) {
    expect(pressed.state.run.phase).toBe('ACT3');
    expect(pressed.state.run.beat).toBe(1);
    expect(pressed.state.run.rewindHappened).toBe(true);
    expect(pressed.state.run.solvedConclusions).toEqual(solvedConclusions);
    const scare: EngineEvent = {
      kind: 'SCARE',
      scare: 'SCARE_05',
      id: { runId: state.run.runId, seq: state.run.nextSeq },
    };
    expect(pressed.events).toEqual([scare]);
  } else {
    expect(pressed).toEqual({ state, events: [] });
  }

  if (phase === 'ACT2' && available) tally.availableInBoard += 1;
  if (phase === 'ACT2' && solvedConclusions.length >= 1 && solvedConclusions.length <= 2) tally.partialInBoard += 1;
  if (phase === 'ACT1' && solvedConclusions.length === 3 && !state.run.rewindHappened) tally.allSolvedInAct1 += 1;
}

/** Folds `actions` from `start`, checking the property in the start state and after every Action. */
function foldAndCheck(start: EngineState, actions: readonly Action[], tally: Tally = noTally()): EngineState {
  let state = start;
  checkState(state, tally);
  for (const action of actions) {
    const before = state;
    const result = dispatch(before, action);
    state = result.state;
    const sameRun = state.run.runId === before.run.runId;

    if (sameRun) {
      // The Rewind comes only from a press that the model calls available (R9.4, R9.5).
      const worked =
        action.type === 'PRESS_RECONSTRUCT' && modelAvailable(before) && !before.run.restartConfirmationVisible;
      expect(state.run.rewindHappened).toBe(before.run.rewindHappened || worked);
      if (worked) tally.rewinds += 1;
      if (action.type === 'PRESS_RECONSTRUCT' && before.run.rewindHappened) tally.pressesAfterRewind += 1;
      // Closing then reopening the board keeps the Reconstruct_Action available (R9.7 shape).
      if (
        action.type === 'OPEN_DEDUCTION_BOARD' &&
        before.run.phase === 'ACT1' &&
        modelAvailable(state) &&
        before.run.solvedConclusions.length === 3
      ) {
        tally.reopenedAvailable += 1;
      }
    } else {
      // A Restart builds a Fresh_Run: nothing solved, no Rewind.
      expect(state.run.solvedConclusions).toEqual([]);
      expect(state.run.rewindHappened).toBe(false);
    }
    checkState(state, tally);
  }
  return state;
}

describe('Property 2: Reconstruct availability and the fixed chain', () => {
  it('the start states meet the preconditions', () => {
    const allClues = reachAllClues();
    expect(allClues.run.phase).toBe('ACT1');
    expect(allClues.run.restartConfirmationVisible).toBe(false);
    expect(allClues.run.collectedClues).toHaveLength(7);
    for (const order of SOLVE_ORDERS) {
      const solved = reachSolved(order);
      expect(solved.run.phase).toBe('ACT2');
      expect(solved.run.restartConfirmationVisible).toBe(false);
      expect(solved.run.solvedConclusions).toEqual(['DED_01', 'DED_02', 'DED_03']);
      expect(solved.run.rewindHappened).toBe(false);
    }
  });

  test.prop([programArb], { numRuns: 300 })(
    'any solve order interleaved with random Actions keeps availability and the chain exact',
    (program) => {
      foldAndCheck(reachAllClues(), program);
    },
    30_000,
  );

  test.prop([solveOrderArb, noiseArb], { numRuns: 200 })(
    'from the board with all three solved, random Actions keep availability and the chain exact',
    (order, actions) => {
      const start = reachSolved(order);
      expect(start.run.phase).toBe('ACT2');
      expect(start.run.restartConfirmationVisible).toBe(false);
      foldAndCheck(start, actions);
    },
    30_000,
  );

  it('the sampled programs reach the states the property is about', () => {
    const tally = noTally();
    for (const program of fc.sample(programArb, { numRuns: 300, seed: 2 })) {
      foldAndCheck(reachAllClues(), program, tally);
    }
    for (const [order, actions] of fc.sample(fc.tuple(solveOrderArb, noiseArb), { numRuns: 200, seed: 22 })) {
      foldAndCheck(reachSolved(order), actions, tally);
    }
    expect(tally.availableInBoard).toBeGreaterThanOrEqual(1000);
    expect(tally.partialInBoard).toBeGreaterThanOrEqual(200);
    expect(tally.allSolvedInAct1).toBeGreaterThanOrEqual(100);
    expect(tally.reopenedAvailable).toBeGreaterThanOrEqual(30);
    expect(tally.rewinds).toBeGreaterThanOrEqual(50);
    expect(tally.pressesAfterRewind).toBeGreaterThanOrEqual(50);
  });

  describe.each(SOLVE_ORDERS)('solving in the order %s, %s, %s', (first, second, third) => {
    const order = [first, second, third];

    it('keeps ACT2 with the Reconstruct_Action unavailable until the third Conclusion, then exposes the chain in DED order (R8.6, R8.7, R9.2, R9.3)', () => {
      let state = reachAllClues();
      const steps = [first, second, third];
      steps.forEach((ded, index) => {
        state = applyAll(state, solveStep(ded)).state;
        expect(state.run.phase).toBe('ACT2');
        expect(getSolvedCount(state)).toBe(index + 1);
        if (index < 2) {
          expect(getReconstruct(state)).toEqual({ available: false, leadLineKey: LEAD_LINE_KEY });
          expect(getConclusionChain(state)).toBeNull();
          expect(dispatch(state, pressReconstruct())).toEqual({ state, events: [] });
        }
      });
      expect(getReconstruct(state)).toEqual({ available: true, leadLineKey: LEAD_LINE_KEY });
      expect(getConclusionChain(state)).toEqual(EXPECTED_CHAIN);
      expect(state.run.solvedConclusions).toEqual(['DED_01', 'DED_02', 'DED_03']);
    });

    it('presses once into ACT3 Beat 1 with one SCARE_05, and the chain is gone with the board (R9.1, R9.4, R9.5)', () => {
      const board = reachSolved(order);
      const { state, events } = dispatch(board, pressReconstruct());
      expect(state.run.phase).toBe('ACT3');
      expect(state.run.beat).toBe(1);
      expect(state.run.rewindHappened).toBe(true);
      expect(events).toEqual([{ kind: 'SCARE', scare: 'SCARE_05', id: { runId: 0, seq: board.run.nextSeq } }]);
      expect(getReconstruct(state)).toBeNull();
      expect(getConclusionChain(state)).toBeNull();
      expect(dispatch(state, pressReconstruct())).toEqual({ state, events: [] });
    });

    it('is unavailable in ACT1 after closing the board, and available again after reopening it (R9.9, R9.7)', () => {
      const board = reachSolved(order);
      const closed = dispatch(board, closeDeductionBoard()).state;
      expect(closed.run.phase).toBe('ACT1');
      expect(getReconstruct(closed)).toBeNull();
      expect(getConclusionChain(closed)).toBeNull();
      expect(dispatch(closed, pressReconstruct())).toEqual({ state: closed, events: [] });

      const reopened = dispatch(closed, openDeductionBoard()).state;
      expect(reopened.run.phase).toBe('ACT2');
      expect(getReconstruct(reopened)).toEqual({ available: true, leadLineKey: LEAD_LINE_KEY });
      expect(getConclusionChain(reopened)).toEqual(EXPECTED_CHAIN);
    });
  });
});
