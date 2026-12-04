import { describe, expect, test } from 'vitest';
import {
  contrastRatio,
  MIN_CONTRAST_RATIO,
} from '../../debrief/ruleCard/contrast';
import { CASE02_RULE_CARD_PALETTE } from './palette';

describe('CASE02_RULE_CARD_PALETTE WCAG 2.1 contrast verification (case-02-rewind-and-notebook/8.3)', () => {
  test('every text/surface pair exceeds WCAG AA 4.5:1 (achieving AAA >= 9.3:1) and border/accent >= 3:1', () => {
    const p = CASE02_RULE_CARD_PALETTE;

    const titleContrast = contrastRatio(p.titleText, p.cardBackground);
    const ruleContrast = contrastRatio(p.ruleText, p.ruleBackground);
    const footerContrast = contrastRatio(p.footerText, p.cardBackground);
    const badgeContrast = contrastRatio(p.badgeText, p.badgeBackground);
    const stampContrast = contrastRatio(p.stampText, p.cardBackground);
    const borderContrast = contrastRatio(p.border, p.cardBackground);

    expect(titleContrast).toBeGreaterThanOrEqual(MIN_CONTRAST_RATIO);
    expect(titleContrast).toBeGreaterThan(15);

    expect(ruleContrast).toBeGreaterThanOrEqual(MIN_CONTRAST_RATIO);
    expect(ruleContrast).toBeGreaterThan(14);

    expect(footerContrast).toBeGreaterThanOrEqual(MIN_CONTRAST_RATIO);
    expect(footerContrast).toBeGreaterThan(12);

    expect(badgeContrast).toBeGreaterThanOrEqual(MIN_CONTRAST_RATIO);
    expect(badgeContrast).toBeGreaterThan(9.5);

    expect(stampContrast).toBeGreaterThanOrEqual(MIN_CONTRAST_RATIO);
    expect(stampContrast).toBeGreaterThan(9);

    expect(borderContrast).toBeGreaterThanOrEqual(3);
  });
});
