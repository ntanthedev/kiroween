// One example per Selector for its fixed Unavailable_Result outside the Phases
// its content applies to (case-engine task 18.3). Covers R20.3.
// States are reached through the reducer with the shared reach helpers.
import { describe, expect, it, vi } from 'vitest';
import {
  applyAll,
  freshEngineForTest,
  reachAct1,
  reachAct3,
  reachAct4,
  reachAllSolved,
  reachPhoneUnlocked,
  restartTo,
} from './__fixtures__/reach';
import {
  acceptCase,
  closeObj01Closeup,
  closeVerify,
  createStore,
  getBeat,
  getBeatContentKeys,
  getCaseCatalog,
  getCaseStatus,
  getClockLabel,
  getComingSoonNotice,
  getConclusionChain,
  getConsequence,
  getCurrentHint,
  getDebrief,
  getEvidenceMarks,
  getFindPasscodeMessage,
  getHudHeader,
  getPhoneActions,
  getReconstruct,
  getRestartConfirmation,
  getSkillResults,
  getStage,
  getTestDepositResult,
  getThread1View,
  getThread2View,
  getWrongPasscodeMessage,
  isPhoneLocked,
  markOfficerFinding,
  markTab2Anomaly,
  openObj01Closeup,
  openPhone,
  openThread,
  readLeaflet,
  selectCase,
  startGame,
} from './index';

const menu = () => freshEngineForTest();
const caseSelect = () => applyAll(freshEngineForTest(), [startGame()]).state;

describe('Selector Unavailable_Results (R20.3)', () => {
  it('getCaseCatalog is [] outside CASE_SELECT, and lists three entries inside it', () => {
    expect(getCaseCatalog(menu())).toEqual([]);
    expect(getCaseCatalog(reachAct1())).toEqual([]);
    expect(getCaseCatalog(caseSelect())).toHaveLength(3);
  });

  it("getCaseStatus is 'UNAVAILABLE' outside CASE_SELECT and for case_99", () => {
    expect(getCaseStatus(reachAct1(), 'case_01_dem_xe_so')).toBe('UNAVAILABLE');
    expect(getCaseStatus(caseSelect(), 'case_99')).toBe('UNAVAILABLE');
  });

  it('getComingSoonNotice is null outside CASE_SELECT', () => {
    expect(getComingSoonNotice(reachAct1())).toBeNull();
  });

  it('getRestartConfirmation is false outside ACT1, ACT2 and ACT3', () => {
    expect(getRestartConfirmation(menu())).toBe(false);
  });

  it("isPhoneLocked is 'UNAVAILABLE' outside ACT1", () => {
    expect(isPhoneLocked(reachAllSolved())).toBe('UNAVAILABLE');
  });

  it('the phone Selectors are null outside ACT1', () => {
    const act2 = reachAllSolved();
    expect(getFindPasscodeMessage(act2)).toBeNull();
    expect(getWrongPasscodeMessage(act2)).toBeNull();
    expect(getThread1View(act2)).toBeNull();
    expect(getThread2View(act2)).toBeNull();
  });

  it('the Deduction_Board Selectors are null outside ACT2', () => {
    const act1 = reachAct1();
    expect(getConclusionChain(act1)).toBeNull();
    expect(getReconstruct(act1)).toBeNull();
  });

  it('getHudHeader, getStage and getClockLabel are null outside their Phases', () => {
    expect(getHudHeader(menu())).toBeNull();
    expect(getHudHeader(reachAct3())).toBeNull();
    expect(getStage(menu())).toBeNull();
    expect(getClockLabel(menu())).toBeNull();
  });

  it('the flashback Selectors are null outside ACT3', () => {
    const act1 = reachAct1();
    expect(getBeat(act1)).toBeNull();
    expect(getBeatContentKeys(act1)).toBeNull();
    expect(getTestDepositResult(act1)).toBeNull();
    expect(getPhoneActions(act1)).toBeNull();
    expect(getConsequence(act1)).toBeNull();
  });

  it('getCurrentHint is null outside ACT1 and ACT2', () => {
    expect(getCurrentHint(reachAct3())).toBeNull();
  });

  it('getSkillResults is [] and getDebrief is null outside ACT4', () => {
    const act1 = reachAct1();
    expect(getSkillResults(act1)).toEqual([]);
    expect(getDebrief(act1)).toBeNull();
    expect(getSkillResults(reachAct4())).toHaveLength(5);
    expect(getDebrief(reachAct4())).not.toBeNull();
  });
});

describe('getEvidenceMarks (R21.1-R21.5, R21.7, R21.8)', () => {
  const marked = () =>
    applyAll(reachPhoneUnlocked(), [
      markTab2Anomaly('CERT_TEXT'),
      markTab2Anomaly('SIX_FINGER'),
      openThread(2),
      closeVerify(),
      markOfficerFinding('ACCOUNT'),
      markOfficerFinding('NAMEPLATE'),
      markOfficerFinding('INSIGNIA'),
    ]).state;

  it('lists the marks in the fixed order, not the order they were made in', () => {
    expect(getEvidenceMarks(marked())).toEqual({
      tab2Anomalies: ['SIX_FINGER', 'CERT_TEXT'],
      officerFindings: ['INSIGNIA', 'NAMEPLATE', 'ACCOUNT'],
      leafletRead: false,
    });
  });

  it('is empty at the start of ACT1 and reports a Leaflet read', () => {
    expect(getEvidenceMarks(reachAct1())).toEqual({
      tab2Anomalies: [],
      officerFindings: [],
      leafletRead: false,
    });
    expect(getEvidenceMarks(applyAll(reachAct1(), [readLeaflet()]).state)).toEqual({
      tab2Anomalies: [],
      officerFindings: [],
      leafletRead: true,
    });
  });

  it('is equal by value after closing and reopening the screens, repeated marks and Leaflet reads', () => {
    const before = applyAll(marked(), [readLeaflet()]).state;
    const expected = {
      tab2Anomalies: ['SIX_FINGER', 'CERT_TEXT'],
      officerFindings: ['INSIGNIA', 'NAMEPLATE', 'ACCOUNT'],
      leafletRead: true,
    };
    expect(getEvidenceMarks(before)).toEqual(expected);
    const after = applyAll(before, [
      openObj01Closeup(),
      closeObj01Closeup(),
      openPhone(),
      openThread(1),
      openThread(2),
      openPhone(),
      markTab2Anomaly('SIX_FINGER'),
      markTab2Anomaly('CERT_TEXT'),
      markOfficerFinding('INSIGNIA'),
      markOfficerFinding('ACCOUNT'),
      readLeaflet(),
      openObj01Closeup(),
      closeObj01Closeup(),
    ]).state;
    expect(getEvidenceMarks(after)).toEqual(expected);
  });

  it('is the Fresh_Run result after marks, a Restart and the way back to ACT1', () => {
    const restarted = restartTo(applyAll(marked(), [readLeaflet()]).state, 'CASE_BRIEFING');
    const back = applyAll(restarted, [acceptCase()]).state;
    expect(back.run.phase).toBe('ACT1');
    expect(getEvidenceMarks(back)).toEqual({
      tab2Anomalies: [],
      officerFindings: [],
      leafletRead: false,
    });
  });

  it.each([
    ['START_MENU', () => menu()],
    ['CASE_SELECT', () => caseSelect()],
    ['CASE_BRIEFING', () => applyAll(menu(), [startGame(), selectCase('case_01_dem_xe_so')]).state],
    ['ACT2', () => reachAllSolved()],
    ['ACT3', () => reachAct3()],
    ['ACT4', () => reachAct4()],
  ])('is null in %s', (phase, build) => {
    const state = build();
    expect(state.run.phase).toBe(phase);
    expect(getEvidenceMarks(state)).toBeNull();
  });

  it('changes no state and emits no event', () => {
    const state = marked();
    const copy = structuredClone(state);
    expect(getEvidenceMarks(state)).not.toBeNull();
    expect(state).toEqual(copy);

    const store = createStore(state);
    const onState = vi.fn();
    const onEvent = vi.fn();
    store.subscribe(onState);
    store.subscribeEvents(onEvent);
    getEvidenceMarks(store.getState());
    expect(store.getState()).toBe(state);
    expect(onState).not.toHaveBeenCalled();
    expect(onEvent).not.toHaveBeenCalled();
  });
});
