// case-engine/5.4: example tests for the Case #01 fixture and the production locales.
// Covers R1.1, R1.2, R1.5, R1.9, R1.11, R1.15, R1.17, R1.18, R19.1-R19.4, R19.7.
//
// The spot checks read the approved scripts (docs/story) and compare the locale
// entries with the wording they give, so a script edit or a locale edit that
// drifts apart fails here.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CASE_CATALOG, requiredTextKeys } from '../engine';
import { en, locales, vi } from '../locales';
import { isPlaceholderText } from './crossref';
import { case01, validateCaseData } from './index';

const readScript = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`../../docs/story/${name}`, import.meta.url)), 'utf8').normalize('NFC');
const SCRIPT = { en: readScript('case-01-dem-xe-so.md'), vi: readScript('case-01-dem-xe-so.vi.md') };

/** `CLUE_0N` -> { title, summary } from the §6 "Clue obtained" lines: `` `CLUE_0N`: **[Title]** — Summary ``. */
function clueLines(script: string): Map<string, { title: string; summary: string }> {
  const found = new Map<string, { title: string; summary: string }>();
  for (const line of script.split(/\r?\n/)) {
    const m = /`(CLUE_0[1-7])`:\*{0,2}\s+\*\*\[(.+?)\]\*\*\s+—\s+(.+?)\s*$/.exec(line);
    if (m) found.set(m[1]!, { title: m[2]!, summary: m[3]! });
  }
  return found;
}

/** `DED_0N` -> { heading, text } from the §7 table: `` | `DED_0N` | ... | **Heading:** Text | ``. */
function conclusionRows(script: string): Map<string, { heading: string; text: string }> {
  const found = new Map<string, { heading: string; text: string }>();
  for (const line of script.split(/\r?\n/)) {
    const m = /^\|\s*`(DED_0[1-3])`\s*\|.*\|\s*\*\*(.+?):\*\*\s+(.+?)\s*\|\s*$/.exec(line);
    if (m) found.set(m[1]!, { heading: m[2]!, text: m[3]! });
  }
  return found;
}

/** The §2 CASE_SELECT entries: `` - **Case #01 — The Torn Passbook** (`UNLOCKED` ...) ``. */
function catalogTitles(script: string, prefix: 'Case' | 'Hồ sơ'): string[] {
  const titles: string[] = [];
  for (const line of script.split(/\r?\n/)) {
    const m = new RegExp(`^\\s*-\\s+\\*\\*(${prefix} #0[1-3] — .+?)\\*\\*`).exec(line);
    if (m) titles.push(m[1]!);
  }
  return titles;
}

describe('the Case #01 fixture (R1.1, R1.2, R1.9)', () => {
  it('matches the §11 IDs, requiredClues, PIN, outcomes and score deltas', () => {
    expect(case01.caseId).toBe('case_01_dem_xe_so');
    expect(case01.phonePin).toBe('2009');
    expect(case01.clues).toEqual([
      { id: 'CLUE_01', sourceObject: 'OBJ_01', skillTag: 'analyze' },
      { id: 'CLUE_02', sourceObject: 'OBJ_02', skillTag: 'analyze' },
      { id: 'CLUE_03', sourceObject: 'OBJ_03', skillTag: 'evaluate' },
      { id: 'CLUE_04', sourceObject: 'OBJ_04', skillTag: 'source_check' },
      { id: 'CLUE_05', sourceObject: 'OBJ_04', skillTag: 'analyze' },
      { id: 'CLUE_06', sourceObject: 'OBJ_05', skillTag: 'source_check' },
      { id: 'CLUE_07', sourceObject: 'OBJ_05', skillTag: 'evaluate' },
    ]);
    expect(case01.deductions).toEqual([
      { id: 'DED_01', requiredClues: ['CLUE_01', 'CLUE_05', 'CLUE_06'] },
      { id: 'DED_02', requiredClues: ['CLUE_03', 'CLUE_04'] },
      { id: 'DED_03', requiredClues: ['CLUE_02', 'CLUE_07'] },
    ]);
    expect(case01.flashbackChoices).toEqual([
      { id: 'CHOICE_A', outcome: 'bad', scoreDelta: -30 },
      { id: 'CHOICE_B', outcome: 'neutral', scoreDelta: 10 },
      { id: 'CHOICE_C', outcome: 'best', scoreDelta: 50 },
    ]);
  });

  it('agrees with the §11 sample of the script on those fields', () => {
    const json = /```json\s*([\s\S]*?)```/.exec(SCRIPT.en)![1]!;
    const sample = JSON.parse(json) as {
      caseId: string;
      phonePin: string;
      clues: { id: string; sourceObject: string; skillTag: string }[];
      deductions: { id: string; requiredClues: string[] }[];
      flashbackChoices: { id: string; outcome: string; scoreDelta: number }[];
    };
    expect(sample.caseId).toBe(case01.caseId);
    expect(sample.phonePin).toBe(case01.phonePin);
    expect(sample.clues.map(({ id, sourceObject, skillTag }) => ({ id, sourceObject, skillTag }))).toEqual(
      case01.clues,
    );
    expect(sample.deductions.map(({ id, requiredClues }) => ({ id, requiredClues }))).toEqual(
      case01.deductions.map(({ id, requiredClues }) => ({ id, requiredClues: [...requiredClues] })),
    );
    expect(sample.flashbackChoices).toEqual(case01.flashbackChoices);
  });

  it('carries no title, summary or conclusion wording (R1.1)', () => {
    const forbidden = ['title', 'summary', 'conclusion'];
    const keys = new Set<string>();
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object') {
        for (const [k, v] of Object.entries(value)) {
          keys.add(k);
          walk(v);
        }
      }
    };
    walk(case01);
    for (const name of forbidden) expect(keys.has(name), name).toBe(false);
  });

  it('holds the two §10.3 news links once, shared by both Languages (R1.9)', () => {
    expect(case01.newsLinks).toHaveLength(2);
    expect(new Set(case01.newsLinks).size).toBe(2);
    for (const link of case01.newsLinks) {
      expect(SCRIPT.en, link).toContain(link);
      expect(SCRIPT.vi, link).toContain(link);
    }
  });

  it('is accepted together with the production locales (R1.2)', () => {
    expect(validateCaseData(case01, locales).ok).toBe(true);
  });
});

describe('the production locales (R1.5, R1.11, R19.1-R19.4, R19.7)', () => {
  const required = requiredTextKeys(case01);

  it('hold exactly the Required_Key_Set in each Language', () => {
    const forLanguage = (language: 'VI' | 'EN'): string[] =>
      required.filter((r) => r.languages.includes(language)).map((r) => r.key).sort();
    expect(Object.keys(vi).sort()).toEqual(forLanguage('VI'));
    expect(Object.keys(en).sort()).toEqual(forLanguage('EN'));
    expect(Object.keys(vi)).toHaveLength(118);
    expect(Object.keys(en)).toHaveLength(120);
  });

  it('hold the article-in-Vietnamese label in EN only (R19.7)', () => {
    for (const n of [1, 2]) {
      expect(Object.hasOwn(en, `debrief.news.${n}.languageNote`)).toBe(true);
      expect(Object.hasOwn(vi, `debrief.news.${n}.languageNote`)).toBe(false);
    }
  });

  it('hold a "what you did" line for each of the 11 pairs in both Languages (R19.3)', () => {
    const lines = required.map((r) => r.key).filter((k) => k.startsWith('debrief.line.'));
    expect(lines).toHaveLength(11);
    for (const key of lines) {
      expect(vi[key]?.trim(), `vi ${key}`).toBeTruthy();
      expect(en[key]?.trim(), `en ${key}`).toBeTruthy();
    }
  });

  it('hold no empty, TODO or lorem ipsum entry and no entry that is not NFC text (R1.11)', () => {
    for (const [name, dictionary] of [['vi', vi], ['en', en]] as const) {
      for (const [key, text] of Object.entries(dictionary)) {
        expect(text.trim(), `${name} ${key}`).not.toBe('');
        expect(isPlaceholderText(text), `${name} ${key}`).toBe(false);
        expect(text, `${name} ${key}`).toBe(text.normalize('NFC'));
      }
    }
  });

  it('hold both clock-label forms, the dated Beat labels and the clue counter template', () => {
    expect([en['clock.present'], vi['clock.present']]).toEqual(['23:40', '23:40']);
    expect([en['clock.decision'], vi['clock.decision']]).toEqual(['23:15', '23:15']);
    expect(en['clock.beat1Date']).not.toBe(vi['clock.beat1Date']);
    for (const dictionary of [en, vi]) {
      expect(dictionary['hud.clueCounter']).toContain('{found}');
      expect(dictionary['hud.clueCounter']).toContain('{total}');
    }
  });
});

describe('the locale wording against the scripts (R1.15, R1.17, R1.18, R19.5)', () => {
  it('finds all seven clues, three Conclusions and three catalog titles in each script', () => {
    for (const language of ['en', 'vi'] as const) {
      expect(clueLines(SCRIPT[language]).size, `${language} clues`).toBe(7);
      expect(conclusionRows(SCRIPT[language]).size, `${language} Conclusions`).toBe(3);
      expect(catalogTitles(SCRIPT[language], language === 'en' ? 'Case' : 'Hồ sơ'), `${language} titles`).toHaveLength(3);
    }
  });

  it('gives clue.CLUE_02.title and ded.DED_03.heading the §6 and §7 wording in both Languages', () => {
    expect(en['clue.CLUE_02.title']).toBe('Unusual 20-million emergency loan');
    expect(vi['clue.CLUE_02.title']).toBe('Khoản vay nóng 20 triệu bất thường');
    expect(en['ded.DED_03.heading']).toBe('The "Double Trap" finisher');
    expect(vi['ded.DED_03.heading']).toBe('Cú chốt "Bẫy kép"');
  });

  it.each(['en', 'vi'] as const)('writes every %s clue title and summary as §6 words them, without the brackets', (language) => {
    const dictionary = language === 'en' ? en : vi;
    for (const [id, { title, summary }] of clueLines(SCRIPT[language])) {
      expect(dictionary[`clue.${id}.title`], `${language} ${id} title`).toBe(title);
      expect(dictionary[`clue.${id}.summary`], `${language} ${id} summary`).toBe(summary);
    }
  });

  it.each(['en', 'vi'] as const)('writes every %s Conclusion heading and text as §7 words them, without the colon', (language) => {
    const dictionary = language === 'en' ? en : vi;
    for (const [id, { heading, text }] of conclusionRows(SCRIPT[language])) {
      expect(dictionary[`ded.${id}.heading`], `${language} ${id} heading`).toBe(heading);
      expect(dictionary[`ded.${id}.text`], `${language} ${id} text`).toBe(text);
    }
  });

  it.each(['en', 'vi'] as const)('writes the %s catalog titles as §2 names the cases', (language) => {
    const dictionary = language === 'en' ? en : vi;
    const titles = catalogTitles(SCRIPT[language], language === 'en' ? 'Case' : 'Hồ sơ');
    expect(CASE_CATALOG.map((c) => dictionary[c.titleKey])).toEqual(titles);
  });
});
