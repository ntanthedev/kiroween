// Feature: case-engine, Property 17: Schema round trip and mutation rejection
// Validating, serializing to JSON and validating again returns an equal value.
// Generated mutations of the Case #01 data and Locale_Text are rejected with the
// offending field, key or Language named: duplicate ID, unknown clue reference,
// sourceObject OBJ_06 or unknown object, duplicate requiredClues set,
// requiredClues with fewer than two or repeated IDs, missing or extra clue,
// Conclusion or choice ID, caseId differing from the Case_Catalog, bad PIN, bad
// skillTag or outcome, non-https or relative news link, equal or misordered
// scoreDelta, a missing VI or EN entry of a required key (including any of the
// 11 "what you did" lines, and the EN-only label), and a required entry that is
// empty, whitespace-only, TODO or Lorem Ipsum.
//
// **Validates: Requirements 1.3, 1.4, 1.5, 1.7, 1.8, 1.10, 1.11, 1.12, 1.13, 1.14, 19.3, 19.7**
//
// How the test works:
//
// - `caseMutationArb` (src/cases/__fixtures__/mutations.ts) draws one mutation
//   of one kind. A mutation says which dotted path the rejection must name
//   (`clues.3.sourceObject`, `deductions.2.requiredClues`, `caseId`,
//   `en:clue.CLUE_03.summary`, ...) and which words its message must contain.
//   The property passes only if validation is rejected AND an issue at exactly
//   that path carries those words.
// - A separate example samples the generator and fails if a mutation kind never
//   appears, so a broken `fc.oneof` cannot leave a rule untested.
// - The round trip draws valid Case_Data that differs from `case01` in the
//   fields the schema leaves free, validates it, serializes the accepted value
//   to JSON and validates the parsed copy.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { locales } from '../../locales';
import {
  MUTATION_KINDS,
  caseMutationArb,
  draftOf,
  keyLanguagePairs,
  validCaseArb,
  withEntry,
} from '../__fixtures__/mutations';
import { validateCaseData } from '../index';

describe('Property 17: schema round trip and mutation rejection', () => {
  test.prop([caseMutationArb], { numRuns: 500 })(
    'a mutated Case_Data or Locale_Text is rejected and the issue names the field, key or Language',
    (mutation) => {
      const result = validateCaseData(mutation.data, mutation.locales);
      expect(result.ok, `${mutation.kind} was accepted`).toBe(false);
      if (result.ok) return;
      const named = result.issues.find(
        (issue) =>
          issue.path.join('.') === mutation.path && mutation.mentions.every((word) => issue.message.includes(word)),
      );
      expect(
        named,
        `${mutation.kind}: no issue at ${mutation.path} mentioning ${JSON.stringify(mutation.mentions)}; got ${JSON.stringify(result.issues.slice(0, 5))}`,
      ).toBeDefined();
    },
  );

  test.prop([validCaseArb], { numRuns: 200 })(
    'accepted Case_Data serialized to JSON and validated again is equal',
    (draft) => {
      const first = validateCaseData(draft, locales);
      expect(first.ok, JSON.stringify(first)).toBe(true);
      if (!first.ok) return;
      const second = validateCaseData(JSON.parse(JSON.stringify(first.data)), locales);
      expect(second).toEqual({ ok: true, data: first.data });
    },
  );

  it('round-trips the production Case #01 data', () => {
    const first = validateCaseData(draftOf(), locales);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(validateCaseData(JSON.parse(JSON.stringify(first.data)), locales)).toEqual(first);
  });

  it('generates every mutation kind', () => {
    const seen = new Set(fc.sample(caseMutationArb, { numRuns: 1500, seed: 17 }).map((m) => m.kind));
    expect([...seen].sort()).toEqual([...MUTATION_KINDS].sort());
  });

  it('rejects a missing and a blank entry of every required key in every Language that requires it', () => {
    // 118 VI keys and 120 EN keys, including the 11 "what you did" lines and the EN-only label.
    expect(keyLanguagePairs).toHaveLength(238);
    for (const { key, language, code } of keyLanguagePairs) {
      for (const value of [undefined, '  ']) {
        const result = validateCaseData(draftOf(), withEntry(code, key, value));
        expect(result.ok, `${code}:${key}`).toBe(false);
        if (result.ok) continue;
        const named = result.issues.filter((i) => i.path.join('.') === `${code}:${key}`);
        expect(named, `${code}:${key}`).toHaveLength(1);
        expect(named[0]!.message).toContain(language);
        expect(named[0]!.message).toContain(key);
      }
    }
    // The EN-only label has no VI entry to remove or require.
    expect(keyLanguagePairs.some((p) => p.code === 'vi' && p.key.endsWith('.languageNote'))).toBe(false);
  });
});
