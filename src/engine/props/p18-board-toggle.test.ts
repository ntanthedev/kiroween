// Feature: case-engine, Property 18: Opening and closing the board preserves investigation state
// From any state with Phase ACT1 and no Restart_Confirmation exposed, appending
// k >= 1 pairs of opening and closing the Deduction_Board returns the Phase to
// ACT1 and leaves the collected clues, solved Conclusions, Wrong_Combinations
// and Scored_Facts unchanged.
//
// **Validates: Requirements 3.7, 3.13, 8.9**
//
// How the test works:
//
// - Start states are ACT1 states with no Restart_Confirmation, from three
//   sources: a random run of ACT1 interactions from `reachAct1()`; all seven
//   clues collected, a solved subset in any order and up to three
//   Wrong_Combinations, then the board closed; and a random `sequenceArb` prefix
//   that happens to end in ACT1. The test asserts the Phase and the missing
//   Restart_Confirmation on every start state before it dispatches anything.
// - Pairs only: k OPEN_DEDUCTION_BOARD, CLOSE_DEDUCTION_BOARD pairs. After each
//   opening the Run equals the start Run with Phase ACT2 and nothing else
//   changed; after each closing the whole Engine state equals the start state,
//   and no Engine_Event was emitted. The collected clues, solved Conclusions,
//   Wrong_Combination count and the Scored_Facts (Leaflet_Read, tab 2 anomalies,
//   Officer_Findings, Mistaken_Transfer, Final_Choice) are also compared by name.
// - Pairs with submissions: each pair submits up to three Combinations while the
//   board is open (exact required sets, wrong sets, random lists, lists with an
//   unknown entry), so the solved set and the count can change between the
//   opening and the closing. Closing must give the Run just before it with
//   only the Phase changed; that Run differs from the Run before the pair only
//   in the solved set and the count. The collected clues and the Scored_Facts
//   stay as at the start, the solved set only grows, and reopening the board shows
//   the same solved set and count.
// - A non-vacuity example fails if the generators stop producing start states
//   with clues, solved Conclusions and Wrong_Combinations, or stop changing the
//   solved set and the count between an opening and a closing.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case01 } from '../../cases';
import { sequenceArb } from '../__fixtures__/arbitraries';
import {
  applyAll,
  reachAct1,
  reachAllClues,
  reachAllSolved,
  reachSolved,
  reachTrap,
  type ActiveTrapState,
} from '../__fixtures__/reach';
import {
  checkDomain,
  closeDeductionBoard,
  closeObj01Closeup,
  closeVerify,
  closeWarning,
  dispatch,
  examineObj03,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressTransfer,
  readLeaflet,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type DedId,
  type EngineState,
} from '../index';

/** The seven clue IDs of Case #01, written out. */
const CLUE_LIST: readonly string[] = [
  'CLUE_01',
  'CLUE_02',
  'CLUE_03',
  'CLUE_04',
  'CLUE_05',
  'CLUE_06',
  'CLUE_07',
];
const DED_LIST: readonly DedId[] = ['DED_01', 'DED_02', 'DED_03'];

/** The requiredClues of the three Conclusions of Case #01 (script section 7). */
const REQUIRED_SETS: readonly (readonly string[])[] = [
  ['CLUE_01', 'CLUE_05', 'CLUE_06'],
  ['CLUE_03', 'CLUE_04'],
  ['CLUE_02', 'CLUE_07'],
];

/** Sets of known clues that equal no Conclusion: pairs, a strict subset, a superset. */
const WRONG_SETS: readonly (readonly string[])[] = [
  ['CLUE_01', 'CLUE_02'],
  ['CLUE_03', 'CLUE_05'],
  ['CLUE_01', 'CLUE_05'],
  ['CLUE_03', 'CLUE_04', 'CLUE_07'],
  CLUE_LIST,
];

/** One Combination: exact required sets, wrong sets, random lists, and lists with an unknown entry. */
const combinationArb: fc.Arbitrary<string[]> = fc.oneof(
  { weight: 3, arbitrary: fc.constantFrom(...REQUIRED_SETS).map((set) => [...set]) },
  { weight: 3, arbitrary: fc.constantFrom(...WRONG_SETS).map((set) => [...set]) },
  { weight: 2, arbitrary: fc.array(fc.constantFrom(...CLUE_LIST), { maxLength: 8 }) },
  { weight: 1, arbitrary: fc.constantFrom<string[]>(['CLUE_03', 'CLUE_04', 'CLUE_99'], ['CLUE_99']) },
);

/** ACT1 interactions that never leave ACT1: they only collect clues and move the phone and TRAP_01. */
const investigationArb: fc.Arbitrary<Action> = fc.constantFrom<Action>(
  openObj01Closeup(),
  closeObj01Closeup(),
  pickUpLoanNote(),
  readLeaflet(),
  examineObj03(),
  checkDomain(),
  markTab2Anomaly('SIX_FINGER'),
  markTab2Anomaly('CERT_TEXT'),
  openPhone(),
  submitPin(case01.phonePin),
  submitPin('0000'),
  openThread(1),
  openThread(2),
  xrayThread1(),
  pressTransfer(),
  closeWarning(),
  closeVerify(),
  markOfficerFinding('INSIGNIA'),
  markOfficerFinding('NAMEPLATE'),
  markOfficerFinding('ACCOUNT'),
);

/** The precondition of Property 18. */
const isAct1WithoutConfirmation = (state: EngineState): boolean =>
  state.run.phase === 'ACT1' && !state.run.restartConfirmationVisible;

function expectAct1WithoutConfirmation(state: EngineState): void {
  expect(state.run.phase).toBe('ACT1');
  expect(state.run.restartConfirmationVisible).toBe(false);
}

const act1StartArb: fc.Arbitrary<EngineState> = fc
  .oneof(
    // A random run of ACT1 interactions.
    fc
      .array(investigationArb, { maxLength: 40, size: 'max' })
      .map((prefix) => applyAll(reachAct1(), prefix).state),
    // All seven clues, a solved subset in any order, up to three Wrong_Combinations, board closed.
    fc
      .tuple(
        fc.shuffledSubarray([...DED_LIST], { minLength: 0, maxLength: 3 }),
        fc.array(fc.constantFrom(...WRONG_SETS), { maxLength: 3 }),
      )
      .map(
        ([order, wrongs]) =>
          applyAll(reachSolved(order, reachAllClues()), [
            ...wrongs.map(submitCombination),
            closeDeductionBoard(),
          ]).state,
      ),
    // TRAP_01 active after a Mistaken_Transfer or not, then more ACT1 interactions.
    fc
      .tuple(
        fc.constantFrom<[ActiveTrapState, boolean]>(
          ['FLOODING', false],
          ['FLOODING', true],
          ['WARNING', true],
          ['CALM', true],
        ),
        fc.array(investigationArb, { maxLength: 40, size: 'max' }),
      )
      .map(([[trap, mistaken], prefix]) => applyAll(reachTrap(trap, mistaken), prefix).state),
    // Any random prefix that ends in ACT1.
    sequenceArb.map((prefix) => applyAll(reachAct1(), prefix).state),
  )
  .filter(isAct1WithoutConfirmation);

/** `k` pairs of opening and closing the Deduction_Board. */
const pairs = (k: number): Action[] =>
  Array.from({ length: k }, () => [openDeductionBoard(), closeDeductionBoard()]).flat();

/** The collected clues and the Scored_Facts: no Combination changes them. */
const unchangedFacts = (state: EngineState) => ({
  phase: state.run.phase,
  collectedClues: state.run.collectedClues,
  leafletRead: state.run.leafletRead,
  tab2: state.run.tab2,
  officerFindings: state.run.officerFindings,
  mistakenTransfer: state.run.mistakenTransfer,
  finalChoice: state.run.finalChoice,
});

/** What the board holds: the solved Conclusions and the Wrong_Combination count. */
const boardFacts = (state: EngineState) => ({
  solvedConclusions: state.run.solvedConclusions,
  wrongCombinations: state.run.wrongCombinations,
});

/** The submissions made while the board is open, one list per opening. */
const roundsArb: fc.Arbitrary<string[][][]> = fc.array(fc.array(combinationArb, { maxLength: 3 }), {
  minLength: 1,
  maxLength: 5,
});

describe('Property 18: opening and closing the board preserves investigation state', () => {
  test.prop([act1StartArb, fc.integer({ min: 1, max: 6 })], { numRuns: 300 })(
    'k pairs of opening and closing the board return to ACT1 and change nothing',
    (start, k) => {
      expectAct1WithoutConfirmation(start);
      let current = start;
      for (let pair = 0; pair < k; pair += 1) {
        const opened = dispatch(current, openDeductionBoard());
        expect(opened.state.run).toEqual({ ...current.run, phase: 'ACT2' });
        expect(opened.state.prefs).toEqual(start.prefs);
        expect(opened.events).toEqual([]);
        const closed = dispatch(opened.state, closeDeductionBoard());
        expect(closed.state).toEqual(start);
        expect(closed.events).toEqual([]);
        current = closed.state;
      }
      const whole = applyAll(start, pairs(k));
      expect(whole.state).toEqual(start);
      expect(whole.events).toEqual([]);
      expect(unchangedFacts(whole.state)).toEqual(unchangedFacts(start));
      expect(boardFacts(whole.state)).toEqual(boardFacts(start));
    },
  );

  test.prop([act1StartArb, roundsArb], { numRuns: 300 })(
    'pairs with Combinations submitted in between keep the clues and the Scored_Facts, and the board keeps its solved set and count',
    (start, rounds) => {
      expectAct1WithoutConfirmation(start);
      let current = start;
      for (const round of rounds) {
        const opened = dispatch(current, openDeductionBoard()).state;
        expect(opened.run).toEqual({ ...current.run, phase: 'ACT2' });
        const board = applyAll(opened, round.map((combination) => submitCombination(combination)));
        expect(board.state.run.phase).toBe('ACT2');
        const closed = dispatch(board.state, closeDeductionBoard());
        expect(closed.events).toEqual([]);
        // Closing keeps everything the board had and only returns the Phase to ACT1.
        expect(closed.state.run).toEqual({ ...board.state.run, phase: 'ACT1' });
        // Against the Run before the pair, only the solved set and the count may differ.
        expect(closed.state.run).toEqual({
          ...current.run,
          solvedConclusions: board.state.run.solvedConclusions,
          wrongCombinations: board.state.run.wrongCombinations,
        });
        // Reopening shows the solved set and count the board closed with.
        const reopened = dispatch(closed.state, openDeductionBoard()).state;
        expect(reopened.run.solvedConclusions).toEqual(closed.state.run.solvedConclusions);
        expect(reopened.run.wrongCombinations).toBe(closed.state.run.wrongCombinations);
        current = closed.state;
      }
      expectAct1WithoutConfirmation(current);
      expect(unchangedFacts(current)).toEqual(unchangedFacts(start));
      expect(start.run.solvedConclusions.every((ded) => current.run.solvedConclusions.includes(ded))).toBe(true);
      expect(current.run.wrongCombinations).toBeGreaterThanOrEqual(start.run.wrongCombinations);
    },
  );

  it('the start states cover several clue counts, solved sets and Wrong_Combination counts', () => {
    const starts = fc.sample(act1StartArb, { numRuns: 300, seed: 18 });
    expect(starts.every(isAct1WithoutConfirmation)).toBe(true);
    expect(new Set(starts.map((state) => state.run.collectedClues.length)).size).toBeGreaterThanOrEqual(5);
    expect(starts.filter((state) => state.run.collectedClues.length === 7).length).toBeGreaterThanOrEqual(40);
    expect(starts.filter((state) => state.run.solvedConclusions.length > 0).length).toBeGreaterThanOrEqual(30);
    expect(starts.filter((state) => state.run.wrongCombinations > 0).length).toBeGreaterThanOrEqual(30);
    expect(starts.filter((state) => state.run.mistakenTransfer).length).toBeGreaterThanOrEqual(30);
  });

  it('the submissions between an opening and a closing often change the solved set or the count', () => {
    const cases = fc.sample(fc.tuple(act1StartArb, roundsArb), { numRuns: 300, seed: 18 });
    let rounds = 0;
    let solvedChanged = 0;
    let wrongChanged = 0;
    for (const [start, startRounds] of cases) {
      const first = startRounds[0];
      if (first === undefined) continue;
      rounds += 1;
      const board = applyAll(
        dispatch(start, openDeductionBoard()).state,
        first.map((combination) => submitCombination(combination)),
      ).state;
      if (board.run.solvedConclusions.length > start.run.solvedConclusions.length) solvedChanged += 1;
      if (board.run.wrongCombinations > start.run.wrongCombinations) wrongChanged += 1;
    }
    expect(rounds).toBe(300);
    expect(solvedChanged).toBeGreaterThanOrEqual(20);
    expect(wrongChanged).toBeGreaterThanOrEqual(40);
  });

  describe('examples', () => {
    it('the board opens and closes with no clue collected (R3.7, R3.13)', () => {
      const start = reachAct1();
      expect(start.run.collectedClues).toEqual([]);
      const opened = dispatch(start, openDeductionBoard()).state;
      expect(opened.run.phase).toBe('ACT2');
      expect(dispatch(opened, closeDeductionBoard()).state).toEqual(start);
    });

    it('closing keeps a solved Conclusion and the Wrong_Combination count, and reopening shows them (R8.9)', () => {
      const board = applyAll(reachSolved(['DED_03']), [
        submitCombination(['CLUE_01', 'CLUE_02']),
        submitCombination(['CLUE_01', 'CLUE_05']),
      ]).state;
      expect(board.run.solvedConclusions).toEqual(['DED_03']);
      expect(board.run.wrongCombinations).toBe(2);
      const closed = dispatch(board, closeDeductionBoard()).state;
      expect(closed.run.phase).toBe('ACT1');
      expect(closed.run.solvedConclusions).toEqual(['DED_03']);
      expect(closed.run.wrongCombinations).toBe(2);
      expect(closed.run.collectedClues).toEqual(board.run.collectedClues);
      const reopened = dispatch(closed, openDeductionBoard()).state;
      expect(reopened).toEqual(board);
    });

    it('closing the board with all three Conclusions solved does not rewind (R3.13)', () => {
      const solved = reachAllSolved();
      const closed = dispatch(solved, closeDeductionBoard()).state;
      expect(closed.run.phase).toBe('ACT1');
      expect(closed.run.rewindHappened).toBe(false);
      expect(closed.run.solvedConclusions).toEqual(['DED_01', 'DED_02', 'DED_03']);
      expect(applyAll(closed, pairs(3)).state).toEqual(closed);
    });
  });
});
