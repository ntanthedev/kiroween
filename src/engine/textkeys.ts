// Text_Key type and per-ID key builders (design "Text_Key scheme", R19.2).
//
// A Text_Key is a dot-namespaced, language-neutral string: no Language code and
// no translated wording in any segment. The engine exposes only Text_Keys and
// holds no Locale_Text (R2.8); wording lives in `src/locales`.
//
// `requiredTextKeys(caseData)` (task 5.1) will be added to this file and reaches
// the public API through the `export * from './textkeys'` in `src/engine/index.ts`.
import type { CaseId } from './catalog';
import type { ClueId } from './ids';

export type TextKey = string;

/** `clue.<ID>.title` (R1.15). */
export const clueTitleKey = (id: ClueId): TextKey => `clue.${id}.title`;

/** `clue.<ID>.summary` (R1.15). */
export const clueSummaryKey = (id: ClueId): TextKey => `clue.${id}.summary`;

/** `case.<caseId>.title`, one per Case_Catalog entry (R1.18). */
export const caseTitleKey = (caseId: CaseId): TextKey => `case.${caseId}.title`;
