// Feature: rewind-and-debrief, Property 11: Rule Card text fits and keeps its words
// For any title and rule strings (including Vietnamese diacritics, very long
// words and extra whitespace) and any positive measure function, every
// laid-out line is no wider than the available width, the font size is at least
// 40 px, and joining the lines with single spaces gives the input with
// whitespace normalized (words may be split only when one word alone is wider
// than a line, and then the pieces concatenate to the word).
//
// **Validates: Requirements 14.1, 14.4**
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  MIN_RULE_FONT_SIZE,
  RULE_CARD_HEIGHT,
  RULE_CARD_WIDTH,
  joinWrappedLines,
  layoutCard,
  normalizeWhitespace,
  type TextMeasure,
  type TextWeight,
  type WrappedLine,
} from '../layout';

const NUM_RUNS = 200;

const VI_CHARS = [
  ...'aáàảãạăắằẳẵặâấầẩẫậeéèẻẽẹêếềểễệiíìỉĩịoóòỏõọôốồổỗộơớờởỡợuúùủũụưứừửữựyýỳỷỹỵđ',
  ...'AÁÀẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬEÉÈẺẼẸÊẾỀỂỄỆIÍÌỈĨỊOÓÒỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢUÚÙỦŨỤƯỨỪỬỮỰYÝỲỶỸỴĐ',
  ...'bcdfghjklmnpqrstvwxzBCDFGHJKLMNPQRSTVWXZ0123456789.,!?:;"()-→',
];

const WHITESPACE_TOKENS = [' ', '  ', '   ', '\t', '\n', ' \n\t '] as const;

const viCharArb = fc.constantFrom(...VI_CHARS);
const shortWordArb = fc.array(viCharArb, { minLength: 1, maxLength: 12 }).map((chars) => chars.join(''));
const overlongWordArb = fc.array(viCharArb, { minLength: 24, maxLength: 90 }).map((chars) => chars.join(''));
const wsArb = fc.constantFrom(...WHITESPACE_TOKENS);

/** Arbitrary sentence with Vietnamese diacritics, extra whitespace, and optional overlong words. */
function sentenceArb(allowOverlong: boolean): fc.Arbitrary<string> {
  const wordArb = allowOverlong
    ? fc.oneof({ weight: 5, arbitrary: shortWordArb }, { weight: 2, arbitrary: overlongWordArb })
    : shortWordArb;

  return fc
    .record({
      lead: fc.option(wsArb, { nil: '' }),
      words: fc.array(wordArb, { minLength: 0, maxLength: 28 }),
      seps: fc.array(wsArb, { minLength: 28, maxLength: 28 }),
      tail: fc.option(wsArb, { nil: '' }),
    })
    .map(({ lead, words, seps, tail }) => {
      if (words.length === 0) return `${lead}${tail}`;
      let out = lead + words[0]!;
      for (let i = 1; i < words.length; i += 1) {
        out += seps[i]! + words[i]!;
      }
      return out + tail;
    });
}

/**
 * Positive additive measure function whose per-character width varies across
 * code points, base scale, and bold factor, while keeping every single
 * character narrower than a line.
 */
const positiveMeasureArb: fc.Arbitrary<TextMeasure> = fc
  .record({
    baseRatio: fc.double({ min: 0.25, max: 0.95, noNaN: true }),
    boldFactor: fc.double({ min: 1.0, max: 1.2, noNaN: true }),
    charSpread: fc.double({ min: 0.0, max: 0.35, noNaN: true }),
    salt: fc.integer({ min: 1, max: 997 }),
  })
  .map(({ baseRatio, boldFactor, charSpread, salt }): TextMeasure => {
    return (text: string, fontSize: number, weight: TextWeight = 'normal'): number => {
      let total = 0;
      const weightMul = weight === 'bold' ? boldFactor : 1;
      for (const ch of text) {
        const cp = ch.codePointAt(0) ?? 32;
        const variation = 1 + ((((cp * 31 + salt) % 100) / 100) * 2 - 1) * charSpread;
        total += Math.max(0.05, fontSize * baseRatio * weightMul * variation);
      }
      return total;
    };
  });

/**
 * Verify that `continuesWord` appears only when a single normalized word alone
 * exceeds `maxWidth`, and that splitting keeps every piece's concatenation
 * equal to that word.
 */
function assertSplitInvariant(
  input: string,
  lines: readonly WrappedLine[],
  maxWidth: number,
  fontSize: number,
  measure: TextMeasure,
  weight: TextWeight,
): void {
  const normalized = normalizeWhitespace(input);
  expect(joinWrappedLines(lines)).toBe(normalized);

  const words = normalized === '' ? [] : normalized.split(' ');
  const overlongWords = new Set(words.filter((word) => measure(word, fontSize, weight) > maxWidth));

  if (overlongWords.size === 0) {
    // When no word alone exceeds maxWidth, no word is split and literal single-space join matches.
    expect(lines.every((line) => !line.continuesWord)).toBe(true);
    expect(lines.map((line) => line.text).join(' ')).toBe(normalized);
    return;
  }

  // Every split run (ending in one or more continuesWord lines) must correspond
  // to an overlong word whose pieces concatenate back to that exact word.
  for (let i = 1; i < lines.length; i += 1) {
    if (!lines[i]!.continuesWord) continue;
    const prevParts = lines[i - 1]!.text.split(' ');
    const runStart = prevParts[prevParts.length - 1]!;
    let combined = runStart;
    let cursor = i;
    while (cursor < lines.length && lines[cursor]!.continuesWord) {
      const nextParts = lines[cursor]!.text.split(' ');
      combined += nextParts[0]!;
      cursor += 1;
      if (nextParts.length > 1) break;
    }
    expect(overlongWords.has(combined)).toBe(true);
    i = cursor - 1;
  }
}

describe('Property 11: Rule Card text fits and keeps its words', () => {
  test.prop(
    [sentenceArb(true), fc.array(sentenceArb(true), { minLength: 1, maxLength: 5 }), positiveMeasureArb],
    { numRuns: NUM_RUNS },
  )(
    'every line fits available width, rule font size >= 40 px, and words are preserved across Vietnamese diacritics, extra whitespace and overlong words',
    (title, rules, measure) => {
      const layout = layoutCard({
        title,
        rules,
        width: RULE_CARD_WIDTH,
        height: RULE_CARD_HEIGHT,
        measure,
      });

      expect(layout.title.fontSize).toBeGreaterThanOrEqual(MIN_RULE_FONT_SIZE);
      for (const line of layout.title.lines) {
        const measured = measure(line.text, layout.title.fontSize, 'bold');
        expect(line.width).toBeCloseTo(measured, 6);
        expect(measured).toBeLessThanOrEqual(layout.title.maxWidth + 1e-9);
      }
      assertSplitInvariant(title, layout.title.lines, layout.title.maxWidth, layout.title.fontSize, measure, 'bold');

      expect(layout.rules).toHaveLength(rules.length);
      layout.rules.forEach((block, idx) => {
        expect(block.fontSize).toBeGreaterThanOrEqual(MIN_RULE_FONT_SIZE);
        for (const line of block.lines) {
          const measured = measure(line.text, block.fontSize, 'normal');
          expect(line.width).toBeCloseTo(measured, 6);
          expect(measured).toBeLessThanOrEqual(block.maxWidth + 1e-9);
        }
        assertSplitInvariant(rules[idx]!, block.lines, block.maxWidth, block.fontSize, measure, 'normal');
      });
    },
  );

  test.prop(
    [sentenceArb(false), fc.array(sentenceArb(false), { minLength: 1, maxLength: 4 }), positiveMeasureArb],
    { numRuns: NUM_RUNS },
  )(
    'without overlong words, joining lines with single spaces equals whitespace-normalized input',
    (title, rules, measure) => {
      const layout = layoutCard({
        title,
        rules,
        width: RULE_CARD_WIDTH,
        height: RULE_CARD_HEIGHT,
        measure,
      });

      expect(layout.title.fontSize).toBeGreaterThanOrEqual(MIN_RULE_FONT_SIZE);
      expect(layout.title.lines.map((line) => line.text).join(' ')).toBe(normalizeWhitespace(title));
      for (const line of layout.title.lines) {
        expect(line.width).toBeLessThanOrEqual(layout.title.maxWidth + 1e-9);
      }

      layout.rules.forEach((block, idx) => {
        expect(block.fontSize).toBeGreaterThanOrEqual(MIN_RULE_FONT_SIZE);
        expect(block.lines.map((line) => line.text).join(' ')).toBe(normalizeWhitespace(rules[idx]!));
        for (const line of block.lines) {
          expect(line.width).toBeLessThanOrEqual(block.maxWidth + 1e-9);
        }
      });
    },
  );
});
