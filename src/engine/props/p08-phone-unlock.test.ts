// Feature: case-engine, Property 8: Phone unlocks exactly on the correct PIN
// For any sequence, the phone is unlocked exactly when the current Run contains a
// submission of the phonePin dispatched in ACT1 while no Restart_Confirmation was
// exposed (an evaluated submission), whether or not PIN_Known was recorded. Every
// other evaluated submission leaves the phone locked, with no limit on attempts.
// A submission dispatched while a Restart_Confirmation is exposed changes nothing.
//
// **Validates: Requirements 6.4, 6.5, 6.7**
//
// How the test works:
//
// - A small model follows the sequence beside the Engine. It sets one fact for
//   the current Run: "an evaluated submission of the phonePin has been made".
//   Only SUBMIT_PIN counts, and only when the state it is dispatched in is ACT1
//   with no Restart_Confirmation. A Restart (a new `runId`) clears the fact.
//   After every Action the Engine's `phoneUnlocked` and the `isPhoneLocked`
//   Selector must equal the model.
// - The sequences mix correct, wrong and malformed PINs, OBJ_01 and OBJ_05
//   openings, the menu flow and the Restart_Confirmation steps, so the correct PIN
//   is submitted before and after the notebook is read, in other Phases and while
//   a Restart_Confirmation is exposed. They start in START_MENU and in ACT1.
// - A submission dispatched while a Restart_Confirmation is exposed must return
//   the same state object and no event.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case01 } from '../../cases';
import { actionArb, startStateArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAct1 } from '../__fixtures__/reach';
import {
  acceptCase,
  cancelRestart,
  confirmRestart,
  dispatch,
  isPhoneLocked,
  openObj01Closeup,
  openPhone,
  requestRestart,
  selectCase,
  startGame,
  submitPin,
  type Action,
  type EngineState,
} from '../index';

const CORRECT_PIN = case01.phonePin;

/** Wrong PINs: any string but the right one, plus near misses of it. */
const wrongPinArb: fc.Arbitrary<string> = fc
  .oneof(
    fc.string({ maxLength: 8 }),
    fc.stringMatching(/^[0-9]{4}$/),
    fc.constantFrom('20O9', '200', '20091', '', ` ${CORRECT_PIN}`, `${CORRECT_PIN} `, '9002', '0000', '2008', '2010'),
  )
  .filter((pin) => pin !== CORRECT_PIN);

/** PIN submissions, correct one in about one of five, plus the steps around them. */
const pinActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 2, arbitrary: fc.constant(submitPin(CORRECT_PIN)) },
  { weight: 7, arbitrary: wrongPinArb.map(submitPin) },
  { weight: 2, arbitrary: fc.constant(openPhone()) },
  { weight: 2, arbitrary: fc.constant(openObj01Closeup()) },
  { weight: 2, arbitrary: fc.constant(requestRestart()) },
  { weight: 2, arbitrary: fc.constant(cancelRestart()) },
  { weight: 1, arbitrary: fc.constant(confirmRestart()) },
  { weight: 2, arbitrary: fc.constantFrom(startGame(), selectCase(case01.caseId), acceptCase()) },
  { weight: 1, arbitrary: actionArb },
);

const pinSequenceArb: fc.Arbitrary<Action[]> = fc.array(pinActionArb, { maxLength: 60, size: 'max' });

/** Whether `state` is one where a SUBMIT_PIN is evaluated: ACT1, no Restart_Confirmation. */
const evaluates = (state: EngineState): boolean =>
  state.run.phase === 'ACT1' && !state.run.restartConfirmationVisible;

type Tally = { evaluatedCorrect: number; evaluatedOther: number; ignoredByModal: number; unlockedSteps: number };

/** Folds `actions` from `start` beside the model and checks the property after each Action. */
function foldAndCheck(start: EngineState, actions: readonly Action[]): Tally {
  const tally: Tally = { evaluatedCorrect: 0, evaluatedOther: 0, ignoredByModal: 0, unlockedSteps: 0 };
  let state = start;
  let modelUnlocked = false;
  for (const action of actions) {
    const before = state;
    const { state: next, events } = dispatch(before, action);
    if (next.run.runId !== before.run.runId) {
      modelUnlocked = false; // a Restart builds a Fresh_Run
    } else if (action.type === 'SUBMIT_PIN') {
      if (evaluates(before)) {
        if (action.pin === CORRECT_PIN) {
          modelUnlocked = true;
          tally.evaluatedCorrect += 1;
        } else {
          tally.evaluatedOther += 1;
        }
      } else if (before.run.phase === 'ACT1' && before.run.restartConfirmationVisible) {
        // A submission while a Restart_Confirmation is exposed changes nothing.
        expect(next).toBe(before);
        expect(events).toEqual([]);
        tally.ignoredByModal += 1;
      }
    }
    expect(next.run.phoneUnlocked, `after ${action.type}`).toBe(modelUnlocked);
    expect(isPhoneLocked(next)).toBe(next.run.phase === 'ACT1' ? !modelUnlocked : 'UNAVAILABLE');
    if (modelUnlocked) tally.unlockedSteps += 1;
    state = next;
  }
  return tally;
}

describe('Property 8: phone unlocks exactly on the correct PIN', () => {
  test.prop([startStateArb, pinSequenceArb], { numRuns: 300 })(
    'the phone is unlocked exactly after an evaluated submission of the phonePin in the Run',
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

  test.prop([fc.array(wrongPinArb, { minLength: 1, maxLength: 80 }), fc.boolean()], { numRuns: 100 })(
    'any number of wrong PINs leaves the phone locked and the correct PIN still unlocks it (R6.7)',
    (wrongPins, readNotebookFirst) => {
      const start = readNotebookFirst ? applyAll(reachAct1(), [openObj01Closeup()]).state : reachAct1();
      const locked = applyAll(start, wrongPins.map(submitPin)).state;
      expect(locked.run.phoneUnlocked).toBe(false);
      expect(locked.run.wrongPasscodeVisible).toBe(true);
      const unlocked = dispatch(locked, submitPin(CORRECT_PIN)).state;
      expect(unlocked.run.phoneUnlocked).toBe(true);
      expect(unlocked.run.pinKnown).toBe(readNotebookFirst);
    },
  );

  it('the generators submit the correct PIN, a wrong PIN and a submission under a Restart_Confirmation', () => {
    const tallies = fc
      .sample(fc.tuple(startStateArb, pinSequenceArb), { numRuns: 200, seed: 8 })
      .map(([start, actions]) => foldAndCheck(start, actions));
    const total = (key: keyof Tally): number => tallies.reduce((sum, t) => sum + t[key], 0);
    expect(tallies.filter((t) => t.evaluatedCorrect > 0).length).toBeGreaterThanOrEqual(40);
    expect(total('evaluatedOther')).toBeGreaterThanOrEqual(200);
    expect(total('ignoredByModal')).toBeGreaterThanOrEqual(20);
    expect(total('unlockedSteps')).toBeGreaterThan(0);
  });

  it('unlocks on the correct PIN before the notebook is read, and a submission under a Restart_Confirmation waits (R6.4)', () => {
    const modal = applyAll(reachAct1(), [requestRestart()]).state;
    expect(dispatch(modal, submitPin(CORRECT_PIN)).state).toBe(modal);
    const cancelled = applyAll(modal, [cancelRestart(), submitPin(CORRECT_PIN)]).state;
    expect(cancelled.run.phoneUnlocked).toBe(true);
    expect(cancelled.run.pinKnown).toBe(false);
  });
});
