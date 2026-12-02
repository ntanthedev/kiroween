// Feature: case-engine, Property 36: Coming_Soon_Notice round trip and scope
// From any CASE_SELECT state where the Coming_Soon_Notice is not exposed, selecting
// a COMING_SOON case exposes the Coming_Soon_Notice as its Text_Key, and then
// dismissing the Coming_Soon_Notice returns an equal Run_State (round trip).
// Dismissing while no Coming_Soon_Notice is exposed leaves Run_State unchanged,
// and no state outside CASE_SELECT exposes the Coming_Soon_Notice.
//
// **Validates: Requirements 3.12, 3.15, 3.16, 3.17, 3.18**
//
// How the test works:
//
// - Case_01_Finished is only set by finishing the debrief (ACT4, a later task), so
//   the fixture `withCase01Finished` sets it on a state built through the normal
//   play path. With it unset, Case #02 is LOCKED and the notice can never appear;
//   the properties cover both values.
// - CASE_SELECT states come from `caseSelectStateArb`: START_GAME followed by
//   Actions of the full alphabet, minus the SELECT_CASE that names Case #01 (that
//   one leaves CASE_SELECT). Everything else stays in CASE_SELECT, so the sequence
//   can already expose the notice or hold any Preferences.
// - The scope property runs full-alphabet sequences from a Fresh_Run, so it
//   visits every Phase the Engine can reach, and checks the Selector after every
//   Action.
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { actionArb, sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, freshEngineForTest } from '../__fixtures__/reach';
import {
  CASE_CATALOG,
  caseStatusOf,
  dismissComingSoonNotice,
  dispatch,
  getCaseStatus,
  getComingSoonNotice,
  getPhase,
  selectCase,
  startGame,
  type Action,
  type EngineState,
} from '../index';

const CASE_01 = CASE_CATALOG[0].caseId;
const COMING_SOON_CASE = CASE_CATALOG[1].caseId;
const NOTICE_KEY = 'caseSelect.comingSoonNotice';

/** The same state with Case_01_Finished set, as after a finished debrief. */
const withCase01Finished = (state: EngineState, finished: boolean): EngineState => ({
  ...state,
  prefs: { ...state.prefs, case01Finished: finished },
});

/** Every Action except the ones that select Case #01, which leave CASE_SELECT. */
const staysInCaseSelectArb: fc.Arbitrary<Action> = actionArb.filter(
  (action) => !(action.type === 'SELECT_CASE' && action.caseId === CASE_01),
);

/** A state in CASE_SELECT, with Case_01_Finished set or not, reached by play. */
const caseSelectStateArb: fc.Arbitrary<EngineState> = fc
  .record({
    finished: fc.boolean(),
    actions: fc.array(staysInCaseSelectArb, { maxLength: 30, size: 'max' }),
  })
  .map(({ finished, actions }) => {
    const start = withCase01Finished(freshEngineForTest(), finished);
    const { state } = applyAll(start, [startGame(), ...actions]);
    if (getPhase(state) !== 'CASE_SELECT') {
      throw new Error(`test bug: expected CASE_SELECT, got ${getPhase(state)}`);
    }
    return state;
  });

const noticeHidden = (state: EngineState): EngineState => ({
  ...state,
  run: { ...state.run, comingSoonNoticeVisible: false },
});

test.prop([caseSelectStateArb], { numRuns: 200 })(
  'select a COMING_SOON case then dismiss is a round trip (P36, R3.12, R3.15)',
  (start) => {
    // The property is about states where the notice is not exposed yet.
    const before = noticeHidden(start);
    const comingSoon = getCaseStatus(before, COMING_SOON_CASE) === 'COMING_SOON';
    expect(comingSoon).toBe(before.prefs.case01Finished);

    const selected = dispatch(before, selectCase(COMING_SOON_CASE));
    if (!comingSoon) {
      // Case #02 is LOCKED: nothing happens (R3.5).
      expect(selected.state).toBe(before);
      expect(getComingSoonNotice(selected.state)).toBeNull();
      return;
    }

    expect(getPhase(selected.state)).toBe('CASE_SELECT');
    expect(getComingSoonNotice(selected.state)).toBe(NOTICE_KEY);
    expect(selected.events).toStrictEqual([]);

    const dismissed = dispatch(selected.state, dismissComingSoonNotice());
    expect(getComingSoonNotice(dismissed.state)).toBeNull();
    expect(dismissed.state.run).toStrictEqual(before.run);
    expect(dismissed.state.prefs).toStrictEqual(before.prefs);
    expect(dismissed.events).toStrictEqual([]);
  },
);

test.prop([caseSelectStateArb], { numRuns: 200 })(
  'dismissing while no notice is exposed leaves the state unchanged (P36, R3.16)',
  (start) => {
    const before = noticeHidden(start);

    const result = dispatch(before, dismissComingSoonNotice());

    expect(result.state).toBe(before);
    expect(result.events).toStrictEqual([]);
  },
);

test.prop([caseSelectStateArb], { numRuns: 200 })(
  'selecting Case #01 while the notice is exposed hides it and moves to CASE_BRIEFING (P36, R3.17)',
  (start) => {
    fc.pre(start.prefs.case01Finished);
    const exposed = dispatch(noticeHidden(start), selectCase(COMING_SOON_CASE)).state;
    expect(getComingSoonNotice(exposed)).toBe(NOTICE_KEY);

    const { state } = applyAll(exposed, [selectCase(CASE_01)]);

    expect(getPhase(state)).toBe('CASE_BRIEFING');
    expect(getComingSoonNotice(state)).toBeNull();
  },
);

test.prop([fc.boolean(), sequenceArb], { numRuns: 200 })(
  'no state outside CASE_SELECT exposes the notice (P36, R3.18)',
  (finished, actions) => {
    let state = withCase01Finished(freshEngineForTest(), finished);
    for (const action of [startGame(), selectCase(COMING_SOON_CASE), ...actions]) {
      state = dispatch(state, action).state;
      const notice = getComingSoonNotice(state);
      if (getPhase(state) !== 'CASE_SELECT') {
        expect(notice, `Phase ${getPhase(state)} exposes the notice`).toBeNull();
        expect(state.run.comingSoonNoticeVisible).toBe(false);
      } else if (notice !== null) {
        // Only a COMING_SOON case exposes it, and only the debrief unlocks that status.
        expect(notice).toBe(NOTICE_KEY);
        expect(caseStatusOf(COMING_SOON_CASE, state.prefs.case01Finished)).toBe('COMING_SOON');
      }
    }
  },
);
