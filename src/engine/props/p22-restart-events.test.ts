// Feature: case-engine, Property 22: Events after a Restart carry only the new Run_Identity
// For any s, Restart(T) and continuation t, every Engine_Event exposed after the
// Restart carries the actual Run_Identity of the current Run, and none carries
// the Run_Identity of an earlier Run.
//
// **Validates: Requirements 15.3, 15.10**
//
// How the test works:
//
// - Start states come from the reach helpers (ACT1 to ACT4). A random prefix s of
//   `sequenceArb` noise is appended and may itself contain Restarts. The property
//   then needs a Phase from ACT1 to ACT4, where `restartTo` does the Restart
//   (request and confirm from ACT1 to ACT3; "Play Case #01 again" or "Back to
//   the case board" from ACT4).
// - A small model written in the test says what the Run_Identity must be. The
//   game-load Run has `runId` 0 and every Restart gives the next number, so the
//   Run after the Restart has `runId` = (the highest Run_Identity seen so far) + 1.
//   The set of earlier Run_Identities is collected from the states and events of s.
// - The continuation t is folded Action by Action. For every dispatch, every
//   event must carry the `runId` of the Run in `result.state` (the actual
//   Run_Identity of the current Run), must not carry an earlier Run's, and its
//   `seq` must be the number of events that Run has emitted so far, so each Run
//   counts 0, 1, 2, ... (R15.10). `run.nextSeq` must agree with that count. A
//   Restart inside t (request and confirm, or "Play Case #01 again") starts the
//   model again for the next Run_Identity.
// - t is built from segments: noise over the whole alphabet, the menu flow plus a
//   fixed investigation path that emits clue and scare events, and further
//   Restarts. A non-vacuity test shows that events from several Runs occur.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case01 } from '../../cases';
import { actionArb } from '../__fixtures__/arbitraries';
import {
  ACT1_PREFIX,
  applyAll,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllClues,
  reachAllSolved,
  reachBeat4,
  reachPhoneUnlocked,
  restartTo,
} from '../__fixtures__/reach';
import {
  acceptCase,
  checkDomain,
  closeObj01Closeup,
  closeVerify,
  confirmRestart,
  dispatch,
  examineObj03,
  markOfficerFinding,
  markTab2Anomaly,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  requestRestart,
  restartPlayAgain,
  submitPin,
  xrayThread1,
  type Action,
  type EngineEvent,
  type EngineState,
  type Phase,
} from '../index';
type Target = 'CASE_BRIEFING' | 'CASE_SELECT';
type Start = { name: string; phase: Phase; state: EngineState };
const STARTS: readonly Start[] = [
  { name: 'ACT1 fresh', phase: 'ACT1', state: reachAct1() },
  { name: 'ACT1 phone unlocked', phase: 'ACT1', state: reachPhoneUnlocked() },
  { name: 'ACT1 all clues', phase: 'ACT1', state: reachAllClues() },
  { name: 'ACT2 all solved', phase: 'ACT2', state: reachAllSolved() },
  { name: 'ACT3 beat 1', phase: 'ACT3', state: reachAct3() },
  { name: 'ACT3 beat 4', phase: 'ACT3', state: reachBeat4(true) },
  { name: 'ACT4 default', phase: 'ACT4', state: reachAct4() },
  { name: 'ACT4 choice A', phase: 'ACT4', state: reachAct4({ choice: 'CHOICE_A', mistakenTransfer: true }) },
];
const startArb: fc.Arbitrary<Start> = fc.constantFrom(...STARTS);
const targetArb: fc.Arbitrary<Target> = fc.constantFrom<Target>('CASE_BRIEFING', 'CASE_SELECT');
/** The Actions of a quick investigation in ACT1 that emit SCARE_01 and several clue events. */
const INVESTIGATION: readonly Action[] = [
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
];
/** One piece of t. */
const segmentArb: fc.Arbitrary<Action[]> = fc.oneof(
  { weight: 3, arbitrary: fc.array(actionArb, { maxLength: 15, size: 'max' }) },
  { weight: 3, arbitrary: fc.constant<Action[]>([...ACT1_PREFIX, ...INVESTIGATION]) },
  { weight: 1, arbitrary: fc.constant<Action[]>([...ACT1_PREFIX, acceptCase()]) },
  { weight: 2, arbitrary: fc.constant<Action[]>([requestRestart(), confirmRestart()]) },
  { weight: 1, arbitrary: fc.constant<Action[]>([restartPlayAgain()]) },
);
const continuationArb: fc.Arbitrary<Action[]> = fc
  .array(segmentArb, { maxLength: 6 })
  .map((segments) => segments.flat());
const prefixArb: fc.Arbitrary<Action[]> = fc.array(actionArb, { maxLength: 60, size: 'max' });
const isRestartPhase = (phase: Phase): boolean =>
  phase === 'ACT1' || phase === 'ACT2' || phase === 'ACT3' || phase === 'ACT4';
/** Only ACT4 offers CASE_SELECT as a Restart_Target; the Pause_Menu restarts at CASE_BRIEFING. */
const offeredTarget = (phase: Phase, wanted: Target): Target => (phase === 'ACT4' ? wanted : 'CASE_BRIEFING');
/** What a run of the model saw after the Restart. */
type Observed = {
  events: EngineEvent[];
  /** The Run_Identities of the Runs that exposed at least one event after the Restart. */
  runsWithEvents: Set<number>;
  /** The Run_Identity of the Run right after the Restart, and how many Runs the continuation started. */
  firstRunId: number;
  restartsInContinuation: number;
};
/**
 * Plays s, the Restart to `wanted` (if offered) and t, checking P22 at every
 * dispatch after the Restart. Returns null when the end of s is not in a Phase
 * from ACT1 to ACT4.
 */
function playAndCheck(start: EngineState, s: readonly Action[], wanted: Target, t: readonly Action[]): Observed | null {
  // The model: the Run_Identities seen so far, and how many events the current Run has exposed.
  const earlier = new Set<number>([start.run.runId]);
  let current = start;
  for (const action of s) {
    const result = dispatch(current, action);
    for (const event of result.events) earlier.add(event.id.runId);
    current = result.state;
    earlier.add(current.run.runId);
  }
  if (!isRestartPhase(current.run.phase)) return null;
  const highest = Math.max(...earlier);
  const restarted = restartTo(current, offeredTarget(current.run.phase, wanted));
  // Game load is Run 0 and every Restart takes the next number.
  expect(restarted.run.runId).toBe(highest + 1);
  expect(restarted.run.nextSeq).toBe(0);
  const observed: Observed = {
    events: [],
    runsWithEvents: new Set<number>(),
    firstRunId: restarted.run.runId,
    restartsInContinuation: 0,
  };
  let state = restarted;
  let expectedRunId = restarted.run.runId;
  let emittedInRun = 0;
  for (const action of t) {
    const result = dispatch(state, action);
    if (result.state.run.runId !== state.run.runId) {
      // A Restart inside t: the next Run_Identity, and the seq count starts again.
      expect(result.state.run.runId).toBe(expectedRunId + 1);
      expectedRunId += 1;
      emittedInRun = 0;
      observed.restartsInContinuation += 1;
      earlier.add(state.run.runId);
    }
    for (const event of result.events) {
      expect(event.id.runId).toBe(result.state.run.runId);
      expect(event.id.runId).toBe(expectedRunId);
      expect(earlier.has(event.id.runId)).toBe(false);
      expect(event.id.seq).toBe(emittedInRun);
      emittedInRun += 1;
      observed.events.push(event);
      observed.runsWithEvents.add(event.id.runId);
    }
    expect(result.state.run.nextSeq).toBe(emittedInRun);
    state = result.state;
  }
  return observed;
}
describe('Property 22: events after a Restart carry only the new Run_Identity', () => {
  it.each(STARTS.map((start) => [start.name, start] as const))(
    'the start state %s is in its Phase with no Restart_Confirmation',
    (_name, start) => {
      expect(start.state.run.phase).toBe(start.phase);
      expect(start.state.run.restartConfirmationVisible).toBe(false);
    },
  );
  test.prop([startArb, prefixArb, targetArb, continuationArb], { numRuns: 300 })(
    'every event after a Restart carries the current Run_Identity, never an earlier one, and seq counts 0, 1, 2, ...',
    (start, s, wanted, t) => {
      const observed = playAndCheck(start.state, s, wanted, t);
      fc.pre(observed !== null);
    },
    30_000,
  );
  it('the generated runs expose events after the Restart, from several Runs, with earlier events before it', () => {
    const observed = fc
      .sample(fc.tuple(startArb, prefixArb, targetArb, continuationArb), { numRuns: 300, seed: 22 })
      .map(([start, s, wanted, t]) => ({
        start,
        before: applyAll(start.state, s).events,
        after: playAndCheck(start.state, s, wanted, t),
      }));
    const played = observed.filter((run) => run.after !== null);
    expect(played.length).toBeGreaterThanOrEqual(200);
    const withEvents = played.filter((run) => run.after!.events.length >= 3);
    expect(withEvents.length).toBeGreaterThanOrEqual(100);
    // A Restart inside the continuation gives events from two different new Runs.
    const severalRuns = played.filter((run) => run.after!.runsWithEvents.size >= 2);
    expect(severalRuns.length).toBeGreaterThanOrEqual(20);
    // Events of an earlier Run existed before the Restart in some runs, so "none carries it" is tested.
    const withEarlier = played.filter((run) => run.before.length >= 1);
    expect(withEarlier.length).toBeGreaterThanOrEqual(30);
    // Both Restart_Targets are used from ACT4.
    expect(played.filter((run) => run.start.phase === 'ACT4').length).toBeGreaterThanOrEqual(30);
  });
  it('after "Play Case #01 again" from ACT4 the first events are Run 1, seq 0 and 1 (R15.3, R15.10)', () => {
    const act4 = reachAct4();
    expect(act4.run.runId).toBe(0);
    const restarted = restartTo(act4, 'CASE_BRIEFING');
    expect(restarted.run.runId).toBe(1);
    const { events } = applyAll(restarted, [acceptCase(), openObj01Closeup(), closeObj01Closeup()]);
    expect(events).toEqual([
      { kind: 'CLUE_COLLECTED', clueId: 'CLUE_01', id: { runId: 1, seq: 0 } },
      { kind: 'SCARE', scare: 'SCARE_01', id: { runId: 1, seq: 1 } },
    ]);
  });
  it('a second Restart gives Run 2 and its events start at seq 0 again (R15.10)', () => {
    const first = applyAll(reachAct1(), [openObj01Closeup(), closeObj01Closeup()]);
    expect(first.events.map((event) => event.id)).toEqual([
      { runId: 0, seq: 0 },
      { runId: 0, seq: 1 },
    ]);
    const second = applyAll(restartTo(first.state, 'CASE_BRIEFING'), [
      acceptCase(),
      openObj01Closeup(),
      requestRestart(),
      confirmRestart(),
      acceptCase(),
      openObj01Closeup(),
    ]);
    expect(second.events.map((event) => event.id)).toEqual([
      { runId: 1, seq: 0 },
      { runId: 2, seq: 0 },
    ]);
  });
});
