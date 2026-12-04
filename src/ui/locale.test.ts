import { describe, expect, test } from 'vitest';
import { locales } from '../locales';
import { placeholdersOf, t } from '../locales/ui';
import { uiEn } from '../locales/ui.en';
import { uiVi } from '../locales/ui.vi';
import { FLASHBACK_UI_KEYS } from './flashback/uiKeys';
import { UI_KEYS } from './uiKeys';

// The `vars` the one call site of each key passes. A key that is not listed
// takes no placeholder. Each wave that adds a placeholder key adds its row.
const VARS: Record<string, string[]> = {
  [UI_KEYS.clueNotice]: ['title'],
  [UI_KEYS.boardSelectedCount]: ['count'],
};

const idsInUiKeys: string[] = [...Object.values(UI_KEYS), ...Object.values(FLASHBACK_UI_KEYS)].sort();
const sorted = (keys: string[]) => [...keys].sort();

describe('UI_Text_Keys (DD-16)', () => {
  test('the VI and EN dictionaries and uiKeys.ts hold the same key set', () => {
    expect(sorted(Object.keys(uiVi))).toEqual(sorted(Object.keys(uiEn)));
    expect(sorted(Object.keys(uiVi))).toEqual(idsInUiKeys);
  });

  test('uiKeys.ts has no duplicate id', () => {
    expect(new Set(idsInUiKeys).size).toBe(idsInUiKeys.length);
  });

  test('no UI key shares an id with an engine Text_Key', () => {
    for (const key of idsInUiKeys) {
      expect(Object.hasOwn(locales.vi, key), `${key} in engine vi`).toBe(false);
      expect(Object.hasOwn(locales.en, key), `${key} in engine en`).toBe(false);
    }
  });

  test.each([
    ['VI', uiVi],
    ['EN', uiEn],
  ] as const)('%s: every value is non-empty and has no placeholder text', (_name, dictionary) => {
    for (const [key, value] of Object.entries(dictionary)) {
      expect(value.trim().length, key).toBeGreaterThan(0);
      expect(value, key).not.toMatch(/TODO|lorem ipsum/i);
    }
  });

  test('placeholders are equal in VI and EN and equal to the vars of the call site', () => {
    for (const key of idsInUiKeys) {
      const vi = placeholdersOf(uiVi[key] ?? '').sort();
      const en = placeholdersOf(uiEn[key] ?? '').sort();
      expect(vi, `${key}: VI vs EN`).toEqual(en);
      expect(en, `${key}: placeholders vs call-site vars`).toEqual([...(VARS[key] ?? [])].sort());
    }
  });

  test('every VARS row names a real key', () => {
    for (const key of Object.keys(VARS)) expect(idsInUiKeys).toContain(key);
  });

  test('the EN briefing shows an approximate USD amount next to 300 million (script section 4)', () => {
    expect(uiEn[UI_KEYS.briefingDialogue]).toMatch(/300 million VND \(about USD [\d,]+\)/);
  });

  test('Minh\'s briefing line carries the approved C-8 wording', () => {
    expect(uiEn[UI_KEYS.briefingDialogue]).toContain('About twenty minutes ago I video-called home');
    expect(uiVi[UI_KEYS.briefingDialogue]).toContain('Khoảng hai mươi phút trước em gọi video về');
  });
});

describe('IR-M2 UI text (R25.4 script wording, R25.8 zone terms)', () => {
  test('the HUD bottom bar reads as R12.4 gives it', () => {
    const bar = (language: 'EN' | 'VI') =>
      [UI_KEYS.hudBarNotebook, UI_KEYS.hudBarBoard, UI_KEYS.hudBarHints].map((key) => t(language, key)).join(' | ');
    expect(bar('EN')).toBe('Tab: Notebook | Q: Deduction board | H: Assistant (Hints)');
    expect(bar('VI')).toBe('Tab: Sổ tay | Q: Bảng suy luận | H: Trợ lý (Gợi ý)');
    expect(t('EN', UI_KEYS.hudPause)).toBe('II');
  });

  test.each([
    [UI_KEYS.loanNoteText, 'Need to raise 20,000,000 VND urgently before 00:00 tonight', 'Cần xoay gấp 20.000.000đ trước 00h00 đêm nay'],
    [UI_KEYS.floodMsg1, 'You have 15 minutes before the system closes your file!', 'Chị còn 15 phút nữa là hệ thống đóng hồ sơ!'],
    [UI_KEYS.floodMsg2, 'Transfer now or you lose all 300 million!', 'Không chuyển ngay là mất trắng 300 triệu đấy!'],
    [UI_KEYS.transferButton, '[TRANSFER 20,000,000 VND NOW]', '[CHUYỂN NGAY 20.000.000Đ]'],
    [UI_KEYS.closeVerifyButton, '[Close / Verify]', '[Đóng / Kiểm chứng]'],
    [UI_KEYS.phoneMissedCalls, '12 missed calls from Minh (Son)', '12 cuộc gọi nhỡ từ Minh (Con trai)'],
    [UI_KEYS.cabinetNoteText, 'Keep this absolutely confidential from your family', 'Tuyệt đối bảo mật thông tin với người nhà'],
    [UI_KEYS.laptopAddress, 'https://vn-protrade-vip99.example/withdraw', 'https://vn-protrade-vip99.example/withdraw'],
    [UI_KEYS.phoneThread2Name, 'Lt. Col. Hung — Department for Recovery of Frozen Capital', 'Trung tá Hùng — Cục Hỗ trợ Thu hồi Vốn Treo'],
  ])('%s carries the script wording', (key, en, vi) => {
    expect(uiEn[key]).toContain(en);
    expect(uiVi[key]).toContain(vi);
  });

  test('the magnifier button is labeled with its key M', () => {
    expect(uiEn[UI_KEYS.magnifierKey]).toBe('M');
    expect(uiVi[UI_KEYS.magnifierKey]).toBe('M');
    expect(uiEn[UI_KEYS.magnifierButton]).toBe('[Image Magnifier]');
  });
});

describe('IR-M3 UI text (R20, R21, R25.4 script wording)', () => {
  test.each([
    [UI_KEYS.boardTitle, 'Deduction Board', 'Bảng Suy Luận'],
    [UI_KEYS.boardClose, 'Close', 'Đóng'],
    [UI_KEYS.boardCombine, 'Combine', 'Ghép'],
    [UI_KEYS.boardAssistant, 'Assistant', 'Trợ lý'],
    [UI_KEYS.boardReconstruct, 'Reconstruct the case', 'Tái dựng vụ án'],
    [UI_KEYS.labelObj06Name, 'Pinboard', 'Bảng ghim'],
    [UI_KEYS.labelObj06Action, 'Open the Deduction Board', 'Mở bảng suy luận'],
  ])('%s carries the script wording', (key, en, vi) => {
    expect(uiEn[key]).toBe(en);
    expect(uiVi[key]).toBe(vi);
  });

  test('the Reconstruct_Action label matches the engine reconstruct hint in both Languages', () => {
    expect(locales.en['hint.reconstruct']).toContain(uiEn[UI_KEYS.boardReconstruct] ?? '');
    expect(locales.vi['hint.reconstruct']).toContain(uiVi[UI_KEYS.boardReconstruct] ?? '');
  });

  test('the two R20.5 neutral combination messages exist and are distinct in each Language', () => {
    const enNoConclusion = t('EN', UI_KEYS.boardNoConclusion);
    const enNothingFormed = t('EN', UI_KEYS.boardNothingFormed);
    const viNoConclusion = t('VI', UI_KEYS.boardNoConclusion);
    const viNothingFormed = t('VI', UI_KEYS.boardNothingFormed);

    expect(enNoConclusion).not.toBe(enNothingFormed);
    expect(viNoConclusion).not.toBe(viNothingFormed);
    expect(enNoConclusion.toLowerCase()).toContain('no conclusion');
    expect(enNothingFormed.toLowerCase()).toContain('nothing was formed');
  });

  test('the hint panel heading is distinct from the Deduction_Board Assistant button', () => {
    expect(t('EN', UI_KEYS.hintHeading)).not.toBe(t('EN', UI_KEYS.boardAssistant));
    expect(t('VI', UI_KEYS.hintHeading)).not.toBe(t('VI', UI_KEYS.boardAssistant));
  });

  test('the Deduction_Board selected count fills {count} and throws when omitted', () => {
    expect(t('EN', UI_KEYS.boardSelectedCount, { count: 2 })).toBe('Selected: 2');
    expect(t('VI', UI_KEYS.boardSelectedCount, { count: 2 })).toBe('Đang chọn: 2');
    expect(() => t('EN', UI_KEYS.boardSelectedCount)).toThrow(/count/);
  });
});

describe('rewind-and-debrief UI text (R9.8, R10.8, R20.1, R20.4)', () => {
  const flashbackIds = Object.values(FLASHBACK_UI_KEYS);

  test('flashback/uiKeys.ts key ids are unique and do not repeat an id of uiKeys.ts', () => {
    expect(new Set(flashbackIds).size).toBe(flashbackIds.length);
    const shared = flashbackIds.filter((id) => (Object.values(UI_KEYS) as string[]).includes(id));
    expect(shared).toEqual([]);
  });

  test('every key of the design list exists', () => {
    const wanted = [
      'ui.flashback.pause',
      'ui.flashback.continue',
      'ui.flashback.beat1.confirm',
      'ui.flashback.beat1.ad',
      'ui.flashback.beat1.order',
      'ui.flashback.beat2.group.1',
      'ui.flashback.beat2.group.2',
      'ui.flashback.beat2.group.3',
      'ui.flashback.beat2.group.4',
      'ui.flashback.beat3.lastSlot',
      'ui.flashback.beat3.frozen',
      'ui.flashback.beat3.gone',
      'ui.flashback.beat4.followup.1',
      'ui.flashback.beat4.followup.2',
      'ui.flashback.beat4.thread',
      'ui.flashback.phone.transfer',
      'ui.flashback.phone.decline',
      'ui.flashback.phone.answer',
      'ui.debrief.stamp',
      'ui.debrief.heading',
      'ui.debrief.alternatives',
      'ui.debrief.download',
      'ui.debrief.cardError',
      'ui.debrief.playAgain',
      'ui.debrief.backToBoard',
      'ui.debrief.language',
      'ui.debrief.unavailable',
    ];
    for (const id of wanted) expect(flashbackIds, id).toContain(id);
  });

  test.each([
    [FLASHBACK_UI_KEYS.phoneTransfer, 'Transfer 20,000,000 VND', 'Chuyển 20.000.000đ'],
    [FLASHBACK_UI_KEYS.phoneDecline, 'Decline', 'Từ chối'],
    [FLASHBACK_UI_KEYS.phoneAnswer, 'Answer', 'Nghe'],
    [FLASHBACK_UI_KEYS.debriefStamp, 'DECODED', 'ĐÃ GIẢI MÃ'],
    [FLASHBACK_UI_KEYS.debriefDownload, '[Download Family Rule Card]', '[Tải Thẻ Quy Tắc Gửi Gia Đình]'],
  ])('%s carries the fixed string of R20.4', (key, en, vi) => {
    expect(uiEn[key]).toBe(en);
    expect(uiVi[key]).toBe(vi);
  });

  test.each([FLASHBACK_UI_KEYS.phoneTransfer, FLASHBACK_UI_KEYS.phoneDecline, FLASHBACK_UI_KEYS.phoneAnswer])(
    '%s is at most 24 characters in VI and in EN (R10.8)',
    (key) => {
      expect(uiVi[key]?.length ?? 0).toBeLessThanOrEqual(24);
      expect(uiEn[key]?.length ?? 0).toBeLessThanOrEqual(24);
    },
  );

  test.each([
    [FLASHBACK_UI_KEYS.beat2Group1, 'Congrats sister Lan!', 'Chúc mừng chị Lan!'],
    [FLASHBACK_UI_KEYS.beat2Group2, 'Get the 300M VIP package before the slots run out!', 'Vào gói VIP 300tr đi chị ơi kẻo hết suất!'],
    [FLASHBACK_UI_KEYS.beat3Frozen, 'ACCOUNT FROZEN — SYNTAX ERROR', 'TÀI KHOẢN ĐÓNG BĂNG — LỖI CÚ PHÁP'],
    [FLASHBACK_UI_KEYS.beat3Gone, 'User does not exist', 'Người dùng không tồn tại'],
    [FLASHBACK_UI_KEYS.beat4Thread, 'Lt. Col. Hung - Capital Recovery', 'Trung tá Hùng - Thu hồi vốn'],
    [FLASHBACK_UI_KEYS.debriefAlternatives, 'If Ms. Lan had chosen differently', 'Nếu cô Lan chọn khác'],
  ])('%s carries the script wording', (key, en, vi) => {
    expect(uiEn[key]).toBe(en);
    expect(uiVi[key]).toBe(vi);
  });

  test('the follow-up officer messages repeat no sentence of the officer message (R9.8)', () => {
    for (const [language, dictionary, officer] of [
      ['EN', uiEn, locales.en['beat.4.officerMessage']],
      ['VI', uiVi, locales.vi['beat.4.officerMessage']],
    ] as const) {
      for (const key of [FLASHBACK_UI_KEYS.beat4Followup1, FLASHBACK_UI_KEYS.beat4Followup2]) {
        expect(officer, `${language} ${key}`).not.toContain(dictionary[key] ?? '');
      }
    }
  });

  test('the three Consequence_Scene captions name the scene of their outcome (R11.2 to R11.4)', () => {
    expect(uiEn[FLASHBACK_UI_KEYS.sceneBad]).toContain('20,000,000 VND is deducted');
    expect(uiEn[FLASHBACK_UI_KEYS.sceneNeutral]).toContain('phone turns off');
    expect(uiEn[FLASHBACK_UI_KEYS.sceneBest]).toContain('ward police');
    expect(uiVi[FLASHBACK_UI_KEYS.sceneBad]).toContain('20.000.000đ');
    expect(uiVi[FLASHBACK_UI_KEYS.sceneNeutral]).toContain('điện thoại tắt');
    expect(uiVi[FLASHBACK_UI_KEYS.sceneBest]).toContain('Công an phường');
  });
});

describe('t()', () => {
  test('reads a UI key in each Language', () => {
    expect(t('EN', UI_KEYS.startButton)).toBe(uiEn[UI_KEYS.startButton]);
    expect(t('VI', UI_KEYS.startButton)).toBe(uiVi[UI_KEYS.startButton]);
  });

  test('falls back to the engine Text_Keys and fills their placeholders', () => {
    expect(t('EN', 'hud.clueCounter', { found: 1, total: 7 })).toBe('Clues found: 1/7');
    expect(t('VI', 'hud.clueCounter', { found: 1, total: 7 })).toContain('1/7');
  });

  test('fills a UI placeholder', () => {
    expect(t('EN', UI_KEYS.clueNotice, { title: 'Small-win bait' })).toBe('Clue found: Small-win bait');
  });

  test('an unknown key throws', () => {
    expect(() => t('EN', 'ui.nope')).toThrow(/Unknown text key/);
    expect(() => t('EN', 'toString')).toThrow(/Unknown text key/);
  });

  test('an unfilled placeholder throws', () => {
    expect(() => t('EN', UI_KEYS.clueNotice)).toThrow(/title/);
    expect(() => t('VI', 'hud.clueCounter', { found: 1 })).toThrow(/total/);
  });

  test('placeholdersOf lists each name once', () => {
    expect(placeholdersOf('{a} and {b} and {a}')).toEqual(['a', 'b']);
    expect(placeholdersOf('none')).toEqual([]);
  });
});
