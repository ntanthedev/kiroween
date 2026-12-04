// Canvas 2D renderer for the 1080 x 1920 Dark-Archival Walnut-and-Brass Case #02
// Verification Rule Card (case-02-rewind-and-notebook/8.3; design §6.2, R15.1–R15.3).
import {
  canvasFont,
  createContextMeasure,
  type RuleCardContext2D,
} from '../../debrief/ruleCard/draw';
import {
  wrapText,
  type RuleCardLayout,
} from '../../debrief/ruleCard/layout';
import {
  CASE02_RULE_CARD_PALETTE,
  type Case02RuleCardPalette,
} from './palette';

export { canvasFont, createContextMeasure, type RuleCardContext2D };

export type DrawCase02CardMeta = {
  readonly stamp?: string;
  readonly takeaway?: string;
  readonly footer?: string;
};

const FRAME_BORDER_WIDTH = 3;
const TOP_BRASS_STRIPE_HEIGHT = 10;
const DOUBLE_BRASS_GAP = 6;
const RULE_BORDER_WIDTH = 2;
const RULE_ACCENT_STRIPE_WIDTH = 8;
const BADGE_FONT_SIZE = 30;
const STAMP_FONT_SIZE = 22;
const FOOTER_FONT_SIZE = 22;

/**
 * Draws the Case #02 Verification Rule Card onto a 1080 x 1920 Canvas 2D context.
 * Uses zero hardcoded localized strings: all visible text comes from `layout` + `meta`
 * and universal rule numerals (`1`, `2`, `3`).
 */
export function drawCase02Card(
  ctx: RuleCardContext2D,
  layout: RuleCardLayout,
  meta: DrawCase02CardMeta = {},
  palette: Case02RuleCardPalette = CASE02_RULE_CARD_PALETTE,
  fontFamily = 'sans-serif',
): void {
  const measure = createContextMeasure(ctx, fontFamily);

  // 1. Outer dark-walnut margin
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, layout.width, layout.height);

  // 2. Parchment-ebony archival frame + antique brass border + burnished brass header stripe
  const { cardFrame } = layout;
  ctx.fillStyle = palette.cardBackground;
  ctx.fillRect(cardFrame.x, cardFrame.y, cardFrame.width, cardFrame.height);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = FRAME_BORDER_WIDTH;
  ctx.strokeRect(cardFrame.x, cardFrame.y, cardFrame.width, cardFrame.height);

  ctx.fillStyle = palette.accent;
  ctx.fillRect(cardFrame.x, cardFrame.y, cardFrame.width, TOP_BRASS_STRIPE_HEIGHT);

  // 3. Optional archival case stamp inside top header band
  if (meta.stamp !== undefined && meta.stamp.trim() !== '') {
    ctx.fillStyle = palette.stampText;
    ctx.font = canvasFont(STAMP_FONT_SIZE, fontFamily, 'bold');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(meta.stamp.trim(), layout.title.x, cardFrame.y + 26);
  }

  // 4. Title block
  ctx.fillStyle = palette.titleText;
  ctx.font = canvasFont(layout.title.fontSize, fontFamily, 'bold');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  for (const line of layout.title.lines) {
    ctx.fillText(line.text, line.x, line.y);
  }

  // 5. Double-brass archival divider
  const { divider } = layout;
  ctx.fillStyle = palette.accent;
  ctx.fillRect(divider.x, divider.y, divider.width, divider.height);
  ctx.fillStyle = palette.border;
  ctx.fillRect(divider.x, divider.y + divider.height + DOUBLE_BRASS_GAP, divider.width, 2);

  // 6. Three numbered espresso rule panels (`>= 40 px` rule text)
  for (const rule of layout.rules) {
    const { box, badge } = rule;

    ctx.fillStyle = palette.ruleBackground;
    ctx.fillRect(box.x, box.y, box.width, box.height);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = RULE_BORDER_WIDTH;
    ctx.strokeRect(box.x, box.y, box.width, box.height);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(box.x, box.y, RULE_ACCENT_STRIPE_WIDTH, box.height);

    ctx.fillStyle = palette.badgeBackground;
    ctx.fillRect(badge.x, badge.y, badge.width, badge.height);
    ctx.fillStyle = palette.badgeText;
    ctx.font = canvasFont(BADGE_FONT_SIZE, fontFamily, 'bold');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      String(rule.index),
      badge.x + badge.width / 2,
      badge.y + badge.height / 2,
    );

    ctx.fillStyle = palette.ruleText;
    ctx.font = canvasFont(rule.fontSize, fontFamily, 'normal');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (const line of rule.lines) {
      ctx.fillText(line.text, line.x, line.y);
    }
  }

  // 7. Bottom archival takeaway / footer note when vertical space permits
  const footerSource =
    meta.footer !== undefined && meta.footer.trim() !== ''
      ? meta.footer
      : meta.takeaway ?? '';
  if (footerSource.trim() !== '') {
    const wrappedFooter = wrapText(
      footerSource,
      layout.title.maxWidth,
      FOOTER_FONT_SIZE,
      measure,
      'normal',
    ).slice(0, 2);
    const lineStep = 28;
    const totalFooterH = wrappedFooter.length * lineStep;
    const footerStartY = cardFrame.y + cardFrame.height - 22 - totalFooterH;
    const lastRuleBottom =
      layout.rules.length > 0
        ? layout.rules[layout.rules.length - 1]!.box.y +
          layout.rules[layout.rules.length - 1]!.box.height
        : divider.y + divider.height;

    if (footerStartY > lastRuleBottom + 12) {
      ctx.fillStyle = palette.footerText;
      ctx.font = canvasFont(FOOTER_FONT_SIZE, fontFamily, 'normal');
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      wrappedFooter.forEach((line, idx) => {
        ctx.fillText(line.text, layout.title.x, footerStartY + idx * lineStep);
      });
    }
  }
}
