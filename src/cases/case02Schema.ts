// Zod 4 schema for Case #02: The Other End.
import { z } from 'zod';
import {
  CASE02_EVIDENCE_IDS,
  CASE02_HYPOTHESIS_IDS,
  CASE02_ID,
  CASE02_OBJ_IDS,
  CASE02_POV_CHOICES,
  CASE02_VERDICTS,
} from '../engine/case02';

export const CASE02_FTC_URL =
  'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams' as const;

type WithId = { readonly id: string };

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

function noRepeatedValues(label: string) {
  return (ids: readonly string[], ctx: z.core.$RefinementCtx<readonly string[]>): void => {
    const seen = new Set<string>();
    const reported = new Set<string>();
    for (const id of ids) {
      if (seen.has(id) && !reported.has(id)) {
        reported.add(id);
        ctx.addIssue({ code: 'custom', message: `Repeated ${label} ${id}` });
      }
      seen.add(id);
    }
  };
}

const evidenceSchema = z.strictObject({
  id: z.enum(CASE02_EVIDENCE_IDS),
  sourceObjects: z.array(z.enum(CASE02_OBJ_IDS)).min(1).superRefine(noRepeatedValues('sourceObject')),
});

const hypothesisSchema = z.strictObject({
  id: z.enum(CASE02_HYPOTHESIS_IDS),
  expectedVerdict: z.enum(CASE02_VERDICTS),
  requiredEvidence: z
    .array(z.enum(CASE02_EVIDENCE_IDS))
    .min(2)
    .superRefine(noRepeatedValues('evidence ID')),
  requiresChronology: z.boolean(),
  expectedChronology: z
    .tuple([z.enum(CASE02_EVIDENCE_IDS), z.enum(CASE02_EVIDENCE_IDS)])
    .optional(),
});

const povChoiceSchema = z.strictObject({
  id: z.enum(CASE02_POV_CHOICES),
  easesAttention: z.boolean(),
});

export const Case02DataSchema = z.strictObject({
  caseId: z.literal(CASE02_ID),
  devTitle: z.string().min(1).optional(),
  lossAmountUsd: z.literal(48500),
  outgoingCallTime: z.literal('19:14'),
  remoteSessionTime: z.literal('19:22'),
  evidences: z.array(evidenceSchema).superRefine(eachIdOnce(CASE02_EVIDENCE_IDS)),
  hypotheses: z.array(hypothesisSchema).superRefine(eachIdOnce(CASE02_HYPOTHESIS_IDS)),
  povChoices: z.array(povChoiceSchema).superRefine(eachIdOnce(CASE02_POV_CHOICES)),
  ftcResourceUrl: z
    .url({ protocol: /^https$/ })
    .refine((url) => url === CASE02_FTC_URL, {
      message: `ftcResourceUrl must equal ${CASE02_FTC_URL}`,
    }),
});
