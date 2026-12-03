// Feature: case-engine, Property 9: Only exact requiredClues sets solve conclusions
// For any Combination of collected clues that does not equal a requiredClues
// set, submission solves no Conclusion. Every solved Conclusion had its exact
// requiredClues set submitted, whether or not all seven clues were collected at
// the time.
//
// **Validates: Requirements 8.1, 8.3, 8.4, 8.5, 8.10**
//
// How the test works:
//
// - A model of the Deduction_Board is written here from the requirements and
//   uses only the literal requiredClues of Case #01. For each SUBMIT_COMBINATION
//   it says what the board must do from the state before: nothing when the
//   board is not open or a Restart_Confirmation is exposed (R15.11), nothing for
//   an entry that is not a clue ID (R8.11), nothing for fewer than two distinct
//   cards or an uncollected card (R8.5), one Wrong_Combination and no solve when
//   the set equals no requiredClues set, strict subsets and supersets included
//   (R8.3), nothing for a set that equals a solved Conclusion (R8.4), and that
//   Conclusion solved otherwise, with no Wrong_Combination (R8.1). The Engine's
//   Run_State after the Action must equal the state before with only the solved
//   set and the Wrong_Combination count changed as the model says, plus the one
//   clearing a solve causes: a Current_Hint aimed at the Conclusion that was just
//   solved is cleared (R12.11). No event is emitted. Order and repeated cards never matter (R8.2), so the model reads
//   the entries as a set.
// - The model is checked on random programs: a collected subset of the seven
//   clues (so some Combinations contain uncollected clues and some Conclusions can
//   be solved before all seven are collected, R8.10), the board opened, then
//   submissions drawn from exact sets, strict subsets, strict supersets and
//   arbitrary groups of clues, each in a random order with repeated cards, mixed
//   with closing and reopening the board and the whole Action alphabet. A second
//   property uses `sequenceArb` from the board with all seven clues collected. A
//   third submits one exact set, strict subset or strict superset of a Conclusion
//   from a fresh board and states the property without the model.
// - Besides the step check, two statements of the property are asserted on the
//   Run as a whole: a Conclusion is solved only after its exact set was
//   submitted while the board evaluated it, and the solved set never shrinks
//   inside a Run.
// - A non-vacuity test counts the evaluated submissions of each kind.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAct1 } from '../__fixtures__/reach';
import {
  checkDomain,
  closeDeductionBoard,
  closeVerify,
  createStore,
  dispatch,
  examineObj03,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type DedId,
  type EngineState,
} from '../index';

const CLUES = ['CLUE_01', 'CLUE_02', 'CLUE_03', 'CLUE_04', 'CLUE_05', 'CLUE_06', 'CLUE_07'] as const;
const DEDS = ['DED_01', 'DED_02', 'DED_03'] as const;

/** The requiredClues of Case #01, written out. */
const REQUIRED: Readonly<Record<DedId, readonly string[]>> = {
  DED_01: ['CLUE_01', 'CLUE_05', 'CLUE_06'],
  DED_02: ['CLUE_03', 'CLUE_04'],
  DED_03: ['CLUE_02', 'CLUE_07'],
};

/** The play-path Actions that collect each clue, as a player does (PIN 2009). */
const COLLECT: Readonly<Record<(typeof CLUES)[number], readonly Action[]>> = {
  CLUE_01: [openObj01Closeup()],
  CLUE_02: [pickUpLoanNote()],
  CLUE_03: [examineObj03()],
  CLUE_04: [checkDomain()],
  CLUE_05: [markTab2Anomaly('SIX_FINGER'), markTab2Anomaly('CERT_TEXT')],
  CLUE_06: [openPhone(), submitPin('2009'), xrayThread1()],
  CLUE_07: [openPhone(), submitPin('2009'), openThread(2), closeVerify(), markOfficerFinding('INSIGNIA')],
};

/** ACT1 with exactly the clues in `collected` collected, through the play path. */
function reachCollected(collected: readonly string[]): EngineState {
  const wanted = CLUES.filter((clue) => collected.includes(clue));
  const { state } = applyAll(reachAct1(), wanted.flatMap((clue) => COLLECT[clue]));
  if (state.run.phase !== 'ACT1' || state.run.restartConfirmationVisible) {
    throw new Error(`reachCollected: unexpected phase ${state.run.phase}`);
  }
  if (state.run.collectedClues.join() !== wanted.join()) {
    throw new Error(`reachCollected: wanted ${wanted.join()}, got ${state.run.collectedClues.join()}`);
  }
  return state;
}

/** The board is open (ACT2) with exactly the clues in `collected` collected and nothing solved. */
function boardWith(collected: readonly string[]): EngineState {
  const { state } = applyAll(reachCollected(collected), [openDeductionBoard()]);
  if (state.run.phase !== 'ACT2') throw new Error(`boardWith: expected ACT2, got ${state.run.phase}`);
  return state;
}

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

type Kind =
  | 'inactive'
  | 'unknown'
  | 'tooFew'
  | 'uncollected'
  | 'solves'
  | 'repeat'
  | 'wrongSubset'
  | 'wrongSuperset'
  | 'wrongOther';

type Verdict = { kind: Kind; solved: readonly string[]; wrong: number; exact: DedId | null };

const sameSet = (a: ReadonlySet<string>, b: readonly string[]): boolean =>
  a.size === b.length && b.every((entry) => a.has(entry));

/** What the board must do with `clues` from `before`, from requirements R8.1-R8.5, R8.10, R8.11. */
function verdictOf(before: EngineState, clues: readonly string[]): Verdict {
  const { phase, restartConfirmationVisible, collectedClues, solvedConclusions, wrongCombinations } = before.run;
  const unchanged = (kind: Kind): Verdict => ({ kind, solved: solvedConclusions, wrong: wrongCombinations, exact: null });
  if (phase !== 'ACT2' || restartConfirmationVisible) return unchanged('inactive');
  if (clues.some((clue) => !(CLUES as readonly string[]).includes(clue))) return unchanged('unknown');
  const set = new Set(clues);
  if (set.size < 2) return unchanged('tooFew');
  if ([...set].some((clue) => !collectedClues.includes(clue as (typeof CLUES)[number]))) return unchanged('uncollected');
  const exact = DEDS.find((ded) => sameSet(set, REQUIRED[ded])) ?? null;
  if (exact === null) {
    const isSubset = DEDS.some((ded) => [...set].every((clue) => REQUIRED[ded].includes(clue)));
    const isSuperset = DEDS.some((ded) => REQUIRED[ded].every((clue) => set.has(clue)));
    const kind: Kind = isSubset ? 'wrongSubset' : isSuperset ? 'wrongSuperset' : 'wrongOther';
    return { kind, solved: solvedConclusions, wrong: wrongCombinations + 1, exact: null };
  }
  if (solvedConclusions.includes(exact)) return { ...unchanged('repeat'), exact };
  return { kind: 'solves', solved: [...solvedConclusions, exact].sort(), wrong: wrongCombinations, exact };
}

/**
 * The Current_Hint after a submission: a Hint aimed at a Conclusion is cleared
 * when that Conclusion is solved (R12.11); every other Hint stays.
 */
function hintAfter(hint: EngineState['run']['currentHint'], solved: readonly string[]): EngineState['run']['currentHint'] {
  if (hint === null) return null;
  const aimsAtConclusion =
    hint.tier === 'CONCLUSION_QUESTION' || hint.tier === 'PAIR_HIGHLIGHT' || hint.tier === 'FULL_HIGHLIGHT';
  return aimsAtConclusion && solved.includes(hint.ded) ? null : hint;
}
// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

/** `set` in a random order with up to four repeated cards. `set` must not be empty. */
const reordered = (set: readonly string[]): fc.Arbitrary<string[]> =>
  fc
    .array(fc.constantFrom(...set), { maxLength: 4 })
    .chain((extras) => fc.shuffledSubarray([...set, ...extras], { minLength: set.length + extras.length }));

const dedArb = fc.constantFrom(...DEDS);

const exactArb = dedArb.chain((ded) => reordered(REQUIRED[ded]));
/** A strict subset can count as a Wrong_Combination only for DED_01 (the others have two cards), so favour it. */
const subsetArb = fc.oneof({ weight: 3, arbitrary: fc.constant<DedId>('DED_01') }, { weight: 1, arbitrary: dedArb }).chain((ded) =>
  fc.subarray([...REQUIRED[ded]], { minLength: 1, maxLength: REQUIRED[ded].length - 1 }).chain(reordered),
);
const supersetArb = dedArb.chain((ded) =>
  fc
    .subarray(CLUES.filter((clue) => !REQUIRED[ded].includes(clue)), { minLength: 1 })
    .chain((extra) => reordered([...REQUIRED[ded], ...extra])),
);
const anyGroupArb = fc.subarray([...CLUES], { minLength: 1 }).chain(reordered);

const combinationArb: fc.Arbitrary<string[]> = fc.oneof(
  { weight: 4, arbitrary: exactArb },
  { weight: 3, arbitrary: subsetArb },
  { weight: 3, arbitrary: supersetArb },
  { weight: 3, arbitrary: anyGroupArb },
);

/** Mostly submissions, with the board buttons and the whole alphabet now and then. */
const stepArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 12, arbitrary: combinationArb.map((clues) => submitCombination(clues)) },
  { weight: 1, arbitrary: fc.constantFrom(closeDeductionBoard(), openDeductionBoard()) },
  { weight: 1, arbitrary: actionArb },
);
const stepsArb = fc.array(stepArb, { maxLength: 40, size: 'max' });

/** Some subset of the seven clues: any, or the union of the requiredClues of some Conclusions. */
const collectedArb: fc.Arbitrary<string[]> = fc.oneof(
  fc.subarray([...CLUES]),
  fc
    .tuple(fc.subarray([...DEDS]), fc.subarray([...CLUES]))
    .map(([deds, extra]) => [...new Set([...deds.flatMap((ded) => REQUIRED[ded]), ...extra])]),
);

// ---------------------------------------------------------------------------
// The check
// ---------------------------------------------------------------------------

type Tally = Record<Kind, number> & { solvesBeforeAllCollected: number; solvesInOtherOrderOrRepeated: number };
const noTally = (): Tally => ({
  inactive: 0,
  unknown: 0,
  tooFew: 0,
  uncollected: 0,
  solves: 0,
  repeat: 0,
  wrongSubset: 0,
  wrongSuperset: 0,
  wrongOther: 0,
  solvesBeforeAllCollected: 0,
  solvesInOtherOrderOrRepeated: 0,
});

/** Folds `actions` from `start`, checking the model after every Action and the Run-wide statements. */
function foldAndCheck(start: EngineState, actions: readonly Action[], tally: Tally = noTally()): EngineState {
  let state = start;
  const exactSubmitted = new Map<number, Set<DedId>>();
  const submittedOf = (runId: number): Set<DedId> => {
    const found = exactSubmitted.get(runId);
    if (found !== undefined) return found;
    const created = new Set<DedId>();
    exactSubmitted.set(runId, created);
    return created;
  };

  for (const action of actions) {
    const before = state;
    const { state: next, events } = dispatch(before, action);
    state = next;

    if (next.run.runId !== before.run.runId) {
      // A Restart builds a Fresh_Run.
      expect(next.run.solvedConclusions).toEqual([]);
      expect(next.run.wrongCombinations).toBe(0);
      continue;
    }

    if (action.type === 'SUBMIT_COMBINATION') {
      const verdict = verdictOf(before, action.clues);
      tally[verdict.kind] += 1;
      expect(next.run).toEqual({
        ...before.run,
        solvedConclusions: verdict.solved,
        wrongCombinations: verdict.wrong,
        currentHint: hintAfter(before.run.currentHint, verdict.solved),
      });
      expect(events).toEqual([]);
      if (verdict.kind === 'solves' || verdict.kind === 'repeat') {
        if (verdict.exact !== null) submittedOf(before.run.runId).add(verdict.exact);
      }
      if (verdict.kind === 'solves') {
        if (before.run.collectedClues.length < CLUES.length) tally.solvesBeforeAllCollected += 1;
        const inOrder = REQUIRED[verdict.exact as DedId].join() === action.clues.join();
        if (!inOrder) tally.solvesInOtherOrderOrRepeated += 1;
      }
    } else {
      // No other Action solves a Conclusion or counts a Wrong_Combination.
      expect(next.run.solvedConclusions).toEqual(before.run.solvedConclusions);
      expect(next.run.wrongCombinations).toBe(before.run.wrongCombinations);
    }

    // Every solved Conclusion had its exact set submitted while the board evaluated it.
    for (const ded of next.run.solvedConclusions) {
      expect(submittedOf(next.run.runId).has(ded as DedId), `${ded} solved without its exact set`).toBe(true);
    }
  }
  return state;
}

describe('Property 9: only exact requiredClues sets solve conclusions', () => {
  it('the start states are an open board with the requested clues and nothing solved', () => {
    for (const collected of [[], ['CLUE_03', 'CLUE_04'], [...CLUES]]) {
      const board = boardWith(collected);
      expect(board.run.phase).toBe('ACT2');
      expect(board.run.restartConfirmationVisible).toBe(false);
      expect(board.run.collectedClues).toEqual([...collected]);
      expect(board.run.solvedConclusions).toEqual([]);
      expect(board.run.wrongCombinations).toBe(0);
    }
  });

  test.prop([collectedArb, stepsArb], { numRuns: 400 })(
    'every submission does what the model says, from any set of collected clues',
    (collected, steps) => {
      foldAndCheck(boardWith(collected), steps);
    },
    30_000,
  );

  test.prop([sequenceArb], { numRuns: 200 })(
    'the same holds over sequences of the whole alphabet from the board with all clues collected',
    (actions) => {
      foldAndCheck(boardWith(CLUES), actions);
    },
    30_000,
  );

  test.prop([collectedArb, dedArb, fc.nat(2)], { numRuns: 300 })(
    'one submission: the exact set solves exactly its Conclusion, a strict subset or superset solves nothing',
    (collected, ded, variant) => {
      const board = boardWith(collected);
      const required = REQUIRED[ded];
      const outsider = CLUES.find((clue) => !required.includes(clue)) as string;
      const submitted =
        variant === 0
          ? [...required]
          : variant === 1
            ? required.slice(0, required.length - 1)
            : [...required, outsider];
      const { state, events } = dispatch(board, submitCombination(submitted));
      const solvesIt = variant === 0 && required.every((clue) => collected.includes(clue));
      expect(state.run.solvedConclusions).toEqual(solvesIt ? [ded] : []);
      expect(events).toEqual([]);
    },
  );

  it('the sampled programs reach each kind of submission, including solves before all clues are collected', () => {
    const tally = noTally();
    for (const [collected, steps] of fc.sample(fc.tuple(collectedArb, stepsArb), { numRuns: 400, seed: 9 })) {
      foldAndCheck(boardWith(collected), steps, tally);
    }
    for (const actions of fc.sample(sequenceArb, { numRuns: 100, seed: 99 })) {
      foldAndCheck(boardWith(CLUES), actions, tally);
    }
    expect(tally.solves).toBeGreaterThanOrEqual(150);
    expect(tally.solvesBeforeAllCollected).toBeGreaterThanOrEqual(80);
    expect(tally.solvesInOtherOrderOrRepeated).toBeGreaterThanOrEqual(100);
    expect(tally.repeat).toBeGreaterThanOrEqual(100);
    expect(tally.wrongSubset).toBeGreaterThanOrEqual(100);
    expect(tally.wrongSuperset).toBeGreaterThanOrEqual(200);
    expect(tally.wrongOther).toBeGreaterThanOrEqual(50);
    expect(tally.uncollected).toBeGreaterThanOrEqual(500);
    expect(tally.tooFew).toBeGreaterThanOrEqual(100);
  }, 30_000);

  describe('examples', () => {
    it('a strict subset of a required set counts one Wrong_Combination and solves nothing (R8.3)', () => {
      const board = boardWith(CLUES);
      for (const subset of [['CLUE_01', 'CLUE_05'], ['CLUE_05', 'CLUE_06'], ['CLUE_06', 'CLUE_01']]) {
        const { state, events } = dispatch(board, submitCombination(subset));
        expect(state.run.solvedConclusions).toEqual([]);
        expect(state.run.wrongCombinations).toBe(1);
        expect(events).toEqual([]);
      }
    });

    it('a strict superset of a required set counts one Wrong_Combination and solves nothing (R8.3)', () => {
      const board = boardWith(CLUES);
      for (const superset of [
        ['CLUE_03', 'CLUE_04', 'CLUE_01'],
        ['CLUE_02', 'CLUE_07', 'CLUE_03'],
        ['CLUE_01', 'CLUE_05', 'CLUE_06', 'CLUE_02'],
        [...CLUES],
      ]) {
        const { state } = dispatch(board, submitCombination(superset));
        expect(state.run.solvedConclusions).toEqual([]);
        expect(state.run.wrongCombinations).toBe(1);
      }
    });

    it('the exact set solves it in any order and with repeated cards, with no Wrong_Combination (R8.1, R8.2)', () => {
      const board = boardWith(CLUES);
      const { state } = applyAll(board, [
        submitCombination(['CLUE_06', 'CLUE_01', 'CLUE_05', 'CLUE_05']),
        submitCombination(['CLUE_04', 'CLUE_03', 'CLUE_04']),
      ]);
      expect(state.run.solvedConclusions).toEqual(['DED_01', 'DED_02']);
      expect(state.run.wrongCombinations).toBe(0);
    });

    it('the exact set of a solved Conclusion changes nothing, by reference, so the store notifies nobody (R8.4, R18.4)', () => {
      const solved = applyAll(boardWith(CLUES), [submitCombination(['CLUE_03', 'CLUE_04'])]).state;
      expect(solved.run.solvedConclusions).toEqual(['DED_02']);
      const again = dispatch(solved, submitCombination(['CLUE_04', 'CLUE_03']));
      // The same state object, not an equal copy: the store tells a no-op by reference.
      expect(again.state).toBe(solved);
      expect(again.events).toEqual([]);

      const store = createStore(solved);
      let stateCalls = 0;
      let eventCalls = 0;
      store.subscribe(() => (stateCalls += 1));
      store.subscribeEvents(() => (eventCalls += 1));
      store.dispatch(submitCombination(['CLUE_03', 'CLUE_04', 'CLUE_04']));
      expect(store.getState()).toBe(solved);
      expect(stateCalls).toBe(0);
      expect(eventCalls).toBe(0);
    });

    it('an uncollected card or fewer than two cards changes nothing (R8.5)', () => {
      const board = boardWith(['CLUE_03']);
      for (const clues of [['CLUE_03', 'CLUE_04'], ['CLUE_03'], [], ['CLUE_03', 'CLUE_03'], ['CLUE_04', 'CLUE_01']]) {
        expect(dispatch(board, submitCombination(clues))).toEqual({ state: board, events: [] });
      }
    });

    it('before all seven clues are collected a Combination is judged the same way (R8.10)', () => {
      const board = boardWith(['CLUE_03', 'CLUE_04', 'CLUE_02']);
      const wrong = dispatch(board, submitCombination(['CLUE_02', 'CLUE_03', 'CLUE_04'])).state;
      expect(wrong.run.solvedConclusions).toEqual([]);
      expect(wrong.run.wrongCombinations).toBe(1);
      const solved = dispatch(wrong, submitCombination(['CLUE_04', 'CLUE_03'])).state;
      expect(solved.run.solvedConclusions).toEqual(['DED_02']);
      expect(solved.run.wrongCombinations).toBe(1);
      expect(solved.run.collectedClues).toHaveLength(3);
    });
  });
});
