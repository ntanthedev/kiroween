// START_MENU, CASE_SELECT and CASE_BRIEFING by example (case-engine task 3.14).
// R3.2–R3.6, R3.12, R3.14, R3.17. The Coming_Soon_Notice property is P36 (task 3.15).
import { describe, expect, it } from 'vitest';
import { applyAll, freshEngineForTest } from '../__fixtures__/reach';
import {
  CASE_CATALOG,
  acceptCase,
  dismissComingSoonNotice,
  dispatch,
  getCaseCatalog,
  getCaseStatus,
  getComingSoonNotice,
  getPhase,
  getPreferences,
  selectCase,
  setLanguage,
  setReduceEffects,
  startGame,
  type EngineState,
} from '../index';

const CASE_01 = 'case_01_dem_xe_so';
const NOTICE_KEY = 'caseSelect.comingSoonNotice';

const inCaseSelect = (): EngineState => applyAll(freshEngineForTest(), [startGame()]).state;

/**
 * CASE_SELECT with Case_01_Finished set. The flag is only set by finishing the
 * debrief (ACT4, a later task), so the fixture sets it directly.
 */
const inCaseSelectAfterCase01 = (): EngineState => {
  const state = inCaseSelect();
  return { ...state, prefs: { ...state.prefs, case01Finished: true } };
};

describe('START_MENU', () => {
  it('Start moves to CASE_SELECT and keeps the Language and Reduce_Effects set in the menu (R3.2)', () => {
    const { state } = applyAll(freshEngineForTest(), [
      setLanguage('EN'),
      setReduceEffects(true),
      startGame(),
    ]);

    expect(getPhase(state)).toBe('CASE_SELECT');
    expect(getPreferences(state)).toStrictEqual({
      language: 'EN',
      reduceEffects: true,
      case01Finished: false,
    });
  });

  it('SELECT_CASE and ACCEPT_CASE do nothing before Start', () => {
    const state = freshEngineForTest();

    for (const action of [selectCase(CASE_01), acceptCase()]) {
      const result = dispatch(state, action);
      expect(result.state).toBe(state);
      expect(result.events).toStrictEqual([]);
    }
  });
});

describe('the Case_Catalog in CASE_SELECT', () => {
  it('lists the three entries in catalog order with title keys and statuses (R3.3, R3.14)', () => {
    expect(getCaseCatalog(inCaseSelect())).toStrictEqual([
      { caseId: CASE_01, titleKey: 'case.case_01_dem_xe_so.title', status: 'UNLOCKED' },
      { caseId: 'case_02', titleKey: 'case.case_02.title', status: 'LOCKED' },
      { caseId: 'case_03', titleKey: 'case.case_03.title', status: 'LOCKED' },
    ]);
    expect(getCaseCatalog(inCaseSelect()).map((entry) => entry.caseId)).toStrictEqual(
      CASE_CATALOG.map((entry) => entry.caseId),
    );
  });

  it('shows Case #02 as COMING_SOON once Case_01_Finished is set (R3.11)', () => {
    const state = inCaseSelectAfterCase01();

    expect(getCaseCatalog(state).map((entry) => entry.status)).toStrictEqual([
      'UNLOCKED',
      'COMING_SOON',
      'LOCKED',
    ]);
    expect(getCaseStatus(state, 'case_02')).toBe('COMING_SOON');
  });

  it('is empty outside CASE_SELECT', () => {
    expect(getCaseCatalog(freshEngineForTest())).toStrictEqual([]);
    expect(getCaseCatalog(applyAll(inCaseSelect(), [selectCase(CASE_01)]).state)).toStrictEqual([]);
  });
});

describe('selecting a case', () => {
  it('Case #01 moves to CASE_BRIEFING (R3.4)', () => {
    const { state, events } = applyAll(inCaseSelect(), [selectCase(CASE_01)]);

    expect(getPhase(state)).toBe('CASE_BRIEFING');
    expect(events).toStrictEqual([]);
  });

  it('a LOCKED case stays in CASE_SELECT and leaves the state unchanged (R3.5)', () => {
    const state = inCaseSelect();

    for (const caseId of ['case_02', 'case_03']) {
      const result = dispatch(state, selectCase(caseId));
      expect(result.state).toBe(state);
      expect(result.events).toStrictEqual([]);
    }
  });

  it('Case #03 stays LOCKED after Case_01_Finished (R3.11)', () => {
    const state = inCaseSelectAfterCase01();

    const result = dispatch(state, selectCase('case_03'));

    expect(result.state).toBe(state);
    expect(getComingSoonNotice(result.state)).toBeNull();
  });

  it('a caseId outside the catalog changes nothing', () => {
    const state = inCaseSelect();

    const result = dispatch(state, selectCase('case_99'));

    expect(result.state).toBe(state);
    expect(result.events).toStrictEqual([]);
  });

  it('ACCEPT_CASE in CASE_BRIEFING moves to ACT1 (R3.6)', () => {
    const { state } = applyAll(inCaseSelect(), [selectCase(CASE_01), acceptCase()]);

    expect(getPhase(state)).toBe('ACT1');
  });

  it('ACCEPT_CASE in CASE_SELECT does nothing', () => {
    const state = inCaseSelect();

    expect(dispatch(state, acceptCase()).state).toBe(state);
  });
});

describe('the Coming_Soon_Notice', () => {
  it('Case #02 is LOCKED, not COMING_SOON, until Case_01_Finished is set, so no notice appears yet (R3.12)', () => {
    const state = inCaseSelect();

    const result = dispatch(state, selectCase('case_02'));

    expect(result.state).toBe(state);
    expect(getComingSoonNotice(result.state)).toBeNull();
  });

  it('selecting a COMING_SOON case exposes the notice and stays in CASE_SELECT (R3.12)', () => {
    const { state, events } = applyAll(inCaseSelectAfterCase01(), [selectCase('case_02')]);

    expect(getPhase(state)).toBe('CASE_SELECT');
    expect(getComingSoonNotice(state)).toBe(NOTICE_KEY);
    expect(events).toStrictEqual([]);
  });

  it('dismissing hides the notice and leaves the rest of Run_State unchanged (R3.15)', () => {
    const before = inCaseSelectAfterCase01();
    const { state: shown } = applyAll(before, [selectCase('case_02')]);

    const { state: hidden } = applyAll(shown, [dismissComingSoonNotice()]);

    expect(getComingSoonNotice(hidden)).toBeNull();
    expect(hidden.run).toStrictEqual(before.run);
  });

  it('dismissing while no notice is exposed changes nothing (R3.16)', () => {
    const state = inCaseSelectAfterCase01();

    const result = dispatch(state, dismissComingSoonNotice());

    expect(result.state).toBe(state);
    expect(result.events).toStrictEqual([]);
  });

  it('selecting Case #01 while the notice is exposed hides it and moves to CASE_BRIEFING (R3.17)', () => {
    const { state: shown } = applyAll(inCaseSelectAfterCase01(), [selectCase('case_02')]);
    expect(getComingSoonNotice(shown)).toBe(NOTICE_KEY);

    const { state } = applyAll(shown, [selectCase(CASE_01)]);

    expect(getPhase(state)).toBe('CASE_BRIEFING');
    expect(getComingSoonNotice(state)).toBeNull();
  });

  it('no Phase other than CASE_SELECT exposes the notice (R3.18)', () => {
    expect(getComingSoonNotice(freshEngineForTest())).toBeNull();

    const { state } = applyAll(inCaseSelectAfterCase01(), [selectCase(CASE_01), acceptCase()]);
    expect(getPhase(state)).toBe('ACT1');
    expect(getComingSoonNotice(state)).toBeNull();
  });
});
