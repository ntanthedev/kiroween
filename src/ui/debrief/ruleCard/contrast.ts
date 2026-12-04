// WCAG 2.1 contrast-ratio calculation and the Family Rule Card palette
// (R14.4, design "Rule Card", task 13.1). Pure TypeScript, zero DOM/network.

/** Minimum WCAG 2.1 contrast ratio required for Rule Card text (R14.4). */
export const MIN_CONTRAST_RATIO = 4.5;

export type Rgb = {
  readonly r: number;
  readonly g: number;
  readonly b: number;
};

/**
 * Colours for the 1080 x 1920 Family Rule Card, matching the archival dossier
 * look of the Debrief screen while keeping every text/background pair well
 * above the 4.5:1 WCAG AA requirement.
 */
export type RuleCardPalette = {
  readonly background: string;
  readonly cardBackground: string;
  readonly ruleBackground: string;
  readonly border: string;
  readonly accent: string;
  readonly badgeBackground: string;
  readonly badgeText: string;
  readonly titleText: string;
  readonly ruleText: string;
};

export const RULE_CARD_PALETTE: RuleCardPalette = Object.freeze({
  background: '#0c1212',
  cardBackground: '#121b1a',
  ruleBackground: '#17211f',
  border: '#a68b60',
  accent: '#d4b47c',
  badgeBackground: '#d4b47c',
  badgeText: '#0c1212',
  titleText: '#f5eedf',
  ruleText: '#f5eedf',
});

const SHORT_HEX = /^#([0-9a-f]{3})$/i;
const LONG_HEX = /^#([0-9a-f]{6})$/i;

/** Parse a `#RGB` or `#RRGGBB` sRGB hex colour into 8-bit channels. */
export function parseHexColor(hex: string): Rgb {
  const trimmed = hex.trim();
  const shortMatch = SHORT_HEX.exec(trimmed);
  if (shortMatch !== null) {
    const digits = shortMatch[1]!;
    return {
      r: Number.parseInt(digits[0]! + digits[0]!, 16),
      g: Number.parseInt(digits[1]! + digits[1]!, 16),
      b: Number.parseInt(digits[2]! + digits[2]!, 16),
    };
  }
  const longMatch = LONG_HEX.exec(trimmed);
  if (longMatch !== null) {
    const digits = longMatch[1]!;
    return {
      r: Number.parseInt(digits.slice(0, 2), 16),
      g: Number.parseInt(digits.slice(2, 4), 16),
      b: Number.parseInt(digits.slice(4, 6), 16),
    };
  }
  throw new Error(`Invalid hex color: "${hex}"`);
}

function linearizeChannel(channel8Bit: number): number {
  const srgb = channel8Bit / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.1 relative luminance in `[0, 1]`. */
export function relativeLuminance(rgb: Rgb): number {
  return (
    0.2126 * linearizeChannel(rgb.r) +
    0.7152 * linearizeChannel(rgb.g) +
    0.0722 * linearizeChannel(rgb.b)
  );
}

/** WCAG 2.1 contrast ratio in `[1, 21]` between two hex colours. */
export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(parseHexColor(foregroundHex));
  const l2 = relativeLuminance(parseHexColor(backgroundHex));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
