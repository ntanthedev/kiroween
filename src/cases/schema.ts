// Zod 4 schema for Case_Data (design "Case_Data schema and cross-reference").
// It checks shape, enums, PIN format, link protocol and link count, and that
// the clue, Conclusion and choice IDs are each present exactly once and that no
// `requiredClues` list repeats a clue. The remaining cross-reference checks
// (shared `requiredClues` sets, caseId, choice order) and the locale checks run
// after it (case-engine task 5.3).
import { z } from 'zod';
import { CHOICE_IDS, CLUE_IDS, DED_IDS, OBJ_IDS, OUTCOMES, SKILL_TAGS } from '../engine/ids';

type WithId = { readonly id: string };

/**
 * Requires an array to hold each ID of `expected` exactly once, so an empty or
 * short array is rejected instead of reaching `createEngine` (R1.3, R1.13). A
 * missing ID is reported on the array and a repeated ID on that entry's `id`,
 * each message naming the ID. An ID outside `expected` is already rejected by
 * the entry's `z.enum`. Zod skips this check when an entry failed to parse.
 */
function eachIdOnce(expected: readonly string[]) {
  return (items: readonly WithId[], ctx: z.core.$RefinementCtx<readonly WithId[]>): void => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      if (seen.has(item.id)) {
        ctx.addIssue({ code: 'custom', message: `Duplicate ID ${item.id}`, path: [index, 'id'] });
      }
      seen.add(item.id);
    });
    for (const id of expected) {
      if (!seen.has(id)) ctx.addIssue({ code: 'custom', message: `Missing ID ${id}` });
    }
  };
}

/**
 * Rejects a clue ID listed more than once in a `requiredClues` array, so a
 * "pair" Conclusion cannot quietly need a single clue (R1.12). One issue per
 * repeated ID, on the array's own path, naming the clue.
 */
function noRepeatedClue(ids: readonly string[], ctx: z.core.$RefinementCtx<readonly string[]>): void {
  const seen = new Set<string>();
  const reported = new Set<string>();
  for (const id of ids) {
    if (seen.has(id) && !reported.has(id)) {
      reported.add(id);
      ctx.addIssue({ code: 'custom', message: `Repeated clue ID ${id}` });
    }
    seen.add(id);
  }
}

const clue = z.strictObject({
  id: z.enum(CLUE_IDS),
  sourceObject: z.enum(OBJ_IDS), // OBJ_01..OBJ_05 only: OBJ_06 holds no clue (R1.3)
  skillTag: z.enum(SKILL_TAGS), // R1.4
});

const deduction = z.strictObject({
  id: z.enum(DED_IDS),
  // At least two entries, none repeated (R1.12). Because the clue list holds
  // every clue ID exactly once, an ID from `CLUE_IDS` always names a defined clue.
  requiredClues: z.array(z.enum(CLUE_IDS)).min(2).superRefine(noRepeatedClue),
});

const choice = z.strictObject({
  id: z.enum(CHOICE_IDS),
  outcome: z.enum(OUTCOMES), // R1.4
  scoreDelta: z.number().int(),
});

export const CaseDataSchema = z.strictObject({
  caseId: z.string().min(1),
  devTitle: z.string().min(1).optional(),
  phonePin: z.string().regex(/^\d{4}$/), // exactly four digits (R1.4)
  clues: z.array(clue).superRefine(eachIdOnce(CLUE_IDS)),
  deductions: z.array(deduction).superRefine(eachIdOnce(DED_IDS)),
  flashbackChoices: z.array(choice).superRefine(eachIdOnce(CHOICE_IDS)),
  // `z.url` parses with `new URL()`, so a relative link or an `http` link fails (R1.8).
  newsLinks: z.array(z.url({ protocol: /^https$/ })).length(2), // R1.9
});
