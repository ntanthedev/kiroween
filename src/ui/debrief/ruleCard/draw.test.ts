import { describe, expect, test } from 'vitest';
import { en } from '../../../locales/en';
import { uiEn } from '../../../locales/ui.en';
import { uiVi } from '../../../locales/ui.vi';
import { vi } from '../../../locales/vi';
import { FLASHBACK_UI_KEYS } from '../../flashback/uiKeys';
import { RULE_CARD_PALETTE } from './contrast';
import { canvasFont, createContextMeasure, drawCard, type RuleCardContext2D } from './draw';
import { MIN_RULE_FONT_SIZE, RULE_CARD_HEIGHT, RULE_CARD_WIDTH, layoutCard } from './layout';

type TextDrawCall = {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly font: string;
  readonly fillStyle: string | CanvasGradient | CanvasPattern;
  readonly textAlign: CanvasTextAlign;
  readonly textBaseline: CanvasTextBaseline;
};

type RectDrawCall = {
  readonly kind: 'fill' | 'stroke';
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly style: string | CanvasGradient | CanvasPattern;
};

function createFakeContext() {
  const texts: TextDrawCall[] = [];
  const rects: RectDrawCall[] = [];
  const ctx: RuleCardContext2D = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '400 44px sans-serif',
    textAlign: 'left',
    textBaseline: 'top',
    fillRect(x, y, w, h) {
      rects.push({ kind: 'fill', x, y, w, h, style: ctx.fillStyle });
    },
    strokeRect(x, y, w, h) {
      rects.push({ kind: 'stroke', x, y, w, h, style: ctx.strokeStyle });
    },
    fillText(text, x, y) {
      texts.push({
        text,
        x,
        y,
        font: ctx.font,
        fillStyle: ctx.fillStyle,
        textAlign: ctx.textAlign,
        textBaseline: ctx.textBaseline,
      });
    },
    measureText(text) {
      const match = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
      const size = match !== null ? Number(match[1]) : 44;
      return { width: Array.from(text).length * size * 0.55 };
    },
  };
  return { ctx, texts, rects };
}

describe('drawCard', () => {
  test('formats Canvas 2D font strings cleanly', () => {
    expect(canvasFont(44, 'RuleCardFont', 'normal')).toBe('400 44px "RuleCardFont", sans-serif');
    expect(canvasFont(60, 'RuleCardFont', 'bold')).toBe('700 60px "RuleCardFont", sans-serif');
    expect(canvasFont(44, 'sans-serif', 'normal')).toBe('400 44px sans-serif');
  });

  test('createContextMeasure sets ctx.font before measuring', () => {
    const { ctx } = createFakeContext();
    const measure = createContextMeasure(ctx, 'RuleCardFont');
    const width = measure('Chào', 50, 'bold');
    expect(ctx.font).toBe('700 50px "RuleCardFont", sans-serif');
    expect(width).toBeCloseTo(4 * 50 * 0.55, 6);
  });

  test.each([
    {
      language: 'VI',
      title: uiVi[FLASHBACK_UI_KEYS.debriefHeading]!,
      rules: [vi['debrief.rule.1']!, vi['debrief.rule.2']!, vi['debrief.rule.3']!],
    },
    {
      language: 'EN',
      title: uiEn[FLASHBACK_UI_KEYS.debriefHeading]!,
      rules: [en['debrief.rule.1']!, en['debrief.rule.2']!, en['debrief.rule.3']!],
    },
  ])('draws the full 1080 x 1920 $language layout with palette colours and loaded font', ({ title, rules }) => {
    const { ctx, texts, rects } = createFakeContext();
    const measure = createContextMeasure(ctx, 'RuleCardSans');
    const layout = layoutCard({
      title,
      rules,
      width: RULE_CARD_WIDTH,
      height: RULE_CARD_HEIGHT,
      measure,
    });

    drawCard(ctx, layout, RULE_CARD_PALETTE, 'RuleCardSans');

    // First fillRect covers the entire 1080 x 1920 canvas.
    expect(rects[0]).toEqual({
      kind: 'fill',
      x: 0,
      y: 0,
      w: 1080,
      h: 1920,
      style: RULE_CARD_PALETTE.background,
    });

    // All title lines, badge numerals 1..3, and rule lines are drawn in order.
    const expectedTexts = [
      ...layout.title.lines.map((line) => line.text),
      ...layout.rules.flatMap((rule) => [String(rule.index), ...rule.lines.map((line) => line.text)]),
    ];
    expect(texts.map((call) => call.text)).toEqual(expectedTexts);

    // Every drawn rule line uses ruleText colour and >= 40 px font size.
    const ruleTextCalls = texts.filter((call) => call.fillStyle === RULE_CARD_PALETTE.ruleText && call.font.startsWith('400 '));
    expect(ruleTextCalls.length).toBe(layout.rules.reduce((sum, rule) => sum + rule.lines.length, 0));
    for (const call of ruleTextCalls) {
      expect(call.font).toContain('"RuleCardSans"');
      const sizeMatch = /(\d+)px/.exec(call.font);
      expect(Number(sizeMatch?.[1])).toBeGreaterThanOrEqual(MIN_RULE_FONT_SIZE);
    }
  });
});
