// Feature: case-02-the-other-end, Property 9: H3 SUPPORTED single-source callout, C2_SCARE_05 once, and zero clue/hypothesis loss
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02EvidenceIdArb } from '../__fixtures__/arbitraries';
import {
  reachCase02Act2AllEvidence,
  solveHypothesisAction,
} from '../__fixtures__/reach';
import {
  dismissH3Callout,
  dispatchCase02,
  getCase02BoardView,
  submitHypothesis,
} from '../index';

describe('Property 9: H3 SUPPORTED single-source callout, C2_SCARE_05 once, and zero clue/hypothesis loss', () => {
  test.prop(
    [
      fc.subarray(['H1', 'H2'] as const),
      fc.array(case02EvidenceIdArb, { minLength: 0, maxLength: 4 }),
      fc.integer({ min: 1, max: 4 }),
    ],
    { numRuns: 120 },
  )(
    'valid SUBMIT_HYPOTHESIS for unsolved H3 + SUPPORTED exposes callout, emits C2_SCARE_05 once, preserves all clues/solved hypotheses, and clears on DISMISS_H3_CALLOUT',
    (preSolvedIds, evidenceIds, repeatCount) => {
      let state = reachCase02Act2AllEvidence();
      for (const id of preSolvedIds) {
        state = dispatchCase02(state, solveHypothesisAction(id)).state;
      }

      const cluesBefore = state.active.collectedEvidence;
      const solvedBefore = state.active.solvedHypotheses;
      let scareCount = 0;

      for (let i = 0; i < repeatCount; i += 1) {
        const out = dispatchCase02(
          state,
          submitHypothesis({
            hypothesisId: 'H3',
            verdict: 'SUPPORTED',
            evidenceIds,
          }),
        );
        state = out.state;
        scareCount += out.events.filter(
          (e) => e.kind === 'C2_SCARE' && e.scare === 'C2_SCARE_05',
        ).length;

        expect(state.active.h3SingleSourceCalloutVisible).toBe(true);
        expect(state.active.lastFeedback).toBe('H3_SINGLE_SOURCE');
        expect(state.active.h3SingleSourceTriggered).toBe(true);
        expect(getCase02BoardView(state)?.h3CalloutKey).toBe('case02.board.h3Callout');
        expect(state.active.collectedEvidence).toBe(cluesBefore);
        expect(state.active.solvedHypotheses).toBe(solvedBefore);
      }

      expect(scareCount).toBe(1);

      const cleared = dispatchCase02(state, dismissH3Callout()).state;
      expect(cleared.active.h3SingleSourceCalloutVisible).toBe(false);
      expect(cleared.active.lastFeedback).toBeNull();
      expect(cleared.active.collectedEvidence).toBe(cluesBefore);
      expect(cleared.active.solvedHypotheses).toBe(solvedBefore);
    },
  );
});
