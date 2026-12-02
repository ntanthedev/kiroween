// The single choke point that turns candidate Case_Data into the
// Validation_Result the Engine consumes (R1.16). Runs outside the Engine.
import type { ValidationIssue, ValidationResult } from '../engine/state';
import type { Locales } from '../locales';
import { crossReferenceIssues } from './crossref';
import { CaseDataSchema } from './schema';

export type ValidateCaseData = (data: unknown, locales: Locales) => ValidationResult;

/**
 * Checks `data` against `CaseDataSchema` and maps each Zod issue to
 * `{ path, message }`, with `path` naming the offending field (R1.4, R1.8). An
 * unknown key is reported once per key, with the key in `path`.
 *
 * When the schema accepts the data, the cross-reference and locale coverage
 * checks of `crossref.ts` run against `locales` (shared `requiredClues` sets,
 * caseId, one choice per outcome in score order, and a non-empty VI and EN
 * entry for every Text_Key the Required_Key_Set asks for), so `{ ok: true }`
 * means the data and the Locale_Text are both complete (R1.2, R1.5, R1.11).
 */
export const validateCaseData: ValidateCaseData = (data, locales) => {
  const parsed = CaseDataSchema.safeParse(data);
  if (parsed.success) {
    const issues = crossReferenceIssues(parsed.data, locales);
    return issues.length === 0 ? { ok: true, data: parsed.data } : { ok: false, issues };
  }
  const issues: ValidationIssue[] = parsed.error.issues.flatMap((issue) => {
    const path = issue.path.map((segment) => (typeof segment === 'symbol' ? segment.toString() : segment));
    // Zod reports an unknown key on its parent object, so `path` would not name
    // it. Emit one issue per key, with the key as the last path segment.
    if (issue.code === 'unrecognized_keys') {
      return issue.keys.map((key) => ({ path: [...path, key], message: `Unrecognized key "${key}"` }));
    }
    return [{ path, message: issue.message }];
  });
  return { ok: false, issues };
};