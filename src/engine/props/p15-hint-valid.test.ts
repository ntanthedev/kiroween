// Feature: case-engine, Property 15: Current_Hint is always valid and matches its request tier
// In every state of every sequence, a Current_Hint, when one is exposed, is valid for that state: the Phase is ACT1 or ACT2; an area Hint names an object among OBJ_01-OBJ_05 that holds an uncollected clue; a Conclusion_Question, Pair_Highlight or Full_Highlight targets one unsolved Conclusion, a Pair_Highlight naming two cards of its requiredClues and a Full_Highlight all of them; a Reconstruct_Pointer appears only while all three Conclusions are solved and no Rewind has happened; a passcode area Hint appears only while CLUE_01 is uncollected; each exposed Hint carries the Text_Key of its kind and target. The Hint produced by each H request has the Hint_Tier that R12.1, R12.2 and R12.4-R12.7 give for the run facts at that request, and is the passcode area Hint naming OBJ_01 while the phone is locked and PIN_Known is not recorded.
//
// **Validates: Requirements 12.1, 12.2, 12.4, 12.5, 12.6, 12.7, 12.10, 12.11, 12.12, 12.15, 20.1**
//
// How the test works:
//
// - Start states are built by the reach helpers: a Fresh_Run in START_MENU, ACT1
//   with nothing collected, ACT1 with the phone unlocked, ACT1 with all seven
//   clues, ACT2 with one or two Conclusions solved and ACT2 with all three. The
//   test asserts the Phase and `restartConfirmationVisible === false` of each
//   before it appends a generated sequence.
// - Two sequence generators feed the same checker. `sequenceArb` is the shared
//   alphabet (H is rare there). The inline `hintStoryArb` is weighted towards
//   the Actions that move the run facts the Hints depend on, towards H and
//   towards valid and wrong Combinations, so every kind of Hint, every tier and
//   every kind of clearing is reached.
// - After every Action the checker re-derives validity from the run facts (the
//   collected clues, the phone lock and PIN_Known, the solved Conclusions and the
//   Rewind) with a small model of its own, written here from the clue-to-object
//   table of Case #01 and the requiredClues of its three Conclusions. It never
//   calls the production Hint rules. It reads the Hint only through
//   `getCurrentHint` and the counters through `getHintRequestCount` and
//   `getWrongCombinationCount`.
// - Right after each H request that the model says is accepted (ACT1 or ACT2, no
//   Restart_Confirmation), the model also gives the exact Hint (kind, target,
//   cards and Text_Key) that the run facts at that request call for, and the
//   exposed Hint must equal it; the request counter goes up by one. An H request
//   that is not accepted leaves the state as it is.
// - A non-vacuity test shows the generated sequences produce every kind of Hint
//   from an H request and every clearing (Rewind, Restart, object collected,
//   passcode, Conclusion solved).
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import {
  applyAll,
  freshEngineForTest,
  reachAct1,
  reachAllClues,
  reachAllSolved,
  reachPhoneUnlocked,
  reachSolved,
} from '../__fixtures__/reach';
import {
  acceptCase,
  cancelRestart,
  checkDomain,
  closeDeductionBoard,
  closeObj01Closeup,
  closeVerify,
  closeWarning,
  confirmRestart,
  dispatch,
  examineObj03,
  getCurrentHint,
  getHintRequestCount,
  getWrongCombinationCount,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  pressTransfer,
  requestHint,
  requestRestart,
  selectCase,
  startGame,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type ClueId,
  type DedId,
  type EngineState,
  type HintView,
  type ObjId,
  type Phase,
} from '../index';

// ---------------------------------------------------------------------------
// The model, written from Case #01 (src/cases/case-01.ts) and the requirements
// ---------------------------------------------------------------------------

/** The object that holds each clue. */
const OBJECT_OF: Readonly<Record<ClueId, ObjId>> = {
  CLUE_01: 'OBJ_01',
  CLUE_02: 'OBJ_02',
  CLUE_03: 'OBJ_03',
  CLUE_04: 'OBJ_04',
  CLUE_05: 'OBJ_04',
  CLUE_06: 'OBJ_05',
  CLUE_07: 'OBJ_05',
};
const ALL_CLUES = Object.keys(OBJECT_OF) as ClueId[];
const AREA_OBJECTS: readonly ObjId[] = ['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05'];
const DED_ORDER: readonly DedId[] = ['DED_01', 'DED_02', 'DED_03'];
const REQUIRED: Readonly<Record<DedId, readonly ClueId[]>> = {
  DED_01: ['CLUE_01', 'CLUE_05', 'CLUE_06'],
  DED_02: ['CLUE_03', 'CLUE_04'],
  DED_03: ['CLUE_02', 'CLUE_07'],
};
/** The two cards of a Pair_Highlight: the first two requiredClues (design "Hints"). */
const PAIR: Readonly<Record<DedId, [ClueId, ClueId]>> = {
  DED_01: ['CLUE_01', 'CLUE_05'],
  DED_02: ['CLUE_03', 'CLUE_04'],
  DED_03: ['CLUE_02', 'CLUE_07'],
};
const HINT_PHASES: readonly Phase[] = ['ACT1', 'ACT2'];

/** The run facts that decide a Hint (R12.1, R12.2, R12.4-R12.7). */
type Facts = {
  collected: readonly string[];
  phoneUnlocked: boolean;
  pinKnown: boolean;
  solved: readonly string[];
  wrongCombinations: number;
  rewind: boolean;
};

const factsOf = (state: EngineState): Facts => ({
  collected: state.run.collectedClues,
  phoneUnlocked: state.run.phoneUnlocked,
  pinKnown: state.run.pinKnown,
  solved: state.run.solvedConclusions,
  wrongCombinations: getWrongCombinationCount(state),
  rewind: state.run.rewindHappened,
});

/** Whether `object` still holds a clue that is not in `collected`. */
const holdsUncollected = (object: string, collected: readonly string[]): boolean =>
  ALL_CLUES.some((clue) => OBJECT_OF[clue] === object && !collected.includes(clue));

/**
 * The Hint that an accepted H request must expose for `facts`, with its
 * Text_Key. Ties go to the lowest ID in fixed order (design "Hints").
 */
function expectedHintFor(facts: Facts): HintView | null {
  // R12.5: the passcode Hint comes first.
  if (!facts.phoneUnlocked && !facts.pinKnown) {
    return { tier: 'PASSCODE', object: 'OBJ_01', textKey: 'hint.passcode' };
  }
  // R12.1: a clue is uncollected.
  if (facts.collected.length < ALL_CLUES.length) {
    const object = AREA_OBJECTS.find((obj) => holdsUncollected(obj, facts.collected));
    return object === undefined ? null : { tier: 'AREA', object, textKey: `hint.area.${object}` };
  }
  // All seven collected, a Conclusion unsolved: R12.4, R12.2, R12.6.
  const target = DED_ORDER.find((ded) => !facts.solved.includes(ded));
  if (target !== undefined) {
    if (facts.wrongCombinations < 2) {
      return { tier: 'CONCLUSION_QUESTION', ded: target, textKey: `hint.question.${target}` };
    }
    if (facts.wrongCombinations <= 3) {
      return { tier: 'PAIR_HIGHLIGHT', ded: target, cards: PAIR[target], textKey: 'hint.pairHighlight' };
    }
    return {
      tier: 'FULL_HIGHLIGHT',
      ded: target,
      cards: [...REQUIRED[target]],
      textKey: 'hint.fullHighlight',
    };
  }
  // R12.7: every Conclusion solved, no Rewind.
  return facts.rewind ? null : { tier: 'RECONSTRUCT_POINTER', textKey: 'hint.reconstruct' };
}

/** Throws unless the exposed Hint of `state` is valid for the run facts of `state` (R12.10-R12.12, R12.15, R20.1). */
function expectHintValid(state: EngineState): void {
  const facts = factsOf(state);
  const view = getCurrentHint(state);
  // R12.12: the Rewind clears the Current_Hint whatever its kind, and nothing sets one later.
  if (facts.rewind) {
    expect(state.run.currentHint).toBeNull();
    expect(view).toBeNull();
  }
  if (view === null) return;

  expect(HINT_PHASES).toContain(state.run.phase);
  expect(facts.rewind).toBe(false);
  const allCollected = facts.collected.length === ALL_CLUES.length;
  switch (view.tier) {
    case 'AREA':
      expect(AREA_OBJECTS).toContain(view.object);
      expect(holdsUncollected(view.object, facts.collected)).toBe(true);
      expect(view.textKey).toBe(`hint.area.${view.object}`);
      break;
    case 'PASSCODE':
      expect(view.object).toBe('OBJ_01');
      expect(facts.collected).not.toContain('CLUE_01');
      expect(view.textKey).toBe('hint.passcode');
      break;
    case 'CONCLUSION_QUESTION':
      expect(facts.solved).not.toContain(view.ded);
      expect(allCollected).toBe(true);
      expect(view.textKey).toBe(`hint.question.${view.ded}`);
      break;
    case 'PAIR_HIGHLIGHT':
      expect(facts.solved).not.toContain(view.ded);
      expect(allCollected).toBe(true);
      expect(view.cards).toHaveLength(2);
      expect(new Set(view.cards).size).toBe(2);
      for (const card of view.cards) expect(REQUIRED[view.ded]).toContain(card);
      expect(view.textKey).toBe('hint.pairHighlight');
      break;
    case 'FULL_HIGHLIGHT':
      expect(facts.solved).not.toContain(view.ded);
      expect(allCollected).toBe(true);
      expect([...view.cards].sort()).toEqual([...REQUIRED[view.ded]].sort());
      expect(view.textKey).toBe('hint.fullHighlight');
      break;
    case 'RECONSTRUCT_POINTER':
      expect([...facts.solved].sort()).toEqual(DED_ORDER);
      expect(view.textKey).toBe('hint.reconstruct');
      break;
  }
}

// ---------------------------------------------------------------------------
// The checker
// ---------------------------------------------------------------------------

/** What a checked sequence did, for the non-vacuity test. */
type Tally = {
  requests: Record<HintView['tier'], number>;
  /** Clearings of a non-null Current_Hint by an Action other than an H request, by cause. */
  cleared: { rewind: number; restart: number; objectCollected: number; passcode: number; conclusionSolved: number };
  rejectedRequests: number;
  rewinds: number;
};

const emptyTally = (): Tally => ({
  requests: {
    AREA: 0,
    PASSCODE: 0,
    CONCLUSION_QUESTION: 0,
    PAIR_HIGHLIGHT: 0,
    FULL_HIGHLIGHT: 0,
    RECONSTRUCT_POINTER: 0,
  },
  cleared: { rewind: 0, restart: 0, objectCollected: 0, passcode: 0, conclusionSolved: 0 },
  rejectedRequests: 0,
  rewinds: 0,
});

/**
 * Folds `actions` from `start` through the reducer. After every Action the
 * exposed Hint must be valid; after every accepted H request it must be the
 * Hint the model gives for the run facts at that request.
 */
function runChecked(start: EngineState, actions: readonly Action[]): Tally {
  const tally = emptyTally();
  let state = start;
  expectHintValid(state);
  for (const action of actions) {
    const before = state;
    const hintBefore = getCurrentHint(before);
    state = dispatch(before, action).state;

    if (action.type === 'REQUEST_HINT') {
      const accepted = HINT_PHASES.includes(before.run.phase) && !before.run.restartConfirmationVisible;
      if (accepted) {
        const expected = expectedHintFor(factsOf(before));
        expect(expected).not.toBeNull();
        expect(getHintRequestCount(state)).toBe(getHintRequestCount(before) + 1);
        expect(getCurrentHint(state)).toEqual(expected);
        if (expected !== null) tally.requests[expected.tier] += 1;
      } else {
        // R12.14, R15.11: outside ACT1 and ACT2, or behind the Restart_Confirmation, nothing changes.
        expect(state).toBe(before);
        tally.rejectedRequests += 1;
      }
    } else if (hintBefore !== null && getCurrentHint(state) === null) {
      const nowCollected = state.run.collectedClues;
      if (state.run.runId !== before.run.runId) tally.cleared.restart += 1;
      else if (state.run.rewindHappened && !before.run.rewindHappened) tally.cleared.rewind += 1;
      else if (hintBefore.tier === 'PASSCODE' && nowCollected.includes('CLUE_01')) tally.cleared.passcode += 1;
      else if (hintBefore.tier === 'AREA') tally.cleared.objectCollected += 1;
      else tally.cleared.conclusionSolved += 1;
    }
    if (state.run.rewindHappened && !before.run.rewindHappened) tally.rewinds += 1;
    expectHintValid(state);
  }
  return tally;
}

// ---------------------------------------------------------------------------
// Start states and generators
// ---------------------------------------------------------------------------

type StartLabel = 'FRESH' | 'ACT1' | 'PHONE' | 'ALL_CLUES' | 'ONE_SOLVED' | 'TWO_SOLVED' | 'ALL_SOLVED';

const STARTS: Readonly<Record<StartLabel, { phase: Phase; build: () => EngineState }>> = {
  FRESH: { phase: 'START_MENU', build: freshEngineForTest },
  ACT1: { phase: 'ACT1', build: () => reachAct1() },
  PHONE: { phase: 'ACT1', build: () => reachPhoneUnlocked() },
  ALL_CLUES: { phase: 'ACT1', build: () => reachAllClues() },
  ONE_SOLVED: { phase: 'ACT2', build: () => reachSolved(['DED_03']) },
  TWO_SOLVED: { phase: 'ACT2', build: () => reachSolved(['DED_02', 'DED_01']) },
  ALL_SOLVED: { phase: 'ACT2', build: () => reachAllSolved() },
};
const START_LABELS = Object.keys(STARTS) as StartLabel[];
const startLabelArb = fc.constantFrom(...START_LABELS);

/** Builds the start state and asserts the precondition of the property on it. */
function startFor(label: StartLabel): EngineState {
  const state = STARTS[label].build();
  expect(state.run.phase).toBe(STARTS[label].phase);
  expect(state.run.restartConfirmationVisible).toBe(false);
  expect(getCurrentHint(state)).toBeNull();
  return state;
}

const WRONG_PIN = '0000';

/** Sets of clue IDs that are valid Combinations, in any order, and wrong ones. */
const validCombinationArb: fc.Arbitrary<Action> = fc
  .constantFrom(...DED_ORDER)
  .chain((ded) => fc.shuffledSubarray([...REQUIRED[ded]], { minLength: REQUIRED[ded].length }))
  .map((clues) => submitCombination(clues));
const guessCombinationArb: fc.Arbitrary<Action> = fc
  .uniqueArray(fc.constantFrom(...ALL_CLUES), { minLength: 2, maxLength: 4 })
  .map((clues) => submitCombination(clues));

/**
 * Sequences weighted towards H, the clue-collecting Actions, the phone, both
 * kinds of Combination, the board, the Rewind and the Restart_Confirmation, with
 * the whole alphabet now and then.
 */
const hintStoryActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 9, arbitrary: fc.constant(requestHint()) },
  { weight: 2, arbitrary: fc.constant(openObj01Closeup()) },
  { weight: 1, arbitrary: fc.constant(closeObj01Closeup()) },
  { weight: 2, arbitrary: fc.constant(pickUpLoanNote()) },
  { weight: 2, arbitrary: fc.constant(examineObj03()) },
  { weight: 2, arbitrary: fc.constant(checkDomain()) },
  { weight: 2, arbitrary: fc.constantFrom(markTab2Anomaly('SIX_FINGER'), markTab2Anomaly('CERT_TEXT')) },
  { weight: 2, arbitrary: fc.constant(openPhone()) },
  { weight: 2, arbitrary: fc.constantFrom(submitPin('2009'), submitPin(WRONG_PIN)) },
  { weight: 2, arbitrary: fc.constantFrom(openThread(1), openThread(2)) },
  { weight: 2, arbitrary: fc.constant(xrayThread1()) },
  { weight: 1, arbitrary: fc.constantFrom(pressTransfer(), closeWarning()) },
  { weight: 2, arbitrary: fc.constant(closeVerify()) },
  { weight: 2, arbitrary: fc.constantFrom(markOfficerFinding('INSIGNIA'), markOfficerFinding('ACCOUNT')) },
  { weight: 4, arbitrary: fc.constant(openDeductionBoard()) },
  { weight: 2, arbitrary: fc.constant(closeDeductionBoard()) },
  { weight: 4, arbitrary: validCombinationArb },
  { weight: 5, arbitrary: guessCombinationArb },
  { weight: 2, arbitrary: fc.constant(pressReconstruct()) },
  { weight: 2, arbitrary: fc.constantFrom(requestRestart(), confirmRestart()) },
  { weight: 1, arbitrary: fc.constant(cancelRestart()) },
  { weight: 2, arbitrary: fc.constantFrom(startGame(), selectCase('case_01_dem_xe_so'), acceptCase()) },
  { weight: 1, arbitrary: actionArb },
);
const hintStoryArb: fc.Arbitrary<Action[]> = fc.array(hintStoryActionArb, { maxLength: 60, size: 'max' });

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Property 15: Current_Hint is always valid and matches its request tier', () => {
  it.each(START_LABELS)('the %s start state is in its Phase with no Restart_Confirmation and no Hint', (label) => {
    startFor(label);
  });

  test.prop([startLabelArb, hintStoryArb], { numRuns: 300 })(
    'every exposed Hint is valid and every H request gives the tier of its run facts (weighted sequences)',
    (label, actions) => {
      runChecked(startFor(label), actions);
    },
    30_000,
  );

  test.prop([startLabelArb, sequenceArb], { numRuns: 200 })(
    'every exposed Hint is valid and every H request gives the tier of its run facts (any Actions)',
    (label, actions) => {
      runChecked(startFor(label), actions);
    },
    30_000,
  );

  it('the generated sequences produce every kind of Hint and every kind of clearing', () => {
    const samples = fc.sample(fc.tuple(startLabelArb, hintStoryArb), { numRuns: 300, seed: 15 });
    const total = emptyTally();
    for (const [label, actions] of samples) {
      const tally = runChecked(startFor(label), actions);
      for (const tier of Object.keys(total.requests) as HintView['tier'][]) total.requests[tier] += tally.requests[tier];
      for (const cause of Object.keys(total.cleared) as (keyof Tally['cleared'])[]) {
        total.cleared[cause] += tally.cleared[cause];
      }
      total.rejectedRequests += tally.rejectedRequests;
      total.rewinds += tally.rewinds;
    }
    for (const tier of Object.keys(total.requests) as HintView['tier'][]) {
      expect(total.requests[tier], `H requests that exposed ${tier}`).toBeGreaterThanOrEqual(10);
    }
    for (const cause of Object.keys(total.cleared) as (keyof Tally['cleared'])[]) {
      expect(total.cleared[cause], `clearings by ${cause}`).toBeGreaterThanOrEqual(5);
    }
    expect(total.rejectedRequests).toBeGreaterThanOrEqual(20);
    expect(total.rewinds).toBeGreaterThanOrEqual(5);
  }, 30_000);

  it('the shared sequences also reach H requests in ACT1 and ACT2', () => {
    const samples = fc.sample(fc.tuple(startLabelArb, sequenceArb), { numRuns: 200, seed: 15 });
    const exposed = samples.filter(([label, actions]) => {
      const tally = runChecked(startFor(label), actions);
      return Object.values(tally.requests).some((count) => count > 0);
    });
    expect(exposed.length).toBeGreaterThanOrEqual(30);
  }, 30_000);

  // Worked examples with literal expected values, so the model above is itself checked.
  describe('examples', () => {
    const wrong = (state: EngineState, times: number): EngineState =>
      applyAll(
        state,
        Array.from({ length: times }, () => submitCombination(['CLUE_01', 'CLUE_02'])),
      ).state;
    const request = (state: EngineState) => getCurrentHint(dispatch(state, requestHint()).state);

    it('the phone is locked and PIN_Known is not recorded: the passcode area Hint naming OBJ_01 (R12.5)', () => {
      expect(request(reachAct1())).toEqual({ tier: 'PASSCODE', object: 'OBJ_01', textKey: 'hint.passcode' });
    });

    it('fewer than seven clues with the phone unlocked: an area Hint naming the lowest object that holds a missing clue (R12.1)', () => {
      expect(request(reachPhoneUnlocked())).toEqual({ tier: 'AREA', object: 'OBJ_01', textKey: 'hint.area.OBJ_01' });
      const noteAndPhone = applyAll(reachPhoneUnlocked(), [openObj01Closeup(), pickUpLoanNote()]).state;
      expect(request(noteAndPhone)).toEqual({ tier: 'AREA', object: 'OBJ_03', textKey: 'hint.area.OBJ_03' });
    });

    it('all clues collected: Conclusion_Question below two Wrong_Combinations, Pair_Highlight for two and three, Full_Highlight from four (R12.2, R12.4, R12.6)', () => {
      const board = applyAll(reachAllClues(), [openDeductionBoard()]).state;
      expect(request(board)).toEqual({ tier: 'CONCLUSION_QUESTION', ded: 'DED_01', textKey: 'hint.question.DED_01' });
      expect(request(wrong(board, 1))).toEqual({ tier: 'CONCLUSION_QUESTION', ded: 'DED_01', textKey: 'hint.question.DED_01' });
      for (const times of [2, 3]) {
        expect(request(wrong(board, times))).toEqual({
          tier: 'PAIR_HIGHLIGHT',
          ded: 'DED_01',
          cards: ['CLUE_01', 'CLUE_05'],
          textKey: 'hint.pairHighlight',
        });
      }
      for (const times of [4, 7]) {
        expect(request(wrong(board, times))).toEqual({
          tier: 'FULL_HIGHLIGHT',
          ded: 'DED_01',
          cards: ['CLUE_01', 'CLUE_05', 'CLUE_06'],
          textKey: 'hint.fullHighlight',
        });
      }
    });

    it('the target is the first unsolved Conclusion (R12.2, R12.4, R12.6)', () => {
      const state = reachSolved(['DED_01']);
      expect(request(state)).toEqual({ tier: 'CONCLUSION_QUESTION', ded: 'DED_02', textKey: 'hint.question.DED_02' });
      expect(request(wrong(state, 2))).toEqual({
        tier: 'PAIR_HIGHLIGHT',
        ded: 'DED_02',
        cards: ['CLUE_03', 'CLUE_04'],
        textKey: 'hint.pairHighlight',
      });
    });

    it('all three Conclusions solved and no Rewind: the Reconstruct_Pointer, cleared by the Rewind (R12.7, R12.12)', () => {
      const solved = reachAllSolved();
      const withHint = dispatch(solved, requestHint()).state;
      expect(getCurrentHint(withHint)).toEqual({ tier: 'RECONSTRUCT_POINTER', textKey: 'hint.reconstruct' });
      expect(getCurrentHint(dispatch(withHint, pressReconstruct()).state)).toBeNull();
    });

    it('collecting the last clue of the named object clears an area Hint (R12.10), and CLUE_01 clears the passcode Hint (R12.15)', () => {
      const passcode = dispatch(reachAct1(), requestHint()).state;
      expect(getCurrentHint(passcode)?.tier).toBe('PASSCODE');
      expect(getCurrentHint(dispatch(passcode, openObj01Closeup()).state)).toBeNull();

      const area = dispatch(reachPhoneUnlocked(), requestHint()).state;
      expect(getCurrentHint(area)).toMatchObject({ tier: 'AREA', object: 'OBJ_01' });
      expect(getCurrentHint(dispatch(area, openObj01Closeup()).state)).toBeNull();
    });

    it('solving the targeted Conclusion clears its Hint (R12.11)', () => {
      const board = applyAll(reachAllClues(), [openDeductionBoard()]).state;
      const asked = dispatch(board, requestHint()).state;
      expect(getCurrentHint(asked)?.tier).toBe('CONCLUSION_QUESTION');
      const solved = dispatch(asked, submitCombination(['CLUE_06', 'CLUE_05', 'CLUE_01'])).state;
      expect(getCurrentHint(solved)).toBeNull();
    });
  });
});
