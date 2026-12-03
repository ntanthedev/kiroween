import { describe, expect, test } from 'vitest';
import { locales } from '../locales';
import { placeholdersOf, t } from '../locales/ui';
import { uiEn } from '../locales/ui.en';
import { uiVi } from '../locales/ui.vi';
import { UI_KEYS } from './uiKeys';

// The `vars` the one call site of each key passes. A key that is not listed
// takes no placeholder. Each wave that adds a placeholder key adds its row.
const VARS: Record<string, string[]> = {
  [UI_KEYS.clueNotice]: ['title'],
};

const idsInUiKeys = Object.values(UI_KEYS).sort();
const sorted = (keys: string[]) => [...keys].sort();

describe('UI_Text_Keys (DD-16)', () => {
  test('the VI and EN dictionaries and uiKeys.ts hold the same key set', () => {
    expect(sorted(Object.keys(uiVi))).toEqual(sorted(Object.keys(uiEn)));
    expect(sorted(Object.keys(uiVi))).toEqual(idsInUiKeys);
  });

  test('uiKeys.ts has no duplicate id', () => {
    expect(new Set(idsInUiKeys).size).toBe(idsInUiKeys.length);
  });

  test('no UI key shares an id with an engine Text_Key', () => {
    for (const key of idsInUiKeys) {
      expect(Object.hasOwn(locales.vi, key), `${key} in engine vi`).toBe(false);
      expect(Object.hasOwn(locales.en, key), `${key} in engine en`).toBe(false);
    }
  });

  test.each([
    ['VI', uiVi],
    ['EN', uiEn],
  ] as const)('%s: every value is non-empty and has no placeholder text', (_name, dictionary) => {
    for (const [key, value] of Object.entries(dictionary)) {
      expect(value.trim().length, key).toBeGreaterThan(0);
      expect(value, key).not.toMatch(/TODO|lorem ipsum/i);
    }
  });

  test('placeholders are equal in VI and EN and equal to the vars of the call site', () => {
    for (const key of idsInUiKeys) {
      const vi = placeholdersOf(uiVi[key] ?? '').sort();
      const en = placeholdersOf(uiEn[key] ?? '').sort();
      expect(vi, `${key}: VI vs EN`).toEqual(en);
      expect(en, `${key}: placeholders vs call-site vars`).toEqual([...(VARS[key] ?? [])].sort());
    }
  });

  test('every VARS row names a real key', () => {
    for (const key of Object.keys(VARS)) expect(idsInUiKeys).toContain(key);
  });

  test('the EN briefing shows an approximate USD amount next to 300 million (script section 4)', () => {
    expect(uiEn[UI_KEYS.briefingDialogue]).toMatch(/300 million VND \(about USD [\d,]+\)/);
  });

  test('Minh\'s briefing line carries the approved C-8 wording', () => {
    expect(uiEn[UI_KEYS.briefingDialogue]).toContain('About twenty minutes ago I video-called home');
    expect(uiVi[UI_KEYS.briefingDialogue]).toContain('Khoảng hai mươi phút trước em gọi video về');
  });
});

describe('t()', () => {
  test('reads a UI key in each Language', () => {
    expect(t('EN', UI_KEYS.startButton)).toBe(uiEn[UI_KEYS.startButton]);
    expect(t('VI', UI_KEYS.startButton)).toBe(uiVi[UI_KEYS.startButton]);
  });

  test('falls back to the engine Text_Keys and fills their placeholders', () => {
    expect(t('EN', 'hud.clueCounter', { found: 1, total: 7 })).toBe('Clues found: 1/7');
    expect(t('VI', 'hud.clueCounter', { found: 1, total: 7 })).toContain('1/7');
  });

  test('fills a UI placeholder', () => {
    expect(t('EN', UI_KEYS.clueNotice, { title: 'Small-win bait' })).toBe('Clue found: Small-win bait');
  });

  test('an unknown key throws', () => {
    expect(() => t('EN', 'ui.nope')).toThrow(/Unknown text key/);
    expect(() => t('EN', 'toString')).toThrow(/Unknown text key/);
  });

  test('an unfilled placeholder throws', () => {
    expect(() => t('EN', UI_KEYS.clueNotice)).toThrow(/title/);
    expect(() => t('VI', 'hud.clueCounter', { found: 1 })).toThrow(/total/);
  });

  test('placeholdersOf lists each name once', () => {
    expect(placeholdersOf('{a} and {b} and {a}')).toEqual(['a', 'b']);
    expect(placeholdersOf('none')).toEqual([]);
  });
});
