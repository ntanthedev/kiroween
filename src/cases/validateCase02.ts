// Validator for Case #02: The Other End, checking schema, cross-references, and locales.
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

function checkChronology(data: Case02Data): Case02ValidationIssue[] {
  const issues: Case02ValidationIssue[] = [];
  data.hypotheses.forEach((hyp, index) => {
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
    } else if (hyp.expectedChronology !== undefined) {
      issues.push(
        issue(
          ['hypotheses', index, 'expectedChronology'],
          `${hyp.id} does not require chronology so expectedChronology must be omitted`,
        ),
      );
    }
  });
  return issues;
}

function checkCase02Locales(data: Case02Data, locales: Locales): Case02ValidationIssue[] {
  const issues: Case02ValidationIssue[] = [];
  const dictionaries = { vi: locales.vi, en: locales.en } as const;
  const languageOf = { vi: 'VI', en: 'EN' } as const;

  for (const { key, languages } of requiredCase02TextKeys(data)) {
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
      } else if (isPlaceholderText(text)) {
        issues.push(issue(path, `Placeholder text in ${language} text for ${key}`));
      }
    }
  }
  return issues;
}

export type ValidateCase02Data = (data: unknown, locales?: Locales) => Case02ValidationResult;

export const validateCase02Data: ValidateCase02Data = (data, locales = case02Locales) => {
  const parsed = Case02DataSchema.safeParse(data);
  if (parsed.success) {
    const issues = [
      ...checkSharedEvidenceSets(parsed.data),
      ...checkChronology(parsed.data),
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
