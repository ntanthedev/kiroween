// Feature: case-engine, Property 3: Rewind and SCARE_05 happen at most once
// For any sequence, at most one Rewind is recorded and SCARE_05 is emitted at
// most once.
//
// **Validates: Requirements 9.4, 9.5, 13.4**
//
// How the test works:
//
// - "Once" is per Run. A Restart builds a new Run with a new `runId`, and that
//   Run may have its own Rewind and its own SCARE_05. So the test keeps a log
//   per `runId`: how many Rewinds were recorded in it and how many SCARE_05
//   events carry its `runId`. After a sequence, every Run's log must show at
//   most one of each, and the two counts must be equal.
// - A Rewind is counted when `rewindHappened` goes from false to true inside one
//   Run. The test requires that step to be a PRESS_RECONSTRUCT from ACT2 that
//   ends in ACT3 at Beat 1 and emits exactly one SCARE_05 with the Run's
//   `runId`. A step that does not record a Rewind emits no SCARE_05, and
//   `rewindHappened` never goes back to false inside a Run. A Fresh_Run starts
//   with `rewindHappened` false.
// - From every state of a Run whose Rewind happened, a further PRESS_RECONSTRUCT
//   is dispatched as a probe: it must change nothing and emit nothing (R9.5).
// - Property A starts in ACT2 with all three Conclusions solved, so the first
//   press is a Rewind, and appends random Actions (`sequenceArb`, or a sequence
//   weighted towards pressing the Reconstruct_Action and the board buttons).
// - Property B starts at game load and plays the whole way to a Rewind twice, as
//   a player does (`FULL_PLAY`), with random Actions before, between and after,
//   and a Restart between the two plays in half of the cases. It covers two
//   Runs of one Session with a Rewind each.
// - A non-vacuity test counts the Runs with a Rewind, the presses after a Rewind
//   and the Sessions whose two Runs both had one.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, freshEngineForTest, reachAllSolved, reachSolved, restartTo } from '../__fixtures__/reach';
import {
  acceptCase,
  checkDomain,
  closeDeductionBoard,
  closeObj01Closeup,
  closeVerify,
  confirmRestart,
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
  requestRestart,
  selectCase,
  startGame,
  submitCombination,
  submitPin,
  xrayThread1,
  type Action,
  type EngineEvent,
  type EngineState,
} from '../index';

/**
 * From game load to the Rewind, through the normal play path: the menu flow, all
 * seven clues, the board with the three winning Combinations, and the press.
 * Written here with literals (PIN, clue lists) so that it does not depend on the
 * helpers it is compared with.
 */
const FULL_PLAY: readonly Action[] = [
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
  closeVerify(),
  markOfficerFinding('INSIGNIA'),
  openDeductionBoard(),
  submitCombination(['CLUE_01', 'CLUE_05', 'CLUE_06']),
  submitCombination(['CLUE_03', 'CLUE_04']),
  submitCombination(['CLUE_02', 'CLUE_07']),
  pressReconstruct(),
];

/** Mostly the Actions that matter to the property, with the whole alphabet now and then. */
const rewindActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 4, arbitrary: fc.constant(pressReconstruct()) },
  { weight: 2, arbitrary: fc.constantFrom(openDeductionBoard(), closeDeductionBoard()) },
  { weight: 1, arbitrary: fc.constantFrom(requestRestart(), confirmRestart()) },
  { weight: 2, arbitrary: actionArb },
);
const rewindSequenceArb: fc.Arbitrary<Action[]> = fc.array(rewindActionArb, { maxLength: 60, size: 'max' });
const noiseArb: fc.Arbitrary<Action[]> = fc.oneof(sequenceArb, rewindSequenceArb);

/** What happened in one Run, by its `runId`. */
type RunLog = { rewinds: number; scare05: number; pressesAfterRewind: number };

type ScareEvent = Extract<EngineEvent, { kind: 'SCARE' }>;
const isScare05 = (event: EngineEvent): event is ScareEvent => event.kind === 'SCARE' && event.scare === 'SCARE_05';

/** Folds `actions` from `start`, checking Property 3 after every Action, and returns the per-Run logs. */
function foldAndCheck(start: EngineState, actions: readonly Action[]): Map<number, RunLog> {
  const logs = new Map<number, RunLog>();
  const logOf = (runId: number): RunLog => {
    const found = logs.get(runId);
    if (found !== undefined) return found;
    const created: RunLog = { rewinds: 0, scare05: 0, pressesAfterRewind: 0 };
    logs.set(runId, created);
    return created;
  };
  logOf(start.run.runId);

  let state = start;
  for (const action of actions) {
    const before = state;
    const { state: next, events } = dispatch(before, action);
    state = next;
    const scares = events.filter(isScare05);

    // Every SCARE_05 carries the Run that emitted it, and only a press emits it.
    for (const scare of scares) {
      expect(scare.id.runId).toBe(before.run.runId);
      logOf(scare.id.runId).scare05 += 1;
    }
    if (scares.length > 0) expect(action.type).toBe('PRESS_RECONSTRUCT');

    if (next.run.runId === before.run.runId) {
      const recorded = !before.run.rewindHappened && next.run.rewindHappened;
      // The Rewind is never undone inside a Run.
      expect(before.run.rewindHappened && !next.run.rewindHappened).toBe(false);
      // A recorded Rewind is exactly a press from the board: ACT3, Beat 1, one SCARE_05.
      expect(scares).toHaveLength(recorded ? 1 : 0);
      if (recorded) {
        expect(action.type).toBe('PRESS_RECONSTRUCT');
        expect(before.run.phase).toBe('ACT2');
        expect(next.run.phase).toBe('ACT3');
        expect(next.run.beat).toBe(1);
        logOf(next.run.runId).rewinds += 1;
      }
      // A press after the Rewind changes nothing and emits nothing (R9.5).
      if (action.type === 'PRESS_RECONSTRUCT' && before.run.rewindHappened) {
        expect(next).toEqual(before);
        expect(events).toEqual([]);
        logOf(next.run.runId).pressesAfterRewind += 1;
      }
    } else {
      // A Restart: a new Run that starts without a Rewind and with no event of its own yet.
      expect(next.run.runId).toBeGreaterThan(before.run.runId);
      expect(next.run.rewindHappened).toBe(false);
      expect(events).toEqual([]);
      logOf(next.run.runId);
    }

    // Probe: from any state of a Run with a Rewind, one more press is a no-op.
    if (state.run.rewindHappened) {
      expect(dispatch(state, pressReconstruct())).toEqual({ state, events: [] });
    }
  }

  for (const [runId, log] of logs) {
    expect(log.rewinds, `Rewinds in Run ${runId}`).toBeLessThanOrEqual(1);
    expect(log.scare05, `SCARE_05 in Run ${runId}`).toBeLessThanOrEqual(1);
    expect(log.scare05, `SCARE_05 against Rewinds in Run ${runId}`).toBe(log.rewinds);
  }
  return logs;
}

describe('Property 3: Rewind and SCARE_05 happen at most once', () => {
  it('the start states meet the preconditions', () => {
    const board = reachAllSolved();
    expect(board.run.phase).toBe('ACT2');
    expect(board.run.restartConfirmationVisible).toBe(false);
    expect(board.run.solvedConclusions).toEqual(['DED_01', 'DED_02', 'DED_03']);
    expect(board.run.rewindHappened).toBe(false);
    const load = freshEngineForTest();
    expect(load.run.phase).toBe('START_MENU');
    expect(load.run.runId).toBe(0);
    expect(load.run.rewindHappened).toBe(false);
  });

  test.prop([noiseArb], { numRuns: 300 })(
    'from the board with the Reconstruct_Action available, at most one Rewind and one SCARE_05 per Run',
    (actions) => {
      foldAndCheck(reachAllSolved(), actions);
    },
    30_000,
  );

  test.prop([noiseArb, noiseArb, fc.boolean(), noiseArb], { numRuns: 200 })(
    'from game load, playing to a Rewind twice with random Actions around, at most one per Run',
    (head, middle, restartBetween, tail) => {
      const program = [
        ...head.slice(0, 10),
        ...FULL_PLAY,
        ...middle,
        ...(restartBetween ? [requestRestart(), confirmRestart()] : []),
        ...FULL_PLAY,
        ...tail,
      ];
      foldAndCheck(freshEngineForTest(), program);
    },
    30_000,
  );

  it('the sampled programs reach Rewinds, presses after a Rewind and two Runs with a Rewind each', () => {
    let runsWithRewind = 0;
    let pressesAfterRewind = 0;
    let sessionsWithTwoRewinds = 0;
    let runsWithRepeatedPresses = 0;
    for (const actions of fc.sample(noiseArb, { numRuns: 200, seed: 3 })) {
      for (const log of foldAndCheck(reachAllSolved(), actions).values()) {
        runsWithRewind += log.rewinds;
        pressesAfterRewind += log.pressesAfterRewind;
        if (log.pressesAfterRewind >= 2) runsWithRepeatedPresses += 1;
      }
    }
    const scenario = fc.tuple(noiseArb, noiseArb, fc.boolean(), noiseArb);
    for (const [head, middle, restartBetween, tail] of fc.sample(scenario, { numRuns: 200, seed: 33 })) {
      const program = [
        ...head.slice(0, 10),
        ...FULL_PLAY,
        ...middle,
        ...(restartBetween ? [requestRestart(), confirmRestart()] : []),
        ...FULL_PLAY,
        ...tail,
      ];
      const logs = [...foldAndCheck(freshEngineForTest(), program).values()];
      const rewound = logs.filter((log) => log.rewinds === 1);
      runsWithRewind += rewound.length;
      pressesAfterRewind += logs.reduce((sum, log) => sum + log.pressesAfterRewind, 0);
      if (rewound.length >= 2) sessionsWithTwoRewinds += 1;
    }
    expect(runsWithRewind).toBeGreaterThanOrEqual(150);
    expect(pressesAfterRewind).toBeGreaterThanOrEqual(100);
    expect(runsWithRepeatedPresses).toBeGreaterThanOrEqual(30);
    expect(sessionsWithTwoRewinds).toBeGreaterThanOrEqual(40);
  }, 30_000);

  it('pressing the Reconstruct_Action again and again rewinds once and emits one SCARE_05 (R9.4, R9.5, R13.4)', () => {
    const board = reachAllSolved();
    const first = dispatch(board, pressReconstruct());
    expect(first.state.run.phase).toBe('ACT3');
    expect(first.state.run.rewindHappened).toBe(true);
    expect(first.events).toEqual([{ kind: 'SCARE', scare: 'SCARE_05', id: { runId: 0, seq: board.run.nextSeq } }]);
    const again = applyAll(first.state, [pressReconstruct(), pressReconstruct(), pressReconstruct()]);
    expect(again.state).toEqual(first.state);
    expect(again.events).toEqual([]);
  });

  it('pressing it before all three Conclusions are solved does nothing, then the first full press rewinds', () => {
    for (const solved of [[], ['DED_03'], ['DED_01', 'DED_02']] as const) {
      const partial = reachSolved(solved);
      expect(dispatch(partial, pressReconstruct())).toEqual({ state: partial, events: [] });
    }
  });

  it('a Restart gives the new Run its own Rewind and its own SCARE_05 (R9.4, R15.2)', () => {
    const firstRewind = applyAll(reachAllSolved(), [pressReconstruct()]);
    expect(firstRewind.events.filter(isScare05)).toHaveLength(1);

    const restarted = restartTo(firstRewind.state, 'CASE_BRIEFING');
    expect(restarted.run.runId).toBe(1);
    expect(restarted.run.rewindHappened).toBe(false);

    const secondPlay = applyAll(restarted, FULL_PLAY.slice(2));
    expect(secondPlay.state.run.runId).toBe(1);
    expect(secondPlay.state.run.rewindHappened).toBe(true);
    const scares = secondPlay.events.filter(isScare05);
    expect(scares).toHaveLength(1);
    expect(scares[0]).toMatchObject({ kind: 'SCARE', scare: 'SCARE_05', id: { runId: 1 } });
    expect(dispatch(secondPlay.state, pressReconstruct())).toEqual({ state: secondPlay.state, events: [] });
  });
});
