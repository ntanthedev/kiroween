// Feature: case-02-the-other-end, Property 10: Six-permutation solve invariance and Causal_Timeline / Reconstruct gate
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02HypothesisPermutationArb } from '../__fixtures__/arbitraries';
import {
  reachCase02Act2AllEvidence,
  runCase02Actions,
  solveHypothesisAction,
} from '../__fixtures__/reach';
import {
  closeCase02Board,
  dispatchCase02,
  getCase02BoardView,
  getCase02LifecyclePhase,
  getCase02SolvedHypotheses,
  openCase02Board,
} from '../index';

describe('Property 10: Six-permutation solve invariance and Causal_Timeline / Reconstruct gate', () => {
  test.prop(
    [case02HypothesisPermutationArb, fc.boolean(), fc.boolean()],
    { numRuns: 100 },
  )(
    'solves H1-H3 in all 6 orders, keeps timeline/reconstruct gated until 3rd solve, and exposes getCase02SolvedHypotheses across ACT1-ACT2',
    ([hA, hB, hC], reopenAfterFirst, reopenAfterSecond) => {
      let state = reachCase02Act2AllEvidence();

      state = dispatchCase02(state, solveHypothesisAction(hA)).state;
      expect(getCase02BoardView(state)?.timelineVisible).toBe(false);
      expect(getCase02BoardView(state)?.reconstructAvailable).toBe(false);
      if (reopenAfterFirst) {
        state = runCase02Actions(state, [closeCase02Board(), openCase02Board()]).state;
      }

      state = dispatchCase02(state, solveHypothesisAction(hB)).state;
      expect(getCase02BoardView(state)?.timelineVisible).toBe(false);
      expect(getCase02BoardView(state)?.reconstructAvailable).toBe(false);
      if (reopenAfterSecond) {
        const inRoom = dispatchCase02(state, closeCase02Board()).state;
        expect(getCase02SolvedHypotheses(inRoom)).toHaveLength(2);
        state = dispatchCase02(inRoom, openCase02Board()).state;
      }

      state = dispatchCase02(state, solveHypothesisAction(hC)).state;
      expect(getCase02LifecyclePhase(state)).toBe('ACT2');
      expect(getCase02SolvedHypotheses(state)).toEqual(['H1', 'H2', 'H3']);

      const board = getCase02BoardView(state);
      expect(board?.solvedHypotheses).toEqual(['H1', 'H2', 'H3']);
      expect(board?.timelineVisible).toBe(true);
      expect(board?.timelineKeys).toHaveLength(5);
      expect(board?.reconstructAvailable).toBe(true);
    },
  );
});
