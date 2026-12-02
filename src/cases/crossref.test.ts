// case-engine/5.3: cross-reference and locale coverage checks through validateCaseData.
// Covers R1.2, R1.3, R1.4, R1.5, R1.10, R1.11, R1.12, R1.13, R1.14, R19.3, R19.7.
import { describe, expect, it } from 'vitest';
import { requiredTextKeys, type ValidationIssue } from '../engine';
import { locales, type Locales } from '../locales';
import { case01, validateCaseData } from './index';

/** Validates and returns the issues, failing the test if the data was accepted. */
function issuesOf(data: unknown, withLocales: Locales = locales): ValidationIssue[] {
  const result = validateCaseData(data, withLocales);
  if (result.ok) throw new Error('expected the Case_Data and Locale_Text to be rejected');
  return result.issues;
}

/** The dotted form of each issue path, as the error screen prints it. */
const pathsOf = (issues: ValidationIssue[]): string[] => issues.map((i) => i.path.join('.'));

/** `locales` with one entry of one Language replaced (or removed with `undefined`). */
function withEntry(code: 'vi' | 'en', key: string, value: string | undefined): Locales {
  const copy = { ...locales[code] };
  if (value === undefined) delete copy[key];
  else copy[key] = value;
  return { ...locales, [code]: copy };
}

describe('Case #01 with the production Locale_Text', () => {
  it('is accepted (R1.2)', () => {
    const result = validateCaseData(case01, locales);
    expect(result).toEqual({ ok: true, data: case01 });
  });
});

describe('checks 1 and 2: IDs and requiredClues (enforced by the schema, reached through validateCaseData)', () => {
  it('rejects a missing clue ID and names it (R1.13)', () => {
    const issues = issuesOf({ ...case01, clues: case01.clues.filter((c) => c.id !== 'CLUE_07') });
    expect(pathsOf(issues)).toEqual(['clues']);
    expect(issues[0]!.message).toContain('CLUE_07');
  });

  it('rejects a duplicate Conclusion ID on the repeating entry (R1.3)', () => {
    const issues = issuesOf({
      ...case01,
      deductions: [...case01.deductions, { id: 'DED_02', requiredClues: ['CLUE_06', 'CLUE_07'] }],
    });
    expect(pathsOf(issues)).toEqual(['deductions.3.id']);
    expect(issues[0]!.message).toContain('DED_02');
  });

  it('rejects an extra choice ID (R1.13)', () => {
    const issues = issuesOf({
      ...case01,
      flashbackChoices: [...case01.flashbackChoices, { id: 'CHOICE_D', outcome: 'best', scoreDelta: 60 }],
    });
    expect(pathsOf(issues)).toEqual(['flashbackChoices.3.id']);
  });

  it('rejects a requiredClues list that repeats a clue and names the field (R1.12)', () => {
    const deductions = case01.deductions.map((d) =>
      d.id === 'DED_03' ? { ...d, requiredClues: ['CLUE_02', 'CLUE_02'] } : d,
    );
    const issues = issuesOf({ ...case01, deductions });
    expect(pathsOf(issues)).toEqual(['deductions.2.requiredClues']);
    expect(issues[0]!.message).toContain('CLUE_02');
  });
});

describe('check 3: two Conclusions with the same requiredClues set (R1.3)', () => {
  it('names the later Conclusion and the earlier one, whatever the order of the clues', () => {
    const deductions = case01.deductions.map((d) =>
      d.id === 'DED_02' ? { ...d, requiredClues: ['CLUE_06', 'CLUE_05', 'CLUE_01'] } : d,
    );
    const issues = issuesOf({ ...case01, deductions });
    expect(pathsOf(issues)).toEqual(['deductions.1.requiredClues']);
    expect(issues[0]!.message).toContain('DED_02');
    expect(issues[0]!.message).toContain('DED_01');
  });

  it('accepts two Conclusions that share a clue but not the whole set', () => {
    const deductions = case01.deductions.map((d) =>
      d.id === 'DED_02' ? { ...d, requiredClues: ['CLUE_01', 'CLUE_05'] } : d,
    );
    expect(validateCaseData({ ...case01, deductions }, locales).ok).toBe(true);
  });
});

describe('check 4: caseId (R1.14)', () => {
  it('rejects a caseId that is not the Case #01 catalog ID and names caseId', () => {
    const issues = issuesOf({ ...case01, caseId: 'case_01_the_torn_passbook' });
    expect(pathsOf(issues)).toEqual(['caseId']);
    expect(issues[0]!.message).toContain('case_01_dem_xe_so');
  });
});

describe('check 5: one choice per outcome in score order (R1.10)', () => {
  it('rejects two choices with the same outcome and names flashbackChoices', () => {
    const flashbackChoices = case01.flashbackChoices.map((c) =>
      c.id === 'CHOICE_B' ? { ...c, outcome: 'bad' as const } : c,
    );
    const issues = issuesOf({ ...case01, flashbackChoices });
    expect(issues.every((i) => i.path.join('.') === 'flashbackChoices')).toBe(true);
    expect(issues.map((i) => i.message).join('\n')).toMatch(/outcome bad, found 2/);
    expect(issues.map((i) => i.message).join('\n')).toMatch(/outcome neutral, found 0/);
  });

  it('rejects a scoreDelta that does not strictly increase from bad to neutral to best', () => {
    for (const [neutral, best] of [
      [10, 10],
      [60, 50],
      [-40, 50],
    ] as const) {
      const flashbackChoices = case01.flashbackChoices.map((c) => {
        if (c.outcome === 'neutral') return { ...c, scoreDelta: neutral };
        if (c.outcome === 'best') return { ...c, scoreDelta: best };
        return c;
      });
      const issues = issuesOf({ ...case01, flashbackChoices });
      expect(pathsOf(issues), `${neutral}, ${best}`).toEqual(['flashbackChoices']);
    }
  });
});

describe('check 6: locale coverage (R1.5, R1.11, R19.7)', () => {
  it('rejects a missing EN entry and names the Language and the key', () => {
    const issues = issuesOf(case01, withEntry('en', 'clue.CLUE_03.summary', undefined));
    expect(pathsOf(issues)).toEqual(['en:clue.CLUE_03.summary']);
    expect(issues[0]!.message).toContain('EN');
    expect(issues[0]!.message).toContain('clue.CLUE_03.summary');
  });

  it('rejects a missing VI entry and names the Language and the key', () => {
    const issues = issuesOf(case01, withEntry('vi', 'ded.DED_03.heading', undefined));
    expect(pathsOf(issues)).toEqual(['vi:ded.DED_03.heading']);
    expect(issues[0]!.message).toContain('VI');
  });

  it('rejects an empty and a whitespace-only entry', () => {
    expect(pathsOf(issuesOf(case01, withEntry('vi', 'phone.wrongPasscode', '')))).toEqual([
      'vi:phone.wrongPasscode',
    ]);
    expect(pathsOf(issuesOf(case01, withEntry('en', 'phone.wrongPasscode', ' \t\n ')))).toEqual([
      'en:phone.wrongPasscode',
    ]);
  });

  it('accepts TODO inside a longer word as ordinary text (R1.11)', () => {
    for (const text of ['Mastodon', 'Mastodons', 'custodian', 'todosomething', 'TODOse', 'Xem mastodon', 'ểtodo', 'todoế']) {
      expect(validateCaseData(case01, withEntry('en', 'hint.reconstruct', text)).ok, text).toBe(true);
    }
  });

  it('accepts lorem ipsum inside longer words as ordinary text (R1.11)', () => {
    for (const text of ['dolorem ipsum', 'Dolorem ipsum quia', 'lorem ipsumque', 'xlorem ipsum', 'lorem ipsumế']) {
      expect(validateCaseData(case01, withEntry('en', 'hint.reconstruct', text)).ok, text).toBe(true);
    }
  });

  it('treats a combining mark next to TODO as part of the word, in decomposed (NFD) text too', () => {
    // `todó`, `todoế` and `ểtodo` written as base letters plus combining marks.
    for (const text of ['todo\u0301', 'todoe\u0302\u0301', 'e\u0302\u0309todo', 'todó'.normalize('NFD')]) {
      expect(text.normalize('NFD'), JSON.stringify(text)).toBe(text);
      expect(validateCaseData(case01, withEntry('vi', 'hint.reconstruct', text)).ok, JSON.stringify(text)).toBe(true);
    }
    // A combining mark elsewhere does not hide a whole-word TODO.
    const marked = 'Vie\u0302\u0323t TODO'.normalize('NFD');
    expect(pathsOf(issuesOf(case01, withEntry('vi', 'hint.reconstruct', marked)))).toEqual(['vi:hint.reconstruct']);
  });

  it('rejects TODO as a whole word and lorem ipsum in any letter case, anywhere in the entry', () => {
    for (const text of [
      'TODO',
      'todo',
      'To be done: ToDo later',
      'TODO: viết lại',
      '(todo)',
      'Xem lại TODO.',
      'Lorem Ipsum dolor',
      'LOREM IPSUM',
      'lorem\n ipsum',
      'TODOs',
      'todos',
      'TODOs: rewrite',
      'Hai TODOs.',
      'TODO1',
      'TODO_fix',
      'todo_list',
      '2TODO',
      '(lorem ipsum)',
      'lorem ipsum.',
    ]) {
      const issues = issuesOf(case01, withEntry('en', 'hint.reconstruct', text));
      expect(pathsOf(issues), text).toEqual(['en:hint.reconstruct']);
      expect(issues[0]!.message).toContain('Placeholder');
    }
  });

  it('reports every gap, one issue per key and Language', () => {
    const broken: Locales = {
      vi: { ...locales.vi, 'clue.CLUE_01.title': '' },
      en: { ...locales.en, 'clue.CLUE_01.title': 'TODO' },
    };
    expect(pathsOf(issuesOf(case01, broken)).sort()).toEqual([
      'en:clue.CLUE_01.title',
      'vi:clue.CLUE_01.title',
    ]);
  });

  it('requires an entry for each of the 11 "what you did" lines in both Languages (R19.3)', () => {
    const lines = requiredTextKeys(case01).filter((r) => r.key.startsWith('debrief.line.'));
    expect(lines).toHaveLength(11);
    for (const { key } of lines) {
      expect(pathsOf(issuesOf(case01, withEntry('vi', key, undefined)))).toEqual([`vi:${key}`]);
      expect(pathsOf(issuesOf(case01, withEntry('en', key, undefined)))).toEqual([`en:${key}`]);
    }
  });

  it('requires the news language note in EN only (R19.7)', () => {
    const key = 'debrief.news.1.languageNote';
    // The VI dictionary has no entry for it, and the production Locale_Text is still accepted.
    expect(Object.hasOwn(locales.vi, key)).toBe(false);
    expect(validateCaseData(case01, locales).ok).toBe(true);
    expect(pathsOf(issuesOf(case01, withEntry('en', key, undefined)))).toEqual([`en:${key}`]);
  });

  it('is not fooled by a key that only exists on the prototype', () => {
    const inherited: Locales = { ...locales, en: Object.create(locales.en) as Record<string, string> };
    const issues = issuesOf(case01, inherited);
    expect(issues.length).toBeGreaterThan(100);
  });

  it('keeps reporting locale gaps together with a cross-reference issue', () => {
    const issues = issuesOf({ ...case01, caseId: 'case_x' }, withEntry('en', 'reconstruct.leadLine', undefined));
    expect(pathsOf(issues).sort()).toEqual(['caseId', 'en:reconstruct.leadLine']);
  });
});

describe('the schema errors win over the cross-reference checks', () => {
  it('reports only schema issues when the shape is wrong, without reading the Locale_Text', () => {
    const issues = issuesOf({ ...case01, phonePin: '20O9' }, { vi: {}, en: {} });
    expect(pathsOf(issues)).toEqual(['phonePin']);
  });
});
