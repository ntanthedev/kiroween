// Feature: case-engine, Property 25: Preference changes do not affect Run_State or events
// Inserting Language or Reduce_Effects changes anywhere in a sequence gives the same
// Run_State and the same Engine_Event sequence (same count, types and order) as the
// sequence without them.
//
// **Validates: Requirements 16.2, 16.6**
//
// How the test works:
//
// - Start states are built through the reach helpers, so the pool covers every Phase
//   (START_MENU to ACT4, the board before and after Case_01_Finished, the Beat 4 and
//   the Consequence states). Each is checked to have the Phase it is named for and no
//   Restart_Confirmation.
// - "Equal runs": the same appended sequence (the full alphabet from `sequenceArb`,
//   mixed with a sequence weighted towards the flashback, restart and board Actions
//   that the plain alphabet rarely reaches, and the ACT1 clue Actions) runs from two states that differ only in
//   Language and Reduce_Effects, chosen by real SET_LANGUAGE and SET_REDUCE_EFFECTS
//   Actions. The two end states must have equal `run` (so equal `runId` and `seq`),
//   equal event lists, equal `case01Finished` and equal other fields. Their Language
//   and Reduce_Effects must equal a small model written here: the last value the
//   sequence set, else the start value.
// - "Inserted": the sequence with every Preference Action removed, run from a start
//   state, gives the same `run` and events as the same sequence with Preference
//   Actions inserted at random places.
// - "One Preference Action": from any start state or state reached by a random prefix,
//   SET_LANGUAGE and SET_REDUCE_EFFECTS emit no event, return the same `run` object,
//   and change only their own field of `prefs`.
// - Non-vacuity tests check that the two start states really differ in Preferences,
//   that the sequences emit events, restart and reach several Phases.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import {
  applyAll,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllClues,
  reachAllSolved,
  reachBeat4,
  reachConsequence,
  reachPhoneUnlocked,
  restartTo,
} from '../__fixtures__/reach';
import {
  acceptCase,
  advanceBeat,
  checkDomain,
  closeObj01Closeup,
  closeVerify,
  examineObj03,
  markOfficerFinding,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  submitPin,
  xrayThread1,
  choose,
  confirmTestDeposit,
  dispatch,
  getPreferences,
  pressReconstruct,
  proceedFromConsequence,
  reportBeat4Presented,
  requestRestart,
  confirmRestart,
  restartPlayAgain,
  restartToBoard,
  selectCase,
  setLanguage,
  setReduceEffects,
  startGame,
  type Action,
  type EngineEvent,
  type EngineState,
  type Phase,
} from '../index';

type Language = 'VI' | 'EN';
type Prefs = { language: Language; reduceEffects: boolean };

/** Named start states, built by play. `phase` is what each one must be in. */
const STARTS: readonly { label: string; phase: Phase; state: EngineState }[] = (() => {
  const fresh = freshEngineForTest();
  const board = applyAll(fresh, [startGame()]).state;
  const briefing = applyAll(board, [selectCase('case_01_dem_xe_so')]).state;
  const act1 = reachAct1();
  const act4 = reachAct4({ mistakenTransfer: true, leafletRead: true, officerFindings: 2 });
  const solved = reachAllSolved();
  const act3 = reachAct3(solved);
  const beat4 = reachBeat4(true, act3);
  return [
    { label: 'START_MENU', phase: 'START_MENU', state: fresh },
    { label: 'CASE_SELECT before ACT4', phase: 'CASE_SELECT', state: board },
    { label: 'CASE_BRIEFING', phase: 'CASE_BRIEFING', state: briefing },
    { label: 'ACT1 start', phase: 'ACT1', state: act1 },
    { label: 'ACT1 phone unlocked', phase: 'ACT1', state: reachPhoneUnlocked() },
    { label: 'ACT1 all clues', phase: 'ACT1', state: reachAllClues() },
    { label: 'ACT2 all solved', phase: 'ACT2', state: solved },
    { label: 'ACT3 Beat 1', phase: 'ACT3', state: act3 },
    { label: 'ACT3 Beat 4', phase: 'ACT3', state: beat4 },
    { label: 'ACT3 Consequence', phase: 'ACT3', state: reachConsequence('CHOICE_B', beat4) },
    { label: 'ACT4', phase: 'ACT4', state: act4 },
    { label: 'CASE_SELECT after ACT4', phase: 'CASE_SELECT', state: restartTo(act4, 'CASE_SELECT') },
  ];
})();

/** The investigation states, where clues and scares give events, are drawn more often. */
const startArb = fc.oneof(
  { weight: 3, arbitrary: fc.constantFrom(...STARTS.filter(({ phase }) => phase === 'ACT1')) },
  { weight: 2, arbitrary: fc.constantFrom(...STARTS) },
);

const prefsArb: fc.Arbitrary<Prefs> = fc.record({
  language: fc.constantFrom<Language>('VI', 'EN'),
  reduceEffects: fc.boolean(),
});

/** The same state with the Preferences set through the real Preference Actions. */
const withPrefs = (state: EngineState, prefs: Prefs): EngineState =>
  applyAll(state, [setLanguage(prefs.language), setReduceEffects(prefs.reduceEffects)]).state;

const isPrefAction = (action: Action): boolean =>
  action.type === 'SET_LANGUAGE' || action.type === 'SET_REDUCE_EFFECTS';

/** Actions of the flashback, the board and the restarts, which the plain alphabet draws 1 in 59 each. */
const GUIDED: readonly Action[] = [
  openObj01Closeup(),
  closeObj01Closeup(),
  pickUpLoanNote(),
  examineObj03(),
  checkDomain(),
  openPhone(),
  submitPin('2009'),
  openThread(2),
  xrayThread1(),
  closeVerify(),
  markOfficerFinding('INSIGNIA'),
  openDeductionBoard(),
  selectCase('case_01_dem_xe_so'),
  acceptCase(),
  pressReconstruct(),
  confirmTestDeposit(),
  advanceBeat(),
  advanceBeat(),
  reportBeat4Presented(),
  choose('TRANSFER'),
  choose('DECLINE'),
  choose('ANSWER'),
  proceedFromConsequence(),
  requestRestart(),
  confirmRestart(),
  restartPlayAgain(),
  restartToBoard(),
];

const guidedSequenceArb: fc.Arbitrary<Action[]> = fc.array(
  fc.oneof(
    { weight: 3, arbitrary: actionArb },
    { weight: 3, arbitrary: fc.constantFrom(...GUIDED) },
  ),
  { maxLength: 60, size: 'max' },
);

const anySequenceArb: fc.Arbitrary<Action[]> = fc.oneof(sequenceArb, guidedSequenceArb);

/** The Language and Reduce_Effects a sequence leaves: the last value it set, else `start`. */
function modelPrefs(start: Prefs, actions: readonly Action[]): Prefs {
  let { language, reduceEffects } = start;
  for (const action of actions) {
    if (action.type === 'SET_LANGUAGE') language = action.language;
    if (action.type === 'SET_REDUCE_EFFECTS') reduceEffects = action.on;
  }
  return { language, reduceEffects };
}

/** Everything of the state except the two Preferences this property is about. */
const exceptLanguageAndEffects = (state: EngineState) => ({
  ...state,
  prefs: { case01Finished: state.prefs.case01Finished },
});

const eventsOf = (events: readonly EngineEvent[]) => events.map((event) => ({ ...event }));

describe('Property 25: Preference changes do not affect Run_State or events', () => {
  it.each(STARTS)('the start state $label is in $phase with no Restart_Confirmation', ({ phase, state }) => {
    expect(state.run.phase).toBe(phase);
    expect(state.run.restartConfirmationVisible).toBe(false);
  });

  test.prop([startArb, prefsArb, prefsArb, anySequenceArb], { numRuns: 300 })(
    'a sequence gives equal runs and events from two states that differ only in Language and Reduce_Effects',
    ({ state }, prefsA, prefsB, actions) => {
      const a = applyAll(withPrefs(state, prefsA), actions);
      const b = applyAll(withPrefs(state, prefsB), actions);
      // Run_State with its runId and seq, the events with their ids, and the rest of the state.
      expect(a.state.run).toEqual(b.state.run);
      expect(a.state.run.runId).toBe(b.state.run.runId);
      expect(a.state.run.nextSeq).toBe(b.state.run.nextSeq);
      expect(eventsOf(a.events)).toEqual(eventsOf(b.events));
      expect(exceptLanguageAndEffects(a.state)).toEqual(exceptLanguageAndEffects(b.state));
      // The Preferences end where the model says.
      const { language, reduceEffects } = getPreferences(a.state);
      expect({ language, reduceEffects }).toEqual(modelPrefs(prefsA, actions));
      const fromB = getPreferences(b.state);
      expect({ language: fromB.language, reduceEffects: fromB.reduceEffects }).toEqual(modelPrefs(prefsB, actions));
    },
    30_000,
  );

  test.prop(
    [
      startArb,
      anySequenceArb,
      fc.array(
        fc.record({
          at: fc.nat({ max: 60 }),
          action: fc.oneof(
            fc.constantFrom<Language>('VI', 'EN').map(setLanguage),
            fc.boolean().map(setReduceEffects),
          ),
        }),
        { maxLength: 12, size: 'max' },
      ),
    ],
    { numRuns: 300 },
  )(
    'inserting Preference changes anywhere in a sequence leaves the run and the events as without them',
    ({ state }, sequence, inserts) => {
      const base = sequence.filter((action) => !isPrefAction(action));
      const merged: Action[] = [...base];
      // Insert from the highest position down, so earlier positions stay valid.
      for (const { at, action } of [...inserts].sort((x, y) => y.at - x.at)) {
        merged.splice(Math.min(at, merged.length), 0, action);
      }
      expect(merged.filter((action) => !isPrefAction(action))).toEqual(base);
      const without = applyAll(state, base);
      const withInserts = applyAll(state, merged);
      expect(withInserts.state.run).toEqual(without.state.run);
      expect(eventsOf(withInserts.events)).toEqual(eventsOf(without.events));
      expect(withInserts.state.prefs.case01Finished).toBe(without.state.prefs.case01Finished);
      expect(withInserts.state.nextRunOrdinal).toBe(without.state.nextRunOrdinal);
    },
    30_000,
  );

  test.prop(
    [
      startArb,
      sequenceArb,
      fc.oneof(
        fc.constantFrom<Language>('VI', 'EN').map(setLanguage),
        fc.boolean().map(setReduceEffects),
      ),
    ],
    { numRuns: 300 },
  )(
    'a Preference Action emits no event, keeps the same run object and changes only its own Preference',
    ({ state }, prefix, action) => {
      const before = applyAll(state, prefix).state;
      const result = dispatch(before, action);
      expect(result.events).toEqual([]);
      expect(result.state.run).toBe(before.run);
      expect(result.state.nextRunOrdinal).toBe(before.nextRunOrdinal);
      expect(result.state.caseData).toBe(before.caseData);
      const expected =
        action.type === 'SET_LANGUAGE'
          ? { ...before.prefs, language: action.language }
          : action.type === 'SET_REDUCE_EFFECTS'
            ? { ...before.prefs, reduceEffects: action.on }
            : before.prefs;
      expect(result.state.prefs).toEqual(expected);
    },
  );

  it('the two start states differ in Preferences in most pairs, and the sequences emit events, restart and reach several Phases', () => {
    const samples = fc.sample(fc.tuple(startArb, prefsArb, prefsArb, anySequenceArb), { numRuns: 200, seed: 25 });
    let differing = 0;
    let withEvents = 0;
    let restarted = 0;
    const endPhases = new Set<Phase>();
    for (const [{ state }, prefsA, prefsB, actions] of samples) {
      if (prefsA.language !== prefsB.language || prefsA.reduceEffects !== prefsB.reduceEffects) differing += 1;
      const a = applyAll(withPrefs(state, prefsA), actions);
      if (a.events.length > 0) withEvents += 1;
      if (a.state.run.runId > state.run.runId) restarted += 1;
      endPhases.add(a.state.run.phase);
    }
    expect(differing).toBeGreaterThanOrEqual(120);
    expect(withEvents).toBeGreaterThanOrEqual(40);
    expect(restarted).toBeGreaterThanOrEqual(30);
    expect(endPhases.size).toBeGreaterThanOrEqual(5);
  });

  it('an example: a Preference change before and after each step of a Run changes nothing but the Preferences', () => {
    const plain = applyAll(reachAct1(), [requestRestart(), confirmRestart(), acceptCase()]);
    const noisy = applyAll(reachAct1(), [
      setLanguage('EN'),
      requestRestart(),
      setReduceEffects(true),
      confirmRestart(),
      setLanguage('VI'),
      acceptCase(),
      setReduceEffects(false),
    ]);
    expect(noisy.state.run).toEqual(plain.state.run);
    expect(noisy.events).toEqual(plain.events);
    expect(noisy.state.run.runId).toBe(plain.state.run.runId);
  });
});
