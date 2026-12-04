// Canvas 2D rendering of the 1080 x 1920 Family Rule Card (R14.1, R14.4,
// design "Rule Card", task 13.2). Consumes the pure layout from `layout.ts`
// and the WCAG-checked palette from `contrast.ts`.
import { RULE_CARD_PALETTE, type RuleCardPalette } from './contrast';
import type { RuleCardLayout, TextMeasure, TextWeight } from './layout';

/**
 * Narrow Canvas 2D surface used for measuring and drawing the Rule Card.
 * Real `CanvasRenderingContext2D` instances and small test fakes both satisfy
 * this interface with zero casts.
 */
export interface RuleCardContext2D {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  font: string;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { readonly width: number };
}

/** Build a CSS font shorthand string for Canvas 2D `ctx.font`. */
export function canvasFont(fontSize: number, family: string, weight: TextWeight = 'normal'): string {
  const numericWeight = weight === 'bold' ? '700' : '400';
  const trimmed = family.trim();
  if (trimmed === '' || trimmed === 'sans-serif') {
    return `${numericWeight} ${fontSize}px sans-serif`;
  }
  const safeFamily = trimmed.replace(/"/g, '');
  return `${numericWeight} ${fontSize}px "${safeFamily}", sans-serif`;
}

/** Create a `TextMeasure` backed by a Canvas 2D context and the loaded font family. */
export function createContextMeasure(ctx: RuleCardContext2D, fontFamily: string): TextMeasure {
  return (text: string, fontSize: number, weight: TextWeight = 'normal'): number => {
    ctx.font = canvasFont(fontSize, fontFamily, weight);
    return ctx.measureText(text).width;
  };
}

const FRAME_BORDER_WIDTH = 3;
const FRAME_TOP_STRIPE_HEIGHT = 8;
const RULE_BORDER_WIDTH = 2;
const RULE_ACCENT_STRIPE_WIDTH = 8;
const BADGE_FONT_SIZE = 30;

/**
 * Draw a laid-out Family Rule Card onto a Canvas 2D context. Contains no
 * hardcoded localized words: only the laid-out title/rule lines and universal
 * rule numerals (`1`, `2`, `3`).
 */
export function drawCard(
  ctx: RuleCardContext2D,
  layout: RuleCardLayout,
  palette: RuleCardPalette = RULE_CARD_PALETTE,
  fontFamily = 'sans-serif',
): void {
  // 1. Outer background
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, layout.width, layout.height);

  // 2. Archival card frame
  const { cardFrame } = layout;
  ctx.fillStyle = palette.cardBackground;
  ctx.fillRect(cardFrame.x, cardFrame.y, cardFrame.width, cardFrame.height);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = FRAME_BORDER_WIDTH;
  ctx.strokeRect(cardFrame.x, cardFrame.y, cardFrame.width, cardFrame.height);

  // Subtle brass header bar along top edge of card frame
  ctx.fillStyle = palette.accent;
  ctx.fillRect(cardFrame.x, cardFrame.y, cardFrame.width, FRAME_TOP_STRIPE_HEIGHT);

  // 3. Title lines
  ctx.fillStyle = palette.titleText;
  ctx.font = canvasFont(layout.title.fontSize, fontFamily, 'bold');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  for (const line of layout.title.lines) {
    ctx.fillText(line.text, line.x, line.y);
  }

  // 4. Brass divider
  const { divider } = layout;
  ctx.fillStyle = palette.accent;
  ctx.fillRect(divider.x, divider.y, divider.width, divider.height);

  // 5. Numbered rule panels
  for (const rule of layout.rules) {
    const { box, badge } = rule;

    // Panel surface, border, and left brass stripe
    ctx.fillStyle = palette.ruleBackground;
    ctx.fillRect(box.x, box.y, box.width, box.height);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = RULE_BORDER_WIDTH;
    ctx.strokeRect(box.x, box.y, box.width, box.height);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(box.x, box.y, RULE_ACCENT_STRIPE_WIDTH, box.height);

    // Numeric badge
    ctx.fillStyle = palette.badgeBackground;
    ctx.fillRect(badge.x, badge.y, badge.width, badge.height);
    ctx.fillStyle = palette.badgeText;
    ctx.font = canvasFont(BADGE_FONT_SIZE, fontFamily, 'bold');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(rule.index), badge.x + badge.width / 2, badge.y + badge.height / 2);

    // Rule body lines (>= 40 px, high contrast against ruleBackground)
    ctx.fillStyle = palette.ruleText;
    ctx.font = canvasFont(rule.fontSize, fontFamily, 'normal');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (const line of rule.lines) {
      ctx.fillText(line.text, line.x, line.y);
    }
  }
}
