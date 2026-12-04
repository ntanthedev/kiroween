// Feature: case-02-the-other-end, Property 8: H2 19:14 -> 19:22 chronology enforcement
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02EvidenceIdArb } from '../__fixtures__/arbitraries';
import { reachCase02Act2AllEvidence } from '../__fixtures__/reach';
import { dispatchCase02, submitHypothesis, type Case02EvidenceId } from '../index';

const chronologySlotArb: fc.Arbitrary<Case02EvidenceId | null> = fc.oneof(
  case02EvidenceIdArb,
  fc.constant(null),
);

describe('Property 8: H2 19:14 -> 19:22 chronology enforcement', () => {
  test.prop(
    [
      fc.boolean(),
      fc.option(fc.tuple(chronologySlotArb, chronologySlotArb), { nil: undefined }),
    ],
    { numRuns: 140 },
  )(
    'solves H2 with verdict SUPPORTED and {E3,E4} iff chronology equals [E3, E4], else sets WRONG_ORDER and latches h2ChronologyReversed',
    (swapEvidenceOrder, chronology) => {
      const board = reachCase02Act2AllEvidence();
      const evidenceIds = swapEvidenceOrder ? (['E4', 'E3'] as const) : (['E3', 'E4'] as const);
      const action =
        chronology === undefined
          ? submitHypothesis({ hypothesisId: 'H2', verdict: 'SUPPORTED', evidenceIds })
          : submitHypothesis({
              hypothesisId: 'H2',
              verdict: 'SUPPORTED',
              evidenceIds,
              chronology,
            });

      const out = dispatchCase02(board, action);
      const isExactChronology =
        chronology !== undefined && chronology[0] === 'E3' && chronology[1] === 'E4';

      if (isExactChronology) {
        expect(out.state.active.solvedHypotheses).toEqual(['H2']);
        expect(out.state.active.lastFeedback).toBeNull();
        expect(out.state.active.h2ChronologyReversed).toBe(false);
      } else {
        expect(out.state.active.solvedHypotheses).toEqual([]);
        expect(out.state.active.lastFeedback).toBe('WRONG_ORDER');
        expect(out.state.active.wrongAttempts).toBe(board.active.wrongAttempts + 1);
        expect(out.state.active.h2WrongAttempts).toBe(board.active.h2WrongAttempts + 1);
        expect(out.state.active.h2ChronologyReversed).toBe(true);
      }
    },
  );
});
