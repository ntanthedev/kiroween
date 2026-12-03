// Feature: case-engine, Property 11: Applying the same sequence to two Engines created by createEngine from the same Validation_Result gives equal Run_State, including Run_Identity, and equal Engine_Event sequences, including runId and seq.
//
// **Validates: Requirements 2.4, 2.5**
//
// How the test works:
//
// - One ValidationResult is built with `validateCaseData(case01, locales)`. Two
//   Engines are created from it with `createEngine`. They are separate objects
//   (each keeps its own frozen copy of the Case_Data), so the test cannot pass
//   by comparing a state with itself.
// - The same Action sequence is folded through the pure reducer on each Engine.
//   The end states are compared with `toEqual`, which includes `run.runId`,
//   `run.nextSeq`, `nextRunOrdinal` and the Preferences, and so are the event
//   lists, which include every event's `runId` and `seq`. Nothing is
//   normalised. The states after every single Action are compared too, so a
//   difference that a later Action hides is still found.
// - Sequences come from three sources:
//   1. a prefix of one complete scripted play (every Phase, a Mistaken_Transfer,
//      a choice, two Restarts and a second Run) followed by a `sequenceArb` tail;
//   2. a start state built by the `reachX` helpers on each Engine (phone
//      unlocked, all clues, all solved, Rewind, Beat 4, each Consequence, ACT4),
//      an optional Restart, and a tail that is `sequenceArb`-like with extra
//      Restart and replay Actions;
//   3. a plain `sequenceArb` from a Fresh_Run.
// - A non-vacuity example shows the sequences emit events, reach every Phase and
//   include Restarts, so equal results are not equal because nothing happened.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case01, validateCaseData } from '../../cases';
import { locales } from '../../locales';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import {
  applyAll,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllClues,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
  reachPhoneUnlocked,
  type ReachAct4Options,
} from '../__fixtures__/reach';
import {
  acceptCase,
  advanceBeat,
  cancelRestart,
  checkDomain,
  choose,
  closeObj01Closeup,
  closeVerify,
  closeWarning,
  confirmRestart,
  confirmTestDeposit,
  createEngine,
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
  pressTransfer,
  proceedFromConsequence,
  readLeaflet,
  reportBeat4Presented,
  requestHint,
  requestRestart,
  restartPlayAgain,
  restartToBoard,
  selectCase,
  startGame,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type ChoiceId,
  type EngineEvent,
  type EngineState,
  type Phase,
} from '../index';

const validation = validateCaseData(case01, locales);

/** A new Engine from the one shared ValidationResult. */
function newEngine(): EngineState {
  const created = createEngine(validation);
  if (!created.ok) throw new Error('newEngine: the Case #01 data was rejected');
  return created.state;
}

/**
 * One whole scripted play from START_MENU, written as literals: the menu, all
 * seven clues with a Mistaken_Transfer, the three Conclusions, the Rewind, the
 * four Beats, the choice, the debrief, "Play Case #01 again", a short second Run
 * that is restarted from the Pause_Menu, and a third Run whose restart request
 * is cancelled.
 */
const SCRIPTED_PLAY: readonly Action[] = [
  startGame(),
  selectCase('case_01_dem_xe_so'),
  acceptCase(),
  openObj01Closeup(),
  closeObj01Closeup(),
  requestHint(),
  pickUpLoanNote(),
  readLeaflet(),
  examineObj03(),
  checkDomain(),
  markTab2Anomaly('SIX_FINGER'),
  markTab2Anomaly('CERT_TEXT'),
  openPhone(),
  submitPin('0000'),
  submitPin('2009'),
  xrayThread1(),
  openThread(2),
  pressTransfer(),
  closeWarning(),
  closeVerify(),
  markOfficerFinding('INSIGNIA'),
  openDeductionBoard(),
  submitCombination(['CLUE_01', 'CLUE_02']),
  submitCombination(['CLUE_03', 'CLUE_04']),
  submitCombination(['CLUE_07', 'CLUE_02']),
  submitCombination(['CLUE_05', 'CLUE_06', 'CLUE_01']),
  pressReconstruct(),
  confirmTestDeposit(),
  advanceBeat(),
  advanceBeat(),
  advanceBeat(),
  reportBeat4Presented(),
  choose('ANSWER'),
  proceedFromConsequence(),
  restartPlayAgain(),
  acceptCase(),
  openObj01Closeup(),
  requestRestart(),
  confirmRestart(),
  acceptCase(),
  requestRestart(),
  cancelRestart(),
];

/** Restart Actions, drawn often in some tails so that Run_Identity changes mid-sequence. */
const restartActionArb: fc.Arbitrary<Action> = fc.constantFrom<Action>(
  requestRestart(),
  confirmRestart(),
  cancelRestart(),
  restartPlayAgain(),
  restartToBoard(),
);

/** Menu and investigation Actions that make a new Run emit events after a Restart. */
const replayActionArb: fc.Arbitrary<Action> = fc.constantFrom<Action>(
  startGame(),
  selectCase('case_01_dem_xe_so'),
  acceptCase(),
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
);

/**
 * `sequenceArb`-like tail: a sixth of the Actions are Restart Actions and a third
 * are replay Actions, so Runs restart and then emit events with their new
 * Run_Identity.
 */
const restartyTailArb: fc.Arbitrary<Action[]> = fc.array(
  fc.oneof(
    { weight: 3, arbitrary: actionArb },
    { weight: 1, arbitrary: restartActionArb },
    { weight: 2, arbitrary: replayActionArb },
  ),
  { maxLength: 60, size: 'max' },
);

/**
 * Applies `actions` one by one to two Engines that start in `start` and
 * `startB`, comparing the state and the events after every Action, and returns
 * the end result of the first one.
 */
function runOnTwoEngines(
  start: EngineState,
  startB: EngineState,
  actions: readonly Action[],
): { state: EngineState; events: EngineEvent[] } {
  expect(startB).toEqual(start);
  let a = start;
  let b = startB;
  const eventsA: EngineEvent[] = [];
  const eventsB: EngineEvent[] = [];
  for (const action of actions) {
    const resultA = dispatch(a, action);
    const resultB = dispatch(b, action);
    expect(resultB.state).toEqual(resultA.state);
    expect(resultB.events).toEqual(resultA.events);
    a = resultA.state;
    b = resultB.state;
    eventsA.push(...resultA.events);
    eventsB.push(...resultB.events);
  }
  expect(b).toEqual(a);
  expect(eventsB).toEqual(eventsA);
  return { state: a, events: eventsA };
}

/** Builds the same start state on a given Engine; the reach helpers take it as `from`. */
type StartBuilder = (engine: EngineState) => EngineState;

const toAllSolved: StartBuilder = (e) => reachAllSolved(reachAllClues(reachAct1(e)));
const toAct3: StartBuilder = (e) => reachAct3(toAllSolved(e));
const toAct4 =
  (options: ReachAct4Options): StartBuilder =>
  (e) =>
    reachAct4(options, reachAct1(e));
const toConsequence =
  (choice: ChoiceId): StartBuilder =>
  (e) =>
    reachConsequence(choice, reachBeat4(true, toAct3(e)));

/** Named start states built through the `reachX` helpers. */
const REACH_STARTS: readonly { name: string; build: StartBuilder }[] = [
  { name: 'START_MENU', build: (e) => e },
  { name: 'ACT1', build: (e) => reachAct1(e) },
  { name: 'phone unlocked', build: (e) => reachPhoneUnlocked(reachAct1(e)) },
  { name: 'all clues', build: (e) => reachAllClues(reachAct1(e)) },
  { name: 'all solved (ACT2)', build: toAllSolved },
  { name: 'Rewind (ACT3 Beat 1)', build: toAct3 },
  { name: 'Beat 4 not presented', build: (e) => reachBeat4(false, toAct3(e)) },
  { name: 'Beat 4 presented', build: (e) => reachBeat4(true, toAct3(e)) },
  { name: 'Consequence A', build: toConsequence('CHOICE_A') },
  { name: 'Consequence B', build: toConsequence('CHOICE_B') },
  { name: 'Consequence C', build: toConsequence('CHOICE_C') },
  { name: 'ACT4 default', build: toAct4({}) },
  {
    name: 'ACT4 A with Mistaken_Transfer',
    build: toAct4({ mistakenTransfer: true, leafletRead: true, officerFindings: 3, choice: 'CHOICE_A' }),
  },
  { name: 'ACT4 B', build: toAct4({ choice: 'CHOICE_B', officerFindings: 2 }) },
];

const reachStartArb = fc.constantFrom(...REACH_STARTS);

/**
 * How a reach-helper scenario may begin: no Restart, the Pause_Menu request with
 * its confirmation (valid in ACT1 to ACT3 only), or one of the two debrief
 * Restarts (valid in ACT4 only). A Restart that is out of context is a no-op.
 */
const restartPrefixArb: fc.Arbitrary<Action[]> = fc.constantFrom<Action[]>(
  [],
  [requestRestart(), confirmRestart()],
  [restartPlayAgain()],
  [restartToBoard()],
);

/** A prefix length of the scripted play and a random tail. */
const scriptedCaseArb = fc.record({
  length: fc.integer({ min: 0, max: SCRIPTED_PLAY.length }),
  tail: sequenceArb,
});

describe('Property 11: determinism across engines', () => {
  it('two Engines from one ValidationResult are separate objects with equal contents', () => {
    expect(validation.ok).toBe(true);
    const a = newEngine();
    const b = newEngine();
    expect(b).not.toBe(a);
    expect(b.caseData).not.toBe(a.caseData);
    expect(b.run).not.toBe(a.run);
    expect(b).toEqual(a);
  });

  it('the scripted play walks the whole flow, restarts twice and gives the same result on two Engines', () => {
    const { state, events } = runOnTwoEngines(newEngine(), newEngine(), SCRIPTED_PLAY);
    expect(state.run.phase).toBe('ACT1');
    expect(state.run.runId).toBe(2);
    expect(state.run.restartConfirmationVisible).toBe(false);
    expect(state.prefs.case01Finished).toBe(true);
    // The first Run (runId 0): seven clues and five scares are emitted, with seq from 0.
    const firstRun = events.filter((event) => event.id.runId === 0);
    expect(firstRun.filter((event) => event.kind === 'CLUE_COLLECTED')).toHaveLength(7);
    expect(firstRun.flatMap((event) => (event.kind === 'SCARE' ? [event.scare] : []))).toEqual(
      expect.arrayContaining(['SCARE_01', 'SCARE_02', 'SCARE_03', 'SCARE_04', 'SCARE_05']),
    );
    expect(firstRun.map((event) => event.id.seq)).toEqual(firstRun.map((_, index) => index));
    // The second Run (runId 1) holds the CLUE_01 of the replay, with seq restarting at 0.
    expect(events.filter((event) => event.id.runId === 1).map((event) => event.id.seq)).toEqual([0]);
  });

  test.prop([scriptedCaseArb], { numRuns: 150 })(
    'a prefix of the scripted play followed by a random tail gives equal states and events',
    ({ length, tail }) => {
      runOnTwoEngines(newEngine(), newEngine(), [...SCRIPTED_PLAY.slice(0, length), ...tail]);
    },
    30_000,
  );

  test.prop([reachStartArb, restartPrefixArb, restartyTailArb], { numRuns: 200 })(
    'a state built by the reach helpers followed by a tail with Restarts gives equal states and events',
    ({ build }, restartPrefix, tail) => {
      const a = build(newEngine());
      const b = build(newEngine());
      expect(b).not.toBe(a);
      runOnTwoEngines(a, b, [...restartPrefix, ...tail]);
    },
    30_000,
  );

  test.prop([sequenceArb], { numRuns: 200 })(
    'a plain random sequence from a Fresh_Run gives equal states and events',
    (actions) => {
      runOnTwoEngines(newEngine(), newEngine(), actions);
    },
    30_000,
  );

  it('the sequences emit events, reach every Phase and restart, so equality is not vacuous', () => {
    const scripted = fc
      .sample(scriptedCaseArb, { numRuns: 100, seed: 11 })
      .map(({ length, tail }) => applyAll(newEngine(), [...SCRIPTED_PLAY.slice(0, length), ...tail]));
    const reach = fc
      .sample(fc.tuple(reachStartArb, restartPrefixArb, restartyTailArb), { numRuns: 100, seed: 12 })
      .map(([{ build }, restartPrefix, tail]) => applyAll(build(newEngine()), [...restartPrefix, ...tail]));
    const plain = fc
      .sample(sequenceArb, { numRuns: 100, seed: 13 })
      .map((actions) => applyAll(newEngine(), actions));
    const all = [...scripted, ...reach, ...plain];

    for (const [name, group, least] of [
      ['scripted', scripted, 60],
      ['reach', reach, 20],
      ['plain', plain, 10],
    ] as const) {
      const withEvents = group.filter(({ events }) => events.length > 0).length;
      expect(withEvents, `${name} sequences that emit events`).toBeGreaterThanOrEqual(least);
    }

    const restarted = all.filter(({ state }) => state.run.runId >= 1);
    expect(restarted.length).toBeGreaterThanOrEqual(40);
    const eventsOfLaterRuns = all.flatMap(({ events }) => events).filter((event) => event.id.runId >= 1);
    expect(eventsOfLaterRuns.length).toBeGreaterThanOrEqual(40);

    const endPhases = new Set<Phase>(all.map(({ state }) => state.run.phase));
    for (const phase of ['START_MENU', 'CASE_SELECT', 'CASE_BRIEFING', 'ACT1', 'ACT2', 'ACT3', 'ACT4'] as const) {
      expect(endPhases.has(phase), `a sequence ends in ${phase}`).toBe(true);
    }
    const scareKinds = new Set(
      all.flatMap(({ events }) => events).flatMap((event) => (event.kind === 'SCARE' ? [event.scare] : [])),
    );
    expect(scareKinds.size).toBe(5);
  });
});
