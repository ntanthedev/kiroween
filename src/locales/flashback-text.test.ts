// rewind-and-debrief/3.3: text rules of the flashback (R9.8, R10.8, R10.10, R19.6, R20.4).
// A node test over the engine and UI locale files and the approved scripts. It reads
// no UI component, so the rules hold for whatever the screens render from these keys.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { FOLLOWUP_MESSAGE_COUNT, GROUP_MESSAGE_COUNT } from '../presentation/sequences';
import { en } from './en';
import { uiEn } from './ui.en';
import { uiVi } from './ui.vi';
import { vi } from './vi';

type Language = 'VI' | 'EN';

const ENGINE = { VI: vi, EN: en } as const;
const UI = { VI: uiVi, EN: uiEn } as const;
const LANGUAGES: readonly Language[] = ['VI', 'EN'];

const readScript = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`../../docs/story/${name}`, import.meta.url)), 'utf8').normalize('NFC');
const SCRIPT = { EN: readScript('case-01-dem-xe-so.md'), VI: readScript('case-01-dem-xe-so.vi.md') } as const;

/** The text of `## <n>. ...` up to the next `## ` heading. */
function section(script: string, n: number): string {
  const lines = script.split(/\r?\n/);
  const start = lines.findIndex((line) => line.startsWith(`## ${n}. `));
  if (start < 0) throw new Error(`script has no section ${n}`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  return rest.slice(0, end < 0 ? undefined : end).join('\n');
}

const text = (language: Language, key: string): string => {
  const value = ENGINE[language][key] ?? UI[language][key];
  if (value === undefined) throw new Error(`${language}: no text for ${key}`);
  return value;
};

// --- normalisation and sentence helpers -------------------------------------

const ABBREVIATIONS = /\b(Lt|Col|Ms|Mr|Mrs|Dr)\./g;

/** Lower case, NFC, punctuation removed, whitespace collapsed. */
const normalise = (value: string): string =>
  value
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Sentences of `value`, normalised; empty ones dropped. `Lt.`, `Col.` and `Ms.` do not end a sentence. */
function sentences(value: string): string[] {
  return value
    .replace(ABBREVIATIONS, '$1')
    .split(/(?<=[.!?…])\s+/u)
    .map(normalise)
    .filter((s) => s.length > 0);
}

/** Smaller pieces (split at sentence marks, colons, semicolons and quotation marks), normalised, for the on-screen check. */
function fragments(value: string): string[] {
  return value
    .replace(ABBREVIATIONS, '$1')
    .split(/[.!?…:;"“”]+/u)
    .map(normalise)
    .filter((s) => s.length >= 8);
}

// --- R19.6: narration repeats no on-screen item -----------------------------

/** Narration fragments that an on-screen item text repeats (either contains the other). */
function repeatedByItems(narration: string, items: readonly string[]): string[] {
  const normalisedItems = items.map(normalise).filter((item) => item.length > 0);
  return fragments(narration).filter((fragment) =>
    normalisedItems.some((item) => item.includes(fragment) || fragment.includes(item)),
  );
}

// --- R9.8: follow-up officer messages add no fact ---------------------------

const NUMBER = /\d[\d.,]*\d|\d/g;
const LINK = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|vn|net|org|example|gov)\b\S*/giu;

const digitsOf = (token: string): string => token.replace(/[.,]/g, '');

/** Capitalised words that do not start a sentence: names. */
function names(value: string): string[] {
  const found: string[] = [];
  for (const sentence of value.replace(ABBREVIATIONS, '$1').split(/(?<=[.!?…])\s+/u)) {
    const words = sentence.split(/\s+/u).map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''));
    for (const word of words.slice(1)) {
      if (/^\p{Lu}/u.test(word)) found.push(word.toLowerCase());
    }
  }
  return found;
}

/** Numbers, links and names of `message` that `known` (the officer message and the script sections) does not carry. */
function unknownFacts(message: string, known: string): string[] {
  const knownText = known.normalize('NFC');
  const knownNumbers = new Set((knownText.match(NUMBER) ?? []).map(digitsOf));
  const knownLower = knownText.toLowerCase();
  const knownWords = new Set(knownLower.split(/[^\p{L}\p{N}]+/u));
  return [
    ...(message.match(NUMBER) ?? []).map(digitsOf).filter((n) => !knownNumbers.has(n)),
    ...(message.match(LINK) ?? []).filter((link) => !knownLower.includes(link.toLowerCase())),
    ...names(message).filter((name) => !knownWords.has(name)),
  ];
}

// --- the tests --------------------------------------------------------------

const PHONE_LABEL_KEYS = ['ui.flashback.phone.transfer', 'ui.flashback.phone.decline', 'ui.flashback.phone.answer'] as const;

// The fixed strings of R20.4: [key, EN, VI].
const FIXED_STRINGS: readonly (readonly [string, string, string])[] = [
  ['ui.flashback.phone.transfer', 'Transfer 20,000,000 VND', 'Chuyển 20.000.000đ'],
  ['ui.flashback.phone.decline', 'Decline', 'Từ chối'],
  ['ui.flashback.phone.answer', 'Answer', 'Nghe'],
  ['ui.debrief.stamp', 'DECODED', 'ĐÃ GIẢI MÃ'],
  ['ui.debrief.download', '[Download Family Rule Card]', '[Tải Thẻ Quy Tắc Gửi Gia Đình]'],
];

const CAPTION_KEYS = ['choice.CHOICE_A.caption', 'choice.CHOICE_B.caption', 'choice.CHOICE_C.caption'] as const;
const BEAT4_KEYS = ['beat.4.officerMessage', 'beat.4.incomingCall'] as const;

const followupKeys = (): string[] =>
  Array.from({ length: FOLLOWUP_MESSAGE_COUNT }, (_, i) => `ui.flashback.beat4.followup.${i + 1}`);

describe('Phone_Action labels and fixed strings (R10.8, R20.4)', () => {
  test.each(LANGUAGES.flatMap((language) => PHONE_LABEL_KEYS.map((key) => [language, key] as const)))(
    '%s %s is non-empty and at most 24 characters',
    (language, key) => {
      const label = UI[language][key] ?? '';
      expect(label.trim().length).toBeGreaterThan(0);
      expect(label.length).toBeLessThanOrEqual(24);
    },
  );

  test.each(FIXED_STRINGS)('%s keeps the script wording in EN and in VI', (key, english, vietnamese) => {
    expect(uiEn[key]).toBe(english);
    expect(uiVi[key]).toBe(vietnamese);
  });
});

describe('captions repeat nowhere in Beat 4 (R10.10)', () => {
  test.each(LANGUAGES)('%s: no caption sentence appears in the officer message, the incoming call or a follow-up', (language) => {
    const targets = [...BEAT4_KEYS.map((key) => text(language, key)), ...followupKeys().map((key) => text(language, key))];
    const normalisedTargets = targets.map(normalise);
    expect(normalisedTargets).toHaveLength(BEAT4_KEYS.length + FOLLOWUP_MESSAGE_COUNT);
    for (const key of CAPTION_KEYS) {
      const captionSentences = sentences(text(language, key));
      expect(captionSentences.length, key).toBeGreaterThan(0);
      for (const sentence of captionSentences) {
        for (const target of normalisedTargets) {
          expect(target, `${language} ${key}: "${sentence}"`).not.toContain(sentence);
        }
      }
    }
  });

  test('a caption copied into a follow-up is detected', () => {
    const copied = `Look: ${text('EN', 'choice.CHOICE_B.caption')}`;
    const [sentence] = sentences(text('EN', 'choice.CHOICE_B.caption'));
    expect(normalise(copied)).toContain(sentence);
  });
});

describe('Beat 1 to 3 narration repeats no on-screen item (R19.6)', () => {
  // Every text a Beat panel puts on screen next to the narration.
  const ITEM_KEYS: Record<1 | 2 | 3, readonly string[]> = {
    1: ['ui.flashback.beat1.ad', 'ui.flashback.beat1.order', 'beat.1.depositResult', 'beat.1.explanation'],
    2: [
      'ui.flashback.beat2.deposit',
      'ui.flashback.beat2.withdrawal',
      'ui.flashback.beat2.groupTitle',
      ...Array.from({ length: GROUP_MESSAGE_COUNT }, (_, i) => `ui.flashback.beat2.group.${i + 1}`),
      'beat.2.explanation',
    ],
    3: [
      'ui.flashback.beat3.lastSlot',
      'ui.flashback.beat3.balance',
      'ui.flashback.beat3.frozen',
      'ui.flashback.beat3.gone',
      'beat.3.explanation',
    ],
  };

  test.each(LANGUAGES.flatMap((language) => ([1, 2, 3] as const).map((beat) => [language, beat] as const)))(
    '%s beat.%i.content holds no sentence an on-screen item repeats',
    (language, beat) => {
      const narration = text(language, `beat.${beat}.content`);
      expect(narration.trim().length).toBeGreaterThan(0);
      const items = ITEM_KEYS[beat].map((key) => text(language, key));
      expect(repeatedByItems(narration, items)).toEqual([]);
    },
  );

  test('the check flags the untrimmed Beat 1 narration', () => {
    const untrimmed =
      'Ms. Lan sees "Master Quang"\'s ad promising "Guaranteed 20% profit per day". The laptop shows a 2 million test deposit order.';
    const items = ITEM_KEYS[1].map((key) => text('EN', key));
    expect(repeatedByItems(untrimmed, items).length).toBeGreaterThan(0);
  });
});

describe('follow-up officer messages add no fact (R9.8)', () => {
  test.each(LANGUAGES)('%s: every number, link and name is in beat.4.officerMessage or script sections 6 and 9', (language) => {
    const known = [text(language, 'beat.4.officerMessage'), section(SCRIPT[language], 6), section(SCRIPT[language], 9)].join('\n');
    for (const key of followupKeys()) {
      expect(unknownFacts(text(language, key), known), `${language} ${key}`).toEqual([]);
    }
  });

  test('the check flags a new number, link and name', () => {
    const known = 'Transfer 20 million to save 300 million. Ms. Lan';
    expect(unknownFacts('Send 99 million now', known)).toEqual(['99']);
    expect(unknownFacts('Open https://example.test/pay now', known)).toEqual(['https://example.test/pay']);
    expect(unknownFacts('Ms. Lan, call Nguyen now', known)).toEqual(['nguyen']);
    expect(unknownFacts('Ms. Lan, send 20,000,000 now', known)).toEqual(['20000000']);
  });
});

describe('key counts match the presentation schedule', () => {
  const countOf = (dictionary: Record<string, string>, prefix: string): number =>
    Object.keys(dictionary).filter((key) => new RegExp(`^${prefix.replace(/\./g, '\\.')}\\.\\d+$`).test(key)).length;

  test.each(LANGUAGES)('%s: group and follow-up message keys equal the counts of sequences.ts', (language) => {
    expect(countOf(UI[language], 'ui.flashback.beat2.group')).toBe(GROUP_MESSAGE_COUNT);
    expect(countOf(UI[language], 'ui.flashback.beat4.followup')).toBe(FOLLOWUP_MESSAGE_COUNT);
  });
});
