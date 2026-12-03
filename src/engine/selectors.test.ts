// One example per Selector for its fixed Unavailable_Result outside the Phases
// its content applies to (case-engine task 18.3). Covers R20.3.
// States are reached through the reducer with the shared reach helpers.
import { describe, expect, it } from 'vitest';
import { applyAll, freshEngineForTest, reachAct1, reachAct3, reachAct4, reachAllSolved } from './__fixtures__/reach';
import {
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
