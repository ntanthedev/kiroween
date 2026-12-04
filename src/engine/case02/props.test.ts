import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import {
  CASE02_EVIDENCE_IDS,
  CASE02_HYPOTHESIS_IDS,
  CASE02_LANGUAGES,
  CASE02_POV_CHOICES,
  CASE02_VERDICTS,
  acceptCase02,
  advanceCase02Act3,
  checkNotebookEntry,
  checkOutgoingCall,
  checkSameNameBusiness,
  chooseCase02Pov,
  compareSecurityAndGuide,
  confirmCase02Restart,
  createCase02Engine,
  dispatchCase02,
  exitCase02ToBoard,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  openCase02Board,
  pressCase02Reconstruct,
  proceedToCase02Debrief,
  requestCase02Restart,
  restartCase02PlayAgain,
  selectCase02,
  setCase02Language,
  setCase02ReduceEffects,
  submitHypothesis,
  tracePublicArticles,
  type Case02Action,
  type Case02State,
} from './index';

function boot(): Case02State {
  const res = createCase02Engine(validateCase02Data(case02));
  if (!res.ok) throw new Error('Expected valid case02');
  return res.state;
}

function enterAct1(): Case02State {
  let s = dispatchCase02(boot(), selectCase02()).state;
  s = dispatchCase02(s, acceptCase02()).state;
  return s;
}

const ALL_INSPECTION_ACTIONS: readonly Case02Action[] = [
  checkNotebookEntry(),
  checkOutgoingCall(),
  inspectInvoices(),
  inspectSessionLog(),
  inspectSavedAlertTab(),
  compareSecurityAndGuide(),
  tracePublicArticles(),
  checkSameNameBusiness(),
];

describe('Case #02 property tests', () => {
  test.prop([fc.shuffledSubarray([...ALL_INSPECTION_ACTIONS], { minLength: 8, maxLength: 8 })])(
    'any permutation of the 8 room actions collects all 6 evidences E1..E6 in sorted order',
    (orderedActions) => {
      let state = enterAct1();
      for (const action of orderedActions) {
        state = dispatchCase02(state, action).state;
      }
      expect(state.active.collectedEvidence).toEqual(CASE02_EVIDENCE_IDS);
      expect(state.active.notebookChecked).toBe(true);
      expect(state.active.callLogChecked).toBe(true);
      expect(state.active.articleSourceTraced).toBe(true);
      expect(state.active.sameNameChecked).toBe(true);
    },
  );

  test.prop([fc.boolean(), fc.boolean()])(
    'E3 and E6 unlock bidirectionally regardless of inspection order',
    (nbFirst, articleFirst) => {
      let state = enterAct1();
      state = dispatchCase02(
        state,
        nbFirst ? checkNotebookEntry() : checkOutgoingCall(),
      ).state;
      expect(state.active.collectedEvidence).not.toContain('E3');
      state = dispatchCase02(
        state,
        nbFirst ? checkOutgoingCall() : checkNotebookEntry(),
      ).state;
      expect(state.active.collectedEvidence).toContain('E3');

      state = dispatchCase02(
        state,
        articleFirst ? tracePublicArticles() : checkSameNameBusiness(),
      ).state;
      expect(state.active.collectedEvidence).not.toContain('E6');
      state = dispatchCase02(
        state,
        articleFirst ? checkSameNameBusiness() : tracePublicArticles(),
      ).state;
      expect(state.active.collectedEvidence).toContain('E6');
    },
  );

  test.prop([
    fc.constantFrom(...CASE02_HYPOTHESIS_IDS),
    fc.constantFrom(...CASE02_VERDICTS),
    fc.shuffledSubarray([...CASE02_EVIDENCE_IDS], { minLength: 0, maxLength: 4 }),
    fc.option(
      fc.tuple(
        fc.constantFrom(...CASE02_EVIDENCE_IDS),
        fc.constantFrom(...CASE02_EVIDENCE_IDS),
      ),
      { nil: undefined },
    ),
  ])(
    'only the exact verdict, evidence set, and chronology solve each hypothesis, and wrong submissions never remove collected evidence',
    (hypothesisId, verdict, evidenceIds, chronology) => {
      let state = enterAct1();
      for (const action of ALL_INSPECTION_ACTIONS) {
        state = dispatchCase02(state, action).state;
      }
      state = dispatchCase02(state, openCase02Board()).state;

      const beforeEvidence = state.active.collectedEvidence;
      const next = dispatchCase02(
        state,
        submitHypothesis({ hypothesisId, verdict, evidenceIds, chronology }),
      ).state;

      expect(next.active.collectedEvidence).toEqual(beforeEvidence);

      const unique = [...new Set(evidenceIds)].sort();
      const expected =
        (hypothesisId === 'H1' &&
          verdict === 'REFUTED' &&
          unique.length === 2 &&
          unique[0] === 'E1' &&
          unique[1] === 'E2' &&
          evidenceIds.length === 2) ||
        (hypothesisId === 'H2' &&
          verdict === 'SUPPORTED' &&
          unique.length === 2 &&
          unique[0] === 'E3' &&
          unique[1] === 'E4' &&
          evidenceIds.length === 2 &&
          chronology?.[0] === 'E3' &&
          chronology?.[1] === 'E4') ||
        (hypothesisId === 'H3' &&
          verdict === 'INSUFFICIENT' &&
          unique.length === 2 &&
          unique[0] === 'E5' &&
          unique[1] === 'E6' &&
          evidenceIds.length === 2);

      expect(next.active.solvedHypotheses.includes(hypothesisId)).toBe(expected);
      if (hypothesisId === 'H3' && verdict === 'SUPPORTED') {
        expect(next.active.h3SingleSourceCalloutVisible).toBe(true);
        expect(next.active.lastFeedback).toBe('H3_SINGLE_SOURCE');
      }
    },
  );

  test.prop([
    fc.constantFrom(...CASE02_POV_CHOICES),
    fc.constantFrom(...CASE02_LANGUAGES),
    fc.boolean(),
  ])(
    'restart and play again preserve prefs and increment runId cleanly while resetting active facts',
    (choice, lang, reduce) => {
      let state = enterAct1();
      for (const action of ALL_INSPECTION_ACTIONS) {
        state = dispatchCase02(state, action).state;
      }
      state = dispatchCase02(state, setCase02Language(lang)).state;
      state = dispatchCase02(state, setCase02ReduceEffects(reduce)).state;
      state = dispatchCase02(state, openCase02Board()).state;
      state = dispatchCase02(
        state,
        submitHypothesis({ hypothesisId: 'H1', verdict: 'REFUTED', evidenceIds: ['E1', 'E2'] }),
      ).state;
      state = dispatchCase02(
        state,
        submitHypothesis({
          hypothesisId: 'H2',
          verdict: 'SUPPORTED',
          evidenceIds: ['E3', 'E4'],
          chronology: ['E3', 'E4'],
        }),
      ).state;
      state = dispatchCase02(
        state,
        submitHypothesis({
          hypothesisId: 'H3',
          verdict: 'INSUFFICIENT',
          evidenceIds: ['E5', 'E6'],
        }),
      ).state;
      state = dispatchCase02(state, pressCase02Reconstruct()).state;
      state = dispatchCase02(state, advanceCase02Act3()).state;
      state = dispatchCase02(state, advanceCase02Act3()).state;
      state = dispatchCase02(state, chooseCase02Pov(choice)).state;
      state = dispatchCase02(state, proceedToCase02Debrief()).state;

      expect(state.prefs.case02Finished).toBe(true);
      const afterPlayAgain = dispatchCase02(state, restartCase02PlayAgain()).state;
      expect(afterPlayAgain.active.phase).toBe('CASE_BRIEFING');
      expect(afterPlayAgain.active.runId).toBe(1001);
      expect(afterPlayAgain.active.collectedEvidence).toEqual([]);
      expect(afterPlayAgain.active.solvedHypotheses).toEqual([]);
      expect(afterPlayAgain.prefs).toEqual({
        language: lang,
        reduceEffects: reduce,
        case02Finished: true,
      });

      const afterExit = dispatchCase02(afterPlayAgain, exitCase02ToBoard()).state;
      expect(afterExit.active.phase).toBe('IDLE');
      expect(afterExit.active.runId).toBe(1002);

      let inAct1 = dispatchCase02(afterExit, selectCase02()).state;
      inAct1 = dispatchCase02(inAct1, acceptCase02()).state;
      inAct1 = dispatchCase02(inAct1, requestCase02Restart()).state;
      inAct1 = dispatchCase02(inAct1, confirmCase02Restart()).state;
      expect(inAct1.active.phase).toBe('CASE_BRIEFING');
      expect(inAct1.active.runId).toBe(1003);
      expect(inAct1.prefs).toEqual({
        language: lang,
        reduceEffects: reduce,
        case02Finished: true,
      });
    },
  );
});
