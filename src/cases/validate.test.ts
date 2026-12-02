// case-engine/3.7: Case #01 data, the Zod schema and the minimal validateCaseData.
// Covers R1.1, R1.4 (PIN, skillTag, outcome shape), R1.8, R1.9, R1.16.
import { describe, expect, it } from 'vitest';
import { createEngine } from '../engine/state';
import type { ValidationIssue } from '../engine/state';
import { locales } from '../locales';
import { case01, validateCaseData } from './index';

/** Validates `data` and returns the issues, failing the test if it was accepted. */
function issuesOf(data: unknown): ValidationIssue[] {
  const result = validateCaseData(data, locales);
  if (result.ok) throw new Error('expected the Case_Data to be rejected');
  return result.issues;
}

describe('case01', () => {
  it('holds the structural fields of the §11 sample and nothing else (R1.1)', () => {
    expect(Object.keys(case01).sort()).toEqual(
      ['caseId', 'clues', 'deductions', 'devTitle', 'flashbackChoices', 'newsLinks', 'phonePin'].sort(),
    );
    expect(case01.caseId).toBe('case_01_dem_xe_so');
    expect(case01.phonePin).toBe('2009');
    expect(case01.clues.map((c) => c.id)).toEqual([
      'CLUE_01',
      'CLUE_02',
      'CLUE_03',
      'CLUE_04',
      'CLUE_05',
      'CLUE_06',
      'CLUE_07',
    ]);
    expect(case01.deductions.map((d) => [d.id, d.requiredClues])).toEqual([
      ['DED_01', ['CLUE_01', 'CLUE_05', 'CLUE_06']],
      ['DED_02', ['CLUE_03', 'CLUE_04']],
      ['DED_03', ['CLUE_02', 'CLUE_07']],
    ]);
    expect(case01.flashbackChoices).toEqual([
      { id: 'CHOICE_A', outcome: 'bad', scoreDelta: -30 },
      { id: 'CHOICE_B', outcome: 'neutral', scoreDelta: 10 },
      { id: 'CHOICE_C', outcome: 'best', scoreDelta: 50 },
    ]);
  });

  it('holds the two §10.3 news links as absolute https URLs (R1.8, R1.9)', () => {
    expect(case01.newsLinks).toHaveLength(2);
    for (const link of case01.newsLinks) expect(new URL(link).protocol).toBe('https:');
    expect(case01.newsLinks.map((link) => new URL(link).hostname)).toEqual([
      'www.bocongan.gov.vn',
      'nhandan.vn',
    ]);
  });
});

describe('validateCaseData', () => {
  it('accepts case01 and createEngine accepts the result (R1.16)', () => {
    const result = validateCaseData(case01, locales);
    expect(result).toEqual({ ok: true, data: case01 });

    const engine = createEngine(result);
    expect(engine.ok).toBe(true);
    if (engine.ok) {
      expect(engine.state.run.phase).toBe('START_MENU');
      expect(engine.state.caseData).toEqual(case01);
    }
  });

  it('accepts case01 without a devTitle', () => {
    const withoutDevTitle: Record<string, unknown> = { ...case01 };
    delete withoutDevTitle.devTitle;
    expect(validateCaseData(withoutDevTitle, locales).ok).toBe(true);
  });

  it('rejects a PIN with a letter O and names phonePin (R1.4)', () => {
    const issues = issuesOf({ ...case01, phonePin: '20O9' });
    expect(issues.map((issue) => issue.path)).toEqual([['phonePin']]);
  });

  it.each(['209', '20090', '', '20 9', '٢٠٠٩'])('rejects the PIN %j (R1.4)', (phonePin) => {
    const issues = issuesOf({ ...case01, phonePin });
    expect(issues.map((issue) => issue.path)).toEqual([['phonePin']]);
  });

  it.each([0, 1])('rejects an http:// news link at index %i and names that link (R1.8)', (i) => {
    const newsLinks = case01.newsLinks.map((link, index) =>
      index === i ? 'http://example.com/article' : link,
    );
    const issues = issuesOf({ ...case01, newsLinks });
    expect(issues.map((issue) => issue.path)).toEqual([['newsLinks', i]]);
  });

  it('rejects a relative news link and names it (R1.8)', () => {
    const issues = issuesOf({ ...case01, newsLinks: [case01.newsLinks[0], '/relative/path'] });
    expect(issues.map((issue) => issue.path)).toEqual([['newsLinks', 1]]);
  });

  it.each([0, 1, 3])('rejects %i news links, since the data holds exactly two (R1.9)', (count) => {
    const newsLinks = Array.from({ length: count }, (_, i) => `https://example.com/${i}`);
    const issues = issuesOf({ ...case01, newsLinks });
    expect(issues.map((issue) => issue.path)).toEqual([['newsLinks']]);
  });

  it('rejects a skillTag outside the fixed set and names the clue field (R1.4)', () => {
    const clues = case01.clues.map((c, i) => (i === 2 ? { ...c, skillTag: 'guess' } : c));
    const issues = issuesOf({ ...case01, clues });
    expect(issues.map((issue) => issue.path)).toEqual([['clues', 2, 'skillTag']]);
  });

  it('rejects a choice outcome other than bad, neutral or best and names the field (R1.4)', () => {
    const flashbackChoices = case01.flashbackChoices.map((c, i) =>
      i === 1 ? { ...c, outcome: 'ok' } : c,
    );
    const issues = issuesOf({ ...case01, flashbackChoices });
    expect(issues.map((issue) => issue.path)).toEqual([['flashbackChoices', 1, 'outcome']]);
  });

  it('rejects a field outside the Case_Data shape, such as player-facing wording (R1.1)', () => {
    const issues = issuesOf({ ...case01, title: 'Case #01: The Torn Passbook' });
    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toContain('title');
  });

  it('rejects a value that is not an object and createEngine returns the same issues (R1.6)', () => {
    const validation = validateCaseData(null, locales);
    expect(validation.ok).toBe(false);
    const engine = createEngine(validation);
    expect(engine.ok).toBe(false);
    if (!engine.ok && !validation.ok) expect(engine.error.issues).toEqual(validation.issues);
  });
});
