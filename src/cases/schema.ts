// Zod 4 schema for Case_Data (design "Case_Data schema and cross-reference").
// It checks shape, enums, PIN format, link protocol and link count. The
// cross-reference and locale checks run after it (case-engine task 5.3).
import { z } from 'zod';
import { CHOICE_IDS, CLUE_IDS, DED_IDS, OBJ_IDS, OUTCOMES, SKILL_TAGS } from '../engine/ids';

const clue = z.strictObject({
  id: z.enum(CLUE_IDS),
  sourceObject: z.enum(OBJ_IDS), // OBJ_01..OBJ_05 only: OBJ_06 holds no clue (R1.3)
  skillTag: z.enum(SKILL_TAGS), // R1.4
});

const deduction = z.strictObject({
  id: z.enum(DED_IDS),
  // At least two entries (R1.12). Distinctness is a cross-reference check.
  requiredClues: z.array(z.enum(CLUE_IDS)).min(2),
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
  clues: z.array(clue),
  deductions: z.array(deduction),
  flashbackChoices: z.array(choice),
  // `z.url` parses with `new URL()`, so a relative link or an `http` link fails (R1.8).
  newsLinks: z.array(z.url({ protocol: /^https$/ })).length(2), // R1.9
});
