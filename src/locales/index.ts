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
