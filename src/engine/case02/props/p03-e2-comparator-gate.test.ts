// Feature: case-02-the-other-end, Property 3: E2 TimelineSyncComparator dual-verification gate and composite equivalence
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02InvestigationActionArb } from '../__fixtures__/arbitraries';
import { reachCase02Act1, runCase02Actions } from '../__fixtures__/reach';
import {
  checkOfficialSupportGuide,
  checkOsSecurityLog,
  compareSecurityAndGuide,
} from '../index';

describe('Property 3: E2 TimelineSyncComparator dual-verification gate and composite equivalence', () => {
  test.prop([fc.array(case02InvestigationActionArb, { minLength: 1, maxLength: 25 })], {
    numRuns: 120,
  })(
    'E2 belongs to collectedEvidence iff both e2SecurityCompared and e2GuideChecked are true',
    (actions) => {
      const { history } = runCase02Actions(reachCase02Act1(), actions);
      for (const step of history) {
        const a = step.next.active;
        expect(a.collectedEvidence.includes('E2')).toBe(
          a.e2SecurityCompared && a.e2GuideChecked,
        );
      }
    },
  );

  test.prop([fc.boolean()], { numRuns: 100 })(
    'produces identical E2 marks and evidence whether checked in either individual order or via COMPARE_SECURITY_AND_GUIDE',
    (securityFirst) => {
      const base = reachCase02Act1();
      const firstOnly = runCase02Actions(base, [
        securityFirst ? checkOsSecurityLog() : checkOfficialSupportGuide(),
      ]).state;
      expect(firstOnly.active.collectedEvidence.includes('E2')).toBe(false);

      const split = runCase02Actions(
        base,
        securityFirst
          ? [checkOsSecurityLog(), checkOfficialSupportGuide()]
          : [checkOfficialSupportGuide(), checkOsSecurityLog()],
      ).state;
      const composite = runCase02Actions(base, [compareSecurityAndGuide()]).state;

      expect(split.active).toEqual(composite.active);
      expect(split.active.collectedEvidence).toEqual(['E2']);
    },
  );
});
