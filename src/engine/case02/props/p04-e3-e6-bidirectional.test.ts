// Feature: case-02-the-other-end, Property 4: Bidirectional pairing for E3 (CrossMatchWidget) and E6 (SourceDiffTracer + Registry)
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02InvestigationActionArb } from '../__fixtures__/arbitraries';
import { reachCase02Act1, runCase02Actions } from '../__fixtures__/reach';
import {
  checkNotebookEntry,
  checkOutgoingCall,
  checkSameNameBusiness,
  tracePublicArticles,
} from '../index';

describe('Property 4: Bidirectional pairing for E3 and E6', () => {
  test.prop([fc.array(case02InvestigationActionArb, { minLength: 1, maxLength: 25 })], {
    numRuns: 120,
  })(
    'E3 is collected iff notebookChecked && callLogChecked, and E6 iff articleSourceTraced && sameNameChecked',
    (actions) => {
      const { history } = runCase02Actions(reachCase02Act1(), actions);
      for (const step of history) {
        const a = step.next.active;
        expect(a.collectedEvidence.includes('E3')).toBe(
          a.notebookChecked && a.callLogChecked,
        );
        expect(a.collectedEvidence.includes('E6')).toBe(
          a.articleSourceTraced && a.sameNameChecked,
        );
      }
    },
  );

  test.prop([fc.boolean(), fc.boolean()], { numRuns: 100 })(
    'collects E3 and E6 identically regardless of sub-check order and never on half-checks',
    (notebookFirst, articlesFirst) => {
      const base = reachCase02Act1();

      const halfE3 = runCase02Actions(base, [
        notebookFirst ? checkNotebookEntry() : checkOutgoingCall(),
      ]).state;
      expect(halfE3.active.collectedEvidence.includes('E3')).toBe(false);

      const halfE6 = runCase02Actions(base, [
        articlesFirst ? tracePublicArticles() : checkSameNameBusiness(),
      ]).state;
      expect(halfE6.active.collectedEvidence.includes('E6')).toBe(false);

      const full = runCase02Actions(base, [
        ...(notebookFirst
          ? [checkNotebookEntry(), checkOutgoingCall()]
          : [checkOutgoingCall(), checkNotebookEntry()]),
        ...(articlesFirst
          ? [tracePublicArticles(), checkSameNameBusiness()]
          : [checkSameNameBusiness(), tracePublicArticles()]),
      ]).state;

      expect(full.active.collectedEvidence).toEqual(['E3', 'E6']);
    },
  );
});
