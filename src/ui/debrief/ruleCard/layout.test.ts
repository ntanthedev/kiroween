import { describe, expect, test } from 'vitest';
import { en } from '../../../locales/en';
import { uiEn } from '../../../locales/ui.en';
import { uiVi } from '../../../locales/ui.vi';
import { vi } from '../../../locales/vi';
import { FLASHBACK_UI_KEYS } from '../../flashback/uiKeys';
import {
  MIN_RULE_FONT_SIZE,
  RULE_CARD_HEIGHT,
  RULE_CARD_WIDTH,
  joinWrappedLines,
  layoutCard,
  normalizeWhitespace,
  wrapText,
  type TextMeasure,
} from './layout';

const avgMeasure =
  (ratio = 0.56): TextMeasure =>
  (text, fontSize, weight = 'normal') =>
    Array.from(text).length * fontSize * ratio * (weight === 'bold' ? 1.06 : 1);

const RULE_KEYS = ['debrief.rule.1', 'debrief.rule.2', 'debrief.rule.3'] as const;

describe('layoutCard', () => {
  test.each([
    {
      language: 'VI',
      title: uiVi[FLASHBACK_UI_KEYS.debriefHeading]!,
      rules: RULE_KEYS.map((key) => vi[key]!),
    },
    {
      language: 'EN',
      title: uiEn[FLASHBACK_UI_KEYS.debriefHeading]!,
      rules: RULE_KEYS.map((key) => en[key]!),
    },
  ])('shipped $language rules fit 1080 x 1920 at >= 40 px with average and wide measures', ({ title, rules }) => {
    for (const ratio of [0.54, 0.62]) {
      const measure = avgMeasure(ratio);
      const layout = layoutCard({
        title,
        rules,
        width: RULE_CARD_WIDTH,
        height: RULE_CARD_HEIGHT,
        measure,
      });

      expect(layout.width).toBe(1080);
      expect(layout.height).toBe(1920);
      expect(layout.fitsVertically).toBe(true);
      expect(layout.contentBottom).toBeLessThanOrEqual(layout.cardFrame.y + layout.cardFrame.height);
      expect(layout.title.fontSize).toBeGreaterThanOrEqual(MIN_RULE_FONT_SIZE);
      expect(layout.title.lines.map((line) => line.text).join(' ')).toBe(normalizeWhitespace(title));
      for (const line of layout.title.lines) {
        expect(line.width).toBeLessThanOrEqual(layout.title.maxWidth);
      }

      expect(layout.rules).toHaveLength(3);
      layout.rules.forEach((block, index) => {
        expect(block.index).toBe(index + 1);
        expect(block.fontSize).toBeGreaterThanOrEqual(MIN_RULE_FONT_SIZE);
        expect(block.lines.length).toBeGreaterThan(0);
        expect(block.lines.every((line) => !line.continuesWord)).toBe(true);
        expect(block.lines.map((line) => line.text).join(' ')).toBe(normalizeWhitespace(rules[index]!));
        for (const line of block.lines) {
          expect(line.width).toBeLessThanOrEqual(block.maxWidth);
          expect(line.x).toBeGreaterThanOrEqual(block.box.x);
          expect(line.y + block.lineHeight).toBeLessThanOrEqual(block.box.y + block.box.height);
        }
        if (index > 0) {
          const prev = layout.rules[index - 1]!;
          expect(block.box.y).toBeGreaterThan(prev.box.y + prev.box.height);
        }
      });
    }
  });

  test('normalizes leading, trailing, repeated and multiline whitespace', () => {
    const measure = avgMeasure(0.5);
    const lines = wrapText('  \t Quy   tắc \n\n  gia   đình \t ', 800, 44, measure);
    expect(lines.map((line) => line.text)).toEqual(['Quy tắc gia đình']);
    expect(wrapText('   \t\n  ', 800, 44, measure)).toEqual([]);
  });

  test('splits a word only when that word alone is wider than a line and preserves Vietnamese diacritics', () => {
    const measure: TextMeasure = (text, fontSize) => Array.from(text).length * fontSize * 0.5;
    const overlong = 'TiếêệộữờừđĐ'.repeat(6); // 66 code points; at 40px * 0.5 = 20px/char -> 1320px > 200px
    const lines = wrapText(`Trước ${overlong} sau`, 200, 40, measure);

    expect(lines[0]?.text).toBe('Trước');
    expect(lines[0]?.continuesWord).toBe(false);
    expect(lines.every((line) => measure(line.text, 40) <= 200)).toBe(true);
    expect(joinWrappedLines(lines)).toBe(`Trước ${overlong} sau`);

    // NFD decomposed Vietnamese letter + combining marks stays together across split boundaries.
    const nfdCluster = 'e\u0302\u0301'; // decomposed ế
    const nfdWord = nfdCluster.repeat(12);
    const graphemeMeasure: TextMeasure = (text) => text.replace(/[\u0300-\u036f]/g, '').length * 25;
    const nfdLines = wrapText(nfdWord, 100, 40, graphemeMeasure);
    expect(nfdLines.length).toBeGreaterThan(1);
    for (const line of nfdLines) {
      expect(line.text.startsWith('\u0302')).toBe(false);
      expect(line.text.startsWith('\u0301')).toBe(false);
    }
    expect(joinWrappedLines(nfdLines)).toBe(nfdWord);
  });

  test('never drops rule font size below 40 px even for very long rules', () => {
    const measure = avgMeasure(0.6);
    const longRule = Array.from({ length: 80 }, (_, i) => `từ${i}`).join(' ');
    const layout = layoutCard({
      title: 'Tiêu đề rất dài '.repeat(8),
      rules: [longRule, longRule, longRule],
      width: 1080,
      height: 1920,
      measure,
    });
    expect(layout.title.fontSize).toBeGreaterThanOrEqual(MIN_RULE_FONT_SIZE);
    for (const block of layout.rules) {
      expect(block.fontSize).toBeGreaterThanOrEqual(MIN_RULE_FONT_SIZE);
    }
  });
});
