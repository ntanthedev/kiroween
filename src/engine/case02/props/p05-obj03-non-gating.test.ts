// Feature: case-02-the-other-end, Property 5: Decorative OBJ_03 non-gating invariant
import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02 } from '../../../cases';
import { case02PovChoiceArb, case02SequenceArb } from '../__fixtures__/arbitraries';
import { bootCase02Engine, reachCase02Act4, runCase02Actions } from '../__fixtures__/reach';
import {
  CASE02_EVIDENCE_IDS,
  CASE02_HYPOTHESIS_IDS,
  getCase02CollectedEvidence,
  getCase02CurrentHint,
  getCase02LifecyclePhase,
  getCase02SolvedHypotheses,
} from '../index';

describe('Property 5: Decorative OBJ_03 non-gating invariant', () => {
  test.prop([case02SequenceArb(45)], { numRuns: 120 })(
    'getCase02CurrentHint never names OBJ_03 or OBJ_06 on any reachable state',
    (actions) => {
      for (const e of case02.evidences) {
        expect((e.sourceObjects as readonly string[]).includes('OBJ_03')).toBe(false);
        expect((e.sourceObjects as readonly string[]).includes('OBJ_06')).toBe(false);
      }

      const { history } = runCase02Actions(bootCase02Engine(), actions);
      for (const step of history) {
        const hint = getCase02CurrentHint(step.next);
        if (hint !== null && hint.tier === 'AREA') {
          expect(hint.object).not.toBe('OBJ_03');
          expect(hint.object).not.toBe('OBJ_06');
        }
      }
    },
  );

  test.prop([case02PovChoiceArb], { numRuns: 100 })(
    'reaches E1-E6, H1-H3, ACT3, and ACT4 completely without any OBJ_03 action',
    (choice) => {
      const act4 = reachCase02Act4({ choice });
      expect(getCase02LifecyclePhase(act4)).toBe('ACT4');
      expect(getCase02CollectedEvidence(act4)).toEqual(CASE02_EVIDENCE_IDS);
      expect(getCase02SolvedHypotheses(act4)).toEqual(CASE02_HYPOTHESIS_IDS);
    },
  );
});
