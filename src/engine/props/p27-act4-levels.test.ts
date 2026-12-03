// Feature: case-engine, Property 27: Find-the-source and Analyze are Pass or Good at ACT4
// In every state with Phase ACT4, "Find the source" and "Analyze" are Pass or Good.
//
// **Validates: Requirements 14.2, 14.3**
//
// How the test works:
//
// - Every Run below reaches ACT4 by Actions through the pure reducer, never by
//   editing the Run. Two sources of Runs are used:
//   1. Generated play orders. The clue, phone and trap Actions are shuffled and
//      played twice (a second pass picks up what the first pass did too early),
//      a Deduction_Board visit and a block of generated noise from `sequenceArb`
//      are inserted at random places, and then come the three Conclusions, the
//      Rewind, the Beats and a Final_Choice. A generated Run that does not reach
//      ACT4 is skipped; a separate test shows that most of them do, and that the
//      Leaflet, the Mistaken_Transfer, 1-3 Officer_Findings and each choice all
//      occur among the Runs that do.
//   2. `reachAct4(options)` with every option, followed by generated Actions; the
//      property is checked in every state of that tail that is still in ACT4.
// - The expected levels are written here as literals from the design table
//   ("Find the source": Good with the Leaflet, else Pass; "Analyze": Good with
//   three Officer_Findings, else Pass), read from the Run's own facts, and the
//   Level and line Text_Keys are checked against literal key lists. Needs_Attention
//   is never allowed for these two skills.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAct1, reachAct4 } from '../__fixtures__/reach';
import {
  advanceBeat,
  cancelRestart,
  checkDomain,
  choose,
  closeDeductionBoard,
  closeObj01Closeup,
  closeVerify,
  confirmTestDeposit,
  dispatch,
  examineObj03,
  getSkillResults,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  pressTransfer,
  proceedFromConsequence,
  readLeaflet,
  reportBeat4Presented,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type EngineState,
} from '../index';

const PASS_OR_GOOD = ['pass', 'good'] as const;
const LEVEL_KEYS = ['debrief.level.pass', 'debrief.level.good'] as const;
const FIND_SOURCE_LINES = ['debrief.line.findSource.pass', 'debrief.line.findSource.good'] as const;
const ANALYZE_LINES = ['debrief.line.analyze.pass', 'debrief.line.analyze.good'] as const;

/** Checks Property 27 on one state in ACT4, with the expected levels from the design table. */
function expectFindSourceAndAnalyzeReached(state: EngineState): void {
  expect(state.run.phase).toBe('ACT4');
  // Reaching ACT4 needs all three Conclusions, so CLUE_04 to CLUE_07 are collected (R14 note).
  for (const clue of ['CLUE_04', 'CLUE_05', 'CLUE_06', 'CLUE_07']) {
    expect(state.run.collectedClues).toContain(clue);
  }
  const results = getSkillResults(state);
  expect(results.map((result) => result.skill)).toEqual([
    'findSource',
    'analyze',
    'evaluate',
    'actCorrectly',
    'shareResponsibly',
  ]);
  const [findSource, analyze] = results;
  expect(PASS_OR_GOOD).toContain(findSource.level);
  expect(PASS_OR_GOOD).toContain(analyze.level);
  expect(LEVEL_KEYS).toContain(findSource.levelKey);
  expect(LEVEL_KEYS).toContain(analyze.levelKey);
  expect(FIND_SOURCE_LINES).toContain(findSource.lineKey);
  expect(ANALYZE_LINES).toContain(analyze.lineKey);
  // R14.2: Good with the Leaflet, Pass without it. R14.3: Good with three findings, Pass with one or two.
  expect(findSource.level).toBe(state.run.leafletRead ? 'good' : 'pass');
  expect(analyze.level).toBe(state.run.officerFindings.length === 3 ? 'good' : 'pass');
}

// --- Generated play orders ---------------------------------------------------

type Step = readonly Action[];
/** The longest chain of steps that must happen in order is five (phone, PIN, thread 2, Close_Verify, finding). */
const PASSES = 5;
const PIN = '2009';
/** Clue, phone and trap steps that every Run needs. The OBJ_01 close-up opens and closes as one step. */
const REQUIRED_STEPS: readonly Step[] = [
  [openObj01Closeup(), closeObj01Closeup()],
  [pickUpLoanNote()],
  [examineObj03()],
  [checkDomain()],
  [markTab2Anomaly('SIX_FINGER')],
  [markTab2Anomaly('CERT_TEXT')],
  [openPhone()],
  [submitPin(PIN)],
  [xrayThread1()],
  [openThread(2)],
  [closeVerify()],
];
const LEAFLET_STEP: Step = [readLeaflet()];
const TRANSFER_STEP: Step = [pressTransfer()];
const FINDING_STEPS: readonly Step[] = [
  [markOfficerFinding('INSIGNIA')],
  [markOfficerFinding('NAMEPLATE')],
  [markOfficerFinding('ACCOUNT')],
];
/** Every step that can be played; the optional ones are dropped by the flags of a play. */
const POOL: readonly Step[] = [...REQUIRED_STEPS, LEAFLET_STEP, TRANSFER_STEP, ...FINDING_STEPS];
const LEAFLET_INDEX = REQUIRED_STEPS.length;
const TRANSFER_INDEX = REQUIRED_STEPS.length + 1;
const FIRST_FINDING_INDEX = REQUIRED_STEPS.length + 2;

/** The Conclusions' exact clue sets, written out (DED_01, DED_02, DED_03). */
const COMBINATIONS: readonly (readonly string[])[] = [
  ['CLUE_01', 'CLUE_05', 'CLUE_06'],
  ['CLUE_03', 'CLUE_04'],
  ['CLUE_02', 'CLUE_07'],
];

type Play = {
  order: number[]; // a permutation of the POOL indices
  leaflet: boolean;
  mistaken: boolean;
  findingMask: number; // 1..7: which Officer_Findings are marked
  boardAt: number;
  boardOrder: number[]; // the order the three Conclusions are submitted in
  noise: Action[];
  noiseAt: number;
  phoneAction: 'TRANSFER' | 'DECLINE' | 'ANSWER';
};

const playArb: fc.Arbitrary<Play> = fc.record({
  order: fc.shuffledSubarray(
    POOL.map((_, index) => index),
    { minLength: POOL.length, maxLength: POOL.length },
  ),
  leaflet: fc.boolean(),
  mistaken: fc.boolean(),
  findingMask: fc.integer({ min: 1, max: 7 }),
  boardAt: fc.integer({ min: 0, max: 60 }),
  boardOrder: fc.shuffledSubarray([0, 1, 2], { minLength: 3, maxLength: 3 }),
  noise: sequenceArb,
  noiseAt: fc.integer({ min: 0, max: 30 }), // inside the first two passes, so later passes can finish the Run
  phoneAction: fc.constantFrom('TRANSFER', 'DECLINE', 'ANSWER'),
});

/** The Actions of a play: the shuffled steps PASSES times, a board visit and noise inserted, then the finish. */
function actionsOf(play: Play): Action[] {
  const wanted = (index: number): boolean => {
    if (index === LEAFLET_INDEX) return play.leaflet;
    if (index === TRANSFER_INDEX) return play.mistaken;
    if (index >= FIRST_FINDING_INDEX) return (play.findingMask & (1 << (index - FIRST_FINDING_INDEX))) !== 0;
    return true;
  };
  const pass = play.order.filter(wanted).flatMap((index) => [...POOL[index]]);
  const combos = play.boardOrder.map((index) => submitCombination(COMBINATIONS[index]));
  const board = [openDeductionBoard(), ...combos, closeDeductionBoard()];
  const body = Array.from({ length: PASSES }, () => pass).flat();
  body.splice(Math.min(play.boardAt, body.length), 0, ...board);
  // After the noise the player backs out of whatever it opened (a Restart_Confirmation, the close-up, the board).
  body.splice(Math.min(play.noiseAt, body.length), 0, ...play.noise, cancelRestart(), closeObj01Closeup(), closeDeductionBoard());
  return [
    ...body,
    // The finish: the board, the three Conclusions, the Rewind, the four Beats, one choice.
    closeDeductionBoard(),
    openDeductionBoard(),
    ...combos,
    pressReconstruct(),
    confirmTestDeposit(),
    advanceBeat(),
    advanceBeat(),
    advanceBeat(),
    reportBeat4Presented(),
    choose(play.phoneAction),
    proceedFromConsequence(),
  ];
}

function runPlay(play: Play): EngineState {
  const start = reachAct1();
  expect(start.run.phase).toBe('ACT1');
  expect(start.run.restartConfirmationVisible).toBe(false);
  return applyAll(start, actionsOf(play)).state;
}

describe('Property 27: Find-the-source and Analyze are Pass or Good at ACT4', () => {
  test.prop([playArb], { numRuns: 300 })(
    'every generated Run that reaches ACT4 has both skills at Pass or Good',
    (play) => {
      const state = runPlay(play);
      if (state.run.phase !== 'ACT4') return; // skipped: the non-vacuity test counts these
      expectFindSourceAndAnalyzeReached(state);
    },
    30_000,
  );

  test.prop(
    [
      fc.record({
        mistakenTransfer: fc.boolean(),
        leafletRead: fc.boolean(),
        officerFindings: fc.constantFrom(1, 2, 3),
        choice: fc.constantFrom('CHOICE_A', 'CHOICE_B', 'CHOICE_C'),
      }),
      sequenceArb,
    ],
    { numRuns: 150 },
  )(
    'reachAct4 with every option, and in every ACT4 state of the Actions that follow',
    (options, tail) => {
      let state = reachAct4(options);
      expectFindSourceAndAnalyzeReached(state);
      for (const action of tail) {
        state = dispatch(state, action).state;
        if (state.run.phase === 'ACT4') expectFindSourceAndAnalyzeReached(state);
      }
    },
    30_000,
  );

  it('the generated play orders reach ACT4 in most Runs and cover the optional facts', () => {
    const plays = fc.sample(playArb, { numRuns: 200, seed: 27 });
    const reached = plays.map(runPlay).filter((state) => state.run.phase === 'ACT4');
    expect(reached.length).toBeGreaterThanOrEqual(140);
    expect(reached.some((state) => state.run.leafletRead)).toBe(true);
    expect(reached.some((state) => !state.run.leafletRead)).toBe(true);
    expect(reached.some((state) => state.run.mistakenTransfer)).toBe(true);
    expect(reached.some((state) => !state.run.mistakenTransfer)).toBe(true);
    for (const findings of [1, 2, 3]) {
      expect(reached.filter((state) => state.run.officerFindings.length === findings).length).toBeGreaterThanOrEqual(10);
    }
    for (const choice of ['CHOICE_A', 'CHOICE_B', 'CHOICE_C']) {
      expect(reached.filter((state) => state.run.finalChoice === choice).length).toBeGreaterThanOrEqual(10);
    }
  });

  it('the reachAct4 Run with the fewest facts and the one with the most are both Pass or Good', () => {
    const fewest = reachAct4({ officerFindings: 1, leafletRead: false, mistakenTransfer: true, choice: 'CHOICE_A' });
    const most = reachAct4({ officerFindings: 3, leafletRead: true, mistakenTransfer: false, choice: 'CHOICE_C' });
    expect(getSkillResults(fewest).slice(0, 2).map((result) => result.level)).toEqual(['pass', 'pass']);
    expect(getSkillResults(most).slice(0, 2).map((result) => result.level)).toEqual(['good', 'good']);
  });
});
