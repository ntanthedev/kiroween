// Pure 1080 x 1920 Family Rule Card text layout (R14.1, R14.4, Property 11,
// task 13.1). Normalizes whitespace, wraps words to fit the available width,
// keeps rule text at >= 40 px, and splits a word only when that single word
// alone is wider than a line (with split pieces concatenating back to the word).

export const RULE_CARD_WIDTH = 1080;
export const RULE_CARD_HEIGHT = 1920;
export const MIN_RULE_FONT_SIZE = 40;

export type TextWeight = 'normal' | 'bold';

/**
 * Positive width measurement for a single line of text at `fontSize` px.
 * Callers that distinguish regular vs bold metrics can inspect `weight`.
 */
export type TextMeasure = (text: string, fontSize: number, weight?: TextWeight) => number;

export type LayoutCardInput = {
  readonly title: string;
  readonly rules: readonly string[];
  readonly width?: number;
  readonly height?: number;
  readonly measure: TextMeasure;
};

export type WrappedLine = {
  readonly text: string;
  readonly width: number;
  /** True when this line continues a single overlong word split from the previous line. */
  readonly continuesWord: boolean;
};

export type PositionedLine = WrappedLine & {
  readonly x: number;
  readonly y: number;
};

export type Rect = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export type TitleBlockLayout = {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly maxWidth: number;
  readonly x: number;
  readonly y: number;
  readonly lines: readonly PositionedLine[];
};

export type RuleBlockLayout = {
  /** 1-based rule number shown in the badge. */
  readonly index: number;
  readonly box: Rect;
  readonly badge: Rect;
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly maxWidth: number;
  readonly lines: readonly PositionedLine[];
};

export type RuleCardLayout = {
  readonly width: number;
  readonly height: number;
  readonly cardFrame: Rect;
  readonly title: TitleBlockLayout;
  readonly divider: Rect;
  readonly rules: readonly RuleBlockLayout[];
  readonly contentBottom: number;
  readonly fitsVertically: boolean;
};

// Candidate sizes stepped down only when vertical height needs more room,
// never dropping below MIN_RULE_FONT_SIZE (40 px).
const SIZE_CANDIDATES: readonly { readonly title: number; readonly rule: number }[] = [
  { title: 60, rule: 48 },
  { title: 58, rule: 46 },
  { title: 56, rule: 44 },
  { title: 52, rule: 42 },
  { title: 48, rule: 40 },
  { title: 44, rule: 40 },
  { title: 40, rule: 40 },
];

const OUTER_MARGIN = 48;
const CARD_PADDING_X = 48;
const CARD_PADDING_TOP = 72;
const CARD_PADDING_BOTTOM = 64;
const TITLE_TO_DIVIDER_GAP = 32;
const DIVIDER_HEIGHT = 4;
const DIVIDER_TO_RULES_GAP = 48;
const RULE_PADDING_X = 40;
const RULE_PADDING_TOP = 32;
const RULE_PADDING_BOTTOM = 36;
const BADGE_WIDTH = 64;
const BADGE_HEIGHT = 48;
const BADGE_TO_TEXT_GAP = 20;
const MIN_RULE_GAP = 28;
const MAX_RULE_GAP = 56;

const graphemeSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;

/** Trim leading/trailing whitespace and collapse any internal whitespace run to a single space. */
export function normalizeWhitespace(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

/**
 * Split a word into user-perceived grapheme clusters so an overlong Vietnamese
 * word is never broken between a base letter and its combining diacritic mark.
 */
function splitGraphemes(word: string): string[] {
  if (graphemeSegmenter !== null) {
    return Array.from(graphemeSegmenter.segment(word), (part) => part.segment);
  }
  return Array.from(word);
}

/**
 * Reconstruct the normalized text from wrapped lines: normal wrapped lines join
 * with a single space, while continuation lines of a split overlong word join
 * directly with no added space.
 */
export function joinWrappedLines(lines: readonly WrappedLine[]): string {
  let result = '';
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    if (i === 0) {
      result = line.text;
    } else if (line.continuesWord) {
      result += line.text;
    } else {
      result += ` ${line.text}`;
    }
  }
  return result;
}

/**
 * Wrap normalized text into lines fitting `maxWidth`. Words are kept intact
 * unless a single word alone exceeds `maxWidth`, in which case it is split on
 * grapheme boundaries into pieces that concatenate back to the exact word.
 */
export function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number,
  measure: TextMeasure,
  weight: TextWeight = 'normal',
): WrappedLine[] {
  const normalized = normalizeWhitespace(text);
  if (normalized === '') return [];

  const words = normalized.split(' ');
  const lines: WrappedLine[] = [];
  let currentText = '';
  let currentWidth = 0;
  let currentContinues = false;

  const flushCurrent = (): void => {
    if (currentText !== '') {
      lines.push({ text: currentText, width: currentWidth, continuesWord: currentContinues });
      currentText = '';
      currentWidth = 0;
      currentContinues = false;
    }
  };

  for (const word of words) {
    if (currentText !== '') {
      const candidate = `${currentText} ${word}`;
      const candidateWidth = measure(candidate, fontSize, weight);
      if (candidateWidth <= maxWidth) {
        currentText = candidate;
        currentWidth = candidateWidth;
        continue;
      }
      flushCurrent();
    }

    const wordWidth = measure(word, fontSize, weight);
    if (wordWidth <= maxWidth) {
      currentText = word;
      currentWidth = wordWidth;
      currentContinues = false;
      continue;
    }

    // Single word alone exceeds maxWidth: split on grapheme boundaries.
    const clusters = splitGraphemes(word);
    let piece = clusters[0]!;
    let pieceWidth = measure(piece, fontSize, weight);
    let isFirstPiece = true;

    for (let i = 1; i < clusters.length; i += 1) {
      const nextPiece = piece + clusters[i]!;
      const nextWidth = measure(nextPiece, fontSize, weight);
      if (nextWidth <= maxWidth) {
        piece = nextPiece;
        pieceWidth = nextWidth;
      } else {
        lines.push({ text: piece, width: pieceWidth, continuesWord: !isFirstPiece });
        piece = clusters[i]!;
        pieceWidth = measure(piece, fontSize, weight);
        isFirstPiece = false;
      }
    }

    currentText = piece;
    currentWidth = pieceWidth;
    currentContinues = !isFirstPiece;
  }

  flushCurrent();
  return lines;
}

function layoutAtSize(
  title: string,
  rules: readonly string[],
  width: number,
  height: number,
  measure: TextMeasure,
  titleFontSize: number,
  ruleFontSize: number,
): RuleCardLayout {
  const outerMargin = Math.min(OUTER_MARGIN, Math.floor(width * 0.05));
  const cardX = outerMargin;
  const cardY = outerMargin;
  const cardWidth = Math.max(1, width - outerMargin * 2);
  const cardHeight = Math.max(1, height - outerMargin * 2);

  const cardPadX = Math.min(CARD_PADDING_X, Math.floor(cardWidth * 0.06));
  const contentX = cardX + cardPadX;
  const contentWidth = Math.max(1, cardWidth - cardPadX * 2);

  const rulePadX = Math.min(RULE_PADDING_X, Math.floor(contentWidth * 0.06));
  const ruleTextWidth = Math.max(1, contentWidth - rulePadX * 2);

  const titleLineHeight = Math.round(titleFontSize * 1.28);
  const ruleLineHeight = Math.round(ruleFontSize * 1.36);

  const titleWrapped = wrapText(title, contentWidth, titleFontSize, measure, 'bold');
  const titleY = cardY + CARD_PADDING_TOP;
  const titleLines: PositionedLine[] = titleWrapped.map((line, index) => ({
    ...line,
    x: contentX,
    y: titleY + index * titleLineHeight,
  }));
  const titleHeight = titleLines.length * titleLineHeight;

  const dividerY = titleY + titleHeight + (titleLines.length > 0 ? TITLE_TO_DIVIDER_GAP : 0);
  const divider: Rect = {
    x: contentX,
    y: dividerY,
    width: contentWidth,
    height: DIVIDER_HEIGHT,
  };

  const wrappedRules = rules.map((rule) => wrapText(rule, ruleTextWidth, ruleFontSize, measure, 'normal'));
  const boxHeights = wrappedRules.map(
    (lines) =>
      RULE_PADDING_TOP +
      BADGE_HEIGHT +
      BADGE_TO_TEXT_GAP +
      Math.max(1, lines.length) * ruleLineHeight +
      RULE_PADDING_BOTTOM,
  );

  const rulesStartY = dividerY + DIVIDER_HEIGHT + DIVIDER_TO_RULES_GAP;
  const totalBoxesHeight = boxHeights.reduce((sum, h) => sum + h, 0);
  const availableRulesHeight = cardY + cardHeight - CARD_PADDING_BOTTOM - rulesStartY;
  const gapCount = Math.max(0, rules.length - 1);

  const ruleGap =
    gapCount === 0
      ? 0
      : Math.max(
          MIN_RULE_GAP,
          Math.min(MAX_RULE_GAP, Math.floor((availableRulesHeight - totalBoxesHeight) / gapCount)),
        );

  let cursorY = rulesStartY;
  const ruleBlocks: RuleBlockLayout[] = wrappedRules.map((lines, idx) => {
    const boxHeight = boxHeights[idx]!;
    const box: Rect = {
      x: contentX,
      y: cursorY,
      width: contentWidth,
      height: boxHeight,
    };
    const badge: Rect = {
      x: contentX + rulePadX,
      y: cursorY + RULE_PADDING_TOP,
      width: BADGE_WIDTH,
      height: BADGE_HEIGHT,
    };
    const textStartX = contentX + rulePadX;
    const textStartY = badge.y + badge.height + BADGE_TO_TEXT_GAP;
    const positionedLines: PositionedLine[] = lines.map((line, lineIndex) => ({
      ...line,
      x: textStartX,
      y: textStartY + lineIndex * ruleLineHeight,
    }));

    cursorY += boxHeight + (idx < rules.length - 1 ? ruleGap : 0);

    return {
      index: idx + 1,
      box,
      badge,
      fontSize: ruleFontSize,
      lineHeight: ruleLineHeight,
      maxWidth: ruleTextWidth,
      lines: positionedLines,
    };
  });

  const contentBottom = rules.length > 0 ? cursorY + CARD_PADDING_BOTTOM : dividerY + DIVIDER_HEIGHT + CARD_PADDING_BOTTOM;
  const fitsVertically = contentBottom <= cardY + cardHeight;

  return {
    width,
    height,
    cardFrame: { x: cardX, y: cardY, width: cardWidth, height: cardHeight },
    title: {
      fontSize: titleFontSize,
      lineHeight: titleLineHeight,
      maxWidth: contentWidth,
      x: contentX,
      y: titleY,
      lines: titleLines,
    },
    divider,
    rules: ruleBlocks,
    contentBottom,
    fitsVertically,
  };
}

/**
 * Lay out the Family Rule Card title and rules on a portrait canvas (default
 * 1080 x 1920). Steps down from the largest comfortable font size until the
 * blocks fit vertically, while always keeping rule text at >= 40 px (R14.4).
 */
export function layoutCard(input: LayoutCardInput): RuleCardLayout {
  const width = input.width ?? RULE_CARD_WIDTH;
  const height = input.height ?? RULE_CARD_HEIGHT;

  let fallback: RuleCardLayout | null = null;
  for (const candidate of SIZE_CANDIDATES) {
    const layout = layoutAtSize(
      input.title,
      input.rules,
      width,
      height,
      input.measure,
      candidate.title,
      candidate.rule,
    );
    if (layout.fitsVertically) return layout;
    fallback = layout;
  }

  return fallback!;
}
