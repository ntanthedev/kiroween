import { describe, expect, test } from 'vitest';
import {
  MIN_CONTRAST_RATIO,
  RULE_CARD_PALETTE,
  contrastRatio,
  parseHexColor,
  relativeLuminance,
} from './contrast';

describe('contrast', () => {
  test('parses 3-digit and 6-digit hex colours and rejects invalid input', () => {
    expect(parseHexColor('#000')).toEqual({ r: 0, g: 0, b: 0 });
    expect(parseHexColor('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHexColor(' #0C1212 ')).toEqual({ r: 12, g: 18, b: 18 });
    expect(parseHexColor('#d4b47c')).toEqual({ r: 212, g: 180, b: 124 });
    expect(() => parseHexColor('not-a-color')).toThrow(/Invalid hex color/);
    expect(() => parseHexColor('#12345')).toThrow(/Invalid hex color/);
  });

  test('computes WCAG 2.1 relative luminance for primary anchors', () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 6);
    expect(relativeLuminance({ r: 255, g: 0, b: 0 })).toBeCloseTo(0.2126, 6);
    expect(relativeLuminance({ r: 0, g: 255, b: 0 })).toBeCloseTo(0.7152, 6);
    expect(relativeLuminance({ r: 0, g: 0, b: 255 })).toBeCloseTo(0.0722, 6);
  });

  test('contrastRatio satisfies symmetry and WCAG reference anchors', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 6);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 6);
    expect(contrastRatio('#17211f', '#17211f')).toBeCloseTo(1, 6);
    expect(contrastRatio('#d4b47c', '#121b1a')).toBeCloseTo(contrastRatio('#121b1a', '#d4b47c'), 6);
    // WCAG AA 4.5:1 boundary on white: #767676 passes (~4.54:1), #777777 fails (~4.48:1).
    expect(contrastRatio('#767676', '#ffffff')).toBeGreaterThanOrEqual(MIN_CONTRAST_RATIO);
    expect(contrastRatio('#777777', '#ffffff')).toBeLessThan(MIN_CONTRAST_RATIO);
  });

  test('RULE_CARD_PALETTE meets >= 4.5:1 contrast for every text/background pair (R14.4)', () => {
    expect(contrastRatio(RULE_CARD_PALETTE.ruleText, RULE_CARD_PALETTE.ruleBackground)).toBeGreaterThanOrEqual(
      MIN_CONTRAST_RATIO,
    );
    expect(contrastRatio(RULE_CARD_PALETTE.titleText, RULE_CARD_PALETTE.cardBackground)).toBeGreaterThanOrEqual(
      MIN_CONTRAST_RATIO,
    );
    expect(contrastRatio(RULE_CARD_PALETTE.badgeText, RULE_CARD_PALETTE.badgeBackground)).toBeGreaterThanOrEqual(
      MIN_CONTRAST_RATIO,
    );
    expect(contrastRatio(RULE_CARD_PALETTE.ruleText, RULE_CARD_PALETTE.cardBackground)).toBeGreaterThanOrEqual(
      MIN_CONTRAST_RATIO,
    );
    expect(contrastRatio(RULE_CARD_PALETTE.ruleText, RULE_CARD_PALETTE.background)).toBeGreaterThanOrEqual(
      MIN_CONTRAST_RATIO,
    );
  });
});
