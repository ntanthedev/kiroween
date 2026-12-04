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

describe('Case #02 202-key forensic locales (case02.vi.ts & case02.en.ts, R18.1-R18.7)', () => {
  const required = requiredCase02TextKeys(case02).map((entry) => entry.key);

  it('holds exact 202-key VI and EN parity matching requiredCase02TextKeys', () => {
    expect(required).toHaveLength(202);
    expect(sorted(Object.keys(case02Vi))).toEqual(sorted(Object.keys(case02En)));
    expect(sorted(Object.keys(case02Vi))).toEqual(sorted(required));
  });

  it('has zero key collision with Case #01 engine or UI dictionaries', () => {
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
  ] as const)(
    '%s entries are non-empty, NFC-normalized, and free of placeholder markers',
    (_lang, dict) => {
      for (const [key, value] of Object.entries(dict)) {
        expect(value.trim().length, key).toBeGreaterThan(0);
        expect(value, key).not.toMatch(/\bTODO\b|lorem ipsum|\[placeholder\]/i);
        expect(value, key).toBe(value.normalize('NFC'));
      }
    },
  );

  it('has matching interpolation placeholders across VI and EN and resolves via t()', () => {
    for (const key of required) {
      const viVars = placeholdersOf(case02Vi[key] ?? '').sort();
      const enVars = placeholdersOf(case02En[key] ?? '').sort();
      expect(viVars, key).toEqual(enVars);
    }
    expect(t('VI', 'case02.hud.evidenceCounter', { found: 3, total: 6 })).toContain('3/6');
    expect(t('EN', 'case02.hud.evidenceCounter', { found: 3, total: 6 })).toContain('3/6');
    expect(t('VI', 'case02.case.title')).toContain('#02');
    expect(t('EN', 'case02.case.title')).toContain('#02');
    expect(t('VI', 'caseSelect.case03ComingSoonNotice')).toContain('#03');
    expect(t('EN', 'caseSelect.case03ComingSoonNotice')).toContain('#03');
  });

  it('carries canonical forensic anchors, simulated badges, and non-stereotyping framing (R18.4, R18.6, R18.7)', () => {
    expect(case02Vi['case02.simulatedBadge']).toBe('Tư liệu mô phỏng');
    expect(case02En['case02.simulatedBadge']).toBe('Simulated dossier material');
    expect(case02En['case02.clock.present']).toBe('20:45');
    expect(case02Vi['case02.clock.present']).toBe('20:45');
    expect(case02En['case02.clock.beat1']).toBe('19:12');
    expect(case02En['case02.clock.decision']).toBe('19:14');

    const allEn = Object.values(case02En).join('\n');
    const allVi = Object.values(case02Vi).join('\n');

    for (const anchor of [
      '19:14',
      '26m 18s',
      '19:22:08',
      '19:31',
      '19:39',
      'Retirement_403b.pdf',
      'CountyBank_Wire.pdf',
    ]) {
      expect(allEn).toContain(anchor);
      expect(allVi).toContain(anchor);
    }

    expect(case02En['case02.board.h3Callout']).toContain('According to the announcement');
    expect(case02Vi['case02.board.h3Callout']).toContain('Theo thông báo');
    expect(case02En['case02.act3.historicalDisclaimer']).toContain('$48,500');
    expect(case02Vi['case02.act3.historicalDisclaimer']).toContain('48.500 USD');
    expect(case02En['case02.debrief.notebookNote']).toContain('Identity unverified');
    expect(case02Vi['case02.debrief.notebookNote']).toContain('Danh tính chưa xác minh');

    // R18.7: Zero stereotyping (voice/accent/nationality as proof) or recovery promises
    expect(allEn).not.toMatch(/foreign accent proves|accent confirms|guaranteed to recover/i);
    expect(allVi).not.toMatch(/giọng nói chứng minh|đảm bảo lấy lại được tiền/i);
  });
});
