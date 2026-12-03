// Feature: case-engine, Property 29: Case_Status across the Session
// Within a Session, every CASE_SELECT before the first Run that reaches ACT4 exposes
// Case #02 as LOCKED, and every CASE_SELECT after it exposes Case #02 as COMING_SOON,
// across Restarts. Case #01 is always UNLOCKED and Case #03 always LOCKED, and the
// three Case_Catalog entries appear in catalog order.
//
// **Validates: Requirements 3.3, 3.11, 3.14, 16.3, 16.4**
//
// How the test works:
//
// - One Session is a list of steps run on one Engine state that is never rebuilt, so
//   Preferences and Run_Identity carry over every Restart. A step is one of: a burst
//   of random Actions (the full alphabet, so it includes Preference changes, Restarts
//   and SELECT_CASE of every ID), walking into a fresh Run, abandoning a Run with a
//   Pause_Menu Restart, playing a whole Run to ACT4 (`reachAct4`, with random
//   options), "Back to the case board" or "Play Case #01 again" from ACT4, and an
//   explicit Preference change.
// - The model is written in the test and does not read `prefs.case01Finished` to
//   decide what is expected: "a Phase ACT4 has been observed in this Session". The
//   test looks at the Phase after every Action it applies itself and after every
//   helper (the helpers' own steps leave ACT4 only through a Restart Action the test
//   also applies, so an ACT4 is always seen).
// - After every Action or helper, in any Phase, the Preference Case_01_Finished must
//   equal the model (R16.3, R16.4). Whenever the Phase is CASE_SELECT the catalog must
//   be exactly the three literal entries below, with Case #02 LOCKED before the first
//   ACT4 and COMING_SOON from then on; `getCaseStatus` must agree; selecting Case #03
//   changes nothing; selecting Case #02 changes nothing before the first ACT4 and
//   exposes the Coming_Soon_Notice, staying in CASE_SELECT, after it; selecting
//   Case #01 moves to CASE_BRIEFING. These selects are probes on a copy: the Session
//   state is not changed by them.
// - A non-vacuity test runs fixed-seed Sessions and requires many CASE_SELECT visits
//   on both sides of the first ACT4, and Sessions with several Restarts and Runs.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb } from '../__fixtures__/arbitraries';
import {
  applyAll,
  freshEngineForTest,
  reachAct4,
  restartTo,
  type ReachAct4Options,
} from '../__fixtures__/reach';
import {
  acceptCase,
  dispatch,
  getCaseCatalog,
  getCaseStatus,
  getComingSoonNotice,
  getPreferences,
  restartPlayAgain,
  restartToBoard,
  selectCase,
  setLanguage,
  setReduceEffects,
  startGame,
  type Action,
  type ChoiceId,
  type EngineState,
} from '../index';

type Status = 'UNLOCKED' | 'LOCKED' | 'COMING_SOON';

/** The Case_Catalog in catalog order, written out; only Case #02 changes with the Session. */
const expectedCatalog = (case02: Status) => [
  { caseId: 'case_01_dem_xe_so', titleKey: 'case.case_01_dem_xe_so.title', status: 'UNLOCKED' },
  { caseId: 'case_02', titleKey: 'case.case_02.title', status: case02 },
  { caseId: 'case_03', titleKey: 'case.case_03.title', status: 'LOCKED' },
];

const NOTICE_KEY = 'caseSelect.comingSoonNotice';

type Step =
  | { kind: 'noise'; actions: Action[] }
  | { kind: 'enterRun' }
  | { kind: 'abandon'; actions: Action[] }
  | { kind: 'finish'; options: ReachAct4Options; thenBoard: boolean }
  | { kind: 'toBoard' }
  | { kind: 'playAgain' }
  | { kind: 'prefs'; language: 'VI' | 'EN'; reduceEffects: boolean };

/** What one Session did, for the non-vacuity test. */
type Trace = {
  /** CASE_SELECT states checked before and after the first ACT4. */
  visitsBefore: number;
  visitsAfter: number;
  /** Number of Runs that reached ACT4, and Restarts (Run_Identity changes) in the Session. */
  act4Runs: number;
  restarts: number;
};

const noiseArb = fc.array(actionArb, { maxLength: 20, size: 'max' });
const optionsArb: fc.Arbitrary<ReachAct4Options> = fc.record({
  mistakenTransfer: fc.boolean(),
  leafletRead: fc.boolean(),
  officerFindings: fc.constantFrom<1 | 2 | 3>(1, 2, 3),
  choice: fc.constantFrom<ChoiceId>('CHOICE_A', 'CHOICE_B', 'CHOICE_C'),
});

const stepArb: fc.Arbitrary<Step> = fc.oneof(
  { weight: 2, arbitrary: noiseArb.map((actions): Step => ({ kind: 'noise', actions })) },
  { weight: 2, arbitrary: fc.constant<Step>({ kind: 'enterRun' }) },
  { weight: 2, arbitrary: noiseArb.map((actions): Step => ({ kind: 'abandon', actions })) },
  {
    weight: 4,
    arbitrary: fc
      .tuple(optionsArb, fc.boolean())
      .map(([options, thenBoard]): Step => ({ kind: 'finish', options, thenBoard })),
  },
  { weight: 3, arbitrary: fc.constant<Step>({ kind: 'toBoard' }) },
  { weight: 1, arbitrary: fc.constant<Step>({ kind: 'playAgain' }) },
  {
    weight: 1,
    arbitrary: fc
      .record({ language: fc.constantFrom<'VI' | 'EN'>('VI', 'EN'), reduceEffects: fc.boolean() })
      .map(({ language, reduceEffects }): Step => ({ kind: 'prefs', language, reduceEffects })),
  },
);

const sessionArb = fc.array(stepArb, { minLength: 1, maxLength: 10, size: 'max' });

/** Runs one Session from game load and checks the property after every Action and helper. */
function runSession(steps: readonly Step[]): Trace {
  let state = freshEngineForTest();
  let sawAct4 = false;
  let fresh = false; // a Fresh_Run in ACT1 that no Action has touched yet
  const trace: Trace = { visitsBefore: 0, visitsAfter: 0, act4Runs: 0, restarts: 0 };

  /** Records the new state and checks everything the property says about it. */
  const observe = (next: EngineState): void => {
    if (next.run.runId !== state.run.runId) trace.restarts += 1;
    if (next.run.phase === 'ACT4' && state.run.phase !== 'ACT4') trace.act4Runs += 1;
    state = next;
    fresh = false;
    if (state.run.phase === 'ACT4') sawAct4 = true;
    // R16.3, R16.4: the Preference follows the model across every Restart.
    expect(getPreferences(state).case01Finished).toBe(sawAct4);
    if (state.run.phase !== 'CASE_SELECT') return;
    if (sawAct4) trace.visitsAfter += 1;
    else trace.visitsBefore += 1;
    const case02: Status = sawAct4 ? 'COMING_SOON' : 'LOCKED';
    expect(getCaseCatalog(state)).toEqual(expectedCatalog(case02));
    expect(getCaseStatus(state, 'case_01_dem_xe_so')).toBe('UNLOCKED');
    expect(getCaseStatus(state, 'case_02')).toBe(case02);
    expect(getCaseStatus(state, 'case_03')).toBe('LOCKED');
    // Probes on a copy.
    const pick03 = dispatch(state, selectCase('case_03'));
    expect(pick03.state).toBe(state);
    expect(pick03.events).toEqual([]);
    const pick02 = dispatch(state, selectCase('case_02'));
    expect(pick02.state.run.phase).toBe('CASE_SELECT');
    if (sawAct4) {
      expect(getComingSoonNotice(pick02.state)).toBe(NOTICE_KEY);
    } else {
      expect(pick02.state).toBe(state);
    }
    const pick01 = dispatch(state, selectCase('case_01_dem_xe_so'));
    expect(pick01.state.run.phase).toBe('CASE_BRIEFING');
  };

  const apply = (action: Action): void => {
    observe(dispatch(state, action).state);
  };

  /** Walks to a Fresh_Run in ACT1, from wherever the Session is. */
  const enterRun = (): void => {
    if (state.run.phase === 'START_MENU') apply(startGame());
    if (state.run.phase === 'CASE_SELECT') apply(selectCase('case_01_dem_xe_so'));
    if (state.run.phase === 'ACT4') apply(restartPlayAgain());
    if (['ACT1', 'ACT2', 'ACT3'].includes(state.run.phase)) observe(restartTo(state, 'CASE_BRIEFING'));
    if (state.run.phase === 'CASE_BRIEFING') apply(acceptCase());
    expect(state.run.phase).toBe('ACT1');
    fresh = true;
  };

  for (const step of steps) {
    switch (step.kind) {
      case 'noise':
        step.actions.forEach(apply);
        break;
      case 'enterRun':
        enterRun();
        break;
      case 'abandon': {
        step.actions.forEach(apply);
        if (['ACT1', 'ACT2', 'ACT3', 'ACT4'].includes(state.run.phase)) {
          observe(restartTo(state, 'CASE_BRIEFING'));
        }
        break;
      }
      case 'finish':
        if (!fresh) enterRun();
        observe(reachAct4(step.options, state));
        if (step.thenBoard) observe(restartTo(state, 'CASE_SELECT'));
        break;
      case 'toBoard':
        if (state.run.phase === 'ACT4') observe(restartTo(state, 'CASE_SELECT'));
        break;
      case 'playAgain':
        if (state.run.phase === 'ACT4') apply(restartPlayAgain());
        break;
      case 'prefs':
        apply(setLanguage(step.language));
        apply(setReduceEffects(step.reduceEffects));
        break;
    }
  }
  return trace;
}

describe('Property 29: Case_Status across the Session', () => {
  it('a new Engine starts with Case_01_Finished unset (R16.5), so the first catalog has Case #02 LOCKED', () => {
    const start = freshEngineForTest();
    expect(getPreferences(start).case01Finished).toBe(false);
    expect(start.run.phase).toBe('START_MENU');
    const { state } = applyAll(start, [startGame()]);
    expect(getCaseCatalog(state)).toEqual(expectedCatalog('LOCKED'));
  });

  it('the narrated Session: play to ACT4, back to the board, play again, restart from the pause menu, finish again', () => {
    let state = applyAll(freshEngineForTest(), [startGame()]).state;
    expect(getCaseStatus(state, 'case_02')).toBe('LOCKED');
    // A Run abandoned from the pause menu does not unlock Case #02.
    state = applyAll(state, [selectCase('case_01_dem_xe_so'), acceptCase()]).state;
    state = restartTo(state, 'CASE_BRIEFING');
    expect(getPreferences(state).case01Finished).toBe(false);
    state = applyAll(state, [acceptCase()]).state;
    // First ACT4, then the board.
    state = reachAct4({}, state);
    expect(getPreferences(state).case01Finished).toBe(true);
    state = restartTo(state, 'CASE_SELECT');
    expect(getCaseCatalog(state)).toEqual(expectedCatalog('COMING_SOON'));
    expect(getComingSoonNotice(dispatch(state, selectCase('case_02')).state)).toBe(NOTICE_KEY);
    // A second Run: abandoned from the pause menu, then finished and played again.
    state = applyAll(state, [selectCase('case_01_dem_xe_so'), acceptCase()]).state;
    state = restartTo(state, 'CASE_BRIEFING');
    state = applyAll(state, [acceptCase()]).state;
    state = restartTo(reachAct4({ choice: 'CHOICE_A' }, state), 'CASE_BRIEFING');
    state = applyAll(state, [acceptCase(), setLanguage('EN'), setReduceEffects(true)]).state;
    state = restartTo(reachAct4({ choice: 'CHOICE_B' }, state), 'CASE_SELECT');
    expect(getCaseCatalog(state)).toEqual(expectedCatalog('COMING_SOON'));
    expect(getCaseStatus(state, 'case_03')).toBe('LOCKED');
  });

  it('both Restart_Actions from ACT4 keep Case_01_Finished set (R16.3)', () => {
    const afterFirst = reachAct4();
    for (const restart of [restartPlayAgain(), restartToBoard()]) {
      const { state } = applyAll(afterFirst, [restart]);
      expect(getPreferences(state).case01Finished).toBe(true);
    }
  });

  test.prop([sessionArb], { numRuns: 150 })(
    'every CASE_SELECT shows Case #02 LOCKED before the first ACT4 and COMING_SOON after it',
    (steps) => {
      runSession(steps);
    },
    60_000,
  );

  it('the generated Sessions visit the case board on both sides of the first ACT4, over several Runs and Restarts', () => {
    const traces = fc.sample(sessionArb, { numRuns: 60, seed: 29 }).map(runSession);
    const sum = (pick: (trace: Trace) => number): number => traces.reduce((total, t) => total + pick(t), 0);
    expect(sum((t) => t.visitsBefore)).toBeGreaterThanOrEqual(30);
    expect(sum((t) => t.visitsAfter)).toBeGreaterThanOrEqual(30);
    expect(traces.filter((t) => t.visitsAfter > 0).length).toBeGreaterThanOrEqual(20);
    expect(traces.filter((t) => t.act4Runs >= 2).length).toBeGreaterThanOrEqual(8);
    expect(traces.filter((t) => t.restarts >= 3).length).toBeGreaterThanOrEqual(10);
  }, 60_000);
});
