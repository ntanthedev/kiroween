// Feature: case-engine, Property 20: Press-transfer then close-warning is idempotent
// From any state where TRAP_01 is active, pressing the Transfer_Button k >= 1
// times, each press followed by closing the warning, gives the same Run_State as
// one press followed by closing the warning.
//
// **Validates: Requirements 7.3, 7.5, 7.8, 7.13, 7.14**
//
// How the test works:
//
// - Start states are ACT1 states with TRAP_01 active (flooding, warning or calm),
//   no Restart_Confirmation and the phone unlocked. Some are built by
//   `reachTrap`; others are `reachTrap` states followed by a random prefix from
//   `sequenceArb`, kept only when they still meet the precondition (`fc.pre`).
// - One "round" is PRESS_TRANSFER then CLOSE_WARNING. The state after k rounds
//   must equal the state after one round, with no event emitted by rounds after
//   the first; and from the state after one round, one more press and one more
//   close return the very same state object.
// - Scored facts are read straight from the state: the Mistaken_Transfer stays
//   recorded and the collected clues, the solved Conclusions and the Phase do not
//   change (R7.4).
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAct1, reachPhoneUnlocked, reachTrap, type ActiveTrapState } from '../__fixtures__/reach';
import {
  closeVerify,
  closeWarning,
  dispatch,
  getThread2View,
  openThread,
  pressTransfer,
  type Action,
  type EngineState,
} from '../index';

const ROUND: readonly Action[] = [pressTransfer(), closeWarning()];
const rounds = (k: number): Action[] => Array.from({ length: k }, () => ROUND).flat();

/** Where each start state comes from: the three active states, with and without a Mistaken_Transfer. */
const STARTS: readonly { trap: ActiveTrapState; mistaken: boolean }[] = [
  { trap: 'FLOODING', mistaken: false },
  { trap: 'FLOODING', mistaken: true },
  { trap: 'WARNING', mistaken: true },
  { trap: 'CALM', mistaken: true },
];

/** The precondition of Property 20: ACT1, no Restart_Confirmation, TRAP_01 active. */
const isActiveTrapInAct1 = (state: EngineState): boolean =>
  state.run.phase === 'ACT1' &&
  !state.run.restartConfirmationVisible &&
  state.run.phoneUnlocked &&
  (state.run.trap === 'FLOODING' || state.run.trap === 'WARNING' || state.run.trap === 'CALM');

/** What the property compares besides the whole state: the scored facts and the clues. */
const scoredFacts = (state: EngineState) => ({
  mistakenTransfer: state.run.mistakenTransfer,
  collectedClues: state.run.collectedClues,
  solvedConclusions: state.run.solvedConclusions,
  phase: state.run.phase,
});

describe('Property 20: press-transfer then close-warning is idempotent', () => {
  it.each(STARTS)('the $trap start state (mistaken: $mistaken) is active in ACT1', ({ trap, mistaken }) => {
    expect(isActiveTrapInAct1(reachTrap(trap, mistaken))).toBe(true);
  });

  test.prop([fc.constantFrom(...STARTS), fc.integer({ min: 1, max: 6 })], { numRuns: 100 })(
    'k rounds equal one round from each start state',
    ({ trap, mistaken }, k) => {
      const start = reachTrap(trap, mistaken);
      const once = applyAll(start, rounds(1));
      const many = applyAll(start, rounds(k));
      expect(many.state).toEqual(once.state);
      expect(scoredFacts(many.state)).toEqual(scoredFacts(once.state));
      expect(many.events).toEqual(once.events);
    },
  );

  test.prop([fc.constantFrom(...STARTS), sequenceArb, fc.integer({ min: 1, max: 6 })], { numRuns: 300 })(
    'k rounds equal one round from any active state reached by a random prefix',
    ({ trap, mistaken }, prefix, k) => {
      const { state: start } = applyAll(reachTrap(trap, mistaken), prefix);
      fc.pre(isActiveTrapInAct1(start));
      const once = applyAll(start, rounds(1));
      const many = applyAll(start, rounds(k));
      expect(many.state).toEqual(once.state);
      expect(many.events).toEqual(once.events);
      // A further round changes nothing at all: the same state object, no event.
      const further = applyAll(once.state, ROUND);
      expect(further.state).toBe(once.state);
      expect(further.events).toEqual([]);
    },
  );

  it('the random prefixes keep TRAP_01 active often enough, in more than one state', () => {
    const starts = fc
      .sample(fc.tuple(fc.constantFrom(...STARTS), sequenceArb), { numRuns: 200, seed: 20 })
      .map(([{ trap, mistaken }, prefix]) => applyAll(reachTrap(trap, mistaken), prefix).state)
      .filter(isActiveTrapInAct1);
    expect(starts.length).toBeGreaterThanOrEqual(40);
    expect(new Set(starts.map((state) => state.run.trap)).size).toBeGreaterThanOrEqual(2);
  });

  it('a round from the flood ends in the calm state with the Mistaken_Transfer recorded (R7.3, R7.5)', () => {
    const { state } = applyAll(reachTrap('FLOODING', false), ROUND);
    expect(state.run.trap).toBe('CALM');
    expect(state.run.mistakenTransfer).toBe(true);
    expect(getThread2View(state)).toMatchObject({
      floodVisible: false,
      transferButtonVisible: false,
      warningVisible: false,
      messagesReadable: true,
      closeVerifyAvailable: true,
    });
  });

  it('a second press after the warning was closed and the thread reopened only shows the warning again (R7.8)', () => {
    const calm = reachTrap('CALM', true);
    const reopened = dispatch(calm, openThread(2)).state;
    expect(reopened.run.trap).toBe('FLOODING');
    const pressed = dispatch(reopened, pressTransfer()).state;
    expect(pressed.run.trap).toBe('WARNING');
    expect(scoredFacts(pressed)).toEqual(scoredFacts(calm));
  });

  it('the Transfer_Button does nothing unless the flood is exposed (R7.14), and a close does nothing unless the warning is (R7.13)', () => {
    const notFlooding: EngineState[] = [
      reachAct1(),
      reachPhoneUnlocked(),
      reachTrap('WARNING', true),
      reachTrap('CALM', true),
      applyAll(reachTrap('CALM', true), [closeVerify()]).state,
    ];
    for (const state of notFlooding) {
      expect(dispatch(state, pressTransfer()).state).toBe(state);
    }
    for (const state of [reachAct1(), reachPhoneUnlocked(), reachTrap('FLOODING', false), reachTrap('CALM', true)]) {
      expect(dispatch(state, closeWarning()).state).toBe(state);
    }
  });
});
