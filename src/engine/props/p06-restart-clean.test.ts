// Feature: case-engine, Property 6: Restart gives a clean run that keeps Preferences
// For any sequence s and Restart_Target T offered at the end of s, s + Restart(T)
// gives Fresh at T up to Run_Identity, with the Preferences equal to those after
// s. For any s and t, s + Restart(T) + t gives the same Run_State and
// Skill_Results as t applied to Fresh at T with the same Preferences, up to
// Run_Identity.
//
// **Validates: Requirements 12.12, 14.8, 15.1, 15.2, 16.3**
//
// How the test works:
//
// - This is the only property that compares up to Run_Identity. The normaliser
//   `upToRunIdentity` replaces `run.runId` and `nextRunOrdinal` with 0 and
//   `event.id.runId` with 0; everything else, including every `seq`, is compared
//   as it is.
// - Start states are built by the reach helpers in ACT1, ACT2, ACT3 and ACT4 (the
//   ACT4 ones with different Mistaken_Transfer, Leaflet, Officer_Finding and
//   Final_Choice facts). A random prefix s (Preference changes and `sequenceArb`
//   noise) is appended; the property then needs a Phase from ACT1 to ACT4, where a
//   Restart is offered. From ACT1 to ACT3 the only Restart_Target is
//   CASE_BRIEFING (request, then confirm); from ACT4 both CASE_BRIEFING and
//   CASE_SELECT are offered.
// - Fresh at T is not taken from `freshRun`. First, the Run after the Restart is
//   compared with a literal written out field by field from the R15.2 reset list
//   (`literalFreshRun`). Second, a Fresh_Run at T is built independently through
//   the menu flow from a game-load Engine (START_MENU -> CASE_SELECT ->
//   CASE_BRIEFING) with the Preferences of s put on top.
// - The continuation t is applied to both the restarted state and that
//   independent Fresh_Run. The states, the Engine_Events (up to Run_Identity) and
//   the Skill_Results must agree. t is either plain `sequenceArb` noise or the
//   menu flow to ACT1 followed by noise, so it also runs inside a new Run.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { sequenceArb } from '../__fixtures__/arbitraries';
import {
  ACT1_PREFIX,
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
  reachSolved,
  restartTo,
} from '../__fixtures__/reach';
import {
  getSkillResults,
  selectCase,
  setLanguage,
  setReduceEffects,
  startGame,
  type Action,
  type EngineEvent,
  type EngineState,
  type Phase,
  type RunState,
} from '../index';
type Target = 'CASE_BRIEFING' | 'CASE_SELECT';
/** A start state, the Phase it must be in, and a name for failure output. */
type Start = { name: string; phase: Phase; state: EngineState };
const STARTS: readonly Start[] = [
  { name: 'ACT1 fresh', phase: 'ACT1', state: reachAct1() },
  { name: 'ACT1 phone unlocked', phase: 'ACT1', state: reachPhoneUnlocked() },
  { name: 'ACT1 all clues', phase: 'ACT1', state: reachAllClues() },
  { name: 'ACT2 one solved', phase: 'ACT2', state: reachSolved(['DED_01']) },
  { name: 'ACT2 all solved', phase: 'ACT2', state: reachAllSolved() },
  { name: 'ACT3 beat 1', phase: 'ACT3', state: reachAct3() },
  { name: 'ACT3 beat 4', phase: 'ACT3', state: reachBeat4(true) },
  { name: 'ACT3 consequence', phase: 'ACT3', state: reachConsequence('CHOICE_A') },
  { name: 'ACT4 default', phase: 'ACT4', state: reachAct4() },
  {
    name: 'ACT4 mistaken, leaflet, 3 findings, A',
    phase: 'ACT4',
    state: reachAct4({ mistakenTransfer: true, leafletRead: true, officerFindings: 3, choice: 'CHOICE_A' }),
  },
  { name: 'ACT4 choice B', phase: 'ACT4', state: reachAct4({ choice: 'CHOICE_B', officerFindings: 2 }) },
];
const startArb: fc.Arbitrary<Start> = fc.constantFrom(...STARTS);
/** A Preference change, so the Preferences kept by the Restart are not always the defaults. */
const prefActionArb: fc.Arbitrary<Action> = fc.constantFrom(
  setLanguage('EN'),
  setLanguage('VI'),
  setReduceEffects(true),
  setReduceEffects(false),
);
/** The sequence s: a few Preference changes, then noise over the whole alphabet. */
const prefixArb: fc.Arbitrary<Action[]> = fc
  .tuple(fc.array(prefActionArb, { maxLength: 3 }), sequenceArb)
  .map(([prefs, noise]) => [...prefs, ...noise]);
/** The continuation t: noise, or the menu flow to ACT1 followed by noise. */
const continuationArb: fc.Arbitrary<Action[]> = fc.oneof(
  sequenceArb,
  sequenceArb.map((noise) => [...ACT1_PREFIX, ...noise]),
);
const targetArb: fc.Arbitrary<Target> = fc.constantFrom<Target>('CASE_BRIEFING', 'CASE_SELECT');
const isRestartPhase = (phase: Phase): boolean =>
  phase === 'ACT1' || phase === 'ACT2' || phase === 'ACT3' || phase === 'ACT4';
/** The Restart_Targets the Pause_Menu (ACT1-ACT3) and the debrief (ACT4) offer. */
const offeredTarget = (phase: Phase, wanted: Target): Target => (phase === 'ACT4' ? wanted : 'CASE_BRIEFING');
/** Everything the property ignores: the Run_Identity of the Run and `nextRunOrdinal`. */
const upToRunIdentity = (state: EngineState): EngineState => ({
  ...state,
  nextRunOrdinal: 0,
  run: { ...state.run, runId: 0 },
});
const eventsUpToRunIdentity = (events: readonly EngineEvent[]): EngineEvent[] =>
  events.map((event) => ({ ...event, id: { runId: 0, seq: event.id.seq } }));
/** The Fresh_Run at `phase`, written field by field from the R15.2 reset list (not from `freshRun`). */
const literalFreshRun = (phase: Phase): RunState => ({
  runId: 0,
  nextSeq: 0,
  phase,
  collectedClues: [],
  obj01EverOpened: false,
  pinKnown: false,
  phoneUnlocked: false,
  wrongPasscodeVisible: false,
  obj05OpenedWhileLocked: false,
  leafletRead: false,
  tab2: { sixFinger: false, certText: false },
  trap: 'UNOPENED',
  mistakenTransfer: false,
  officerFindings: [],
  solvedConclusions: [],
  wrongCombinations: 0,
  rewindHappened: false,
  hintRequestCount: 0,
  currentHint: null,
  beat: null,
  beat1Confirmed: false,
  beat4Presented: false,
  finalChoice: null,
  emittedScares: [],
  comingSoonNoticeVisible: false,
  restartConfirmationVisible: false,
});
/**
 * A Fresh_Run at `target` built through the menu flow of a game-load Engine, with
 * `prefs` put on top. START_MENU -> CASE_SELECT is "Start", then CASE_BRIEFING is
 * "select Case #01"; neither touches the Preferences.
 */
function freshAt(target: Target, prefs: EngineState['prefs']): EngineState {
  const menu: Action[] = target === 'CASE_SELECT' ? [startGame()] : [startGame(), selectCase('case_01_dem_xe_so')];
  const { state } = applyAll(freshEngineForTest(), menu);
  if (state.run.phase !== target || state.run.nextSeq !== 0) {
    throw new Error(`freshAt: expected a Fresh_Run at ${target}, got ${state.run.phase}`);
  }
  return { ...state, prefs };
}
const sampleRestarts = (seed: number, runs: number) =>
  fc
    .sample(fc.tuple(startArb, prefixArb, targetArb), { numRuns: runs, seed })
    .map(([start, s, wanted]) => {
      const before = applyAll(start.state, s).state;
      return { before, wanted };
    });
describe('Property 6: Restart gives a clean run that keeps Preferences', () => {
  it.each(STARTS.map((start) => [start.name, start] as const))(
    'the start state %s is in its Phase with no Restart_Confirmation',
    (_name, start) => {
      expect(start.state.run.phase).toBe(start.phase);
      expect(start.state.run.restartConfirmationVisible).toBe(false);
    },
  );
  test.prop([startArb, prefixArb, targetArb], { numRuns: 300 })(
    's + Restart(T) is Fresh at T up to Run_Identity, with the Preferences of s',
    (start, s, wanted) => {
      const before = applyAll(start.state, s).state;
      fc.pre(isRestartPhase(before.run.phase));
      const target = offeredTarget(before.run.phase, wanted);
      const restarted = restartTo(before, target);
      // The R15.2 reset list, written out as literals.
      expect({ ...restarted.run, runId: 0 }).toEqual(literalFreshRun(target));
      // A new Run_Identity (R15.1), and the Preferences of s unchanged (R15.3, R16.3).
      expect(restarted.run.runId).not.toBe(before.run.runId);
      expect(restarted.prefs).toEqual(before.prefs);
      // The Fresh_Run at T built independently through the menu flow.
      expect(upToRunIdentity(restarted)).toEqual(upToRunIdentity(freshAt(target, before.prefs)));
    },
  );
  test.prop([startArb, prefixArb, targetArb, continuationArb], { numRuns: 200 })(
    's + Restart(T) + t gives the Run_State, events and Skill_Results of t on Fresh at T',
    (start, s, wanted, t) => {
      const before = applyAll(start.state, s).state;
      fc.pre(isRestartPhase(before.run.phase));
      const target = offeredTarget(before.run.phase, wanted);
      const viaRestart = applyAll(restartTo(before, target), t);
      const viaFresh = applyAll(freshAt(target, before.prefs), t);
      expect(upToRunIdentity(viaRestart.state)).toEqual(upToRunIdentity(viaFresh.state));
      expect(eventsUpToRunIdentity(viaRestart.events)).toEqual(eventsUpToRunIdentity(viaFresh.events));
      expect(getSkillResults(viaRestart.state)).toEqual(getSkillResults(viaFresh.state));
    },
    30_000,
  );
  it('the random prefixes end in each Phase from ACT1 to ACT4, so every Restart_Target is exercised', () => {
    const ends = sampleRestarts(6, 400).map(({ before }) => before.run.phase);
    const count = (phase: Phase): number => ends.filter((end) => end === phase).length;
    expect(count('ACT1')).toBeGreaterThanOrEqual(20);
    expect(count('ACT2')).toBeGreaterThanOrEqual(20);
    expect(count('ACT3')).toBeGreaterThanOrEqual(20);
    expect(count('ACT4')).toBeGreaterThanOrEqual(20);
    expect(ends.filter(isRestartPhase).length).toBeGreaterThanOrEqual(300);
  });
  it('the Preferences kept by a Restart are often not the defaults', () => {
    const changed = sampleRestarts(7, 200).filter(
      ({ before }) => before.prefs.language !== 'VI' || before.prefs.reduceEffects,
    );
    expect(changed.length).toBeGreaterThanOrEqual(60);
  });
  it('the continuation reaches a new Run past the briefing, with events, after a Restart', () => {
    const runs = fc
      .sample(fc.tuple(startArb, targetArb, continuationArb), { numRuns: 200, seed: 8 })
      .map(([start, wanted, t]) => {
        const target = offeredTarget(start.state.run.phase, wanted);
        return applyAll(restartTo(start.state, target), t);
      });
    expect(runs.filter(({ state }) => state.run.phase === 'ACT1').length).toBeGreaterThanOrEqual(30);
    expect(runs.filter(({ events }) => events.length > 0).length).toBeGreaterThanOrEqual(30);
  });
  it('a Restart from ACT4 keeps Case_01_Finished and offers both Restart_Targets (R15.4, R15.5, R16.3)', () => {
    const act4 = reachAct4({ choice: 'CHOICE_B' });
    expect(act4.prefs.case01Finished).toBe(true);
    for (const target of ['CASE_BRIEFING', 'CASE_SELECT'] as const) {
      const restarted = restartTo(act4, target);
      expect(restarted.run.phase).toBe(target);
      expect(restarted.prefs).toEqual(act4.prefs);
      expect(restarted.run.finalChoice).toBeNull();
    }
  });
});
