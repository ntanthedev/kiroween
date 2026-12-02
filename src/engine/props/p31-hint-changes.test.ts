// Feature: case-engine, Property 31: Current_Hint changes only on an H request or clearing
// In every sequence, the Current_Hint changes from none, or from one Hint, to a
// different Hint only on an H request accepted in ACT1 or ACT2; every other change
// of the Current_Hint is a clearing under R12.10, R12.11, R12.12 or R12.15.
//
// **Validates: Requirements 12.10, 12.11, 12.12, 12.13, 12.15**
//
// How the test works:
//
// - Start states are built through the normal play path: ACT1 with nothing
//   collected (`reachAct1`), ACT1 with all seven clues (`reachAllClues`) and ACT2
//   with all three Conclusions solved (`reachAllSolved`). Each is asserted to be in
//   the expected Phase, with no Restart_Confirmation and no Current_Hint, before a
//   generated sequence is appended.
// - The sequence is folded Action by Action through the pure reducer and
//   `run.currentHint` is compared before and after every Action. An Action is an
//   accepted H request when it is REQUEST_HINT in ACT1 or ACT2 with no
//   Restart_Confirmation exposed; it may set or replace the Hint.
// - After any other Action the Current_Hint must be the same Hint as before, or
//   none. It must be none exactly when a clearing the requirements name applies:
//   R12.10 (the Action collected the last uncollected clue of the object an area
//   Hint names), R12.15 (it collected CLUE_01 while the Hint is the passcode Hint),
//   R12.11 (it solved the Conclusion a Conclusion hint targets), R12.12 (the
//   Rewind happened or the Run was restarted). The model of which clue sits in
//   which object and of which cards solve which Conclusion is written out below as
//   literals; it is not read from `hints.ts`.
// - Once a clearing happened, the Hint stays none, whatever the Actions are, until
//   the next accepted H request (R12.13).
// - Two generators feed it: `sequenceArb` over the whole Action alphabet, and a
//   hint-weighted generator that makes H requests, clue collection, exact and
//   wrong Combinations, the Rewind and Restarts frequent, so each clearing
//   happens often. Hand-written sequences check the oracle on one case per
//   clearing, and a non-vacuity example counts what the generators reach.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import { reachAct1, reachAllClues, reachAllSolved, reachPhoneUnlocked } from '../__fixtures__/reach';
import {
  acceptCase,
  cancelRestart,
  checkDomain,
  closeDeductionBoard,
  closeObj01Closeup,
  closeVerify,
  confirmRestart,
  dispatch,
  examineObj03,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  requestHint,
  requestRestart,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type EngineState,
  type Hint,
} from '../index';

// ---------------------------------------------------------------------------
// The independent model: Case #01 facts (script section 6), written as literals
// ---------------------------------------------------------------------------

/** The clues each interaction point holds. OBJ_06 holds none. */
const CLUES_OF_OBJECT: Readonly<Record<string, readonly string[]>> = {
  OBJ_01: ['CLUE_01'],
  OBJ_02: ['CLUE_02'],
  OBJ_03: ['CLUE_03'],
  OBJ_04: ['CLUE_04', 'CLUE_05'],
  OBJ_05: ['CLUE_06', 'CLUE_07'],
};

/** The cards that solve each Conclusion. */
const COMBINATIONS: readonly (readonly string[])[] = [
  ['CLUE_01', 'CLUE_05', 'CLUE_06'], // DED_01
  ['CLUE_03', 'CLUE_04'], // DED_02
  ['CLUE_02', 'CLUE_07'], // DED_03
];
const DED_01_CARDS = COMBINATIONS[0] ?? [];
const DED_02_CARDS = COMBINATIONS[1] ?? [];
const DED_03_CARDS = COMBINATIONS[2] ?? [];

/** An H request is accepted in ACT1 and ACT2 only, and not behind the Restart_Confirmation (R12.14, R15.11). */
const isAcceptedRequest = (before: EngineState, action: Action): boolean =>
  action.type === 'REQUEST_HINT' &&
  (before.run.phase === 'ACT1' || before.run.phase === 'ACT2') &&
  !before.run.restartConfirmationVisible;

type ClearingReason = 'R12.10' | 'R12.11' | 'R12.12 Rewind' | 'R12.12 Restart' | 'R12.15';

/**
 * The clearings the requirements demand at one Action for the Hint `hint` that was
 * the Current_Hint before it. Empty when none applies.
 */
function clearingsFor(before: EngineState, after: EngineState, hint: Hint): ClearingReason[] {
  const reasons: ClearingReason[] = [];
  if (after.run.runId !== before.run.runId) reasons.push('R12.12 Restart');
  if (!before.run.rewindHappened && after.run.rewindHappened) reasons.push('R12.12 Rewind');
  if (after.run.runId !== before.run.runId) return reasons;

  const collectedNow = after.run.collectedClues.filter((id) => !before.run.collectedClues.includes(id));
  const solvedNow = after.run.solvedConclusions.filter((id) => !before.run.solvedConclusions.includes(id));
  switch (hint.tier) {
    case 'AREA': {
      const held = CLUES_OF_OBJECT[hint.object] ?? [];
      const tookOne = held.some((id) => collectedNow.some((now) => now === id));
      const noneLeft = held.every((id) => after.run.collectedClues.some((now) => now === id));
      if (tookOne && noneLeft) reasons.push('R12.10');
      break;
    }
    case 'PASSCODE':
      if (collectedNow.includes('CLUE_01')) reasons.push('R12.15');
      break;
    case 'CONCLUSION_QUESTION':
    case 'PAIR_HIGHLIGHT':
    case 'FULL_HIGHLIGHT':
      if (solvedNow.includes(hint.ded)) reasons.push('R12.11');
      break;
    case 'RECONSTRUCT_POINTER':
      break;
  }
  return reasons;
}

// ---------------------------------------------------------------------------
// Folding a sequence and checking Property 31 after every Action
// ---------------------------------------------------------------------------

type Tally = {
  acceptedRequests: number;
  setFromNone: number;
  replaced: number; // a Hint replaced by a different Hint at an accepted request
  cleared: Record<ClearingReason, number>;
  clearedConclusionHints: Record<'CONCLUSION_QUESTION' | 'PAIR_HIGHLIGHT' | 'FULL_HIGHLIGHT', number>;
  stepsStayingCleared: number; // Actions after a clearing, before the next accepted request
};

const noTally = (): Tally => ({
  acceptedRequests: 0,
  setFromNone: 0,
  replaced: 0,
  cleared: { 'R12.10': 0, 'R12.11': 0, 'R12.12 Rewind': 0, 'R12.12 Restart': 0, 'R12.15': 0 },
  clearedConclusionHints: { CONCLUSION_QUESTION: 0, PAIR_HIGHLIGHT: 0, FULL_HIGHLIGHT: 0 },
  stepsStayingCleared: 0,
});

/** Folds `actions` from `start` through the reducer, checking Property 31 after each Action. */
function foldAndCheck(start: EngineState, actions: readonly Action[], tally: Tally = noTally()): EngineState {
  let state = start;
  let clearedSinceRequest = false;
  actions.forEach((action, index) => {
    const before = state;
    const after = dispatch(before, action).state;
    const hintBefore = before.run.currentHint;
    const hintAfter = after.run.currentHint;
    const where = `step ${index} ${action.type} in ${before.run.phase}`;

    if (isAcceptedRequest(before, action)) {
      // The one Action that may set a Hint or replace one (R12.13).
      tally.acceptedRequests += 1;
      if (hintBefore === null && hintAfter !== null) tally.setFromNone += 1;
      if (hintBefore !== null && hintAfter !== null && JSON.stringify(hintBefore) !== JSON.stringify(hintAfter)) {
        tally.replaced += 1;
      }
      clearedSinceRequest = false;
    } else if (hintBefore === null) {
      // Nothing to clear, and nothing but an H request sets a Hint (R12.13).
      expect(hintAfter, `${where}: a Hint appeared without an accepted H request`).toBeNull();
      if (clearedSinceRequest) tally.stepsStayingCleared += 1;
    } else {
      const reasons = clearingsFor(before, after, hintBefore);
      if (reasons.length > 0) {
        expect(hintAfter, `${where}: ${hintBefore.tier} Hint must be cleared (${reasons.join(', ')})`).toBeNull();
        for (const reason of reasons) tally.cleared[reason] += 1;
        if (
          reasons.includes('R12.11') &&
          (hintBefore.tier === 'CONCLUSION_QUESTION' ||
            hintBefore.tier === 'PAIR_HIGHLIGHT' ||
            hintBefore.tier === 'FULL_HIGHLIGHT')
        ) {
          tally.clearedConclusionHints[hintBefore.tier] += 1;
        }
        clearedSinceRequest = true;
      } else {
        // No clearing applies: the Hint is not cleared, changed or replaced.
        expect(hintAfter, `${where}: ${hintBefore.tier} Hint changed with no clearing`).toEqual(hintBefore);
      }
    }
    // A cleared Hint stays cleared until the next accepted H request (R12.13).
    if (clearedSinceRequest) expect(hintAfter, `${where}: the cleared Hint came back`).toBeNull();
    state = after;
  });
  return state;
}

// ---------------------------------------------------------------------------
// Start states
// ---------------------------------------------------------------------------

/** ACT1 with nothing collected, ACT1 with the phone unlocked only, ACT1 with every clue, ACT2 with every Conclusion solved. */
type StartLabel = 'ACT1' | 'PHONE_UNLOCKED' | 'ALL_CLUES' | 'ALL_SOLVED';
const START_LABELS: readonly StartLabel[] = ['ACT1', 'PHONE_UNLOCKED', 'ALL_CLUES', 'ALL_SOLVED'];
const startLabelArb = fc.constantFrom(...START_LABELS);

const START_FACTS: Readonly<Record<StartLabel, { phase: string; clues: number; solved: number }>> = {
  ACT1: { phase: 'ACT1', clues: 0, solved: 0 },
  PHONE_UNLOCKED: { phase: 'ACT1', clues: 0, solved: 0 },
  ALL_CLUES: { phase: 'ACT1', clues: 7, solved: 0 },
  ALL_SOLVED: { phase: 'ACT2', clues: 7, solved: 3 },
};

/** Builds a start state through the reach helpers and asserts its precondition. */
function startState(label: StartLabel): EngineState {
  const state = {
    ACT1: reachAct1,
    PHONE_UNLOCKED: reachPhoneUnlocked,
    ALL_CLUES: reachAllClues,
    ALL_SOLVED: reachAllSolved,
  }[label]();
  const facts = START_FACTS[label];
  expect(state.run.phase).toBe(facts.phase);
  expect(state.run.restartConfirmationVisible).toBe(false);
  expect(state.run.currentHint).toBeNull();
  expect(state.run.rewindHappened).toBe(false);
  expect(state.run.collectedClues).toHaveLength(facts.clues);
  expect(state.run.solvedConclusions).toHaveLength(facts.solved);
  expect(state.run.phoneUnlocked).toBe(label !== 'ACT1');
  return state;
}

// ---------------------------------------------------------------------------
// A hint-weighted generator
// ---------------------------------------------------------------------------

/** Actions of the investigation that collect clues (some only once the phone is unlocked). */
const COLLECTING: readonly Action[] = [
  openObj01Closeup(),
  closeObj01Closeup(),
  pickUpLoanNote(),
  examineObj03(),
  checkDomain(),
  markTab2Anomaly('SIX_FINGER'),
  markTab2Anomaly('CERT_TEXT'),
  xrayThread1(),
  openThread(2),
  closeVerify(),
  markOfficerFinding('INSIGNIA'),
  markOfficerFinding('ACCOUNT'),
];
const collectingArb = fc.constantFrom(...COLLECTING);

/** One to five of the investigation Actions, in a random order, with the phone's PIN steps among them. */
const investigationRunArb = fc.shuffledSubarray([openPhone(), submitPin('2009'), ...COLLECTING], {
  minLength: 1,
  maxLength: 5,
});

/** Wrong Combinations of two collected cards: none of them is a Conclusion's card set. */
const WRONG_COMBINATIONS: readonly (readonly string[])[] = [
  ['CLUE_01', 'CLUE_02'],
  ['CLUE_03', 'CLUE_05'],
  ['CLUE_04', 'CLUE_06'],
  ['CLUE_02', 'CLUE_03'],
];
const wrongCombinationArb = fc.constantFrom(...WRONG_COMBINATIONS).map((cards) => submitCombination(cards));

const exactCombinationArb = fc
  .constantFrom(DED_01_CARDS, DED_02_CARDS, DED_03_CARDS)
  .chain((cards) => fc.shuffledSubarray([...cards], { minLength: cards.length, maxLength: cards.length }))
  .map((cards) => submitCombination(cards));

const permutationOfExactArb = fc
  .shuffledSubarray([DED_01_CARDS, DED_02_CARDS, DED_03_CARDS], { minLength: 3, maxLength: 3 })
  .map((all) => all.map((cards) => submitCombination(cards)));

const single = (arbitrary: fc.Arbitrary<Action>): fc.Arbitrary<Action[]> => arbitrary.map((action) => [action]);
const fixed = (...actions: Action[]): fc.Arbitrary<Action[]> => fc.constant(actions);

/**
 * Chunks of one to a few Actions, mostly ones that move the Current_Hint: an H
 * request, an H request followed by a clue-collecting Action or by Combinations
 * (so a Hint is often cleared right after it is made), wrong Combinations that
 * raise the tier, the Rewind, and a full Restart (request and confirmation kept
 * together so it happens now and then). A tail of the whole alphabet keeps the
 * no-op paths in.
 */
const hintChunkArb: fc.Arbitrary<Action[]> = fc.oneof(
  { weight: 10, arbitrary: fixed(requestHint()) },
  { weight: 8, arbitrary: collectingArb.map((action) => [requestHint(), action]) },
  { weight: 8, arbitrary: investigationRunArb.map((run) => [requestHint(), ...run]) },
  { weight: 4, arbitrary: investigationRunArb.map((run) => [requestHint(), ...run, requestHint()]) },
  { weight: 5, arbitrary: single(collectingArb) },
  { weight: 3, arbitrary: fixed(openPhone()) },
  { weight: 4, arbitrary: fixed(submitPin('2009')) },
  { weight: 1, arbitrary: fixed(submitPin('0000')) },
  { weight: 4, arbitrary: fixed(openDeductionBoard()) },
  { weight: 2, arbitrary: fixed(closeDeductionBoard()) },
  { weight: 3, arbitrary: single(exactCombinationArb) },
  { weight: 4, arbitrary: exactCombinationArb.map((combination) => [openDeductionBoard(), requestHint(), combination]) },
  { weight: 2, arbitrary: permutationOfExactArb.map((all) => [openDeductionBoard(), requestHint(), ...all]) },
  {
    weight: 4,
    arbitrary: fc
      .array(wrongCombinationArb, { minLength: 1, maxLength: 5 })
      .map((wrong) => [openDeductionBoard(), ...wrong]),
  },
  { weight: 3, arbitrary: single(wrongCombinationArb) },
  { weight: 3, arbitrary: fixed(pressReconstruct()) },
  { weight: 1, arbitrary: fixed(requestRestart(), confirmRestart()) },
  { weight: 1, arbitrary: fixed(requestRestart()) },
  { weight: 1, arbitrary: fixed(cancelRestart()) },
  { weight: 2, arbitrary: fixed(acceptCase()) },
  { weight: 3, arbitrary: single(actionArb) },
);

const hintSequenceArb: fc.Arbitrary<Action[]> = fc
  .array(hintChunkArb, { maxLength: 40, size: 'max' })
  .map((chunks) => chunks.flat());

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Property 31: Current_Hint changes only on an H request or clearing', () => {
  it.each(START_LABELS)('the %s start state is in its Phase with no Current_Hint', (label) => {
    expect(startState(label).run.currentHint).toBeNull();
  });

  test.prop([startLabelArb, sequenceArb], { numRuns: 300 })(
    'over sequences of the whole Action alphabet',
    (label, actions) => {
      foldAndCheck(startState(label), actions);
    },
    30_000,
  );

  test.prop([startLabelArb, hintSequenceArb], { numRuns: 500 })(
    'over hint-weighted sequences that request, clear and restart often',
    (label, actions) => {
      foldAndCheck(startState(label), actions);
    },
    30_000,
  );

  it('the hint-weighted sequences reach every clearing, replacements, and steps that stay cleared', () => {
    const tally = noTally();
    for (const [label, actions] of fc.sample(fc.tuple(startLabelArb, hintSequenceArb), { numRuns: 400, seed: 31 })) {
      foldAndCheck(startState(label), actions, tally);
    }
    expect(tally.acceptedRequests).toBeGreaterThanOrEqual(1500);
    expect(tally.setFromNone).toBeGreaterThanOrEqual(250);
    expect(tally.replaced).toBeGreaterThanOrEqual(25);
    expect(tally.cleared['R12.10']).toBeGreaterThanOrEqual(20);
    expect(tally.cleared['R12.15']).toBeGreaterThanOrEqual(12);
    expect(tally.cleared['R12.11']).toBeGreaterThanOrEqual(25);
    expect(tally.clearedConclusionHints.CONCLUSION_QUESTION).toBeGreaterThanOrEqual(15);
    expect(tally.clearedConclusionHints.PAIR_HIGHLIGHT).toBeGreaterThanOrEqual(2);
    expect(tally.clearedConclusionHints.FULL_HIGHLIGHT).toBeGreaterThanOrEqual(5);
    expect(tally.cleared['R12.12 Rewind']).toBeGreaterThanOrEqual(15);
    expect(tally.cleared['R12.12 Restart']).toBeGreaterThanOrEqual(25);
    expect(tally.stepsStayingCleared).toBeGreaterThanOrEqual(1000);
  });

  // The hand-written sequences below each exercise one clearing; they show the oracle
  // above accepts the real behavior and counts what it should.
  const COMBINATION_DED_01 = submitCombination(DED_01_CARDS);

  it('R12.15: the passcode Hint is cleared when CLUE_01 is collected, with no replacement', () => {
    const tally = noTally();
    const end = foldAndCheck(reachAct1(), [requestHint(), openPhone(), openObj01Closeup(), closeObj01Closeup()], tally);
    expect(end.run.currentHint).toBeNull();
    expect(tally.cleared['R12.15']).toBe(1);
    expect(tally.stepsStayingCleared).toBe(1);
  });

  it('R12.10: an area Hint is cleared only when the last clue of its object is collected', () => {
    const tally = noTally();
    const end = foldAndCheck(
      reachAct1(),
      [
        openObj01Closeup(),
        pickUpLoanNote(),
        examineObj03(),
        requestHint(), // area Hint naming OBJ_04
        checkDomain(), // CLUE_04 collected, CLUE_05 still held by OBJ_04: the Hint stays
        markTab2Anomaly('SIX_FINGER'),
        markTab2Anomaly('CERT_TEXT'), // CLUE_05 collected: cleared
        openPhone(),
      ],
      tally,
    );
    expect(end.run.currentHint).toBeNull();
    expect(tally.acceptedRequests).toBe(1);
    expect(tally.cleared['R12.10']).toBe(1);
  });

  it.each([
    { wrong: 0, tier: 'CONCLUSION_QUESTION' as const },
    { wrong: 2, tier: 'PAIR_HIGHLIGHT' as const },
    { wrong: 4, tier: 'FULL_HIGHLIGHT' as const },
  ])('R12.11: a $tier Hint ($wrong Wrong_Combinations) is cleared when its Conclusion is solved', ({ wrong, tier }) => {
    const tally = noTally();
    const wrongSubmissions = Array.from({ length: wrong }, () => submitCombination(['CLUE_01', 'CLUE_02']));
    const end = foldAndCheck(
      reachAllClues(),
      [
        openDeductionBoard(),
        ...wrongSubmissions,
        requestHint(), // targets DED_01
        submitCombination(DED_03_CARDS), // another Conclusion: the Hint stays
        COMBINATION_DED_01, // DED_01 solved: cleared
        pressReconstruct(), // not available yet: nothing changes
      ],
      tally,
    );
    expect(end.run.currentHint).toBeNull();
    expect(tally.cleared['R12.11']).toBe(1);
    expect(tally.clearedConclusionHints[tier]).toBe(1);
  });

  it('R12.12: the Rewind clears the Reconstruct_Pointer and ACT3 keeps it cleared', () => {
    const tally = noTally();
    const end = foldAndCheck(reachAllSolved(), [requestHint(), pressReconstruct(), requestHint()], tally);
    expect(end.run.phase).toBe('ACT3');
    expect(end.run.currentHint).toBeNull();
    expect(tally.cleared['R12.12 Rewind']).toBe(1);
    expect(tally.acceptedRequests).toBe(1);
  });

  it('R12.12: a completed Restart clears the Hint', () => {
    const tally = noTally();
    const end = foldAndCheck(reachAct1(), [requestHint(), requestRestart(), requestHint(), confirmRestart()], tally);
    expect(end.run.phase).toBe('CASE_BRIEFING');
    expect(end.run.currentHint).toBeNull();
    expect(tally.cleared['R12.12 Restart']).toBe(1);
    expect(tally.acceptedRequests).toBe(1);
  });

  it('R12.13: the next accepted H request replaces a Hint, and only that request does', () => {
    const tally = noTally();
    const end = foldAndCheck(
      reachAct1(),
      [requestHint(), openPhone(), submitPin('2009'), requestHint(), openObj01Closeup(), requestHint()],
      tally,
    );
    // passcode Hint -> area Hint on OBJ_01 (request) -> cleared by CLUE_01 -> area Hint on OBJ_02 (request)
    expect(end.run.currentHint).toEqual({ tier: 'AREA', object: 'OBJ_02' });
    expect(tally.setFromNone).toBe(2);
    expect(tally.replaced).toBe(1);
    expect(tally.cleared['R12.10']).toBe(1);
  });
});
