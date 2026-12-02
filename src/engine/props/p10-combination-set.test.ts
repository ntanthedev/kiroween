// Feature: case-engine, Property 10: Combination evaluation is set-based and rejects unknown entries
// From the same state, any permutation, or duplication of entries, of a
// Combination whose entries are all clue IDs of Case_Data gives the same
// Run_State. Adding an entry that is not a clue ID of Case_Data to any
// Combination leaves Run_State unchanged, including the Wrong_Combination
// count, and emits no Engine_Event. Example: with CLUE_03 and CLUE_04
// collected, DED_02 unsolved and no Wrong_Combination, [CLUE_03, CLUE_04,
// CLUE_99] changes nothing, and [CLUE_04, CLUE_03, CLUE_04] solves DED_02 with
// the count still 0.
//
// **Validates: Requirements 2.6, 8.2, 8.11**
//
// How the test works:
//
// - Start states are ACT2 states with no Restart_Confirmation, from three
//   sources: all seven clues collected with any solved subset (solved in any
//   order) and up to three Wrong_Combinations; a random run of ACT1
//   interactions followed by opening the board and a few submissions, so the
//   collected clues vary; and a random `sequenceArb` prefix that ends in ACT1 or
//   ACT2. The test asserts the Phase and the missing Restart_Confirmation on
//   every start state before it dispatches anything.
// - Set-based evaluation: a raw list of clue IDs (random, with repeats, or one
//   of the exact required sets and wrong sets of Case #01) is paired with a
//   rearrangement of the same set: shuffled, with repeats added, with or
//   without its own repeats removed. The state and events after each variant
//   must equal the state and events after the sorted, duplicate-free list,
//   which this test builds itself with a `Set`.
// - Unknown entries: one to three entries that are not clue IDs (CLUE_99,
//   wrong case, spaces, other ID families, object-prototype names, arbitrary
//   strings) are inserted at arbitrary positions of a raw list. The Action must
//   leave the very same Run_State and emit nothing, even when the list without
//   the unknown entries would have solved a Conclusion or counted a
//   Wrong_Combination. A non-vacuity example checks that such lists occur often.
// - The two examples of the design are checked from the state they describe:
//   only CLUE_03 and CLUE_04 collected.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case01 } from '../../cases';
import { sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAct1, reachAllClues, reachSolved } from '../__fixtures__/reach';
import {
  checkDomain,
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

const knownClueArb = fc.constantFrom(...CLUE_LIST);

/** Known clue IDs only: random lists with repeats, or one of the exact required or wrong sets. */
const baseCombinationArb: fc.Arbitrary<string[]> = fc.oneof(
  { weight: 3, arbitrary: fc.array(knownClueArb, { maxLength: 8 }) },
  { weight: 3, arbitrary: fc.constantFrom(...REQUIRED_SETS, ...WRONG_SETS).map((set) => [...set]) },
);

/**
 * A raw list and a second list with the same set of entries: shuffled, with
 * repeats added and, half of the time, with the first list's own repeats removed.
 */
const equivalentPairArb: fc.Arbitrary<[string[], string[]]> = baseCombinationArb.chain((first) =>
  fc
    .tuple(
      fc.boolean(),
      first.length === 0
        ? fc.constant<string[]>([])
        : fc.array(fc.constantFrom(...first), { maxLength: 6 }),
    )
    .chain(([dedupe, extra]) => {
      const pool = [...(dedupe ? new Set(first) : first), ...extra];
      return fc.tuple(
        fc.constant(first),
        fc.shuffledSubarray(pool, { minLength: pool.length, maxLength: pool.length }),
      );
    }),
);

/** Entries that are not clue IDs of Case #01. */
const unknownEntryArb: fc.Arbitrary<string> = fc.oneof(
  {
    weight: 4,
    arbitrary: fc.constantFrom(
      'CLUE_99',
      'CLUE_00',
      'CLUE_08',
      'CLUE_1',
      'clue_01',
      ' CLUE_01',
      'CLUE_01 ',
      'OBJ_01',
      'DED_01',
      '',
      '__proto__',
      'constructor',
      'toString',
      'hasOwnProperty',
    ),
  },
  { weight: 1, arbitrary: fc.string().filter((entry) => !CLUE_LIST.includes(entry)) },
);

type Insertion = { entry: string; at: number };

const insertionsArb: fc.Arbitrary<Insertion[]> = fc.array(
  fc.record({ entry: unknownEntryArb, at: fc.nat() }),
  { minLength: 1, maxLength: 3 },
);

/** `base` with each unknown entry inserted at `at` modulo the length so far. */
function withUnknownEntries(base: readonly string[], insertions: readonly Insertion[]): string[] {
  const raw = [...base];
  for (const { entry, at } of insertions) raw.splice(at % (raw.length + 1), 0, entry);
  return raw;
}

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

const isBoardOpen = (state: EngineState): boolean =>
  state.run.phase === 'ACT2' && !state.run.restartConfirmationVisible;

/** The precondition of Property 10, asserted on every start state. */
function expectBoardOpen(state: EngineState): void {
  expect(state.run.phase).toBe('ACT2');
  expect(state.run.restartConfirmationVisible).toBe(false);
}

/** Opens the board from ACT1 (as the player does) or keeps an open board. */
const withBoardOpen = (state: EngineState): EngineState =>
  state.run.phase === 'ACT1' ? dispatch(state, openDeductionBoard()).state : state;

const boardStartArb: fc.Arbitrary<EngineState> = fc.oneof(
  // All seven clues, any solved subset in any order, then up to three Wrong_Combinations.
  fc
    .tuple(
      fc.shuffledSubarray([...DED_LIST], { minLength: 0, maxLength: 3 }),
      fc.array(fc.constantFrom(...WRONG_SETS), { maxLength: 3 }),
    )
    .map(
      ([order, wrongs]) =>
        applyAll(reachSolved(order, reachAllClues()), wrongs.map(submitCombination)).state,
    ),
  // A random run of ACT1 interactions, then the board and a few submissions.
  fc
    .tuple(
      fc.array(investigationArb, { maxLength: 40, size: 'max' }),
      fc.array(baseCombinationArb, { maxLength: 6 }),
    )
    .map(
      ([prefix, submissions]) =>
        applyAll(withBoardOpen(applyAll(reachAct1(), prefix).state), submissions.map(submitCombination))
          .state,
    ),
  // Any random prefix that leaves the Run in ACT1 or ACT2 with no Restart_Confirmation.
  sequenceArb
    .map((prefix) => applyAll(reachAct1(), prefix).state)
    .filter(
      (state) =>
        !state.run.restartConfirmationVisible && (state.run.phase === 'ACT1' || state.run.phase === 'ACT2'),
    )
    .map(withBoardOpen),
).filter(isBoardOpen);

/** What one dispatched Combination did to a start state. */
type Effect = 'SOLVED' | 'WRONG' | 'NO_CHANGE';
function effectOf(start: EngineState, raw: readonly string[]): Effect {
  const next = dispatch(start, submitCombination(raw)).state;
  if (next.run.solvedConclusions.length > start.run.solvedConclusions.length) return 'SOLVED';
  if (next.run.wrongCombinations > start.run.wrongCombinations) return 'WRONG';
  return 'NO_CHANGE';
}

describe('Property 10: combination evaluation is set-based and rejects unknown entries', () => {
  test.prop([boardStartArb, equivalentPairArb], { numRuns: 400 })(
    'a permutation or duplication of a known-ID Combination gives the same state and events',
    (start, [first, second]) => {
      expectBoardOpen(start);
      const canonical = [...new Set(first)].sort();
      const expected = dispatch(start, submitCombination(canonical));
      for (const raw of [first, second]) {
        const result = dispatch(start, submitCombination(raw));
        expect(result.state).toEqual(expected.state);
        expect(result.events).toEqual(expected.events);
      }
    },
  );

  test.prop([boardStartArb, baseCombinationArb, insertionsArb], { numRuns: 400 })(
    'an entry that is not a clue ID leaves the state unchanged, the count included, and emits nothing',
    (start, base, insertions) => {
      expectBoardOpen(start);
      const result = dispatch(start, submitCombination(withUnknownEntries(base, insertions)));
      expect(result.state).toEqual(start);
      expect(result.state.run.wrongCombinations).toBe(start.run.wrongCombinations);
      expect(result.events).toEqual([]);
    },
  );

  it('the start states cover several clue counts, solved sets and Wrong_Combination counts', () => {
    const starts = fc.sample(boardStartArb, { numRuns: 300, seed: 10 });
    expect(starts.every(isBoardOpen)).toBe(true);
    const collectedCounts = new Set(starts.map((state) => state.run.collectedClues.length));
    expect(collectedCounts.size).toBeGreaterThanOrEqual(4);
    expect(starts.filter((state) => state.run.collectedClues.length === 7).length).toBeGreaterThanOrEqual(60);
    expect(starts.filter((state) => state.run.solvedConclusions.length > 0).length).toBeGreaterThanOrEqual(40);
    expect(starts.filter((state) => state.run.wrongCombinations > 0).length).toBeGreaterThanOrEqual(40);
  });

  it('the rearranged pairs differ as lists and give solved, wrong and unchanged outcomes', () => {
    const cases = fc.sample(fc.tuple(boardStartArb, equivalentPairArb), { numRuns: 300, seed: 10 });
    const rearranged = cases.filter(
      ([, [first, second]]) => new Set(first).size >= 2 && first.join() !== second.join(),
    );
    expect(rearranged.length).toBeGreaterThanOrEqual(100);
    const effects = cases.map(([start, [first]]) => effectOf(start, first));
    expect(effects.filter((effect) => effect === 'SOLVED').length).toBeGreaterThanOrEqual(15);
    expect(effects.filter((effect) => effect === 'WRONG').length).toBeGreaterThanOrEqual(30);
    expect(effects.filter((effect) => effect === 'NO_CHANGE').length).toBeGreaterThanOrEqual(30);
  });

  it('the unknown entries are added to lists that would have solved a Conclusion or counted a Wrong_Combination', () => {
    const cases = fc.sample(fc.tuple(boardStartArb, baseCombinationArb), { numRuns: 300, seed: 10 });
    const effects = cases.map(([start, base]) => effectOf(start, base));
    expect(effects.filter((effect) => effect === 'SOLVED').length).toBeGreaterThanOrEqual(15);
    expect(effects.filter((effect) => effect === 'WRONG').length).toBeGreaterThanOrEqual(30);
  });

  describe('the example of the design: CLUE_03 and CLUE_04 collected, DED_02 unsolved, no Wrong_Combination', () => {
    const exampleStart = (): EngineState =>
      applyAll(reachAct1(), [examineObj03(), checkDomain(), openDeductionBoard()]).state;

    it('starts from the state the example describes', () => {
      const start = exampleStart();
      expectBoardOpen(start);
      expect(start.run.collectedClues).toEqual(['CLUE_03', 'CLUE_04']);
      expect(start.run.solvedConclusions).toEqual([]);
      expect(start.run.wrongCombinations).toBe(0);
    });

    it('[CLUE_03, CLUE_04, CLUE_99] changes nothing and emits nothing', () => {
      const start = exampleStart();
      const result = dispatch(start, submitCombination(['CLUE_03', 'CLUE_04', 'CLUE_99']));
      expect(result.state).toBe(start);
      expect(result.state.run.wrongCombinations).toBe(0);
      expect(result.state.run.solvedConclusions).toEqual([]);
      expect(result.events).toEqual([]);
    });

    it('[CLUE_04, CLUE_03, CLUE_04] solves DED_02 with the count still 0, like [CLUE_03, CLUE_04]', () => {
      const start = exampleStart();
      const result = dispatch(start, submitCombination(['CLUE_04', 'CLUE_03', 'CLUE_04']));
      expect(result.state.run.solvedConclusions).toEqual(['DED_02']);
      expect(result.state.run.wrongCombinations).toBe(0);
      expect(result.events).toEqual([]);
      expect(result.state).toEqual(dispatch(start, submitCombination(['CLUE_03', 'CLUE_04'])).state);
    });

    it('an unknown entry stops a combination that would count as wrong from being counted', () => {
      const start = applyAll(reachAct1(), [examineObj03(), checkDomain(), pickUpLoanNote(), openDeductionBoard()])
        .state;
      expect(dispatch(start, submitCombination(['CLUE_02', 'CLUE_03'])).state.run.wrongCombinations).toBe(1);
      for (const raw of [
        ['CLUE_02', 'CLUE_03', 'CLUE_99'],
        ['CLUE_99', 'CLUE_02', 'CLUE_03'],
        ['CLUE_02', 'CLUE_99', 'CLUE_03', 'CLUE_02'],
        ['CLUE_99'],
        ['clue_03', 'CLUE_04'],
      ]) {
        const result = dispatch(start, submitCombination(raw));
        expect(result.state).toBe(start);
        expect(result.events).toEqual([]);
      }
    });
  });
});
