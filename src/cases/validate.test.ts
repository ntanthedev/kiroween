// case-engine/3.7: Case #01 data, the Zod schema and the minimal validateCaseData.
// Covers R1.1, R1.4 (PIN, skillTag, outcome shape), R1.8, R1.9, R1.16.
import { describe, expect, it } from 'vitest';
import { CHOICE_IDS, CLUE_IDS, DED_IDS } from '../engine/ids';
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

  it('rejects a field outside the Case_Data shape, such as player-facing wording, and names the key (R1.1)', () => {
    const issues = issuesOf({ ...case01, title: 'Case #01: The Torn Passbook' });
    expect(issues.map((issue) => issue.path)).toEqual([['title']]);
    expect(issues[0]?.message).toContain('title');
  });

  it('reports each unknown key on its own path, at the root and inside an entry (R1.1)', () => {
    const rootIssues = issuesOf({ ...case01, title: 'a', summary: 'b' });
    expect(rootIssues.map((issue) => issue.path)).toEqual([['title'], ['summary']]);

    const clues = case01.clues.map((c, i) => (i === 0 ? { ...c, note: 'x' } : c));
    const nestedIssues = issuesOf({ ...case01, clues });
    expect(nestedIssues.map((issue) => issue.path)).toEqual([['clues', 0, 'note']]);
  });

  it('rejects empty clue, Conclusion and choice arrays and names every missing ID', () => {
    const issues = issuesOf({ ...case01, clues: [], deductions: [], flashbackChoices: [] });
    expect(issues.map((issue) => issue.path)).toEqual([
      ...Array.from({ length: 7 }, () => ['clues']),
      ...Array.from({ length: 3 }, () => ['deductions']),
      ...Array.from({ length: 3 }, () => ['flashbackChoices']),
    ]);
    const messages = issues.map((issue) => issue.message).join('\n');
    for (const id of [...CLUE_IDS, ...DED_IDS, ...CHOICE_IDS]) expect(messages).toContain(id);
  });

  it.each([
    ['clues', 'CLUE_03', case01.clues.filter((c) => c.id !== 'CLUE_03')],
    ['deductions', 'DED_02', case01.deductions.filter((d) => d.id !== 'DED_02')],
    ['flashbackChoices', 'CHOICE_C', case01.flashbackChoices.filter((c) => c.id !== 'CHOICE_C')],
  ])('rejects %s missing %s and names the ID (R1.13)', (field, id, entries) => {
    const issues = issuesOf({ ...case01, [field]: entries });
    expect(issues).toHaveLength(1);
    expect(issues[0]?.path).toEqual([field]);
    expect(issues[0]?.message).toContain(id);
  });

  it('rejects a repeated ID on that entry and names the ID that went missing (R1.3, R1.13)', () => {
    const clues = case01.clues.map((c) => (c.id === 'CLUE_07' ? { ...c, id: 'CLUE_01' } : c));
    const issues = issuesOf({ ...case01, clues });
    expect(issues.map((issue) => issue.path)).toEqual([['clues', 6, 'id'], ['clues']]);
    expect(issues[0]?.message).toContain('CLUE_01');
    expect(issues[1]?.message).toContain('CLUE_07');
  });

  it('rejects an ID outside the fixed sets and names the entry (R1.13)', () => {
    const clues = case01.clues.map((c, i) => (i === 3 ? { ...c, id: 'CLUE_99' } : c));
    const issues = issuesOf({ ...case01, clues });
    expect(issues.map((issue) => issue.path)).toContainEqual(['clues', 3, 'id']);
  });

  it('rejects malformed array entries without throwing', () => {
    for (const clues of [[null], [5], ['CLUE_01'], [{}], 'CLUE_01', null]) {
      expect(() => issuesOf({ ...case01, clues })).not.toThrow();
    }
  });

  const withRequiredClues = (index: number, requiredClues: string[]) =>
    case01.deductions.map((d, i) => (i === index ? { ...d, requiredClues } : d));

  it('rejects a Conclusion that lists the same clue twice and names the clue and field (R1.12)', () => {
    const issues = issuesOf({ ...case01, deductions: withRequiredClues(1, ['CLUE_03', 'CLUE_03']) });
    expect(issues.map((issue) => issue.path)).toEqual([['deductions', 1, 'requiredClues']]);
    expect(issues[0]?.message).toContain('CLUE_03');
  });

  it('names each repeated clue once, however many times it repeats (R1.12)', () => {
    const issues = issuesOf({
      ...case01,
      deductions: withRequiredClues(0, ['CLUE_01', 'CLUE_01', 'CLUE_01', 'CLUE_05', 'CLUE_05']),
    });
    expect(issues.map((issue) => issue.path)).toEqual([
      ['deductions', 0, 'requiredClues'],
      ['deductions', 0, 'requiredClues'],
    ]);
    expect(issues.map((issue) => issue.message).join('\n')).toMatch(/CLUE_01[\s\S]*CLUE_05/);
  });

  it('rejects a Conclusion that lists fewer than two clues and names the field (R1.12)', () => {
    const issues = issuesOf({ ...case01, deductions: withRequiredClues(2, ['CLUE_02']) });
    expect(issues.map((issue) => issue.path)).toEqual([['deductions', 2, 'requiredClues']]);
  });

  // Until case-engine 5.3, validateCaseData checks shape only and does not read
  // `locales`, so these show in the test summary as pending rather than passing.
  // Remove them when 5.3's crossref tests cover the same behavior.
  it.todo('rejects Locale_Text with no entry for a required Text_Key, naming the key and Language (R1.5, task 5.3)');
  it.todo('rejects a required entry that is empty, whitespace-only, TODO or lorem ipsum (R1.11, task 5.3)');

  it('rejects a value that is not an object and createEngine returns the same issues (R1.6)', () => {
    const validation = validateCaseData(null, locales);
    expect(validation.ok).toBe(false);
    const engine = createEngine(validation);
    expect(engine.ok).toBe(false);
    if (!engine.ok && !validation.ok) expect(engine.error.issues).toEqual(validation.issues);
  });
});
