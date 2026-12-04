// Feature: case-engine, Property 1: Collected set is duplicate-free and counted once
// For any sequence, the collected set has no duplicates, X equals its size, X <= 7,
// and at most one clue-collected Engine_Event is emitted per clue per Run.
// Repeating an interaction already completed in the Run (reopening the OBJ_01
// close-up, repeating another Collecting_Interaction of a collected clue,
// re-marking a marked tab 2 anomaly or Officer_Finding, re-reading the Leaflet)
// leaves Run_State unchanged and emits no Engine_Event. Marking a not-yet-marked
// Officer_Finding after CLUE_07 is collected still records it, and marking the
// second tab 2 anomaly records it and collects CLUE_05.
//
// **Validates: Requirements 4.2, 5.1, 5.2, 5.3, 5.7, 5.8, 7.7**
//
// How the test works:
//
// - Every sequence starts in ACT1 (`reachAct1()`) and is folded Action by Action
//   through the pure reducer. After each Action the test checks the collected
//   set (ascending, no duplicates, X = its size <= 7), the Engine_Events (one
//   CLUE_COLLECTED per newly collected clue and none otherwise, none twice for a
//   clue within a Run) and that the set only grows inside a Run.
// - After each Collecting_Interaction the test dispatches the same Action a
//   second time and requires the same state object and no event (the repeat rule).
// - Two generators feed it: `sequenceArb`, the whole alphabet, and a sequence
//   weighted towards the ACT1 interactions and the phone, which collects all
//   seven clues in many runs. A separate example fails if that weighting stops
//   reaching clues.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAct1, reachAllClues, reachPhoneUnlocked, reachTrap } from '../__fixtures__/reach';
import {
  CLUE_IDS,
  checkDomain,
  closeVerify,
  dispatch,
  examineObj03,
  getClueCount,
  getCollectedClues,
  markOfficerFinding,
  markTab2Anomaly,
  openObj01Closeup,
  pickUpLoanNote,
  readLeaflet,
  type Action,
  type ClueId,
  type EngineState,
} from '../index';

/** The Collecting_Interactions and marks whose repeat must change nothing (R5.2, R5.7, R5.8). */
const REPEATABLE = new Set<Action['type']>([
  'OPEN_OBJ01_CLOSEUP',
  'PICK_UP_LOAN_NOTE',
  'READ_LEAFLET',
  'EXAMINE_OBJ03',
  'CHECK_DOMAIN',
  'MARK_TAB2_ANOMALY',
  'USE_XRAY_THREAD1',
  'MARK_OFFICER_FINDING',
]);

/** The Actions of the ACT1 investigation and the phone, without the Restart. */
const INVESTIGATION = new Set<Action['type']>([
  ...REPEATABLE,
  'CLOSE_OBJ01_CLOSEUP',
  'OPEN_PHONE',
  'SUBMIT_PIN',
  'OPEN_THREAD',
  'PRESS_TRANSFER',
  'CLOSE_WARNING',
  'CLOSE_VERIFY',
]);

/**
 * Mostly ACT1 investigation Actions, with a Restart and the whole alphabet now
 * and then (a Restart empties the collected set, so it is kept rare).
 */
const investigationActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 30, arbitrary: actionArb.filter((action) => INVESTIGATION.has(action.type)) },
  { weight: 1, arbitrary: actionArb },
);
const investigationSequenceArb: fc.Arbitrary<Action[]> = fc.array(investigationActionArb, {
  maxLength: 60,
  size: 'max',
});

/** Where a sequence starts: ACT1 at different points of the investigation. */
const START_STATES = {
  act1: () => reachAct1(),
  phoneUnlocked: () => reachPhoneUnlocked(),
  flooding: () => reachTrap('FLOODING', false),
  calm: () => reachTrap('CALM', true),
  allClues: () => reachAllClues(),
} satisfies Record<string, () => EngineState>;
const startStateArb = fc.constantFrom(...(Object.keys(START_STATES) as (keyof typeof START_STATES)[]));

/** Folds `actions` from `start`, checking Property 1 after each Action; returns the end state. */
function foldAndCheck(start: EngineState, actions: readonly Action[]): EngineState {
  let state = start;
  const clueEventsByRun = new Map<number, ClueId[]>();
  for (const action of actions) {
    const before = state;
    const { state: next, events } = dispatch(before, action);

    // The collected set: ascending, no duplicates, X is its size, X <= 7 (R4.2).
    const collected = getCollectedClues(next);
    expect([...collected]).toEqual([...new Set(collected)].sort());
    expect(getClueCount(next)).toBe(collected.length);
    expect(collected.length).toBeLessThanOrEqual(CLUE_IDS.length);

    // Events: one per newly collected clue, none twice for a clue within a Run (R5.1, R5.2).
    const clueEvents = events.flatMap((e) => (e.kind === 'CLUE_COLLECTED' ? [e] : []));
    for (const event of clueEvents) {
      const seen = clueEventsByRun.get(event.id.runId) ?? [];
      expect(seen, `${event.clueId} emitted twice in Run ${event.id.runId}`).not.toContain(event.clueId);
      clueEventsByRun.set(event.id.runId, [...seen, event.clueId]);
      expect(collected).toContain(event.clueId);
    }
    if (next.run.runId === before.run.runId) {
      const added = collected.filter((clue) => !before.run.collectedClues.includes(clue));
      expect(clueEvents.map((e) => e.clueId).sort()).toEqual([...added]);
      // Within a Run the set only grows.
      for (const clue of before.run.collectedClues) expect(collected).toContain(clue);
    } else {
      // A Restart builds a Fresh_Run: nothing collected, no event.
      expect(collected).toEqual([]);
      expect(clueEvents).toEqual([]);
    }

    // Repeating a Collecting_Interaction changes nothing (R5.2, R5.7, R5.8).
    if (REPEATABLE.has(action.type)) {
      const again = dispatch(next, action);
      expect(again.state, `repeat of ${action.type}`).toBe(next);
      expect(again.events).toEqual([]);
    }
    state = next;
  }
  return state;
}

describe('Property 1: collected set is duplicate-free and counted once', () => {
  test.prop([sequenceArb], { numRuns: 200 })(
    'holds over sequences of the whole alphabet from ACT1',
    (actions) => {
      foldAndCheck(reachAct1(), actions);
    },
    30_000,
  );

  test.prop([investigationSequenceArb], { numRuns: 300 })(
    'holds over sequences weighted towards the investigation',
    (actions) => {
      foldAndCheck(reachAct1(), actions);
    },
    30_000,
  );

  test.prop([startStateArb, investigationSequenceArb], { numRuns: 300 })(
    'holds over weighted sequences from the middle of the investigation',
    (start, actions) => {
      foldAndCheck(START_STATES[start](), actions);
    },
    30_000,
  );

  it('the generators reach several clues, and all seven, often enough to test the repeat rule', () => {
    const fromAct1 = fc
      .sample(investigationSequenceArb, { numRuns: 200, seed: 1 })
      .map((actions) => getClueCount(applyAll(reachAct1(), actions).state));
    expect(fromAct1.filter((count) => count >= 4).length).toBeGreaterThanOrEqual(20);
    const fromMiddle = fc
      .sample(fc.tuple(startStateArb, investigationSequenceArb), { numRuns: 200, seed: 2 })
      .map(([start, actions]) => getClueCount(applyAll(START_STATES[start](), actions).state));
    expect(fromMiddle.filter((count) => count === CLUE_IDS.length).length).toBeGreaterThanOrEqual(20);
  });
});

describe('Property 1 worked examples', () => {
  it('marking one tab 2 anomaly records it and keeps CLUE_05 uncollected (R5.3)', () => {
    for (const anomaly of ['SIX_FINGER', 'CERT_TEXT'] as const) {
      const { state } = applyAll(reachAct1(), [markTab2Anomaly(anomaly)]);
      expect(state.run.tab2[anomaly === 'SIX_FINGER' ? 'sixFinger' : 'certText']).toBe(true);
      expect(getCollectedClues(state)).not.toContain('CLUE_05');
    }
  });

  it('marking the second tab 2 anomaly collects CLUE_05, in either order (R5.3)', () => {
    for (const order of [['SIX_FINGER', 'CERT_TEXT'], ['CERT_TEXT', 'SIX_FINGER']] as const) {
      const { state, events } = applyAll(
        reachAct1(),
        order.map((anomaly) => markTab2Anomaly(anomaly)),
      );
      expect(getCollectedClues(state)).toEqual(['CLUE_05']);
      expect(events.filter((e) => e.kind === 'CLUE_COLLECTED')).toHaveLength(1);
    }
  });

  it('re-marking an anomaly, re-reading the Leaflet and reopening OBJ_01 change nothing', () => {
    let state = applyAll(reachAct1(), [
      markTab2Anomaly('SIX_FINGER'),
      readLeaflet(),
      openObj01Closeup(),
    ]).state;
    for (const action of [markTab2Anomaly('SIX_FINGER'), readLeaflet(), openObj01Closeup()]) {
      const result = dispatch(state, action);
      expect(result.state).toBe(state);
      expect(result.events).toEqual([]);
      state = result.state;
    }
  });

  it('collecting through the other interactions is idempotent too', () => {
    const state = applyAll(reachAct1(), [pickUpLoanNote(), examineObj03(), checkDomain()]).state;
    expect(getCollectedClues(state)).toEqual(['CLUE_02', 'CLUE_03', 'CLUE_04']);
    for (const action of [pickUpLoanNote(), examineObj03(), checkDomain()]) {
      const result = dispatch(state, action);
      expect(result.state).toBe(state);
      expect(result.events).toEqual([]);
    }
  });

  it('marking a not-yet-marked Officer_Finding after CLUE_07 still records it (R7.7)', () => {
    const first = applyAll(reachTrap('CALM', true), [
      closeVerify(),
      markOfficerFinding('ACCOUNT'),
    ]);
    expect(getCollectedClues(first.state)).toEqual(['CLUE_07']);
    const second = dispatch(first.state, markOfficerFinding('INSIGNIA'));
    expect(second.state.run.officerFindings).toEqual(['ACCOUNT', 'INSIGNIA']);
    expect(second.state.run.collectedClues).toBe(first.state.run.collectedClues);
    expect(second.events).toEqual([]);
  });
});
