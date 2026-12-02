// The single choke point that turns candidate Case_Data into the
// Validation_Result the Engine consumes (R1.16). Runs outside the Engine.
import type { ValidationIssue, ValidationResult } from '../engine/state';
import type { Locales } from '../locales';
import { CaseDataSchema } from './schema';

export type ValidateCaseData = (data: unknown, locales: Locales) => ValidationResult;

/**
 * Checks `data` against `CaseDataSchema` and maps each Zod issue to
 * `{ path, message }`, with `path` naming the offending field (R1.4, R1.8).
 *
 * The cross-reference checks and the locale coverage checks are not run yet:
 * they arrive in case-engine task 5.3, which is also when `locales` is first
 * read. The two-argument type is fixed now so callers do not change then.
 */
export const validateCaseData: ValidateCaseData = (data) => {
  const parsed = CaseDataSchema.safeParse(data);
  if (parsed.success) return { ok: true, data: parsed.data };
  const issues: ValidationIssue[] = parsed.error.issues.map((issue) => ({
    path: issue.path.map((segment) => (typeof segment === 'symbol' ? segment.toString() : segment)),
    message: issue.message,
  }));
  return { ok: false, issues };
};
