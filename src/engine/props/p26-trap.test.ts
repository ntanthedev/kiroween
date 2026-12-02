// Feature: case-engine, Property 26: TRAP_01 lifecycle and SCARE_04 once
// For any sequence, SCARE_04 is emitted at most once per Run. While TRAP_01 is
// active, every opening of thread 2 exposes the message flood and the
// Transfer_Button. Close_Verify in any active TRAP_01 state, including while the
// Mistaken_Transfer warning is exposed, ends TRAP_01, and no later state in the
// Run exposes the flood, the Transfer_Button or the warning.
//
// **Validates: Requirements 7.1, 7.2, 7.6, 7.9, 7.10**
//
// How the test works:
//
// - Sequences start in START_MENU or ACT1 and are folded Action by Action through
//   the pure reducer. A transition table written from the design's state diagram
//   gives the TRAP_01 state each Action must lead to; the Engine must agree after
//   every Action. Only an Action dispatched in ACT1, with no Restart_Confirmation
//   and the phone unlocked, can move TRAP_01.
// - On top of the table the test checks the four statements of the property:
//   SCARE_04 only on the first opening of thread 2 and at most once per Run; the
//   flood and the Transfer_Button after every opening while TRAP_01 is active;
//   Close_Verify ends TRAP_01 from each active state; and once it ended, the
//   Run's thread 2 view shows no flood, Transfer_Button or warning, whatever
//   follows. TRAP_01 never leaves the active states in any other way, so there
//   is no timer (R7.2).
// - The sequences are weighted towards the phone: correct and wrong PINs, both
//   threads, the Transfer_Button, the warning, Close_Verify, the findings and the
//   Restart_Confirmation. A separate example fails if the weighting stops reaching
//   the states the property is about.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case01 } from '../../cases';
import { actionArb, startStateArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAct1, reachPhoneUnlocked } from '../__fixtures__/reach';
import {
  acceptCase,
  cancelRestart,
  closeVerify,
  closeWarning,
  confirmRestart,
  dispatch,
  getThread2View,
  markOfficerFinding,
  openPhone,
  openThread,
  pressTransfer,
  requestRestart,
  selectCase,
  startGame,
  submitPin,
  xrayThread1,
  type Action,
  type EngineEvent,
  type EngineState,
} from '../index';

type Trap = EngineState['run']['trap'];
const ACTIVE: readonly Trap[] = ['FLOODING', 'WARNING', 'CALM'];
const isActive = (trap: Trap): boolean => ACTIVE.includes(trap);

/** Mostly phone Actions; a Restart and the whole alphabet now and then. */
const trapActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 3, arbitrary: fc.constant(submitPin(case01.phonePin)) },
  { weight: 2, arbitrary: fc.constantFrom(submitPin('0000'), submitPin('20O9')) },
  { weight: 2, arbitrary: fc.constant(openPhone()) },
  { weight: 6, arbitrary: fc.constant(openThread(2)) },
  { weight: 1, arbitrary: fc.constant(openThread(1)) },
  { weight: 5, arbitrary: fc.constant(pressTransfer()) },
  { weight: 4, arbitrary: fc.constant(closeWarning()) },
  { weight: 3, arbitrary: fc.constant(closeVerify()) },
  { weight: 2, arbitrary: fc.constantFrom(markOfficerFinding('INSIGNIA'), markOfficerFinding('ACCOUNT')) },
  { weight: 1, arbitrary: fc.constant(xrayThread1()) },
  { weight: 1, arbitrary: fc.constantFrom(requestRestart(), cancelRestart(), confirmRestart()) },
  { weight: 2, arbitrary: fc.constantFrom(startGame(), selectCase(case01.caseId), acceptCase()) },
  { weight: 1, arbitrary: actionArb },
);
const trapSequenceArb: fc.Arbitrary<Action[]> = fc.array(trapActionArb, { maxLength: 60, size: 'max' });

/**
 * The TRAP_01 state that `action` must lead to from `before`, written from the
 * design's state diagram (R7.1-R7.14) and the phone lock (R6.6). A Restart moves
 * to a Fresh_Run, handled by the caller.
 */
function expectedTrap(before: EngineState, action: Action): Trap {
  const { trap, phoneUnlocked, phase, restartConfirmationVisible } = before.run;
  if (phase !== 'ACT1' || restartConfirmationVisible || !phoneUnlocked) return trap;
  switch (action.type) {
    case 'OPEN_THREAD':
      if (action.thread !== 2 || trap === 'ENDED') return trap;
      return 'FLOODING';
    case 'PRESS_TRANSFER':
      return trap === 'FLOODING' ? 'WARNING' : trap;
    case 'CLOSE_WARNING':
      return trap === 'WARNING' ? 'CALM' : trap;
    case 'CLOSE_VERIFY':
      return isActive(trap) ? 'ENDED' : trap;
    default:
      return trap;
  }
}

type Tally = {
  scare04: number;
  reopenedWhileActive: number;
  endedFrom: Record<'FLOODING' | 'WARNING' | 'CALM', number>;
  stepsAfterEnd: number;
};
const noTally = (): Tally => ({
  scare04: 0,
  reopenedWhileActive: 0,
  endedFrom: { FLOODING: 0, WARNING: 0, CALM: 0 },
  stepsAfterEnd: 0,
});

const scaresOf = (events: readonly EngineEvent[]) => events.flatMap((e) => (e.kind === 'SCARE' ? [e.scare] : []));

/** Folds `actions` from `start`, checking Property 26 after each Action. */
function foldAndCheck(start: EngineState, actions: readonly Action[], tally: Tally = noTally()): void {
  let state = start;
  const scare04PerRun = new Map<number, number>();
  for (const action of actions) {
    const before = state;
    const { state: next, events } = dispatch(before, action);
    const sameRun = next.run.runId === before.run.runId;

    if (!sameRun) {
      expect(next.run.trap).toBe('UNOPENED'); // a Restart builds a Fresh_Run
      state = next;
      continue;
    }

    // The transition table (R7.1-R7.14).
    expect(next.run.trap, `${before.run.trap} --${action.type}--> `).toBe(expectedTrap(before, action));

    // SCARE_04: exactly the first opening of thread 2, once per Run (R7.1, R7.9, R13.4).
    const first = before.run.trap === 'UNOPENED' && next.run.trap === 'FLOODING';
    expect(scaresOf(events).includes('SCARE_04'), `SCARE_04 after ${action.type}`).toBe(first);
    if (first) {
      tally.scare04 += 1;
      scare04PerRun.set(next.run.runId, (scare04PerRun.get(next.run.runId) ?? 0) + 1);
    }
    expect(scare04PerRun.get(next.run.runId) ?? 0).toBeLessThanOrEqual(1);

    // Opening thread 2 while TRAP_01 is active floods again, with no second scare (R7.9).
    const reopened =
      isActive(before.run.trap) &&
      action.type === 'OPEN_THREAD' &&
      action.thread === 2 &&
      before.run.phase === 'ACT1' &&
      !before.run.restartConfirmationVisible;
    if (reopened) {
      tally.reopenedWhileActive += 1;
      expect(getThread2View(next)).toMatchObject({ floodVisible: true, transferButtonVisible: true });
      expect(scaresOf(events)).toEqual([]);
    }

    // Close_Verify ends TRAP_01 from every active state, the warning included (R7.6).
    if (action.type === 'CLOSE_VERIFY' && isActive(before.run.trap) && expectedTrap(before, action) === 'ENDED') {
      tally.endedFrom[before.run.trap as 'FLOODING' | 'WARNING' | 'CALM'] += 1;
      expect(next.run.trap).toBe('ENDED');
      expect(getThread2View(next)).toMatchObject({
        floodVisible: false,
        transferButtonVisible: false,
        warningVisible: false,
        warningKey: null,
        officerMarkingEnabled: true,
      });
    }

    // TRAP_01 leaves the active states only through Close_Verify: no timer (R7.2).
    if (isActive(before.run.trap) && !isActive(next.run.trap)) expect(action.type).toBe('CLOSE_VERIFY');

    // After it ended, no later state of the Run exposes the flood, the button or the warning (R7.6, R7.10).
    if (before.run.trap === 'ENDED') {
      tally.stepsAfterEnd += 1;
      expect(next.run.trap).toBe('ENDED');
    }
    if (next.run.trap === 'ENDED' && next.run.phase === 'ACT1') {
      expect(getThread2View(next)).toMatchObject({
        floodVisible: false,
        transferButtonVisible: false,
        warningVisible: false,
        warningKey: null,
      });
    }
    state = next;
  }
}

describe('Property 26: TRAP_01 lifecycle and SCARE_04 once', () => {
  test.prop([startStateArb, trapSequenceArb], { numRuns: 400 })(
    'every transition follows the design and the four statements hold',
    (start, actions) => {
      foldAndCheck(start, actions);
    },
  );

  test.prop([startStateArb, fc.array(actionArb, { maxLength: 60, size: 'max' })], { numRuns: 200 })(
    'the same holds over sequences of the whole alphabet',
    (start, actions) => {
      foldAndCheck(start, actions);
    },
  );

  it('the weighted sequences reach the first opening, a reopening, each Close_Verify and the Run after it', () => {
    const tally = noTally();
    for (const [start, actions] of fc.sample(fc.tuple(startStateArb, trapSequenceArb), { numRuns: 300, seed: 26 })) {
      foldAndCheck(start, actions, tally);
    }
    expect(tally.scare04).toBeGreaterThanOrEqual(60);
    expect(tally.reopenedWhileActive).toBeGreaterThanOrEqual(60);
    expect(tally.endedFrom.FLOODING).toBeGreaterThanOrEqual(10);
    expect(tally.endedFrom.WARNING).toBeGreaterThanOrEqual(10);
    expect(tally.endedFrom.CALM).toBeGreaterThanOrEqual(10);
    expect(tally.stepsAfterEnd).toBeGreaterThanOrEqual(200);
  });

  it('SCARE_04 plays once and a reopening floods again without it (R7.1, R7.9)', () => {
    const first = applyAll(reachPhoneUnlocked(), [openThread(2)]);
    expect(scaresOf(first.events)).toEqual(['SCARE_04']);
    const again = applyAll(first.state, [pressTransfer(), openThread(2), closeVerify(), openThread(2)]);
    expect(scaresOf(again.events)).toEqual([]);
  });

  it('opening thread 2 on a locked phone starts nothing and plays no scare (R6.6)', () => {
    const locked = reachAct1();
    expect(dispatch(locked, openThread(2))).toEqual({ state: locked, events: [] });
  });

  it('after Close_Verify the thread is readable and nothing floods again (R7.10)', () => {
    const { state } = applyAll(reachPhoneUnlocked(), [openThread(2), pressTransfer(), closeVerify()]);
    const reopened = dispatch(state, openThread(2)).state;
    expect(reopened).toBe(state);
    expect(getThread2View(reopened)).toMatchObject({
      messagesReadable: true,
      officerMarkingEnabled: true,
      floodVisible: false,
      transferButtonVisible: false,
      warningVisible: false,
    });
  });
});
