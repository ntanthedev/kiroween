// Feature: case-02-the-other-end, Property 2: E1 BrowserDevToolsInspector 3-part gate and permutation invariance
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02InvestigationActionArb } from '../__fixtures__/arbitraries';
import { reachCase02Act1, runCase02Actions } from '../__fixtures__/reach';
import {
  flagE1DomAnomaly,
  inspectSavedAlertTab,
  type Case02Action,
} from '../index';

const E1_REQUIRED_STEPS: readonly Case02Action[] = [
  inspectSavedAlertTab(),
  flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN'),
  flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP'),
];

const E1_PERMUTATIONS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

describe('Property 2: E1 BrowserDevToolsInspector 3-part gate and permutation invariance', () => {
  test.prop([fc.array(case02InvestigationActionArb, { minLength: 1, maxLength: 25 })], {
    numRuns: 120,
  })(
    'E1 belongs to collectedEvidence iff e1AlertTabOpened and both DOM anomalies are flagged',
    (actions) => {
      const { history } = runCase02Actions(reachCase02Act1(), actions);
      for (const step of history) {
        const a = step.next.active;
        const allThreeDone =
          a.e1AlertTabOpened &&
          a.e1DomFlags.includes('NEWS_ARTICLE_ORIGIN') &&
          a.e1DomFlags.includes('MODAL_ONMOUSELEAVE_TRAP');
        expect(a.collectedEvidence.includes('E1')).toBe(allThreeDone);
      }
    },
  );

  test.prop([fc.constantFrom(...E1_PERMUTATIONS)], { numRuns: 100 })(
    'unlocks E1 on the 3rd step under all 6 permutations of tab open + 2 DOM flags',
    ([i0, i1, i2]) => {
      const ordered = [
        E1_REQUIRED_STEPS[i0]!,
        E1_REQUIRED_STEPS[i1]!,
        E1_REQUIRED_STEPS[i2]!,
      ];
      const partial = runCase02Actions(reachCase02Act1(), [ordered[0], ordered[1]]).state;
      expect(partial.active.collectedEvidence.includes('E1')).toBe(false);

      const full = runCase02Actions(reachCase02Act1(), ordered).state;
      expect(full.active.collectedEvidence).toEqual(['E1']);
      expect(full.active.e1DomFlags).toEqual([
        'NEWS_ARTICLE_ORIGIN',
        'MODAL_ONMOUSELEAVE_TRAP',
      ]);
    },
  );
});
