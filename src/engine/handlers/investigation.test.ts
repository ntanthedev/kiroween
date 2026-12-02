// case-engine/7.11: example tests for the phone, the Leaflet and the modal no-op.
// Covers R5.6, R6.1, R6.2, R15.11, and pins two choices of task 7.1 and 7.2: the
// order of the two events one Action can emit, and the phone lock guard.
import { describe, expect, it } from 'vitest';
import { applyAll, reachAct1, reachPhoneUnlocked, reachTrap } from '../__fixtures__/reach';
import {
  cancelRestart,
  checkDomain,
  closeObj01Closeup,
  closeVerify,
  closeWarning,
  dispatch,
  examineObj03,
  getCollectedClues,
  getFindPasscodeMessage,
  getRestartConfirmation,
  getThread2View,
  getWrongPasscodeMessage,
  isPhoneLocked,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressTransfer,
  readLeaflet,
  requestRestart,
  submitPin,
  xrayThread1,
  type Action,
  type EngineEvent,
} from '../index';

const label = (event: EngineEvent): string => (event.kind === 'SCARE' ? event.scare : event.clueId);

describe('the lock screen messages (R6.1, R6.2)', () => {
  it('shows the Find_Passcode_Message until the OBJ_01 close-up is first opened, and never the wrong one', () => {
    const start = reachAct1();
    expect(isPhoneLocked(start)).toBe(true);
    expect(getFindPasscodeMessage(start)).toBe('phone.findPasscode');
    expect(getWrongPasscodeMessage(start)).toBeNull();
    const read = dispatch(start, openObj01Closeup()).state;
    expect(read.run.pinKnown).toBe(true);
    expect(isPhoneLocked(read)).toBe(true);
    expect(getFindPasscodeMessage(read)).toBeNull();
    expect(getWrongPasscodeMessage(read)).toBeNull();
  });

  it('records PIN_Known and CLUE_01 together on the first opening, and nothing on the second (R6.1, R5.7)', () => {
    const first = dispatch(reachAct1(), openObj01Closeup());
    expect(first.events.map(label)).toEqual(['CLUE_01']);
    expect(first.state.run.pinKnown).toBe(true);
    expect(dispatch(first.state, openObj01Closeup())).toEqual({ state: first.state, events: [] });
  });

  it('keeps both messages independent: a wrong PIN shows the wrong one next to the find message', () => {
    const wrong = dispatch(reachAct1(), submitPin('0000')).state;
    expect(getFindPasscodeMessage(wrong)).toBe('phone.findPasscode');
    expect(getWrongPasscodeMessage(wrong)).toBe('phone.wrongPasscode');
    const read = dispatch(wrong, openObj01Closeup()).state;
    expect(getFindPasscodeMessage(read)).toBeNull();
    expect(getWrongPasscodeMessage(read)).toBe('phone.wrongPasscode');
    expect(getWrongPasscodeMessage(dispatch(read, openPhone()).state)).toBeNull();
  });

  it('shows neither message once the phone is unlocked, with or without the notebook read', () => {
    for (const prefix of [[], [openObj01Closeup()]] as Action[][]) {
      const unlocked = applyAll(reachAct1(), [...prefix, submitPin('2009')]).state;
      expect(isPhoneLocked(unlocked)).toBe(false);
      expect(getFindPasscodeMessage(unlocked)).toBeNull();
      expect(getWrongPasscodeMessage(unlocked)).toBeNull();
    }
  });
});

describe('the Leaflet (R5.6)', () => {
  it('records Leaflet_Read and collects nothing, and reading it again changes nothing', () => {
    const first = dispatch(reachAct1(), readLeaflet());
    expect(first.state.run.leafletRead).toBe(true);
    expect(getCollectedClues(first.state)).toEqual([]);
    expect(first.events).toEqual([]);
    expect(dispatch(first.state, readLeaflet())).toEqual({ state: first.state, events: [] });
  });

  it('is available whatever else was collected, and leaves the collected set as it was', () => {
    const before = applyAll(reachAct1(), [pickUpLoanNote(), examineObj03(), checkDomain()]).state;
    const after = dispatch(before, readLeaflet()).state;
    expect(after.run.collectedClues).toBe(before.run.collectedClues);
    expect(after.run.leafletRead).toBe(true);
  });
});

describe('two events from one Action', () => {
  it('delivers CLUE_COLLECTED before the scare it triggers, with consecutive seq', () => {
    const loanNote = dispatch(reachAct1(), pickUpLoanNote());
    expect(loanNote.events.map(label)).toEqual(['CLUE_02', 'SCARE_02']);
    expect(loanNote.events.map((e) => e.id.seq)).toEqual([0, 1]);
    const anomalies = applyAll(reachAct1(), [markTab2Anomaly('CERT_TEXT'), markTab2Anomaly('SIX_FINGER')]);
    expect(anomalies.events.map(label)).toEqual(['CLUE_05', 'SCARE_03']);
  });

  it('opens and closes OBJ_01 as two Actions, one event each (R13.1)', () => {
    const { events } = applyAll(reachAct1(), [openObj01Closeup(), closeObj01Closeup()]);
    expect(events.map(label)).toEqual(['CLUE_01', 'SCARE_01']);
  });
});

describe('the phone lock (R6.6)', () => {
  it('ignores exactly the five thread Actions while the phone is locked', () => {
    const locked = reachAct1();
    for (const action of [openThread(2), openThread(1), xrayThread1(), pressTransfer(), closeVerify(), markOfficerFinding('INSIGNIA')]) {
      expect(dispatch(locked, action), action.type).toEqual({ state: locked, events: [] });
    }
    expect(getThread2View(locked)).toMatchObject({ floodVisible: false, messagesReadable: false });
  });

  it('lets the other Actions take effect under their own rules', () => {
    const locked = reachAct1();
    expect(dispatch(locked, pickUpLoanNote()).state.run.collectedClues).toEqual(['CLUE_02']);
    expect(dispatch(locked, openPhone()).state.run.obj05OpenedWhileLocked).toBe(true);
    expect(dispatch(locked, closeWarning()).state).toBe(locked);
  });
});

describe('the modal no-op: a Restart_Confirmation exposed over the P7 start state (R15.11)', () => {
  // The P7 start state: ACT1, phone unlocked, TRAP_01 active with a
  // Mistaken_Transfer, CLUE_07 uncollected. The Restart_Confirmation is then exposed.
  const p7Start = () => reachTrap('WARNING', true);
  const exposed = () => dispatch(p7Start(), requestRestart()).state;
  const p7Actions = (): Action[] => [closeWarning(), closeVerify(), markOfficerFinding('INSIGNIA')];

  it('starts from the P7 state with the Restart_Confirmation exposed and nothing else changed', () => {
    const state = exposed();
    expect(getRestartConfirmation(state)).toBe(true);
    expect({ ...state.run, restartConfirmationVisible: false }).toEqual(p7Start().run);
  });

  it('changes nothing and emits nothing on close-warning, Close_Verify, an Officer_Finding mark and OPEN_DEDUCTION_BOARD', () => {
    const state = exposed();
    for (const action of [...p7Actions(), openDeductionBoard()]) {
      expect(dispatch(state, action), action.type).toEqual({ state, events: [] });
    }
    // All of them one after the other, too.
    const all = applyAll(state, [...p7Actions(), openDeductionBoard()]);
    expect(all.state).toBe(state);
    expect(all.events).toEqual([]);
  });

  it('collects CLUE_07 with the same Actions after CANCEL_RESTART (R7.7, R15.8)', () => {
    const cancelled = dispatch(exposed(), cancelRestart()).state;
    expect(cancelled).toEqual(p7Start());
    const { state, events } = applyAll(cancelled, p7Actions());
    expect(state.run.trap).toBe('ENDED');
    expect(getCollectedClues(state)).toEqual(['CLUE_07']);
    expect(events.map(label)).toEqual(['CLUE_07']);
  });

  it('holds from the other active states too', () => {
    for (const trap of ['FLOODING', 'CALM'] as const) {
      const state = dispatch(reachTrap(trap, true), requestRestart()).state;
      expect(applyAll(state, [...p7Actions(), openDeductionBoard()]).state).toBe(state);
    }
  });

  it('keeps the phone and the trap as they were while the Restart_Confirmation is exposed', () => {
    const state = dispatch(reachPhoneUnlocked(), requestRestart()).state;
    for (const action of [openThread(2), pressTransfer(), xrayThread1()]) {
      expect(dispatch(state, action).state).toBe(state);
    }
  });
});
