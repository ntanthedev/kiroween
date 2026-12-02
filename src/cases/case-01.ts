// Case #01 Case_Data: structural fields only (R1.1). The §11 sample's `title`,
// `summary` and `conclusion` strings are not carried; player-facing wording
// lives in src/locales. `devTitle` is a label for agents and is never shown.
import type { CaseData } from '../engine/state';

export const case01: CaseData = {
  caseId: 'case_01_dem_xe_so',
  devTitle: 'Case #01: The Torn Passbook',
  phonePin: '2009',
  clues: [
    { id: 'CLUE_01', sourceObject: 'OBJ_01', skillTag: 'analyze' },
    { id: 'CLUE_02', sourceObject: 'OBJ_02', skillTag: 'analyze' },
    { id: 'CLUE_03', sourceObject: 'OBJ_03', skillTag: 'evaluate' },
    { id: 'CLUE_04', sourceObject: 'OBJ_04', skillTag: 'source_check' },
    { id: 'CLUE_05', sourceObject: 'OBJ_04', skillTag: 'analyze' },
    { id: 'CLUE_06', sourceObject: 'OBJ_05', skillTag: 'source_check' },
    { id: 'CLUE_07', sourceObject: 'OBJ_05', skillTag: 'evaluate' },
  ],
  deductions: [
    { id: 'DED_01', requiredClues: ['CLUE_01', 'CLUE_05', 'CLUE_06'] },
    { id: 'DED_02', requiredClues: ['CLUE_03', 'CLUE_04'] },
    { id: 'DED_03', requiredClues: ['CLUE_02', 'CLUE_07'] },
  ],
  flashbackChoices: [
    { id: 'CHOICE_A', outcome: 'bad', scoreDelta: -30 },
    { id: 'CHOICE_B', outcome: 'neutral', scoreDelta: 10 },
    { id: 'CHOICE_C', outcome: 'best', scoreDelta: 50 },
  ],
  // The two verified §10.3 links, shared by VI and EN (R1.9).
  newsLinks: [
    'https://www.bocongan.gov.vn/bai-viet/catp-hai-phong-boc-go-triet-pha-o-nhom-toi-pham-su-dung-cong-nghe-cao-loi-dung-khong-gian-mang-lua-dao-chiem-doat-hon-44-5-ty-dong-1788697801',
    'https://nhandan.vn/canh-bao-thu-doan-mao-danh-bo-cong-an-ho-tro-lay-lai-tien-bi-lua-post804831.html',
  ],
};
