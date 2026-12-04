// Feature: case-02-the-other-end, Property 18: Assistant hint validity, 4-tier monotonic deduction progression, and clear-only transitions
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  case02SequenceArb,
  submitHypothesisValidIdsArb,
} from '../__fixtures__/arbitraries';
import {
  bootCase02Engine,
  reachCase02Act2AllEvidence,
  runCase02Actions,
} from '../__fixtures__/reach';
import {
  CASE02_HINT_OBJ_IDS,
  dispatchCase02,
  getCase02CurrentHint,
  hasPendingInspectionOnObject,
  requestCase02Hint,
  type Case02Hint,
} from '../index';

function deductionOrdinal(hint: Case02Hint): number | null {
  switch (hint.tier) {
    case 'HYPOTHESIS_QUESTION':
      return 1;
    case 'HYPOTHESIS_PAIR_HIGHLIGHT':
      return 2;
    case 'HYPOTHESIS_FULL_GUIDE':
      return 3;
    default:
      return null;
  }
}

describe('Property 18: Assistant hint validity, 4-tier monotonic deduction progression, and clear-only transitions', () => {
  test.prop([case02SequenceArb(50)], { numRuns: 100 })(
    'every exposed hint is valid for its state, never names OBJ_03 or OBJ_06, and non-hint actions only preserve or clear currentHint',
    (actions) => {
      const { history } = runCase02Actions(bootCase02Engine(), actions);

      for (const step of history) {
        const exposed = getCase02CurrentHint(step.next);
        if (exposed !== null) {
          expect(['ACT1', 'ACT2']).toContain(step.next.active.phase);
          expect(step.next.active.rewindHappened).toBe(false);

          if (exposed.tier === 'AREA') {
            expect(CASE02_HINT_OBJ_IDS).toContain(exposed.object);
            expect(exposed.object).not.toBe('OBJ_03');
            expect(exposed.object).not.toBe('OBJ_06');
            expect(hasPendingInspectionOnObject(step.next.active, exposed.object)).toBe(true);
          } else if (exposed.tier === 'RECONSTRUCT_POINTER') {
            expect(step.next.active.solvedHypotheses).toHaveLength(3);
          } else {
            expect(step.next.active.solvedHypotheses).not.toContain(exposed.hypothesisId);
          }
        }

        // Clear-only transition rule on non-REQUEST_CASE02_HINT actions within the same Run.
        if (
          step.action.type !== 'REQUEST_CASE02_HINT' &&
          step.next.active.runId === step.prev.active.runId
        ) {
          const prevHint = step.prev.active.currentHint;
          const nextHint = step.next.active.currentHint;
          if (nextHint !== null) {
            expect(nextHint).toEqual(prevHint);
          }
        }
      }
    },
  );

  test.prop([fc.array(fc.oneof(submitHypothesisValidIdsArb, fc.constant(requestCase02Hint())), { minLength: 1, maxLength: 30 })], {
    numRuns: 100,
  })(
    'deduction hint ordinal (QUESTION=1 < PAIR_HIGHLIGHT=2 < FULL_GUIDE=3) is monotonically non-decreasing per unsolved hypothesis',
    (actions) => {
      let state = reachCase02Act2AllEvidence();
      const maxOrdinalByHyp = new Map<string, number>();

      for (const action of actions) {
        state = dispatchCase02(state, action).state;
        if (action.type === 'REQUEST_CASE02_HINT' && state.active.currentHint !== null) {
          const hint = state.active.currentHint;
          const ord = deductionOrdinal(hint);
          if (ord !== null && 'hypothesisId' in hint) {
            const prevMax = maxOrdinalByHyp.get(hint.hypothesisId) ?? 0;
            expect(ord).toBeGreaterThanOrEqual(prevMax);
            maxOrdinalByHyp.set(hint.hypothesisId, ord);
          }
        }
      }
    },
  );
});
