// Generators for Property 17 (schema round trip and mutation rejection).
//
// `caseMutationArb` draws a valid base (the Case #01 Case_Data and the
// production Locale_Text) plus one mutation of one kind (design "Generators").
// Each mutation records the one path a rejection must name, and the words (an
// ID, a key or a Language) its message must contain. `validCaseArb` draws
// different but valid Case_Data for the round trip.
import { fc } from '@fast-check/vitest';
import { CASE_CATALOG, CHOICE_IDS, CLUE_IDS, DED_IDS, OBJ_IDS, requiredTextKeys } from '../../engine';
import { locales, type Locales } from '../../locales';
import { case01 } from '../case-01';

/** Case_Data as the generator edits it: any field may be given a wrong value. */
type Draft = {
  caseId: unknown;
  devTitle?: unknown;
  phonePin: unknown;
  clues: { id: unknown; sourceObject: unknown; skillTag: unknown }[];
  deductions: { id: unknown; requiredClues: unknown[] }[];
  flashbackChoices: { id: unknown; outcome: unknown; scoreDelta: unknown }[];
  newsLinks: unknown[];
};

/** A fresh editable copy of the Case #01 Case_Data. */
export const draftOf = (): Draft => structuredClone(case01) as unknown as Draft;

/** One generated rejection case. */
export type Mutation = {
  /** The mutation kind, so a test can check every kind is generated. */
  kind: (typeof MUTATION_KINDS)[number];
  /** The candidate Case_Data, possibly with a wrong shape. */
  data: unknown;
  /** The Locale_Text handed to validation. */
  locales: Locales;
  /** The dotted path of the issue that must name the offending field, key or Language. */
  path: string;
  /** Words the message of that issue must contain (an ID, a Language, a key). */
  mentions: string[];
};

export const MUTATION_KINDS = [
  'duplicateId',
  'unknownClueReference',
  'badSourceObject',
  'duplicateRequiredSet',
  'shortRequiredClues',
  'repeatedRequiredClue',
  'missingId',
  'extraId',
  'caseIdMismatch',
  'badPin',
  'badSkillTag',
  'badOutcome',
  'badNewsLink',
  'newsLinkCount',
  'scoreDeltaOrder',
  'sharedOutcome',
  'missingLocaleEntry',
  'blankLocaleEntry',
  'placeholderLocaleEntry',
] as const;

const FIELDS = ['clues', 'deductions', 'flashbackChoices'] as const;
type Field = (typeof FIELDS)[number];
const FIELD_LENGTH: Record<Field, number> = {
  clues: case01.clues.length,
  deductions: case01.deductions.length,
  flashbackChoices: case01.flashbackChoices.length,
};
const BASE_IDS: Record<Field, readonly string[]> = {
  clues: CLUE_IDS,
  deductions: DED_IDS,
  flashbackChoices: CHOICE_IDS,
};
const EXTRA_IDS: Record<Field, readonly string[]> = {
  clues: ['CLUE_08', 'CLUE_00', 'CLUE_1', 'OBJ_01'],
  deductions: ['DED_04', 'DED_00', 'DED_1', 'CLUE_01'],
  flashbackChoices: ['CHOICE_D', 'CHOICE_0', 'CHOICE_', 'DED_01'],
};

const fieldArb = fc.constantFrom(...FIELDS);
const nat = fc.nat({ max: 1000 });

/** An index into an array of `length` entries. */
const at = (length: number, seed: number): number => seed % length;

/** Wraps a mutation of a fresh draft into a `Mutation` that keeps the production Locale_Text. */
function onData(
  kind: Mutation['kind'],
  edit: (draft: Draft) => void,
  path: string,
  mentions: string[] = [],
): Mutation {
  const draft = draftOf();
  edit(draft);
  return { kind, data: draft, locales, path, mentions };
}

/** Every (key, Language) pair of the Required_Key_Set, with the dictionary name of the Language. */
export const keyLanguagePairs = requiredTextKeys(case01).flatMap(({ key, languages }) =>
  languages.map((language) => ({ key, language, code: language === 'VI' ? ('vi' as const) : ('en' as const) })),
);
const keyLanguageArb = fc.constantFrom(...keyLanguagePairs);

/** `locales` with one entry replaced, or removed when `value` is `undefined`. */
export function withEntry(code: 'vi' | 'en', key: string, value: string | undefined): Locales {
  const copy = { ...locales[code] };
  if (value === undefined) delete copy[key];
  else copy[key] = value;
  return { ...locales, [code]: copy };
}

const duplicateId: fc.Arbitrary<Mutation> = fc
  .tuple(fieldArb, nat, nat)
  .map(([field, a, b]) => {
    const n = FIELD_LENGTH[field];
    const i = at(n, a);
    const j = (i + 1 + at(n - 1, b)) % n;
    // Entry `j` takes the ID of entry `i`; the later of the two repeats it.
    return onData(
      'duplicateId',
      (d) => {
        (d[field][j] as { id: unknown }).id = BASE_IDS[field][i];
      },
      `${field}.${Math.max(i, j)}.id`,
      [BASE_IDS[field][i]!],
    );
  });

const unknownClueReference: fc.Arbitrary<Mutation> = fc
  .tuple(nat, nat, fc.constantFrom('CLUE_99', 'CLUE_00', 'CLUE_8', 'clue_01', 'OBJ_01', ''))
  .map(([a, b, bad]) => {
    const i = at(case01.deductions.length, a);
    const j = at(case01.deductions[i]!.requiredClues.length, b);
    return onData('unknownClueReference', (d) => (d.deductions[i]!.requiredClues[j] = bad), `deductions.${i}.requiredClues.${j}`);
  });

const badSourceObject: fc.Arbitrary<Mutation> = fc
  .tuple(nat, fc.constantFrom('OBJ_06', 'OBJ_00', 'OBJ_7', 'obj_01', 'DED_01', '', 6))
  .map(([a, bad]) => {
    const i = at(case01.clues.length, a);
    return onData('badSourceObject', (d) => (d.clues[i]!.sourceObject = bad), `clues.${i}.sourceObject`);
  });

const duplicateRequiredSet: fc.Arbitrary<Mutation> = fc
  .tuple(nat, nat, nat, fc.boolean())
  .map(([a, b, rotation, reversed]) => {
    const n = case01.deductions.length;
    const i = at(n, a);
    const j = (i + 1 + at(n - 1, b)) % n;
    const source = [...case01.deductions[i]!.requiredClues];
    const turned = [...source.slice(rotation % source.length), ...source.slice(0, rotation % source.length)];
    const copy = reversed ? turned.reverse() : turned;
    // Entry `j` copies the clue set of entry `i` in another order; the later one is reported.
    return onData(
      'duplicateRequiredSet',
      (d) => {
        d.deductions[j]!.requiredClues = copy;
      },
      `deductions.${Math.max(i, j)}.requiredClues`,
      [DED_IDS[i]!, DED_IDS[j]!],
    );
  });

const shortRequiredClues: fc.Arbitrary<Mutation> = fc
  .tuple(nat, nat, fc.constantFrom(0, 1))
  .map(([a, b, keep]) => {
    const i = at(case01.deductions.length, a);
    const kept = case01.deductions[i]!.requiredClues.slice(at(case01.deductions[i]!.requiredClues.length, b)).slice(0, keep);
    return onData('shortRequiredClues', (d) => (d.deductions[i]!.requiredClues = kept), `deductions.${i}.requiredClues`);
  });

const repeatedRequiredClue: fc.Arbitrary<Mutation> = fc.tuple(nat, nat, fc.boolean()).map(([a, b, atFront]) => {
  const i = at(case01.deductions.length, a);
  const original = case01.deductions[i]!.requiredClues;
  const repeated = original[at(original.length, b)]!;
  return onData(
    'repeatedRequiredClue',
    (d) => (d.deductions[i]!.requiredClues = atFront ? [repeated, ...original] : [...original, repeated]),
    `deductions.${i}.requiredClues`,
    [repeated],
  );
});

const missingId: fc.Arbitrary<Mutation> = fc.tuple(fieldArb, nat).map(([field, a]) => {
  const i = at(FIELD_LENGTH[field], a);
  return onData('missingId', (d) => void (d[field] as unknown[]).splice(i, 1), field, [BASE_IDS[field][i]!]);
});

const extraId: fc.Arbitrary<Mutation> = fc.tuple(fieldArb, nat).map(([field, a]) => {
  const extra = EXTRA_IDS[field][at(EXTRA_IDS[field].length, a)]!;
  return onData(
    'extraId',
    (d) => {
      if (field === 'clues') d.clues.push({ id: extra, sourceObject: 'OBJ_01', skillTag: 'analyze' });
      if (field === 'deductions') d.deductions.push({ id: extra, requiredClues: ['CLUE_01', 'CLUE_02'] });
      if (field === 'flashbackChoices') d.flashbackChoices.push({ id: extra, outcome: 'best', scoreDelta: 60 });
    },
    `${field}.${FIELD_LENGTH[field]}.id`,
  );
});

const caseIdMismatch: fc.Arbitrary<Mutation> = fc
  .oneof(fc.string(), fc.constantFrom('case_01', 'case_01_dem_xe_so ', 'CASE_01_DEM_XE_SO', 'case_02', ''))
  .filter((id) => id !== CASE_CATALOG[0].caseId)
  .map((bad) => onData('caseIdMismatch', (d) => (d.caseId = bad), 'caseId'));

const badPin: fc.Arbitrary<Mutation> = fc
  .oneof(
    fc.constantFrom<unknown>('20O9', '200', '20091', '', ' 2009', '2009 ', '２００９', 'abcd', '20-9', 2009, null),
    fc.string({ maxLength: 8 }).filter((s) => !/^\d{4}$/.test(s)),
  )
  .map((bad) => onData('badPin', (d) => (d.phonePin = bad), 'phonePin'));

const badSkillTag: fc.Arbitrary<Mutation> = fc
  .tuple(nat, fc.constantFrom('listen', 'Analyze', 'source-check', 'sourceCheck', '', 'EVALUATE'))
  .map(([a, bad]) => {
    const i = at(case01.clues.length, a);
    return onData('badSkillTag', (d) => (d.clues[i]!.skillTag = bad), `clues.${i}.skillTag`);
  });

const badOutcome: fc.Arbitrary<Mutation> = fc
  .tuple(nat, fc.constantFrom('ok', 'Bad', 'good', 'neutral ', '', 'worst'))
  .map(([a, bad]) => {
    const i = at(case01.flashbackChoices.length, a);
    return onData('badOutcome', (d) => (d.flashbackChoices[i]!.outcome = bad), `flashbackChoices.${i}.outcome`);
  });

const badNewsLink: fc.Arbitrary<Mutation> = fc
  .tuple(
    fc.constantFrom(0, 1),
    fc.constantFrom(
      'http://www.bocongan.gov.vn/bai-viet/x',
      '/bai-viet/x',
      '//nhandan.vn/x',
      'nhandan.vn/x',
      'ftp://example.org/a',
      'javascript:alert(1)',
      'https://',
      '',
    ),
  )
  .map(([i, bad]) => onData('badNewsLink', (d) => (d.newsLinks[i] = bad), `newsLinks.${i}`));

const newsLinkCount: fc.Arbitrary<Mutation> = fc.constantFrom(0, 1, 3).map((count) =>
  onData(
    'newsLinkCount',
    (d) => {
      d.newsLinks = [...case01.newsLinks, 'https://nhandan.vn/extra'].slice(0, count);
    },
    'newsLinks',
  ),
);

/**
 * Score deltas that do not increase strictly from bad to neutral to best: any
 * misordered triple, plus triples that are non-decreasing but tie (the case an
 * `<=` in place of `<` would let through).
 */
const nonIncreasingDeltasArb: fc.Arbitrary<[number, number, number]> = fc.oneof(
  fc
    .tuple(fc.integer({ min: -100, max: 100 }), fc.integer({ min: -100, max: 100 }), fc.integer({ min: -100, max: 100 }))
    .filter(([bad, neutral, best]) => !(bad < neutral && neutral < best)),
  fc.tuple(fc.integer({ min: -100, max: 100 }), fc.nat({ max: 50 })).map(([x, up]): [number, number, number] => [x, x, x + up]),
  fc.tuple(fc.integer({ min: -100, max: 100 }), fc.nat({ max: 50 })).map(([x, up]): [number, number, number] => [x, x + up, x + up]),
  fc.integer({ min: -100, max: 100 }).map((x): [number, number, number] => [x, x, x]),
);

const scoreDeltaOrder: fc.Arbitrary<Mutation> = nonIncreasingDeltasArb.map((deltas) =>
  onData(
    'scoreDeltaOrder',
    (d) => d.flashbackChoices.forEach((choice, i) => (choice.scoreDelta = deltas[i])),
    'flashbackChoices',
    ['scoreDelta'],
  ),
);
const sharedOutcome: fc.Arbitrary<Mutation> = fc
  .tuple(nat, nat)
  .map(([a, b]) => {
    const n = case01.flashbackChoices.length;
    const i = at(n, a);
    const j = (i + 1 + at(n - 1, b)) % n;
    const outcome = case01.flashbackChoices[i]!.outcome;
    return onData('sharedOutcome', (d) => (d.flashbackChoices[j]!.outcome = outcome), 'flashbackChoices', [outcome]);
  });

const missingLocaleEntry: fc.Arbitrary<Mutation> = keyLanguageArb.map(({ key, language, code }) => ({
  kind: 'missingLocaleEntry',
  data: draftOf(),
  locales: withEntry(code, key, undefined),
  path: `${code}:${key}`,
  mentions: [language, key],
}));

const blankLocaleEntry: fc.Arbitrary<Mutation> = fc
  .tuple(keyLanguageArb, fc.constantFrom('', ' ', '   ', '\t', '\n', ' \u00a0 ', '\u3000'))
  .map(([{ key, language, code }, blank]) => ({
    kind: 'blankLocaleEntry',
    data: draftOf(),
    locales: withEntry(code, key, blank),
    path: `${code}:${key}`,
    mentions: [language, key],
  }));

const placeholderLocaleEntry: fc.Arbitrary<Mutation> = fc
  .tuple(
    keyLanguageArb,
    fc.string({ maxLength: 12 }),
    fc.constantFrom('TODO', 'todo', 'ToDo', 'tOdO', 'Lorem Ipsum', 'lorem ipsum', 'LOREM IPSUM'),
    fc.string({ maxLength: 12 }),
  )
  .map(([{ key, language, code }, before, marker, after]) => ({
    kind: 'placeholderLocaleEntry',
    data: draftOf(),
    // Spaces keep the marker a whole word: `xTODOy` is ordinary text (R1.11).
    locales: withEntry(code, key, `${before} ${marker} ${after}`),
    path: `${code}:${key}`,
    mentions: [language, key],
  }));

/** One mutation of any kind, over the Case #01 Case_Data and the production Locale_Text. */
export const caseMutationArb: fc.Arbitrary<Mutation> = fc.oneof(
  duplicateId,
  unknownClueReference,
  badSourceObject,
  duplicateRequiredSet,
  shortRequiredClues,
  repeatedRequiredClue,
  missingId,
  extraId,
  caseIdMismatch,
  badPin,
  badSkillTag,
  badOutcome,
  badNewsLink,
  newsLinkCount,
  scoreDeltaOrder,
  sharedOutcome,
  missingLocaleEntry,
  blankLocaleEntry,
  placeholderLocaleEntry,
);

// --- Valid variants for the round trip ---------------------------------------

/** Three distinct clue sets of at least two distinct clues each, one per Conclusion. */
const requiredCluesArb = fc
  .tuple(
    ...DED_IDS.map(() => fc.uniqueArray(fc.constantFrom(...CLUE_IDS), { minLength: 2, maxLength: 5 })),
  )
  .filter((sets) => new Set(sets.map((set) => [...set].sort().join('+'))).size === sets.length);

/**
 * Valid Case_Data that differs from `case01` in the fields the schema leaves
 * free: the PIN, `devTitle`, source objects, skill tags, `requiredClues` sets,
 * strictly increasing score deltas and the two https links.
 */
export const validCaseArb: fc.Arbitrary<Draft> = fc
  .record({
    pin: fc.stringMatching(/^[0-9]{4}$/),
    devTitle: fc.option(fc.string({ minLength: 1, maxLength: 20 }), { nil: undefined }),
    sourceObjects: fc.array(fc.constantFrom(...OBJ_IDS), { minLength: CLUE_IDS.length, maxLength: CLUE_IDS.length }),
    skillTags: fc.array(fc.constantFrom('source_check', 'analyze', 'evaluate'), {
      minLength: CLUE_IDS.length,
      maxLength: CLUE_IDS.length,
    }),
    requiredClues: requiredCluesArb,
    deltas: fc.uniqueArray(fc.integer({ min: -1000, max: 1000 }), { minLength: 3, maxLength: 3 }).map((xs) => [...xs].sort((x, y) => x - y)),
    links: fc.tuple(fc.webUrl({ validSchemes: ['https'] }), fc.webUrl({ validSchemes: ['https'] })),
  })
  .map(({ pin, devTitle, sourceObjects, skillTags, requiredClues, deltas, links }) => {
    const draft = draftOf();
    draft.phonePin = pin;
    if (devTitle === undefined) delete draft.devTitle;
    else draft.devTitle = devTitle;
    draft.clues.forEach((clue, i) => {
      clue.sourceObject = sourceObjects[i];
      clue.skillTag = skillTags[i];
    });
    draft.deductions.forEach((ded, i) => (ded.requiredClues = requiredClues[i]!));
    draft.flashbackChoices.forEach((choice, i) => (choice.scoreDelta = deltas[i]));
    draft.newsLinks = [...links];
    return draft;
  });
