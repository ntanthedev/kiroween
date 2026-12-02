// Feature: case-engine, Property 37: Solved Conclusions are exposed with their keys in DED order
// In every state of every sequence, the solved-Conclusion selector returns exactly
// the solved Conclusions in the order DED_01, DED_02, DED_03, each with its
// heading and text Text_Keys, starting with the Action that solves it.
//
// **Validates: Requirements 8.1, 8.8, 8.12**
//
// How the test works:
//
// - A small model, written here from Requirements 8.1-8.5, 8.11 and 15.11, tracks
//   which Conclusions are solved. Before each Action it asks "does this Action
//   solve a Conclusion in this state?": a SUBMIT_COMBINATION in ACT2 with no
//   Restart_Confirmation, whose entries are all clue IDs of the case, whose set
//   has at least two cards that are all collected, and whose set equals the
//   literal requiredClues of one Conclusion. The model adds that Conclusion. A
//   Restart gives the new Run no solved Conclusion, so the model is emptied when
//   the Run_Identity changes. Nothing else changes the model.
// - After the start state and after every Action, `getSolvedConclusionCards`
//   must equal the model's cards: exactly the solved Conclusions, in the order
//   DED_01, DED_02, DED_03 whatever order they were solved in, each with its
//   literal heading and text Text_Keys. So a card is exposed after the very
//   Action that solves it and not before, in every Phase the sequence reaches,
//   and gone in the new Run after a Restart. `getSolvedConclusions` and
//   `getSolvedCount` must agree with the same model (R8.8).
// - The start states are ACT1 with nothing collected, ACT1 with all seven clues
//   collected and ACT2 with any ordered subset of the Conclusions already
//   solved (built by `reachSolved`). The sequences are weighted towards the
//   board: exact requiredClues sets in any order and with repeated cards, near
//   misses, unknown clue IDs, opening and closing the board, the Rewind, the
//   Restart_Confirmation and the Actions that collect clues; the whole Action
//   alphabet is mixed in. A separate example fails if the weighting stops
//   reaching the states the property is about.
// - The Engine has no Action beyond ACT3 Beat 1 yet, so ACT4 is not reachable by
//   play here. The Phase-independence example sets the Phase on a solved state
//   for each of the seven Phases to show the Selector reads no Phase.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb } from '../__fixtures__/arbitraries';
import {
  applyAll,
  reachAct1,
  reachAct3,
  reachAllClues,
  reachAllSolved,
  reachSolved,
  restartTo,
} from '../__fixtures__/reach';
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
  getPhase,
  getSolvedConclusionCards,
  getSolvedConclusions,
  getSolvedCount,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  requestRestart,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type DedId,
  type EngineState,
  type Phase,
  type SolvedConclusionCard,
} from '../index';

const DED_ORDER: readonly DedId[] = ['DED_01', 'DED_02', 'DED_03'];

/** The requiredClues of each Conclusion of Case #01 (script section 11). */
const REQUIRED: Readonly<Record<DedId, readonly string[]>> = {
  DED_01: ['CLUE_01', 'CLUE_05', 'CLUE_06'],
  DED_02: ['CLUE_03', 'CLUE_04'],
  DED_03: ['CLUE_02', 'CLUE_07'],
};

const KNOWN_CLUES = ['CLUE_01', 'CLUE_02', 'CLUE_03', 'CLUE_04', 'CLUE_05', 'CLUE_06', 'CLUE_07'] as const;

/** The card each Conclusion is exposed as, with literal Text_Keys (R1.17, R8.1). */
const CARD: Readonly<Record<DedId, SolvedConclusionCard>> = {
  DED_01: { ded: 'DED_01', headingKey: 'ded.DED_01.heading', textKey: 'ded.DED_01.text' },
  DED_02: { ded: 'DED_02', headingKey: 'ded.DED_02.heading', textKey: 'ded.DED_02.text' },
  DED_03: { ded: 'DED_03', headingKey: 'ded.DED_03.heading', textKey: 'ded.DED_03.text' },
};

const ALL_PHASES: readonly Phase[] = ['START_MENU', 'CASE_SELECT', 'CASE_BRIEFING', 'ACT1', 'ACT2', 'ACT3', 'ACT4'];

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

/** The Conclusions in `solved`, as the cards the Selector must return, in DED order. */
const cardsFor = (solved: ReadonlySet<DedId>): SolvedConclusionCard[] =>
  DED_ORDER.filter((ded) => solved.has(ded)).map((ded) => CARD[ded]);

/** Which Conclusion `action` solves in `before`, or `null` when it solves none. */
function solvedBy(before: EngineState, action: Action): DedId | null {
  if (action.type !== 'SUBMIT_COMBINATION') return null;
  if (before.run.phase !== 'ACT2' || before.run.restartConfirmationVisible) return null;
  const known: readonly string[] = KNOWN_CLUES;
  if (!action.clues.every((entry) => known.includes(entry))) return null;
  const cards = new Set(action.clues);
  if (cards.size < 2) return null;
  if (![...cards].every((card) => before.run.collectedClues.some((collected) => collected === card))) return null;
  const match = DED_ORDER.find(
    (ded) => REQUIRED[ded].length === cards.size && REQUIRED[ded].every((card) => cards.has(card)),
  );
  return match ?? null;
}

// ---------------------------------------------------------------------------
// Start states and sequences
// ---------------------------------------------------------------------------

type Start = { state: EngineState; solved: readonly DedId[] };

const startArb: fc.Arbitrary<Start> = fc.oneof(
  { weight: 1, arbitrary: fc.constant<Start>({ state: reachAct1(), solved: [] }) },
  { weight: 2, arbitrary: fc.constant<Start>({ state: reachAllClues(), solved: [] }) },
  {
    weight: 5,
    arbitrary: fc
      .uniqueArray(fc.constantFrom(...DED_ORDER), { maxLength: 3 })
      .map((order): Start => ({ state: reachSolved(order), solved: order })),
  },
);

/** The exact requiredClues of one Conclusion: any order, with 0-2 repeated cards (R8.2). */
const exactSetArb: fc.Arbitrary<Action> = fc.constantFrom(...DED_ORDER).chain((ded) =>
  fc
    .tuple(
      fc.shuffledSubarray([...REQUIRED[ded]], { minLength: REQUIRED[ded].length }),
      fc.array(fc.constantFrom(...REQUIRED[ded]), { maxLength: 2 }),
    )
    .map(([cards, repeats]) => submitCombination([...cards, ...repeats])),
);

/** Any set of distinct known clues: subsets, supersets, wrong sets and single cards. */
const anySetArb: fc.Arbitrary<Action> = fc
  .uniqueArray(fc.constantFrom(...KNOWN_CLUES), { maxLength: KNOWN_CLUES.length })
  .map(submitCombination);

/** A required set with an unknown clue ID in it, which is a no-op for the whole Action (R8.11). */
const unknownEntryArb: fc.Arbitrary<Action> = fc
  .tuple(fc.constantFrom(...DED_ORDER), fc.nat({ max: 3 }))
  .map(([ded, at]) => {
    const cards = [...REQUIRED[ded]];
    cards.splice(Math.min(at, cards.length), 0, 'CLUE_99');
    return submitCombination(cards);
  });

/** The Actions of the normal play path that collect clues in ACT1. */
const collectingArb: fc.Arbitrary<Action> = fc.constantFrom(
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
);

const boardActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 8, arbitrary: exactSetArb },
  { weight: 4, arbitrary: anySetArb },
  { weight: 1, arbitrary: unknownEntryArb },
  { weight: 3, arbitrary: fc.constant(openDeductionBoard()) },
  { weight: 2, arbitrary: fc.constant(closeDeductionBoard()) },
  { weight: 1, arbitrary: fc.constant(pressReconstruct()) },
  { weight: 2, arbitrary: fc.constant(requestRestart()) },
  { weight: 2, arbitrary: fc.constant(confirmRestart()) },
  { weight: 1, arbitrary: fc.constant(cancelRestart()) },
  { weight: 1, arbitrary: fc.constant(acceptCase()) },
);

const mixedActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 6, arbitrary: boardActionArb },
  { weight: 3, arbitrary: collectingArb },
  { weight: 1, arbitrary: actionArb },
);

const boardSequenceArb: fc.Arbitrary<Action[]> = fc.array(mixedActionArb, { maxLength: 60, size: 'max' });

// ---------------------------------------------------------------------------
// The fold
// ---------------------------------------------------------------------------

type Tally = {
  /** Actions that solved a Conclusion (a card appeared at that very step). */
  solvingSteps: number;
  /** ... where a card was inserted in front of a card that was already there. */
  insertedBeforeExisting: number;
  /** States that expose at least one card, by Phase. */
  withCardsIn: Record<Phase, number>;
  /** Restarts that took the cards away: the Run had cards, the new Run has none. */
  restartsFromCards: number;
  /** Submissions in ACT2 that changed nothing: no card appeared although cards could. */
  rejectedSubmissions: number;
};
const noTally = (): Tally => ({
  solvingSteps: 0,
  insertedBeforeExisting: 0,
  withCardsIn: { START_MENU: 0, CASE_SELECT: 0, CASE_BRIEFING: 0, ACT1: 0, ACT2: 0, ACT3: 0, ACT4: 0 },
  restartsFromCards: 0,
  rejectedSubmissions: 0,
});

/** The three Selectors must show exactly the model's Conclusions, in DED order. */
function expectExposed(state: EngineState, solved: ReadonlySet<DedId>): void {
  const ids = DED_ORDER.filter((ded) => solved.has(ded));
  expect(getSolvedConclusionCards(state)).toEqual(cardsFor(solved));
  expect(getSolvedConclusions(state)).toEqual(ids);
  expect(getSolvedCount(state)).toBe(ids.length);
}

/** Folds `actions` from `start`, checking Property 37 after the start and after each Action. */
function foldAndCheck(start: Start, actions: readonly Action[], tally: Tally = noTally()): void {
  let state = start.state;
  let solved = new Set<DedId>(start.solved);
  expectExposed(state, solved);
  for (const action of actions) {
    const before = state;
    const solving = solvedBy(before, action);
    state = dispatch(before, action).state;

    if (state.run.runId !== before.run.runId) {
      // A Restart: the new Run has no solved Conclusion (R8.12 "until the Run ends").
      if (solved.size > 0) tally.restartsFromCards += 1;
      solved = new Set();
    } else if (solving !== null && !solved.has(solving)) {
      tally.solvingSteps += 1;
      if (DED_ORDER.some((ded) => ded > solving && solved.has(ded))) tally.insertedBeforeExisting += 1;
      solved.add(solving);
    } else if (before.run.phase === 'ACT2' && action.type === 'SUBMIT_COMBINATION') {
      tally.rejectedSubmissions += 1;
    }

    expectExposed(state, solved);
    if (solved.size > 0) tally.withCardsIn[getPhase(state)] += 1;
  }
}

describe('Property 37: solved Conclusions are exposed with their keys in DED order', () => {
  test.prop([startArb, boardSequenceArb], { numRuns: 400 })(
    'every state shows exactly the solved Conclusions, in DED order, from the Action that solves each',
    (start, actions) => {
      foldAndCheck(start, actions);
    },
    30_000,
  );

  test.prop([startArb, fc.array(actionArb, { maxLength: 60, size: 'max' })], { numRuns: 200 })(
    'the same holds over sequences of the whole Action alphabet',
    (start, actions) => {
      foldAndCheck(start, actions);
    },
    30_000,
  );

  it('the weighted sequences solve in every order, in several Phases, and restart with cards', () => {
    const tally = noTally();
    for (const [start, actions] of fc.sample(fc.tuple(startArb, boardSequenceArb), { numRuns: 300, seed: 37 })) {
      foldAndCheck(start, actions, tally);
    }
    expect(tally.solvingSteps).toBeGreaterThanOrEqual(80);
    expect(tally.insertedBeforeExisting).toBeGreaterThanOrEqual(30);
    expect(tally.withCardsIn.ACT1).toBeGreaterThanOrEqual(500);
    expect(tally.withCardsIn.ACT2).toBeGreaterThanOrEqual(1200);
    expect(tally.withCardsIn.ACT3).toBeGreaterThanOrEqual(60);
    expect(tally.restartsFromCards).toBeGreaterThanOrEqual(35);
    expect(tally.rejectedSubmissions).toBeGreaterThanOrEqual(400);
  });

  it('a Conclusion solved first is exposed alone, then the others take their DED place (R8.1, R8.6, R8.12)', () => {
    const third = reachSolved(['DED_03']);
    expect(getSolvedConclusionCards(third)).toEqual([
      { ded: 'DED_03', headingKey: 'ded.DED_03.heading', textKey: 'ded.DED_03.text' },
    ]);
    const first = dispatch(third, submitCombination(['CLUE_06', 'CLUE_01', 'CLUE_05', 'CLUE_01'])).state;
    expect(getSolvedConclusionCards(first).map((card) => card.ded)).toEqual(['DED_01', 'DED_03']);
    const all = dispatch(first, submitCombination(['CLUE_04', 'CLUE_03'])).state;
    expect(getSolvedConclusionCards(all)).toEqual([
      { ded: 'DED_01', headingKey: 'ded.DED_01.heading', textKey: 'ded.DED_01.text' },
      { ded: 'DED_02', headingKey: 'ded.DED_02.heading', textKey: 'ded.DED_02.text' },
      { ded: 'DED_03', headingKey: 'ded.DED_03.heading', textKey: 'ded.DED_03.text' },
    ]);
    expect(getSolvedCount(all)).toBe(3);
  });

  it('a submission that solves nothing leaves the cards as they were (R8.3-R8.5, R8.11)', () => {
    const start = reachSolved(['DED_02']);
    const expected = [{ ded: 'DED_02', headingKey: 'ded.DED_02.heading', textKey: 'ded.DED_02.text' }];
    const noSolve: readonly string[][] = [
      ['CLUE_01', 'CLUE_05'], // a strict subset of DED_01
      ['CLUE_01', 'CLUE_05', 'CLUE_06', 'CLUE_07'], // a superset of DED_01
      ['CLUE_02', 'CLUE_04'], // a wrong pair
      ['CLUE_03', 'CLUE_04'], // DED_02 again
      ['CLUE_02', 'CLUE_07', 'CLUE_99'], // DED_03 with an unknown clue
      ['CLUE_02'], // fewer than two cards
      [],
    ];
    for (const clues of noSolve) {
      const next = dispatch(start, submitCombination(clues)).state;
      expect(getSolvedConclusionCards(next), clues.join()).toEqual(expected);
    }
  });

  it('a Conclusion needs its clues collected: the same sets solve nothing before they are (R8.5)', () => {
    const board = dispatch(reachAct1(), openDeductionBoard()).state;
    for (const ded of DED_ORDER) {
      expect(getSolvedConclusionCards(dispatch(board, submitCombination(REQUIRED[ded])).state)).toEqual([]);
    }
  });

  it('the cards stay in every Phase of the Run: ACT2, ACT1 after closing, ACT3 after the Rewind (R8.12)', () => {
    const board = reachAllSolved();
    const closed = dispatch(board, closeDeductionBoard()).state;
    const rewound = reachAct3(board);
    const phases = [board, closed, rewound].map((state) => getPhase(state));
    expect(phases).toEqual(['ACT2', 'ACT1', 'ACT3']);
    for (const state of [board, closed, rewound]) {
      expect(getSolvedConclusionCards(state)).toEqual(cardsFor(new Set(DED_ORDER)));
    }
  });

  it('the Selector reads no Phase: the same Run shows the same cards with each of the seven Phases set', () => {
    // Only the Selector is under test here, so the Phase is set on a solved state directly.
    // ACT4 cannot be reached by an Action yet; the debrief tasks add the path to it.
    const solved = reachAllSolved();
    for (const phase of ALL_PHASES) {
      const state: EngineState = { ...solved, run: { ...solved.run, phase } };
      expect(getSolvedConclusionCards(state), phase).toEqual([CARD.DED_01, CARD.DED_02, CARD.DED_03]);
    }
  });

  it('a Restart ends the cards, and the new Run exposes only what it solves itself (R8.12, R15.1)', () => {
    for (const before of [reachAllSolved(), reachSolved(['DED_02']), reachAct3()]) {
      expect(getSolvedConclusionCards(before).length).toBeGreaterThan(0);
      const restarted = restartTo(before, 'CASE_BRIEFING');
      expect(getSolvedConclusionCards(restarted)).toEqual([]);
      expect(getSolvedConclusions(restarted)).toEqual([]);
      expect(getSolvedCount(restarted)).toBe(0);
    }
    const again = applyAll(restartTo(reachAllSolved(), 'CASE_BRIEFING'), [acceptCase()]).state;
    expect(getPhase(again)).toBe('ACT1');
    expect(getSolvedConclusionCards(again)).toEqual([]);
    const second = reachSolved(['DED_02'], reachAllClues(again));
    expect(getSolvedConclusionCards(second)).toEqual([CARD.DED_02]);
  });
});
