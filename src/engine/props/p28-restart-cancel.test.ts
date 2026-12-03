// Feature: case-engine, Property 28: Request-restart then cancel is a round trip
// From any state in ACT1, ACT2 or ACT3 without a Restart_Confirmation, requesting
// "Play this case again" and then cancelling returns an equal Run_State (round
// trip).
//
// **Validates: Requirements 15.7, 15.8**
//
// How the test works:
//
// - Start states are built by the reach helpers in ACT1, ACT2 and ACT3, with a
//   random prefix of `sequenceArb` noise on top. The precondition (Phase ACT1 to
//   ACT3, no Restart_Confirmation) is asserted on every start state before the
//   Actions are appended; prefixes that leave it are discarded and a non-vacuity
//   test shows that most are kept, in all three Phases.
// - Round trip: REQUEST_RESTART exposes the Restart_Confirmation and changes
//   nothing else (R15.7); CANCEL_RESTART then gives back a state equal to the
//   start state, with no event on either dispatch (R15.8).
// - Between the request and the cancel, a generated list of Actions is dispatched.
//   It mixes Actions that are valid in the Phase (the investigation path, board
//   submissions, Reconstruct, Beat Actions, choices, Hint requests) with noise over
//   the whole alphabet, minus CONFIRM_RESTART and CANCEL_RESTART. Every such Action
//   leaves Run_State unchanged and emits no event (R15.11). A Preference change is
//   the one thing that may change the state, and only `prefs` (R16.2): the test
//   models it by hand (a valid language or a boolean replaces the value) and then
//   expects the cancelled state to equal the start state with those Preferences.
//   A non-vacuity test shows that, without the Restart_Confirmation, these same
//   Actions do change Run_State often, so the guard is what the test exercises.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case01 } from '../../cases';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import {
  applyAll,
  reachAct1,
  reachAct3,
  reachAllClues,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
  reachPhoneUnlocked,
  reachSolved,
  reachTrap,
} from '../__fixtures__/reach';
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
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  proceedFromConsequence,
  reportBeat4Presented,
  requestHint,
  requestRestart,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type EngineState,
  type Phase,
  type Preferences,
} from '../index';
type Start = { name: string; phase: Phase; state: EngineState };
const STARTS: readonly Start[] = [
  { name: 'ACT1 fresh', phase: 'ACT1', state: reachAct1() },
  { name: 'ACT1 phone unlocked', phase: 'ACT1', state: reachPhoneUnlocked() },
  { name: 'ACT1 trap flooding', phase: 'ACT1', state: reachTrap('FLOODING', false) },
  { name: 'ACT1 all clues', phase: 'ACT1', state: reachAllClues() },
  { name: 'ACT2 one solved', phase: 'ACT2', state: reachSolved(['DED_01']) },
  { name: 'ACT2 all solved', phase: 'ACT2', state: reachAllSolved() },
  { name: 'ACT3 beat 1', phase: 'ACT3', state: reachAct3() },
  { name: 'ACT3 beat 4 not presented', phase: 'ACT3', state: reachBeat4(false) },
  { name: 'ACT3 beat 4 presented', phase: 'ACT3', state: reachBeat4(true) },
  { name: 'ACT3 consequence', phase: 'ACT3', state: reachConsequence('CHOICE_B') },
];
const startArb: fc.Arbitrary<Start> = fc.constantFrom(...STARTS);
/** The prefix either leaves the start state alone or adds noise (which may reach another Phase). */
const prefixArb: fc.Arbitrary<Action[]> = fc.oneof(
  { weight: 1, arbitrary: fc.constant<Action[]>([]) },
  { weight: 2, arbitrary: sequenceArb.map((noise) => noise.slice(0, 12)) },
  { weight: 2, arbitrary: sequenceArb },
);
const BOARD_SETS: readonly (readonly string[])[] = [
  ['CLUE_01', 'CLUE_05', 'CLUE_06'],
  ['CLUE_03', 'CLUE_04'],
  ['CLUE_02', 'CLUE_07'],
];
/** Actions that do something in at least one of ACT1, ACT2 and ACT3 when no Restart_Confirmation is exposed. */
const inPhaseActionArb: fc.Arbitrary<Action> = fc.oneof(
  fc.constantFrom(
    openObj01Closeup(),
    closeObj01Closeup(),
    pickUpLoanNote(),
    examineObj03(),
    checkDomain(),
    markTab2Anomaly('SIX_FINGER'),
    markTab2Anomaly('CERT_TEXT'),
    openPhone(),
    submitPin(case01.phonePin),
    xrayThread1(),
    openThread(2),
    closeVerify(),
    markOfficerFinding('INSIGNIA'),
    markOfficerFinding('ACCOUNT'),
    openDeductionBoard(),
    closeDeductionBoard(),
    pressReconstruct(),
    confirmTestDeposit(),
    advanceBeat(),
    reportBeat4Presented(),
    choose('TRANSFER'),
    choose('DECLINE'),
    choose('ANSWER'),
    proceedFromConsequence(),
    requestHint(),
    requestRestart(),
  ),
  fc.constantFrom(...BOARD_SETS).map((clues) => submitCombination([...clues])),
);
const isRestartOrCancel = (action: Action): boolean =>
  action.type === 'CONFIRM_RESTART' || action.type === 'CANCEL_RESTART';
/** Anything but the confirm and cancel of the Restart_Confirmation. */
const betweenActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 3, arbitrary: inPhaseActionArb },
  { weight: 2, arbitrary: actionArb.filter((action) => !isRestartOrCancel(action)) },
);
const betweenArb: fc.Arbitrary<Action[]> = fc.array(betweenActionArb, { maxLength: 40, size: 'max' });
const isOffered = (state: EngineState): boolean =>
  (state.run.phase === 'ACT1' || state.run.phase === 'ACT2' || state.run.phase === 'ACT3') &&
  !state.run.restartConfirmationVisible;
/** The Preferences after Preference Actions only, by the rules of R16.2 written out here. */
function prefsAfter(prefs: Preferences, actions: readonly Action[]): Preferences {
  let next = prefs;
  for (const action of actions) {
    if (action.type === 'SET_LANGUAGE' && (action.language === 'VI' || action.language === 'EN')) {
      next = { ...next, language: action.language };
    } else if (action.type === 'SET_REDUCE_EFFECTS' && typeof action.on === 'boolean') {
      next = { ...next, reduceEffects: action.on };
    }
  }
  return next;
}
const isPreferenceAction = (action: Action): boolean =>
  action.type === 'SET_LANGUAGE' || action.type === 'SET_REDUCE_EFFECTS';
/** The start state after the prefix, with the Phase and Restart_Confirmation precondition asserted. */
const startAfter = (start: Start, prefix: readonly Action[]): EngineState => {
  const { state } = applyAll(start.state, prefix);
  fc.pre(isOffered(state));
  return state;
};
describe('Property 28: request-restart then cancel is a round trip', () => {
  it.each(STARTS.map((start) => [start.name, start] as const))(
    'the start state %s is in its Phase with no Restart_Confirmation',
    (_name, start) => {
      expect(start.state.run.phase).toBe(start.phase);
      expect(start.state.run.restartConfirmationVisible).toBe(false);
      expect(isOffered(start.state)).toBe(true);
    },
  );
  test.prop([startArb, prefixArb], { numRuns: 300 })(
    'requesting and cancelling gives back an equal state with no event',
    (start, prefix) => {
      const before = startAfter(start, prefix);
      const requested = dispatch(before, requestRestart());
      // R15.7: the Restart_Confirmation is exposed and nothing else changes.
      expect(requested.events).toEqual([]);
      expect(requested.state.run.restartConfirmationVisible).toBe(true);
      expect(requested.state).toEqual({ ...before, run: { ...before.run, restartConfirmationVisible: true } });
      // R15.8: the cancel returns the state before the request.
      const cancelled = dispatch(requested.state, cancelRestart());
      expect(cancelled.events).toEqual([]);
      expect(cancelled.state).toEqual(before);
      expect(cancelled.state.run.restartConfirmationVisible).toBe(false);
    },
  );
  test.prop([startArb, prefixArb, betweenArb], { numRuns: 300 })(
    'every Action between the request and the cancel, other than confirm and cancel, leaves Run_State unchanged with no event',
    (start, prefix, between) => {
      const before = startAfter(start, prefix);
      let current = dispatch(before, requestRestart()).state;
      const exposed = current.run;
      expect(exposed.restartConfirmationVisible).toBe(true);
      for (const action of between) {
        const result = dispatch(current, action);
        expect(result.events).toEqual([]);
        expect(result.state.run).toEqual(exposed);
        if (!isPreferenceAction(action)) expect(result.state).toEqual(current);
        current = result.state;
      }
      const cancelled = dispatch(current, cancelRestart());
      expect(cancelled.events).toEqual([]);
      // Only Preferences may differ from the start state, as the model says.
      expect(cancelled.state).toEqual({ ...before, prefs: prefsAfter(before.prefs, between) });
    },
    30_000,
  );
  it('the start states are found in ACT1, ACT2 and ACT3 after the random prefixes', () => {
    const phases = fc
      .sample(fc.tuple(startArb, prefixArb), { numRuns: 300, seed: 28 })
      .map(([start, prefix]) => applyAll(start.state, prefix).state)
      .filter(isOffered)
      .map((state) => state.run.phase);
    expect(phases.length).toBeGreaterThanOrEqual(200);
    for (const phase of ['ACT1', 'ACT2', 'ACT3'] as const) {
      expect(phases.filter((p) => p === phase).length).toBeGreaterThanOrEqual(30);
    }
  });
  it('without the Restart_Confirmation the same Actions change Run_State often, so the guard is what is tested', () => {
    const samples = fc.sample(fc.tuple(startArb, betweenArb), { numRuns: 200, seed: 29 });
    const changing = samples.filter(([start, between]) => {
      const { state } = applyAll(start.state, between.filter((action) => action.type !== 'REQUEST_RESTART'));
      return JSON.stringify(state.run) !== JSON.stringify(start.state.run);
    });
    expect(changing.length).toBeGreaterThanOrEqual(80);
    // Several Phases are among them.
    expect(new Set(changing.map(([start]) => start.phase)).size).toBe(3);
  });
  it('a second request while the Restart_Confirmation is exposed changes nothing, and one cancel still returns the start state (R15.11)', () => {
    const start = reachAllClues();
    const once = dispatch(start, requestRestart()).state;
    const twice = dispatch(once, requestRestart());
    expect(twice.state).toBe(once);
    expect(twice.events).toEqual([]);
    expect(dispatch(twice.state, cancelRestart()).state).toEqual(start);
  });
});
