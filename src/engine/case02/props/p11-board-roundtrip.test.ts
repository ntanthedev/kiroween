// Feature: case-02-the-other-end, Property 11: ACT1 <-> ACT2 board open/close round-trip preserves investigation and deduction state
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02GameplayActionArb } from '../__fixtures__/arbitraries';
import { reachCase02Act1, runCase02Actions } from '../__fixtures__/reach';
import {
  closeCase02Board,
  getCase02InspectionMarks,
  getCase02LifecyclePhase,
  openCase02Board,
  type Case02Action,
} from '../index';

describe('Property 11: ACT1 <-> ACT2 board open/close round-trip preserves investigation and deduction state', () => {
  test.prop(
    [
      fc.array(case02GameplayActionArb, { minLength: 0, maxLength: 25 }),
      fc.integer({ min: 1, max: 5 }),
    ],
    { numRuns: 120 },
  )(
    'from any ACT1 state (not confirming restart), k >= 1 OPEN + CLOSE pairs return active state identically',
    (prefixActions, roundTrips) => {
      let start = runCase02Actions(reachCase02Act1(), prefixActions).state;
      if (getCase02LifecyclePhase(start) === 'ACT2') {
        start = runCase02Actions(start, [closeCase02Board()]).state;
      }
      if (getCase02LifecyclePhase(start) !== 'ACT1' || start.active.restartConfirmationVisible) {
        return;
      }

      const marksBefore = getCase02InspectionMarks(start);
      const pairs: Case02Action[] = [];
      for (let i = 0; i < roundTrips; i += 1) {
        pairs.push(openCase02Board(), closeCase02Board());
      }

      const after = runCase02Actions(start, pairs).state;
      expect(after.active).toEqual(start.active);
      expect(getCase02InspectionMarks(after)).toEqual(marksBefore);
    },
  );
});
