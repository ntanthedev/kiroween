// Locale_Text for both Languages. Imported by src/cases (key coverage checks),
// src/ui (rendering) and src/app; never by src/engine (R2.8).
import { en } from './en';
import { vi } from './vi';

/** The two Language dictionaries, keyed by Text_Key. */
export type Locales = {
  readonly vi: Record<string, string>;
  readonly en: Record<string, string>;
};

export { en, vi };

/** The production Locale_Text handed to `validateCaseData`. */
export const locales: Locales = { vi, en };

/**
 * The exchange rate behind the approximate USD amounts written next to VND in
 * the EN text (script section 4). Read by no engine rule; recorded so a copy
 * review can check or refresh the figures.
 *
 * 300,000,000 VND = about USD 11,500; 20,000,000 VND = about USD 770;
 * 320,000,000 VND = about USD 12,300.
 */
export const enMeta = {
  /** VND per 1 USD. */
  vndPerUsd: 25971,
  /** The date of the rate, ISO 8601. */
  rateDate: '2026-12-02',
  /** Where the rate was read. */
  rateSource: 'https://open.er-api.com/v6/latest/USD (ExchangeRate-API open access)',
} as const;
