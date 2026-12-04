import { describe, expect, it } from 'vitest';
import { CASE02_FTC_URL } from './case02Schema';
import { case02, case02Locales, validateCase02Data } from './index';

describe('Case #02 data and validation', () => {
  it('accepts the canonical case02 fixture with case02Locales', () => {
    const result = validateCase02Data(case02, case02Locales);
    expect(result.ok).toBe(true);
    expect(case02.caseId).toBe('case_02');
    expect(case02.lossAmountUsd).toBe(48500);
    expect(case02.outgoingCallTime).toBe('19:14');
    expect(case02.remoteSessionTime).toBe('19:22');
    expect(case02.evidences).toHaveLength(6);
    expect(case02.hypotheses).toHaveLength(3);
    expect(case02.povChoices).toHaveLength(3);
    expect(case02.ftcResourceUrl).toBe(CASE02_FTC_URL);
  });

  it('never reuses Case #01 PIN, 20M trap, or Ms. Lan scoring values', () => {
    const serialized = JSON.stringify(case02);
    expect(serialized).not.toContain('2009');
    expect(serialized).not.toContain('20000000');
    expect(serialized).not.toContain('300000000');
    expect(serialized).not.toContain('scoreDelta');
  });

  it('rejects wrong lossAmountUsd, wrong timestamps, or invalid FTC URL', () => {
    expect(validateCase02Data({ ...case02, lossAmountUsd: 20000 }).ok).toBe(false);
    expect(validateCase02Data({ ...case02, outgoingCallTime: '23:15' }).ok).toBe(false);
    expect(validateCase02Data({ ...case02, remoteSessionTime: '23:40' }).ok).toBe(false);
    expect(
      validateCase02Data({
        ...case02,
        ftcResourceUrl: 'http://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams',
      }).ok,
    ).toBe(false);
  });

  it('rejects duplicate hypothesis requiredEvidence sets or bad chronology', () => {
    const sharedSets = {
      ...case02,
      hypotheses: case02.hypotheses.map((h) =>
        h.id === 'H3' ? { ...h, requiredEvidence: ['E1', 'E2'] as const } : h,
      ),
    };
    const sharedRes = validateCase02Data(sharedSets);
    expect(sharedRes.ok).toBe(false);

    const badChronology = {
      ...case02,
      hypotheses: case02.hypotheses.map((h) =>
        h.id === 'H2' ? { ...h, expectedChronology: ['E3', 'E3'] as const } : h,
      ),
    };
    expect(validateCase02Data(badChronology).ok).toBe(false);
  });

  it('rejects missing or placeholder locale entries', () => {
    const missingKey = {
      vi: { ...case02Locales.vi },
      en: { ...case02Locales.en },
    };
    delete missingKey.en['case02.case.title'];
    expect(validateCase02Data(case02, missingKey).ok).toBe(false);

    const todoText = {
      vi: { ...case02Locales.vi, 'case02.case.title': 'TODO: fill later' },
      en: { ...case02Locales.en },
    };
    expect(validateCase02Data(case02, todoText).ok).toBe(false);
  });
});
