import { describe, expect, test } from 'vitest';
import { en } from './en';
import { vi } from './vi';
import { UI_KEYS } from '../ui/uiKeys';
import { uiEn } from './ui.en';
import { uiVi } from './ui.vi';

// R25.8: the two Desk zones keep one fixed term each, in every Text_Key that
// names a zone, so the notebook and the laptop are never confused. Compared
// after lower-casing both sides: the zone label is title case, the hints use
// the term mid-sentence. The table covers Text_Keys (engine locale) and the
// UI_Text_Keys that name a zone.
const TERMS = {
  notebook: { en: 'main desk', vi: 'mặt bàn chính' },
  laptop: { en: 'work desk', vi: 'bàn làm việc' },
} as const;

type Zone = keyof typeof TERMS;
const OTHER: Record<Zone, Zone> = { notebook: 'laptop', laptop: 'notebook' };

const ZONE_KEYS: ReadonlyArray<[key: string, zone: Zone]> = [
  ['hint.area.OBJ_01', 'notebook'],
  ['hint.passcode', 'notebook'],
  ['hint.area.OBJ_04', 'laptop'],
  [UI_KEYS.labelObj01Name, 'notebook'],
  [UI_KEYS.obj01Heading, 'notebook'],
  [UI_KEYS.labelObj04Name, 'laptop'],
  [UI_KEYS.laptopHeading, 'laptop'],
];

// Engine Text_Keys and UI_Text_Keys never share an id (src/ui/locale.test.ts).
const DICTIONARIES = {
  en: { ...en, ...uiEn } as Record<string, string>,
  vi: { ...vi, ...uiVi } as Record<string, string>,
};

describe('Desk zone naming (R25.8)', () => {
  test.each(ZONE_KEYS)('%s names the %s zone and not the other', (key, zone) => {
    for (const language of ['en', 'vi'] as const) {
      const value = DICTIONARIES[language][key];
      expect(value, `${key} (${language}) exists`).toBeTypeOf('string');
      const text = value!.toLowerCase();
      expect(text, `${key} (${language}) contains its zone term`).toContain(TERMS[zone][language].toLowerCase());
      expect(text, `${key} (${language}) avoids the other zone's term`).not.toContain(
        TERMS[OTHER[zone]][language].toLowerCase(),
      );
    }
  });

  test('the OQ-9 passcode hint points at the main desk in both Languages', () => {
    expect(en['hint.passcode']).toBe('The phone is locked. Try looking for a passcode note around the main desk.');
    expect(vi['hint.passcode']).toBe('Điện thoại bị khóa, thử tìm ghi chú mật khẩu quanh mặt bàn chính xem');
  });
});
