// Feature: case-engine, Property 21: Hint tier and wrong-combination count never decrease
// For any sequence, take in order the H requests of one Run made while all seven clues are collected and at least one Conclusion is unsolved: the Hint_Tier computed at each such request (Conclusion_Question below Pair_Highlight below Full_Highlight) is never lower than the Hint_Tier computed at the previous such request, and the Wrong_Combination count never decreases within a Run. The property is about the computed Hint_Tier, not the Current_Hint, which can be cleared.
//
// **Validates: Requirements 12.2, 12.4, 12.6, 12.8**
//
// How the test works:
//
// - The start state is `reachAllClues()`: ACT1, all seven clues collected, no
//   Restart_Confirmation, no Wrong_Combination. The test asserts that before it
//   appends a generated sequence.
// - The sequence is folded Action by Action through the pure reducer. The checker
//   follows the Run by its Run_Identity (`getRunIdentity`): a Restart starts a new
//   Run, which forgets the earlier tier, and Wrong_Combinations count from zero.
// - Within one Run, after every Action the Wrong_Combination count
//   (`getWrongCombinationCount`) must be at least what it was before.
// - A "qualifying request" is an H request that the Engine accepts (ACT1 or ACT2,
//   no Restart_Confirmation) while all seven clues are collected and at least one
//   Conclusion is unsolved. The computed tier is observed through the Hint that
//   `getCurrentHint` returns right after the request: Conclusion_Question is 0,
//   Pair_Highlight 1 and Full_Highlight 2, and any other kind fails the test. The
//   tier of each qualifying request must be at least the tier of the previous one
//   in the same Run. Clearing the Current_Hint between two requests does not
//   matter, because the tier is read from each request's own result.
// - Two generators feed the checker. `sequenceArb` is the shared alphabet. The
//   inline `tierStoryArb` is built from segments weighted towards H, wrong and
//   valid Combinations, the board, and a "restart and collect everything again"
//   macro, so the count and the tier climb, the Conclusions get solved and later
//   Runs reach qualifying requests too.
// - A non-vacuity test shows the weighted sequences reach all three tiers, rising
//   tiers, rising counts, solved Conclusions and more than one Run with
//   qualifying requests.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAllClues, restartTo } from '../__fixtures__/reach';
import {
  acceptCase,
  cancelRestart,
  checkDomain,
  closeDeductionBoard,
  closeObj01Closeup,
  closeVerify,
  dispatch,
  examineObj03,
  getClueCount,
  getCurrentHint,
  getRunIdentity,
  getWrongCombinationCount,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  requestHint,
  requestRestart,
  confirmRestart,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type EngineState,
  type Phase,
} from '../index';

const ALL_CLUES = ['CLUE_01', 'CLUE_02', 'CLUE_03', 'CLUE_04', 'CLUE_05', 'CLUE_06', 'CLUE_07'] as const;
const REQUIRED: readonly (readonly string[])[] = [
  ['CLUE_01', 'CLUE_05', 'CLUE_06'],
  ['CLUE_03', 'CLUE_04'],
  ['CLUE_02', 'CLUE_07'],
];
const HINT_PHASES: readonly Phase[] = ['ACT1', 'ACT2'];

/** The Hint_Tier of an exposed Hint: Conclusion_Question 0, Pair_Highlight 1, Full_Highlight 2. */
const TIER_OF_KIND: Readonly<Record<string, number>> = {
  CONCLUSION_QUESTION: 0,
  PAIR_HIGHLIGHT: 1,
  FULL_HIGHLIGHT: 2,
};

/** What a checked sequence did, for the non-vacuity test. */
type Tally = {
  tiers: [number, number, number];
  comparisons: number;
  tierRises: number;
  countRises: number;
  conclusionsSolved: number;
  runsWithQualifying: number;
};

const emptyTally = (): Tally => ({
  tiers: [0, 0, 0],
  comparisons: 0,
  tierRises: 0,
  countRises: 0,
  conclusionsSolved: 0,
  runsWithQualifying: 0,
});

/** Whether an H request in `before` is accepted and made with every clue collected and a Conclusion unsolved. */
const isQualifyingRequest = (before: EngineState, action: Action): boolean =>
  action.type === 'REQUEST_HINT' &&
  HINT_PHASES.includes(before.run.phase) &&
  !before.run.restartConfirmationVisible &&
  getClueCount(before) === ALL_CLUES.length &&
  before.run.solvedConclusions.length < REQUIRED.length;

/**
 * Folds `actions` from `start` and checks, per Run, that the Wrong_Combination
 * count and the tier of the qualifying H requests never decrease.
 */
function runChecked(start: EngineState, actions: readonly Action[]): Tally {
  const tally = emptyTally();
  let state = start;
  let previousTier: number | null = null;
  let runHadQualifying = false;
  for (const action of actions) {
    const before = state;
    const qualifying = isQualifyingRequest(before, action);
    state = dispatch(before, action).state;

    if (getRunIdentity(state) !== getRunIdentity(before)) {
      // A Restart: the new Run starts with a clean count and no earlier tier.
      expect(getWrongCombinationCount(state)).toBe(0);
      previousTier = null;
      runHadQualifying = false;
    } else {
      expect(getWrongCombinationCount(state)).toBeGreaterThanOrEqual(getWrongCombinationCount(before));
      if (getWrongCombinationCount(state) > getWrongCombinationCount(before)) tally.countRises += 1;
      if (state.run.solvedConclusions.length > before.run.solvedConclusions.length) tally.conclusionsSolved += 1;
    }

    if (qualifying) {
      const hint = getCurrentHint(state);
      expect(hint, 'the Hint exposed by a qualifying H request').not.toBeNull();
      const tier = TIER_OF_KIND[hint?.tier ?? ''];
      expect(tier, `tier of the ${hint?.tier} Hint`).toBeDefined();
      if (previousTier !== null) {
        expect(tier).toBeGreaterThanOrEqual(previousTier);
        tally.comparisons += 1;
        if (tier > previousTier) tally.tierRises += 1;
      }
      previousTier = tier;
      tally.tiers[tier as 0 | 1 | 2] += 1;
      if (!runHadQualifying) tally.runsWithQualifying += 1;
      runHadQualifying = true;
    }
  }
  return tally;
}

/** The start state of the property, with its precondition asserted. */
function startState(): EngineState {
  const state = reachAllClues();
  expect(state.run.phase).toBe('ACT1');
  expect(state.run.restartConfirmationVisible).toBe(false);
  expect(getClueCount(state)).toBe(ALL_CLUES.length);
  expect(getWrongCombinationCount(state)).toBe(0);
  expect(state.run.solvedConclusions).toEqual([]);
  return state;
}

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

/** Collects all seven clues from ACT1 with nothing collected, as `reachAllClues` does. */
const COLLECT_ALL: readonly Action[] = [
  openObj01Closeup(),
  closeObj01Closeup(),
  pickUpLoanNote(),
  examineObj03(),
  checkDomain(),
  markTab2Anomaly('SIX_FINGER'),
  markTab2Anomaly('CERT_TEXT'),
  openPhone(),
  submitPin('2009'),
  xrayThread1(),
  openThread(2),
  closeVerify(),
  markOfficerFinding('INSIGNIA'),
];
/** Pause_Menu restart, back to the briefing, accept, then collect everything again. */
const RESTART_AND_RECOLLECT: readonly Action[] = [
  requestRestart(),
  confirmRestart(),
  acceptCase(),
  ...COLLECT_ALL,
];

const guessArb: fc.Arbitrary<Action> = fc
  .uniqueArray(fc.constantFrom(...ALL_CLUES), { minLength: 2, maxLength: 4 })
  .map((clues) => submitCombination(clues));
const validArb: fc.Arbitrary<Action> = fc
  .constantFrom(...REQUIRED)
  .chain((clues) => fc.shuffledSubarray([...clues], { minLength: clues.length }))
  .map((clues) => submitCombination(clues));

const segmentArb: fc.Arbitrary<readonly Action[]> = fc.oneof(
  { weight: 10, arbitrary: fc.constant([requestHint()]) },
  { weight: 7, arbitrary: guessArb.map((guess) => [guess]) },
  { weight: 3, arbitrary: validArb.map((valid) => [valid]) },
  { weight: 4, arbitrary: fc.constant([openDeductionBoard()]) },
  { weight: 2, arbitrary: fc.constant([closeDeductionBoard()]) },
  { weight: 2, arbitrary: guessArb.map((guess) => [openDeductionBoard(), guess]) },
  { weight: 1, arbitrary: fc.constant(RESTART_AND_RECOLLECT) },
  { weight: 1, arbitrary: fc.constantFrom([requestRestart()], [cancelRestart()]) },
  { weight: 1, arbitrary: actionArb.map((action) => [action]) },
);
const tierStoryArb: fc.Arbitrary<Action[]> = fc
  .array(segmentArb, { maxLength: 40, size: 'max' })
  .map((segments) => segments.flat());

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Property 21: hint tier and wrong-combination count never decrease', () => {
  it('the start state is ACT1 with all clues, no Restart_Confirmation and no Wrong_Combination', () => {
    startState();
  });

  test.prop([tierStoryArb], { numRuns: 300 })(
    'the count and the tier never decrease within a Run (weighted sequences)',
    (actions) => {
      runChecked(startState(), actions);
    },
    30_000,
  );

  test.prop([sequenceArb], { numRuns: 200 })(
    'the count and the tier never decrease within a Run (any Actions)',
    (actions) => {
      runChecked(startState(), actions);
    },
    30_000,
  );

  it('the weighted sequences reach every tier, rising tiers and counts, and more than one Run', () => {
    const total = emptyTally();
    let twoRunSequences = 0;
    for (const actions of fc.sample(tierStoryArb, { numRuns: 300, seed: 21 })) {
      const tally = runChecked(startState(), actions);
      total.tiers[0] += tally.tiers[0];
      total.tiers[1] += tally.tiers[1];
      total.tiers[2] += tally.tiers[2];
      total.comparisons += tally.comparisons;
      total.tierRises += tally.tierRises;
      total.countRises += tally.countRises;
      total.conclusionsSolved += tally.conclusionsSolved;
      if (tally.runsWithQualifying >= 2) twoRunSequences += 1;
    }
    expect(total.tiers[0], 'qualifying requests at tier 0').toBeGreaterThanOrEqual(100);
    expect(total.tiers[1], 'qualifying requests at tier 1').toBeGreaterThanOrEqual(30);
    expect(total.tiers[2], 'qualifying requests at tier 2').toBeGreaterThanOrEqual(30);
    expect(total.comparisons, 'pairs of consecutive qualifying requests').toBeGreaterThanOrEqual(100);
    expect(total.tierRises, 'pairs where the tier rose').toBeGreaterThanOrEqual(20);
    expect(total.countRises, 'Wrong_Combinations counted').toBeGreaterThanOrEqual(100);
    expect(total.conclusionsSolved, 'Conclusions solved').toBeGreaterThanOrEqual(20);
    expect(twoRunSequences, 'sequences with qualifying requests in two Runs').toBeGreaterThanOrEqual(3);
  }, 30_000);

  it('the shared sequences also reach qualifying requests', () => {
    const withRequests = fc
      .sample(sequenceArb, { numRuns: 200, seed: 21 })
      .filter((actions) => runChecked(startState(), actions).tiers.some((count) => count > 0));
    expect(withRequests.length).toBeGreaterThanOrEqual(20);
  }, 30_000);

  // Worked examples with literal expected values.
  describe('examples', () => {
    const wrongGuess = submitCombination(['CLUE_01', 'CLUE_02']);
    const kindAfter = (state: EngineState): { state: EngineState; kind: string | undefined } => {
      const next = dispatch(state, requestHint()).state;
      return { state: next, kind: getCurrentHint(next)?.tier };
    };

    it('the tier climbs with the count: 0, 1 -> question; 2, 3 -> pair; 4 and more -> full (R12.2, R12.4, R12.6)', () => {
      let state = applyAll(startState(), [openDeductionBoard()]).state;
      const kinds: (string | undefined)[] = [];
      const counts: number[] = [];
      for (let wrong = 0; wrong <= 5; wrong += 1) {
        const asked = kindAfter(state);
        kinds.push(asked.kind);
        counts.push(getWrongCombinationCount(asked.state));
        state = applyAll(asked.state, [wrongGuess]).state;
      }
      expect(counts).toEqual([0, 1, 2, 3, 4, 5]);
      expect(kinds).toEqual([
        'CONCLUSION_QUESTION',
        'CONCLUSION_QUESTION',
        'PAIR_HIGHLIGHT',
        'PAIR_HIGHLIGHT',
        'FULL_HIGHLIGHT',
        'FULL_HIGHLIGHT',
      ]);
    });

    it('solving a Conclusion does not lower the tier or the count (R12.6, R12.8)', () => {
      const four = applyAll(startState(), [openDeductionBoard(), wrongGuess, wrongGuess, wrongGuess, wrongGuess]).state;
      expect(kindAfter(four).kind).toBe('FULL_HIGHLIGHT');
      const solved = applyAll(four, [submitCombination(['CLUE_01', 'CLUE_05', 'CLUE_06'])]).state;
      expect(solved.run.solvedConclusions).toEqual(['DED_01']);
      expect(getWrongCombinationCount(solved)).toBe(4);
      expect(getCurrentHint(kindAfter(solved).state)).toMatchObject({ tier: 'FULL_HIGHLIGHT', ded: 'DED_02' });
    });

    it('Wrong_Combinations submitted before all seven clues are collected count (R12.8)', () => {
      const early = applyAll(restartTo(startState(), 'CASE_BRIEFING'), [
        acceptCase(),
        openObj01Closeup(),
        pickUpLoanNote(),
        openDeductionBoard(),
        wrongGuess,
        wrongGuess,
      ]).state;
      expect(early.run.phase).toBe('ACT2');
      expect(getClueCount(early)).toBe(2);
      expect(getWrongCombinationCount(early)).toBe(2);
      const late = applyAll(early, [closeDeductionBoard(), ...COLLECT_ALL, openDeductionBoard()]).state;
      expect(getClueCount(late)).toBe(ALL_CLUES.length);
      expect(getWrongCombinationCount(late)).toBe(2);
      expect(kindAfter(late).kind).toBe('PAIR_HIGHLIGHT');
    });

    it('a Restart starts a new Run: the count is 0 and the first qualifying request is a question again', () => {
      const heavy = applyAll(startState(), [openDeductionBoard(), wrongGuess, wrongGuess, wrongGuess, wrongGuess]).state;
      expect(kindAfter(heavy).kind).toBe('FULL_HIGHLIGHT');
      const restarted = restartTo(heavy, 'CASE_BRIEFING');
      expect(getWrongCombinationCount(restarted)).toBe(0);
      const again = reachAllClues(applyAll(restarted, [acceptCase()]).state);
      expect(again.run.runId).toBeGreaterThan(heavy.run.runId);
      expect(kindAfter(again).kind).toBe('CONCLUSION_QUESTION');
    });
  });
});
