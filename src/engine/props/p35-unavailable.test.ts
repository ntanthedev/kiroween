// Feature: case-engine, Property 35: Selectors return Unavailable_Result outside their Phases
// In every state of every sequence, each Selector content of the Requirement 20 table
// returns its Unavailable_Result whenever the Phase is outside the Phases listed for it,
// and also, inside a listed Phase, whenever the narrower condition does not hold (Beat
// content for a Beat that is not exposed; the Beat 1 explanation and test deposit result
// before Confirm; the Phone_Actions outside Beat 4; the Consequence before the Final_Choice).
//
// **Validates: Requirements 3.18, 20.1, 20.2, 20.4, 21.6**
//
// How the test works: start states are built through the real reducer (a fresh Run, and
// one state in each of ACT1, ACT2, ACT3 Beat 1, Beat 4, the Consequence and ACT4), then a
// generated Action sequence is folded through `dispatch`. In every state (the start and
// the state after each Action) every Selector of the design Selectors table that has an
// Unavailable_Result is compared with a table written out here from the raw Phase and the
// narrower condition: outside its Phases, or when the narrower condition fails, it must
// return exactly its Unavailable_Result; inside, it must return available content.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { sequenceArb } from '../__fixtures__/arbitraries';
import {
  cachedStarts,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
} from '../__fixtures__/reach';
import {
  dispatch,
  getBeat,
  getBeatContentKeys,
  getCaseCatalog,
  getCaseStatus,
  getClockLabel,
  getComingSoonNotice,
  getConclusionChain,
  getConsequence,
  getCurrentHint,
  getDebrief,
  getEvidenceMarks,
  getFindPasscodeMessage,
  getHudHeader,
  getPhoneActions,
  getReconstruct,
  getRestartConfirmation,
  getSkillResults,
  getStage,
  getTestDepositResult,
  getThread1View,
  getThread2View,
  getWrongPasscodeMessage,
  isPhoneLocked,
  type Action,
  type EngineState,
} from '../index';

type StartName = 'FRESH' | 'ACT1' | 'ACT2' | 'BEAT_1' | 'BEAT_4' | 'CONSEQUENCE' | 'ACT4';
const START_NAMES: StartName[] = ['FRESH', 'ACT1', 'ACT2', 'BEAT_1', 'BEAT_4', 'CONSEQUENCE', 'ACT4'];

const startState = cachedStarts((name: StartName): EngineState => {
  switch (name) {
    case 'FRESH':
      return freshEngineForTest();
    case 'ACT1':
      return reachAct1();
    case 'ACT2':
      return reachAllSolved();
    case 'BEAT_1':
      return reachAct3();
    case 'BEAT_4':
      return reachBeat4(true);
    case 'CONSEQUENCE':
      return reachConsequence('CHOICE_B');
    case 'ACT4':
      return reachAct4();
  }
});

const startNameArb = fc.constantFrom<StartName>(...START_NAMES);

type Tally = { states: number; unavailableByNarrow: number; available: number; phases: Set<string> };
const noTally = (): Tally => ({ states: 0, unavailableByNarrow: 0, available: 0, phases: new Set() });

/** Checks one Selector result against its expected availability: exact Unavailable_Result or available. */
function expectAvailability(
  name: string,
  available: boolean,
  value: unknown,
  unavailable: unknown,
  tally: Tally,
  narrowed = false,
): void {
  if (available) {
    expect(value, `${name} should be available`).not.toEqual(unavailable);
    tally.available += 1;
  } else {
    expect(value, `${name} should be its Unavailable_Result`).toEqual(unavailable);
    if (narrowed) tally.unavailableByNarrow += 1;
  }
}

/** Every Unavailable_Result rule of the design Selectors table, in this one state. */
function checkSelectors(state: EngineState, tally: Tally): void {
  const { run } = state;
  const phase = run.phase;
  const is = (...phases: string[]): boolean => phases.includes(phase);
  tally.states += 1;
  tally.phases.add(phase);

  // CASE_SELECT
  expectAvailability('getCaseCatalog', is('CASE_SELECT'), getCaseCatalog(state), [], tally);
  expect(getCaseStatus(state, 'bogus_case')).toBe('UNAVAILABLE');
  expectAvailability(
    'getCaseStatus',
    is('CASE_SELECT'),
    getCaseStatus(state, 'case_01_dem_xe_so'),
    'UNAVAILABLE',
    tally,
  );
  expectAvailability(
    'getComingSoonNotice',
    is('CASE_SELECT') && run.comingSoonNoticeVisible,
    getComingSoonNotice(state),
    null,
    tally,
    is('CASE_SELECT'),
  );

  // ACT1, ACT2
  expectAvailability('getHudHeader', is('ACT1', 'ACT2'), getHudHeader(state), null, tally);
  expectAvailability('getCurrentHint', is('ACT1', 'ACT2') && run.currentHint !== null, getCurrentHint(state), null, tally, is('ACT1', 'ACT2'));

  // ACT1, ACT2, ACT3
  expectAvailability('getStage', is('ACT1', 'ACT2', 'ACT3'), getStage(state), null, tally);
  expectAvailability('getClockLabel', is('ACT1', 'ACT2', 'ACT3'), getClockLabel(state), null, tally);
  expectAvailability('getRestartConfirmation', is('ACT1', 'ACT2', 'ACT3') && run.restartConfirmationVisible, getRestartConfirmation(state), false, tally);

  // ACT1: the phone
  expectAvailability('isPhoneLocked', is('ACT1'), isPhoneLocked(state), 'UNAVAILABLE', tally);
  expectAvailability('getThread1View', is('ACT1'), getThread1View(state), null, tally);
  expectAvailability('getThread2View', is('ACT1'), getThread2View(state), null, tally);
  expectAvailability('getEvidenceMarks', is('ACT1'), getEvidenceMarks(state), null, tally);
  expectAvailability(
    'getFindPasscodeMessage',
    is('ACT1') && !run.phoneUnlocked && !run.pinKnown,
    getFindPasscodeMessage(state),
    null,
    tally,
    is('ACT1'),
  );
  expectAvailability(
    'getWrongPasscodeMessage',
    is('ACT1') && !run.phoneUnlocked && run.wrongPasscodeVisible,
    getWrongPasscodeMessage(state),
    null,
    tally,
    is('ACT1'),
  );

  // ACT2
  expectAvailability('getReconstruct', is('ACT2'), getReconstruct(state), null, tally);
  expectAvailability(
    'getConclusionChain',
    is('ACT2') && run.solvedConclusions.length === 3,
    getConclusionChain(state),
    null,
    tally,
    is('ACT2'),
  );

  // ACT3: the flashback and the Consequence
  const beatExposed = is('ACT3') && run.beat !== null;
  expectAvailability('getBeat', beatExposed, getBeat(state), null, tally, is('ACT3'));
  expectAvailability('getBeatContentKeys', beatExposed, getBeatContentKeys(state), null, tally, is('ACT3'));
  expectAvailability(
    'getTestDepositResult',
    is('ACT3') && run.beat === 1 && run.beat1Confirmed,
    getTestDepositResult(state),
    null,
    tally,
    is('ACT3'),
  );
  expectAvailability('getPhoneActions', is('ACT3') && run.beat === 4, getPhoneActions(state), null, tally, is('ACT3'));
  expectAvailability(
    'getConsequence',
    is('ACT3') && run.finalChoice !== null,
    getConsequence(state),
    null,
    tally,
    is('ACT3'),
  );

  // The Beat 1 explanation is exposed only after Confirm, and Beat 4 has none.
  const content = getBeatContentKeys(state);
  if (content !== null) {
    const explanationExposed = run.beat === 1 ? run.beat1Confirmed : run.beat !== 4;
    expect(content.explanationKey !== null, 'explanation exposure').toBe(explanationExposed);
    if (run.beat === 1 && !run.beat1Confirmed) tally.unavailableByNarrow += 1;
  }

  // ACT4
  expectAvailability('getSkillResults', is('ACT4'), getSkillResults(state), [], tally);
  expectAvailability('getDebrief', is('ACT4') && run.finalChoice !== null, getDebrief(state), null, tally);
}

function foldAndCheck(start: StartName, actions: readonly Action[], tally: Tally = noTally()): void {
  let state = startState(start);
  checkSelectors(state, tally);
  for (const action of actions) {
    state = dispatch(state, action).state;
    checkSelectors(state, tally);
  }
}

describe('Property 35: Selectors return Unavailable_Result outside their Phases', () => {
  test.prop([startNameArb, sequenceArb], { numRuns: 200 })(
    'every Selector returns its Unavailable_Result outside its Phases and when its narrower condition fails',
    (start, actions) => {
      foldAndCheck(start, actions);
    },
    30_000,
  );

  it('the start states cover every Phase and both sides of the narrower conditions', () => {
    const tally = noTally();
    for (const name of START_NAMES) foldAndCheck(name, [], tally);
    for (const [start, actions] of fc.sample(fc.tuple(startNameArb, sequenceArb), { numRuns: 100, seed: 35 })) {
      foldAndCheck(start, actions, tally);
    }
    for (const phase of ['START_MENU', 'CASE_SELECT', 'CASE_BRIEFING', 'ACT1', 'ACT2', 'ACT3', 'ACT4']) {
      expect(tally.phases.has(phase), phase).toBe(true);
    }
    expect(tally.available).toBeGreaterThan(0);
    expect(tally.unavailableByNarrow).toBeGreaterThan(0);
  });
});
