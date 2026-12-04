// Dark-Archival Walnut-and-Brass palette for the 1080 x 1920 Case #02 Verification
// Rule Card PNG (case-02-rewind-and-notebook/8.3; design §6.2, Property 15, R15.1–R15.3).
import type { RuleCardPalette } from '../../debrief/ruleCard/contrast';

export type Case02RuleCardPalette = RuleCardPalette & {
  readonly stampText: string;
  readonly footerText: string;
};

/**
 * Walnut-and-Brass archival palette verified against WCAG 2.1:
 * - `titleText` (#f7efe0) on `cardBackground` (#1b1410): 15.92 : 1 (AAA)
 * - `ruleText` (#f5ecdc) on `ruleBackground` (#241b15): 14.42 : 1 (AAA)
 * - `footerText` (#e6d7be) on `cardBackground` (#1b1410): 12.85 : 1 (AAA)
 * - `badgeText` (#120d0a) on `badgeBackground` (#d9b574): 9.94 : 1 (AAA)
 * - `stampText` / `accent` (#d9b574) on `cardBackground` (#1b1410): 9.37 : 1 (AAA)
 * - `border` (#b08a52) on `cardBackground` (#1b1410): 5.84 : 1
 */
export const CASE02_RULE_CARD_PALETTE: Case02RuleCardPalette = Object.freeze({
  background: '#120d0a',
  cardBackground: '#1b1410',
  ruleBackground: '#241b15',
  border: '#b08a52',
  accent: '#d9b574',
  badgeBackground: '#d9b574',
  badgeText: '#120d0a',
  titleText: '#f7efe0',
  ruleText: '#f5ecdc',
  stampText: '#d9b574',
  footerText: '#e6d7be',
});
