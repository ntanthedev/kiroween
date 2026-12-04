import { describe, expect, it } from 'vitest';
import { case02 } from '../cases';
import { requiredCase02TextKeys } from '../engine/case02';
import { case02En } from './case02.en';
import { case02Vi } from './case02.vi';
import { locales } from './index';
import { placeholdersOf, t } from './ui';
import { uiEn } from './ui.en';
import { uiVi } from './ui.vi';

const sorted = (keys: readonly string[]): string[] => [...keys].sort();

describe('Case #02 locales (case02.vi.ts & case02.en.ts)', () => {
  const required = requiredCase02TextKeys(case02).map((entry) => entry.key);

  it('holds exact VI and EN key parity matching requiredCase02TextKeys', () => {
    expect(sorted(Object.keys(case02Vi))).toEqual(sorted(Object.keys(case02En)));
    expect(sorted(Object.keys(case02Vi))).toEqual(sorted(required));
  });

  it('has no key collision with Case #01 engine or UI dictionaries', () => {
    for (const key of Object.keys(case02Vi)) {
      expect(Object.hasOwn(locales.vi, key), `${key} in locales.vi`).toBe(false);
      expect(Object.hasOwn(locales.en, key), `${key} in locales.en`).toBe(false);
      expect(Object.hasOwn(uiVi, key), `${key} in uiVi`).toBe(false);
      expect(Object.hasOwn(uiEn, key), `${key} in uiEn`).toBe(false);
    }
  });

  it.each([
    ['VI', case02Vi],
    ['EN', case02En],
  ] as const)('%s entries are non-empty, NFC-normalized, and free of placeholder markers', (_lang, dict) => {
    for (const [key, value] of Object.entries(dict)) {
      expect(value.trim().length, key).toBeGreaterThan(0);
      expect(value, key).not.toMatch(/TODO|lorem ipsum/i);
      expect(value, key).toBe(value.normalize('NFC'));
    }
  });

  it('has matching placeholders across VI and EN', () => {
    for (const key of required) {
      const viVars = placeholdersOf(case02Vi[key] ?? '').sort();
      const enVars = placeholdersOf(case02En[key] ?? '').sort();
      expect(viVars, key).toEqual(enVars);
    }
    expect(t('VI', 'case02.hud.evidenceCounter', { found: 3, total: 6 })).toContain('3/6');
    expect(t('EN', 'case02.hud.evidenceCounter', { found: 3, total: 6 })).toContain('3/6');
  });

  it('resolves Case #02 keys and caseSelect.case03ComingSoonNotice via t()', () => {
    expect(t('VI', 'case02.case.title')).toBe('Hồ sơ #02 — Đầu dây bên kia');
    expect(t('EN', 'case02.case.title')).toBe('Case #02 — The Other End');
    expect(t('VI', 'caseSelect.case03ComingSoonNotice')).toContain('Hồ sơ #03');
    expect(t('EN', 'caseSelect.case03ComingSoonNotice')).toContain('Case #03');
  });

  it('carries canonical wording from docs/story/CASE_02_THE_OTHER_END.md', () => {
    expect(case02Vi['case02.simulatedBadge']).toBe('Tư liệu mô phỏng');
    expect(case02En['case02.simulatedBadge']).toBe('Simulated dossier material');
    expect(case02Vi['case02.board.h3Callout']).toContain('Theo thông báo…');
    expect(case02En['case02.board.h3Callout']).toContain('According to the announcement…');
    expect(case02Vi['case02.act3.historicalDisclaimer']).toContain('48.500 USD');
    expect(case02En['case02.act3.historicalDisclaimer']).toContain('$48,500');
    expect(case02Vi['case02.debrief.ruleCardTakeaway']).toBe(
      'Đóng cảnh báo. Tự tìm kênh hỗ trợ. Kiểm tra nguồn gốc trước khi tin hai lời kể.',
    );
    expect(case02En['case02.debrief.ruleCardTakeaway']).toBe(
      'Close the alert. Find support independently. Check the original source before trusting two accounts.',
    );
  });
});
