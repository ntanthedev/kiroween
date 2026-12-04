import { describe, expect, it } from 'vitest';
import { CASE02_MUTATION_CASES } from './__fixtures__/case02Mutations';
import { CASE02_FTC_URL } from './case02Schema';
import { case02, case02Locales, validateCase02Data } from './index';

describe('Case #02 structural dataset, Zod 4 schema, and cross-reference validation (R1.1-R1.10)', () => {
  it('accepts the canonical case02 fixture with all 202 EN/VI locale entries', () => {
    const result = validateCase02Data(case02, case02Locales);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(case02.caseId).toBe('case_02');
    expect(case02.presentTime).toBe('20:45');
    expect(case02.preCallStartTime).toBe('19:12');
    expect(case02.outgoingCallTime).toBe('19:14');
    expect(case02.outgoingCallDuration).toBe('26m 18s');
    expect(case02.remoteSessionTime).toBe('19:22');
    expect(case02.remoteSessionExactTime).toBe('19:22:08');
    expect(case02.fraudAlertSmsTime).toBe('19:52');
    expect(case02.emilyCallTime).toBe('19:58');
    expect(case02.lossAmountUsd).toBe(48500);
    expect(case02.wireTransfers).toEqual([
      { id: 'WIRE_01', time: '19:31', amountUsd: 24000 },
      { id: 'WIRE_02', time: '19:39', amountUsd: 24500 },
    ]);
    expect(case02.evidences).toHaveLength(6);
    expect(case02.hypotheses).toHaveLength(3);
    expect(case02.povChoices).toHaveLength(3);
    expect(case02.ftcResourceUrl).toBe(CASE02_FTC_URL);
  });

  it('round-trips JSON.parse(JSON.stringify(case02)) cleanly', () => {
    const roundTripped: unknown = JSON.parse(JSON.stringify(case02));
    const result = validateCase02Data(roundTripped, case02Locales);
    expect(result).toEqual({ ok: true, data: case02 });
  });

  it('never reuses Case #01 PIN, 20M trap, 300M loss, or Ms. Lan scoreDelta', () => {
    const serialized = JSON.stringify(case02);
    expect(serialized).not.toContain('2009');
    expect(serialized).not.toContain('20000000');
    expect(serialized).not.toContain('300000000');
    expect(serialized).not.toContain('scoreDelta');
  });

  it.each(CASE02_MUTATION_CASES)(
    'rejects mutation "$kind" naming "$expectedPathSegment"',
    ({ data, locales, expectedPathSegment }) => {
      const result = validateCase02Data(data, locales);
      expect(result.ok).toBe(false);
      if (result.ok) return;
      const renderedPaths = result.issues.map((issue) => issue.path.join('.'));
      expect(
        renderedPaths.some((p) => p.includes(expectedPathSegment)),
        `Expected ${expectedPathSegment} in ${JSON.stringify(renderedPaths)}`,
      ).toBe(true);
    },
  );
});
