// Cross-reference and locale coverage checks on Case_Data that already passed
// the Zod schema (design "Case_Data schema and cross-reference"). Runs outside
// the Engine, which takes only the Validation_Result (R1.16).
//
// Design checks 1 and 2 (each clue, Conclusion and choice ID present exactly
// once; no repeated clue in a `requiredClues` list; a `requiredClues` member
// always names a defined clue because the clue list holds every clue) are
// enforced by `schema.ts` since task 3.7, so they are not repeated here. This
// file holds checks 3 to 6.
//
// Each issue's `path` names the offending field, and `message` names the ID, key
// or Language, so an author sees what to fix. A locale issue has the single path
// segment `<language>:<Text_Key>`, for example `en:clue.CLUE_03.summary`.
import {
  CASE_CATALOG,
  OUTCOMES,
  requiredTextKeys,
  type CaseData,
  type ValidationIssue,
} from '../engine';
import type { Locales } from '../locales';

type Path = (string | number)[];

const issue = (path: Path, message: string): ValidationIssue => ({ path, message });

/** Check 3: no two Conclusions share the same `requiredClues` set, in any order (R1.3). */
function checkSharedClueSets(data: CaseData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const firstWithSet = new Map<string, string>();
  data.deductions.forEach((ded, index) => {
    const set = [...new Set(ded.requiredClues)].sort().join('+');
    const first = firstWithSet.get(set);
    if (first === undefined) {
      firstWithSet.set(set, ded.id);
    } else {
      issues.push(
        issue(['deductions', index, 'requiredClues'], `${ded.id} has the same requiredClues set as ${first}`),
      );
    }
  });
  return issues;
}

/** Check 4: the caseId is the one of the Case #01 Case_Catalog entry (R1.14). */
function checkCaseId(data: CaseData): ValidationIssue[] {
  const expected = CASE_CATALOG[0].caseId;
  return data.caseId === expected
    ? []
    : [issue(['caseId'], `caseId "${data.caseId}" must equal the Case_Catalog ID "${expected}"`)];
}

/**
 * Check 5: exactly one choice per outcome, and `scoreDelta` strictly increasing
 * from bad to neutral to best (R1.10).
 */
function checkChoices(data: CaseData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const deltas = new Map<string, number[]>();
  for (const choice of data.flashbackChoices) {
    deltas.set(choice.outcome, [...(deltas.get(choice.outcome) ?? []), choice.scoreDelta]);
  }
  for (const outcome of OUTCOMES) {
    const count = deltas.get(outcome)?.length ?? 0;
    if (count !== 1) {
      issues.push(issue(['flashbackChoices'], `Expected exactly one choice with outcome ${outcome}, found ${count}`));
    }
  }
  if (issues.length > 0) return issues;
  const [bad, neutral, best] = OUTCOMES.map((outcome) => deltas.get(outcome)![0]!);
  if (!(bad! < neutral! && neutral! < best!)) {
    issues.push(
      issue(
        ['flashbackChoices'],
        `scoreDelta must increase strictly from bad to neutral to best, found ${bad}, ${neutral}, ${best}`,
      ),
    );
  }
  return issues;
}

/**
 * The placeholder markers of R1.11, both whole words in any letter case: `TODO`
 * or its plural `TODOs`, and `lorem ipsum` with any whitespace between its two
 * words. Only a letter or
 * a combining mark next to a marker makes it part of a longer word, so
 * `Mastodon`, `custodian` and `dolorem ipsum` are ordinary text, while a digit,
 * `_` or punctuation does not hide it (`TODO1`, `TODO_fix` and `TODO:` are
 * markers). Unicode-aware, so a Vietnamese letter next to `todo` also counts as
 * part of the word, whether the text is precomposed (NFC) or decomposed (NFD,
 * base letter plus combining marks).
 */
const PLACEHOLDER = /(?<![\p{L}\p{M}])(?:todos?|lorem\s+ipsum)(?![\p{L}\p{M}])/iu;

/** Whether `text` holds a placeholder marker of R1.11. */
export const isPlaceholderText = (text: string): boolean => PLACEHOLDER.test(text);

/**
 * Check 6: every Required_Key_Set key has an entry in each Language that
 * requires it, and no required entry is empty, whitespace-only, or contains
 * `TODO` as a whole word or `lorem ipsum`, in any letter case (R1.5, R1.11, R19.7).
 */
function checkLocales(data: CaseData, locales: Locales): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const dictionaries = { vi: locales.vi, en: locales.en } as const;
  const languageOf = { vi: 'VI', en: 'EN' } as const;
  for (const { key, languages } of requiredTextKeys(data)) {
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

/**
 * Checks 3 to 6 of the design over Case_Data the schema accepted. Returns every
 * issue found; an empty array means the data and the Locale_Text pass (R1.2).
 */
export function crossReferenceIssues(data: CaseData, locales: Locales): ValidationIssue[] {
  return [
    ...checkSharedClueSets(data),
    ...checkCaseId(data),
    ...checkChoices(data),
    ...checkLocales(data, locales),
  ];
}
