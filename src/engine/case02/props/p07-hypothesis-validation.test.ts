// Feature: case-02-the-other-end, Property 7: Three-verdict hypothesis resolution and raw unknown-ID vs valid duplicate separation
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  case02EvidenceIdArb,
  case02HypothesisIdArb,
  case02VerdictArb,
  submitHypothesisInvalidIdsArb,
} from '../__fixtures__/arbitraries';
import { reachCase02Act2AllEvidence } from '../__fixtures__/reach';
import { dispatchCase02, submitHypothesis } from '../index';

describe('Property 7: Three-verdict hypothesis resolution and raw unknown-ID vs valid duplicate separation', () => {
  test.prop([submitHypothesisInvalidIdsArb], { numRuns: 150 })(
    'raw unknown IDs in hypothesisId, verdict, evidenceIds, or chronology return Object.is(next, state) with wrongAttempts unchanged',
    (badAction) => {
      const board = reachCase02Act2AllEvidence();
      const out = dispatchCase02(board, badAction);
      expect(Object.is(out.state, board)).toBe(true);
      expect(out.events).toEqual([]);
      expect(out.state.active.wrongAttempts).toBe(board.active.wrongAttempts);
    },
  );

  test.prop(
    [
      case02HypothesisIdArb,
      case02VerdictArb,
      case02EvidenceIdArb,
      fc.array(case02EvidenceIdArb, { minLength: 0, maxLength: 2 }),
    ],
    { numRuns: 140 },
  )(
    'valid E1-E6 duplicate entries (outside H3 + SUPPORTED) set WRONG_EVIDENCE and increment wrongAttempts by 1',
    (hypothesisId, verdict, repeatedId, extras) => {
      if (hypothesisId === 'H3' && verdict === 'SUPPORTED') return;
      const board = reachCase02Act2AllEvidence();
      const out = dispatchCase02(
        board,
        submitHypothesis({
          hypothesisId,
          verdict,
          evidenceIds: [repeatedId, repeatedId, ...extras],
        }),
      );
      expect(out.state.active.solvedHypotheses).toEqual([]);
      expect(out.state.active.lastFeedback).toBe('WRONG_EVIDENCE');
      expect(out.state.active.wrongAttempts).toBe(board.active.wrongAttempts + 1);
    },
  );
});
