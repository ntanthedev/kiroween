// Validator for Case #02: The Other End, checking schema, cross-references, and locales (R1.1-R1.10, R18.1-R18.7).
import {
  requiredCase02TextKeys,
  type Case02Data,
  type Case02ValidationIssue,
  type Case02ValidationResult,
} from '../engine/case02';
import type { Locales } from '../locales';
import { case02En } from '../locales/case02.en';
import { case02Vi } from '../locales/case02.vi';
import { Case02DataSchema } from './case02Schema';
import { isPlaceholderText } from './crossref';

export const case02Locales: Locales = {
  vi: case02Vi,
  en: case02En,
};

type Path = (string | number)[];
const issue = (path: Path, message: string): Case02ValidationIssue => ({ path, message });

function toSeconds(time: string): number {
  const parts = time.split(':').map((p) => Number(p));
  const h = parts[0] ?? 0;
  const m = parts[1] ?? 0;
  const s = parts[2] ?? 0;
  return h * 3600 + m * 60 + s;
}

function checkTimelineAndWires(data: Case02Data): Case02ValidationIssue[] {
  const issues: Case02ValidationIssue[] = [];

  if (data.outgoingCallDuration !== '26m 18s') {
    issues.push(
      issue(['outgoingCallDuration'], 'outgoingCallDuration must equal "26m 18s"'),
    );
  }

  if (!data.remoteSessionExactTime.startsWith(`${data.remoteSessionTime}:`)) {
    issues.push(
      issue(
        ['remoteSessionExactTime'],
        'remoteSessionExactTime must match remoteSessionTime HH:MM prefix',
      ),
    );
  }

  const orderedPoints: ReadonlyArray<{ readonly path: Path; readonly seconds: number }> = [
    { path: ['preCallStartTime'], seconds: toSeconds(data.preCallStartTime) },
    { path: ['outgoingCallTime'], seconds: toSeconds(data.outgoingCallTime) },
    { path: ['remoteSessionTime'], seconds: toSeconds(data.remoteSessionTime) },
    { path: ['remoteSessionExactTime'], seconds: toSeconds(data.remoteSessionExactTime) },
    { path: ['wireTransfers', 0, 'time'], seconds: toSeconds(data.wireTransfers[0].time) },
    { path: ['wireTransfers', 1, 'time'], seconds: toSeconds(data.wireTransfers[1].time) },
    { path: ['fraudAlertSmsTime'], seconds: toSeconds(data.fraudAlertSmsTime) },
    { path: ['emilyCallTime'], seconds: toSeconds(data.emilyCallTime) },
    { path: ['presentTime'], seconds: toSeconds(data.presentTime) },
  ];

  for (let i = 1; i < orderedPoints.length; i += 1) {
    const prev = orderedPoints[i - 1]!;
    const curr = orderedPoints[i]!;
    if (curr.seconds <= prev.seconds) {
      issues.push(
        issue(
          curr.path,
          `Timestamp at ${curr.path.join('.')} must strictly follow ${prev.path.join('.')}`,
        ),
      );
    }
  }

  const wireSum = data.wireTransfers[0].amountUsd + data.wireTransfers[1].amountUsd;
  if (wireSum !== data.lossAmountUsd) {
    issues.push(
      issue(
        ['wireTransfers'],
        `Wire transfer sum (${wireSum}) must equal lossAmountUsd (${data.lossAmountUsd})`,
      ),
    );
  }

  return issues;
}

function checkSharedEvidenceSets(data: Case02Data): Case02ValidationIssue[] {
  const issues: Case02ValidationIssue[] = [];
  const firstWithSet = new Map<string, string>();
  data.hypotheses.forEach((hyp, index) => {
    const set = [...new Set(hyp.requiredEvidence)].sort().join('+');
    const first = firstWithSet.get(set);
    if (first === undefined) {
      firstWithSet.set(set, hyp.id);
    } else {
      issues.push(
        issue(
          ['hypotheses', index, 'requiredEvidence'],
          `${hyp.id} has the same requiredEvidence set as ${first}`,
        ),
      );
    }
  });
  return issues;
}

function checkHypothesesAndChoices(data: Case02Data): Case02ValidationIssue[] {
  const issues: Case02ValidationIssue[] = [];
  const expectedVerdicts = {
    H1: 'REFUTED',
    H2: 'SUPPORTED',
    H3: 'INSUFFICIENT',
  } as const;

  data.hypotheses.forEach((hyp, index) => {
    const expectedVerdict = expectedVerdicts[hyp.id];
    if (hyp.expectedVerdict !== expectedVerdict) {
      issues.push(
        issue(
          ['hypotheses', index, 'expectedVerdict'],
          `${hyp.id} expectedVerdict must equal ${expectedVerdict}`,
        ),
      );
    }

    if (hyp.requiresChronology) {
      if (hyp.expectedChronology === undefined) {
        issues.push(
          issue(
            ['hypotheses', index, 'expectedChronology'],
            `${hyp.id} requires chronology so expectedChronology must be defined`,
          ),
        );
        return;
      }
      const [first, second] = hyp.expectedChronology;
      if (first === second) {
        issues.push(
          issue(
            ['hypotheses', index, 'expectedChronology'],
            `${hyp.id} expectedChronology entries must be distinct`,
          ),
        );
      }
      if (!hyp.requiredEvidence.includes(first) || !hyp.requiredEvidence.includes(second)) {
        issues.push(
          issue(
            ['hypotheses', index, 'expectedChronology'],
            `${hyp.id} expectedChronology must reference requiredEvidence`,
          ),
        );
      }
      if (hyp.id === 'H2' && (first !== 'E3' || second !== 'E4')) {
        issues.push(
          issue(
            ['hypotheses', index, 'expectedChronology'],
            'H2 expectedChronology must equal ["E3", "E4"]',
          ),
        );
      }
    } else if (hyp.expectedChronology !== undefined) {
      issues.push(
        issue(
          ['hypotheses', index, 'expectedChronology'],
          `${hyp.id} does not require chronology so expectedChronology must be omitted`,
        ),
      );
    }
  });

  const expectedEasing = {
    CALL_POPUP: false,
    BOOKMARKED_SUPPORT: true,
    CALL_EMILY: true,
  } as const;

  data.povChoices.forEach((choice, index) => {
    if (choice.easesAttention !== expectedEasing[choice.id]) {
      issues.push(
        issue(
          ['povChoices', index, 'easesAttention'],
          `${choice.id} easesAttention must equal ${String(expectedEasing[choice.id])}`,
        ),
      );
    }
  });

  return issues;
}

function extractPlaceholders(text: string): string {
  const matches = text.match(/\{[a-zA-Z0-9_]+\}/g) ?? [];
  return [...new Set(matches)].sort().join(',');
}

function checkCase02Locales(data: Case02Data, locales: Locales): Case02ValidationIssue[] {
  const issues: Case02ValidationIssue[] = [];
  const dictionaries = { vi: locales.vi, en: locales.en } as const;
  const languageOf = { vi: 'VI', en: 'EN' } as const;

  for (const { key, languages } of requiredCase02TextKeys(data)) {
    let viTokens: string | null = null;
    let enTokens: string | null = null;

    for (const code of ['vi', 'en'] as const) {
      const language = languageOf[code];
      if (!languages.includes(language)) continue;
      const path: Path = [`${code}:${key}`];
      const dictionary = dictionaries[code];
      if (!Object.hasOwn(dictionary, key)) {
        issues.push(issue(path, `Missing ${language} text for ${key}`));
        continue;
      }
      const text = dictionary[key] ?? '';
      if (text.trim() === '') {
        issues.push(issue(path, `Empty ${language} text for ${key}`));
      } else if (text !== text.normalize('NFC')) {
        issues.push(issue(path, `Non-NFC ${language} text for ${key}`));
      } else if (isPlaceholderText(text)) {
        issues.push(issue(path, `Placeholder text in ${language} text for ${key}`));
      } else {
        const tokens = extractPlaceholders(text);
        if (code === 'vi') viTokens = tokens;
        else enTokens = tokens;
      }
    }

    if (viTokens !== null && enTokens !== null && viTokens !== enTokens) {
      issues.push(
        issue([`vi:${key}`], `Interpolation placeholder mismatch between VI and EN for ${key}`),
      );
    }
  }
  return issues;
}

export type ValidateCase02Data = (data: unknown, locales?: Locales) => Case02ValidationResult;

export const validateCase02Data: ValidateCase02Data = (data, locales = case02Locales) => {
  const parsed = Case02DataSchema.safeParse(data);
  if (parsed.success) {
    const issues = [
      ...checkTimelineAndWires(parsed.data),
      ...checkSharedEvidenceSets(parsed.data),
      ...checkHypothesesAndChoices(parsed.data),
      ...checkCase02Locales(parsed.data, locales),
    ];
    return issues.length === 0 ? { ok: true, data: parsed.data } : { ok: false, issues };
  }
  const issues: Case02ValidationIssue[] = parsed.error.issues.flatMap((zodIssue) => {
    const path = zodIssue.path.map((segment) =>
      typeof segment === 'symbol' ? segment.toString() : segment,
    );
    if (zodIssue.code === 'unrecognized_keys') {
      return zodIssue.keys.map((key) => ({
        path: [...path, key],
        message: `Unrecognized key "${key}"`,
      }));
    }
    return [{ path, message: zodIssue.message }];
  });
  return { ok: false, issues };
};
