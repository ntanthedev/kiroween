// Feature: case-engine, Property 34: Find-passcode and wrong-passcode messages are independent
// For any sequence, counting only openings of OBJ_05 and wrong PIN submissions
// dispatched in ACT1 while no Restart_Confirmation was exposed (wrong PIN
// submissions also only while the phone was locked), the Wrong_Passcode_Message
// is exposed exactly when the Phase is ACT1, the phone is locked, and the latest
// such wrong PIN submission of the Run came after the latest such opening of
// OBJ_05; the Find_Passcode_Message is exposed exactly when the Phase is ACT1,
// the phone is locked and PIN_Known is not recorded; the two are independent, so
// both can be exposed at once.
//
// **Validates: Requirements 6.2, 6.5, 6.8, 6.9, 6.10**
//
// How the test works:
//
// - A model beside the Engine counts the qualifying openings and wrong PIN
//   submissions of the current Run with one running tick, and notes whether the
//   OBJ_01 close-up was opened (PIN_Known) by a qualifying Action. A Restart (a
//   new `runId`) clears all three.
// - After every Action the two Selectors must return exactly what the model
//   says: `phone.wrongPasscode` when the phone is locked in ACT1 and the latest
//   wrong PIN is newer than the latest opening, `phone.findPasscode` when it is
//   locked in ACT1 and PIN_Known is not recorded, and `null` otherwise. The
//   phone's lock itself is read from the state, because P8 owns its rule.
// - The sequences mix openings of OBJ_05 and OBJ_01, wrong, malformed and correct
//   PINs, the Restart_Confirmation steps and the menu flow. A separate example
//   fails if they stop reaching states with both messages exposed, only one, and
//   neither.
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
  getFindPasscodeMessage,
  getWrongPasscodeMessage,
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
const FIND_KEY = 'phone.findPasscode';
const WRONG_KEY = 'phone.wrongPasscode';

const wrongPinArb: fc.Arbitrary<string> = fc
  .oneof(fc.string({ maxLength: 6 }), fc.constantFrom('0000', '20O9', '2008', '12345', ''))
  .filter((pin) => pin !== CORRECT_PIN);

/** Mostly the Actions that show and clear the two messages. */
const messageActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 5, arbitrary: fc.constant(openPhone()) },
  { weight: 5, arbitrary: wrongPinArb.map(submitPin) },
  { weight: 3, arbitrary: fc.constant(openObj01Closeup()) },
  { weight: 1, arbitrary: fc.constant(submitPin(CORRECT_PIN)) },
  { weight: 2, arbitrary: fc.constantFrom(requestRestart(), cancelRestart(), confirmRestart()) },
  { weight: 2, arbitrary: fc.constantFrom(startGame(), selectCase(case01.caseId), acceptCase()) },
  { weight: 1, arbitrary: actionArb },
);
const messageSequenceArb: fc.Arbitrary<Action[]> = fc.array(messageActionArb, { maxLength: 60, size: 'max' });

type Tally = { both: number; wrongOnly: number; findOnly: number; neither: number };

/** Folds `actions` beside the model and checks both Selectors after each Action. */
function foldAndCheck(start: EngineState, actions: readonly Action[], tally?: Tally): void {
  let state = start;
  let runId = start.run.runId;
  let tick = 0;
  let lastOpening = -1;
  let lastWrong = -1;
  let pinKnown = false;
  for (const action of actions) {
    const before = state;
    const { state: next } = dispatch(before, action);
    tick += 1;
    if (next.run.runId !== runId) {
      runId = next.run.runId;
      lastOpening = -1;
      lastWrong = -1;
      pinKnown = false;
    } else if (before.run.phase === 'ACT1' && !before.run.restartConfirmationVisible) {
      if (action.type === 'OPEN_PHONE') lastOpening = tick;
      if (action.type === 'SUBMIT_PIN' && action.pin !== CORRECT_PIN && !before.run.phoneUnlocked) lastWrong = tick;
      if (action.type === 'OPEN_OBJ01_CLOSEUP') pinKnown = true;
    }

    const locked = !next.run.phoneUnlocked;
    const inAct1 = next.run.phase === 'ACT1';
    const wantWrong = inAct1 && locked && lastWrong > lastOpening;
    const wantFind = inAct1 && locked && !pinKnown;
    expect(getWrongPasscodeMessage(next), `Wrong_Passcode_Message after ${action.type}`).toBe(wantWrong ? WRONG_KEY : null);
    expect(getFindPasscodeMessage(next), `Find_Passcode_Message after ${action.type}`).toBe(wantFind ? FIND_KEY : null);

    if (tally && inAct1) {
      if (wantWrong && wantFind) tally.both += 1;
      else if (wantWrong) tally.wrongOnly += 1;
      else if (wantFind) tally.findOnly += 1;
      else tally.neither += 1;
    }
    state = next;
  }
}

describe('Property 34: find-passcode and wrong-passcode messages are independent', () => {
  test.prop([startStateArb, messageSequenceArb], { numRuns: 400 })(
    'each message is exposed exactly when its own condition holds',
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

  it('the sequences reach both messages together, each alone, and neither', () => {
    const tally: Tally = { both: 0, wrongOnly: 0, findOnly: 0, neither: 0 };
    for (const [start, actions] of fc.sample(fc.tuple(startStateArb, messageSequenceArb), { numRuns: 300, seed: 34 })) {
      foldAndCheck(start, actions, tally);
    }
    expect(tally.both).toBeGreaterThanOrEqual(200);
    expect(tally.wrongOnly).toBeGreaterThanOrEqual(100);
    expect(tally.findOnly).toBeGreaterThanOrEqual(200);
    expect(tally.neither).toBeGreaterThanOrEqual(100);
  });

  it('a wrong PIN before the notebook is read exposes both messages at once (R6.10)', () => {
    const { state } = applyAll(reachAct1(), [openPhone(), submitPin('0000')]);
    expect(getFindPasscodeMessage(state)).toBe(FIND_KEY);
    expect(getWrongPasscodeMessage(state)).toBe(WRONG_KEY);
  });

  it('reading the notebook removes only the Find_Passcode_Message, opening the phone only the Wrong_Passcode_Message (R6.2, R6.8)', () => {
    const wrong = applyAll(reachAct1(), [submitPin('0000')]).state;
    const read = dispatch(wrong, openObj01Closeup()).state;
    expect(getFindPasscodeMessage(read)).toBeNull();
    expect(getWrongPasscodeMessage(read)).toBe(WRONG_KEY);
    const opened = dispatch(wrong, openPhone()).state;
    expect(getFindPasscodeMessage(opened)).toBe(FIND_KEY);
    expect(getWrongPasscodeMessage(opened)).toBeNull();
    // The next wrong PIN brings it back.
    expect(getWrongPasscodeMessage(dispatch(opened, submitPin('1111')).state)).toBe(WRONG_KEY);
  });

  it('the correct PIN removes both messages (R6.9)', () => {
    const { state } = applyAll(reachAct1(), [submitPin('0000'), submitPin(CORRECT_PIN)]);
    expect(getFindPasscodeMessage(state)).toBeNull();
    expect(getWrongPasscodeMessage(state)).toBeNull();
  });

  it('a submission or an opening under a Restart_Confirmation does not count', () => {
    const modal = applyAll(reachAct1(), [requestRestart()]).state;
    const attempted = applyAll(modal, [submitPin('0000'), openPhone()]).state;
    expect(attempted).toBe(modal);
    expect(getWrongPasscodeMessage(modal)).toBeNull();
    expect(getFindPasscodeMessage(modal)).toBe(FIND_KEY);
  });
});
