// Zod 4 strict schema for Case #02: The Other End (R1.1-R1.9).
import { z } from 'zod';
import {
  CASE02_EVIDENCE_IDS,
  CASE02_FORENSIC_TOOLS,
  CASE02_HINT_OBJ_IDS,
  CASE02_HYPOTHESIS_IDS,
  CASE02_ID,
  CASE02_PILLAR_IDS,
  CASE02_POV_CHOICES,
  CASE02_VERDICTS,
} from '../engine/case02';

export const CASE02_FTC_URL =
  'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams' as const;

const HH_MM_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const HH_MM_SS_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/;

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
    ids.forEach((id, index) => {
      if (seen.has(id) && !reported.has(id)) {
        reported.add(id);
        ctx.addIssue({ code: 'custom', message: `Repeated ${label} ${id}`, path: [index] });
      }
      seen.add(id);
    });
  };
}

const wire01Schema = z.strictObject({
  id: z.literal('WIRE_01'),
  time: z.string().regex(HH_MM_REGEX, 'Expected HH:MM time'),
  amountUsd: z.number().int().positive(),
});

const wire02Schema = z.strictObject({
  id: z.literal('WIRE_02'),
  time: z.string().regex(HH_MM_REGEX, 'Expected HH:MM time'),
  amountUsd: z.number().int().positive(),
});

const evidenceSchema = z.strictObject({
  id: z.enum(CASE02_EVIDENCE_IDS),
  sourceObjects: z
    .array(z.enum(CASE02_HINT_OBJ_IDS))
    .min(1)
    .superRefine(noRepeatedValues('sourceObject')),
  forensicTool: z.enum(CASE02_FORENSIC_TOOLS),
  pillarTag: z.enum(CASE02_PILLAR_IDS),
});

const hypothesisSchema = z.strictObject({
  id: z.enum(CASE02_HYPOTHESIS_IDS),
  expectedVerdict: z.enum(CASE02_VERDICTS),
  requiredEvidence: z
    .tuple([z.enum(CASE02_EVIDENCE_IDS), z.enum(CASE02_EVIDENCE_IDS)])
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
  presentTime: z.string().regex(HH_MM_REGEX, 'Expected HH:MM time'),
  preCallStartTime: z.string().regex(HH_MM_REGEX, 'Expected HH:MM time'),
  outgoingCallTime: z.string().regex(HH_MM_REGEX, 'Expected HH:MM time'),
  outgoingCallDuration: z.string().min(1),
  remoteSessionTime: z.string().regex(HH_MM_REGEX, 'Expected HH:MM time'),
  remoteSessionExactTime: z.string().regex(HH_MM_SS_REGEX, 'Expected HH:MM:SS time'),
  fraudAlertSmsTime: z.string().regex(HH_MM_REGEX, 'Expected HH:MM time'),
  emilyCallTime: z.string().regex(HH_MM_REGEX, 'Expected HH:MM time'),
  lossAmountUsd: z.literal(48500),
  wireTransfers: z.tuple([wire01Schema, wire02Schema]),
  evidences: z.array(evidenceSchema).superRefine(eachIdOnce(CASE02_EVIDENCE_IDS)),
  hypotheses: z.array(hypothesisSchema).superRefine(eachIdOnce(CASE02_HYPOTHESIS_IDS)),
  povChoices: z.array(povChoiceSchema).superRefine(eachIdOnce(CASE02_POV_CHOICES)),
  ftcResourceUrl: z
    .url({ protocol: /^https$/ })
    .refine((url) => url === CASE02_FTC_URL, {
      message: `ftcResourceUrl must equal ${CASE02_FTC_URL}`,
    }),
});
