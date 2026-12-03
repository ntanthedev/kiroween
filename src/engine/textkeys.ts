// Text_Key type, key builders and the Required_Key_Set (design "Text_Key scheme", R19).
//
// A Text_Key is a dot-namespaced, language-neutral string: no Language code and
// no translated wording in any segment (R19.2). The engine exposes only
// Text_Keys and holds no Locale_Text (R2.8); wording lives in `src/locales`.
//
// `requiredTextKeys(caseData)` returns the Required_Key_Set. It reaches the
// public API through the `export * from './textkeys'` in `src/engine/index.ts`.
import type { CaseId } from './catalog';
import { CASE_CATALOG } from './catalog';
import type { ChoiceId, ClueId, DedId, Language, ObjId, Outcome, SkillId, SkillLevel } from './ids';
import { LANGUAGES, OBJ_IDS, OUTCOMES, SKILL_IDS, SKILL_LEVELS } from './ids';
import type { CaseData } from './state';

export type TextKey = string;

/** The two Languages a Text_Key can be required in (R19.7). */
export type TextKeyLanguage = Language;

/** One Required_Key_Set entry and the Languages whose dictionary must hold it. */
export type RequiredTextKey = {
  readonly key: TextKey;
  readonly languages: readonly TextKeyLanguage[];
};

// --- Catalog and CASE_SELECT ------------------------------------------------

/** `case.<caseId>.title`, one per Case_Catalog entry (R1.18). */
export const caseTitleKey = (caseId: CaseId): TextKey => `case.${caseId}.title`;

/** The Coming_Soon_Notice (R3.12, R3.18). */
export const COMING_SOON_NOTICE_KEY: TextKey = 'caseSelect.comingSoonNotice';

// --- HUD --------------------------------------------------------------------

export const HUD_LOCATION_KEY: TextKey = 'hud.location';
/** Template taking the found and total clue numbers (R4.2). */
export const HUD_CLUE_COUNTER_KEY: TextKey = 'hud.clueCounter';

/** The eight HUD Stages, in table order (R4.4). */
export const STAGE_IDS = [
  'arrival',
  'phoneLocked',
  'loanNote',
  'connect',
  'allClues',
  'reconstruct',
  'flashback',
  'decision',
] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** `hud.stage.<s>.objective` */
export const stageObjectiveKey = (stage: StageId): TextKey => `hud.stage.${stage}.objective`;
/** `hud.stage.<s>.question` */
export const stageQuestionKey = (stage: StageId): TextKey => `hud.stage.${stage}.question`;

// --- Clock labels -----------------------------------------------------------

/** The five clock and date labels (R19.4). */
export const CLOCK_KEYS = {
  present: 'clock.present',
  decision: 'clock.decision',
  beat1Date: 'clock.beat1Date',
  beat2Date: 'clock.beat2Date',
  beat3Date: 'clock.beat3Date',
} as const satisfies Record<string, TextKey>;

// --- Clue cards, Conclusions, Reconstruct -----------------------------------

/** `clue.<ID>.title` (R1.15). */
export const clueTitleKey = (id: ClueId): TextKey => `clue.${id}.title`;
/** `clue.<ID>.summary` (R1.15). */
export const clueSummaryKey = (id: ClueId): TextKey => `clue.${id}.summary`;

/** `ded.<ID>.heading` (R1.17). */
export const dedHeadingKey = (id: DedId): TextKey => `ded.${id}.heading`;
/** `ded.<ID>.text` (R1.17). */
export const dedTextKey = (id: DedId): TextKey => `ded.${id}.text`;

/** The Reconstruct_Action lead line. */
export const RECONSTRUCT_LEAD_LINE_KEY: TextKey = 'reconstruct.leadLine';

// --- Phone ------------------------------------------------------------------

export const FIND_PASSCODE_KEY: TextKey = 'phone.findPasscode';
export const WRONG_PASSCODE_KEY: TextKey = 'phone.wrongPasscode';
/** The Mistaken_Transfer warning, exposed with the thread 2 view (R19.8). */
export const TRAP_WARNING_KEY: TextKey = 'phone.trapWarning';

// --- Hints ------------------------------------------------------------------

/** `hint.area.<OBJ>` for OBJ_01-OBJ_05. */
export const hintAreaKey = (obj: ObjId): TextKey => `hint.area.${obj}`;
/** The passcode area Hint for OBJ_01 (R12.5). */
export const HINT_PASSCODE_KEY: TextKey = 'hint.passcode';
/** `hint.question.<DED>`, the Conclusion_Question. */
export const hintQuestionKey = (ded: DedId): TextKey => `hint.question.${ded}`;
export const HINT_PAIR_HIGHLIGHT_KEY: TextKey = 'hint.pairHighlight';
export const HINT_FULL_HIGHLIGHT_KEY: TextKey = 'hint.fullHighlight';
/** The Reconstruct_Pointer. */
export const HINT_RECONSTRUCT_KEY: TextKey = 'hint.reconstruct';

// --- Flashback --------------------------------------------------------------

/** `beat.<n>.content`, Beats 1-3 only. */
export const beatContentKey = (beat: 1 | 2 | 3): TextKey => `beat.${beat}.content`;
/** `beat.<n>.explanation`, Beats 1-3 only (R10.10, R10.11). */
export const beatExplanationKey = (beat: 1 | 2 | 3): TextKey => `beat.${beat}.explanation`;
/** The Beat 1 test deposit result. */
export const BEAT1_DEPOSIT_RESULT_KEY: TextKey = 'beat.1.depositResult';
/** The Beat 4 "Lt. Col. Hung" message. */
export const BEAT4_OFFICER_MESSAGE_KEY: TextKey = 'beat.4.officerMessage';
/** Minh's incoming call at Beat 4. */
export const BEAT4_INCOMING_CALL_KEY: TextKey = 'beat.4.incomingCall';
/** `choice.<CHOICE>.caption`, the caption of each Phone_Action. */
export const choiceCaptionKey = (id: ChoiceId): TextKey => `choice.${id}.caption`;

// --- Consequences -----------------------------------------------------------

/** `consequence.<outcome>.title` */
export const consequenceTitleKey = (outcome: Outcome): TextKey => `consequence.${outcome}.title`;
/** `consequence.<outcome>.text`: the §9 Result sentence, then the Explanation (R11.14). */
export const consequenceTextKey = (outcome: Outcome): TextKey => `consequence.${outcome}.text`;
/** `consequence.<outcome>.money`, the money statement (R11.10). */
export const consequenceMoneyKey = (outcome: Outcome): TextKey => `consequence.${outcome}.money`;

// --- Debrief ----------------------------------------------------------------

/** The four Debrief_Timeline steps (R14.13). */
export const TIMELINE_STEPS = [1, 2, 3, 4] as const;
export type TimelineStep = (typeof TIMELINE_STEPS)[number];
/** `debrief.timeline.<n>` */
export const debriefTimelineKey = (step: TimelineStep): TextKey => `debrief.timeline.${step}`;

/** `debrief.skill.<skill>.name` */
export const skillNameKey = (skill: SkillId): TextKey => `debrief.skill.${skill}.name`;
/** `debrief.level.<level>` */
export const skillLevelKey = (level: SkillLevel): TextKey => `debrief.level.${level}`;

/** The 11 (skill, Skill_Level) pairs that have a "what you did" line (R19.3). */
export const DEBRIEF_LINE_PAIRS = [
  ['findSource', 'pass'],
  ['findSource', 'good'],
  ['analyze', 'pass'],
  ['analyze', 'good'],
  ['evaluate', 'needsAttention'],
  ['evaluate', 'good'],
  ['actCorrectly', 'needsAttention'],
  ['actCorrectly', 'pass'],
  ['actCorrectly', 'good'],
  ['shareResponsibly', 'needsAttention'],
  ['shareResponsibly', 'good'],
] as const satisfies readonly (readonly [SkillId, SkillLevel])[];

/** `debrief.line.<skill>.<level>` */
export const debriefLineKey = (skill: SkillId, level: SkillLevel): TextKey =>
  `debrief.line.${skill}.${level}`;

/** The non-blaming Mistaken_Transfer line. */
export const DEBRIEF_MISTAKEN_TRANSFER_KEY: TextKey = 'debrief.mistakenTransferLine';
/** The Rule Card invitation. */
export const DEBRIEF_SHARE_INVITE_KEY: TextKey = 'debrief.shareInvite';
/** The "If you have been scammed" line. */
export const DEBRIEF_SCAMMED_LINE_KEY: TextKey = 'debrief.scammedLine';
/** The fiction note. */
export const DEBRIEF_FICTION_NOTE_KEY: TextKey = 'debrief.fictionNote';

/** The three Rule Card rules. */
export const RULE_NUMBERS = [1, 2, 3] as const;
export type RuleNumber = (typeof RULE_NUMBERS)[number];
/** `debrief.rule.<n>` */
export const debriefRuleKey = (rule: RuleNumber): TextKey => `debrief.rule.${rule}`;

/** The two shared news links (R1.9). */
export const NEWS_NUMBERS = [1, 2] as const;
export type NewsNumber = (typeof NEWS_NUMBERS)[number];
/** `debrief.news.<n>.title` */
export const newsTitleKey = (news: NewsNumber): TextKey => `debrief.news.${news}.title`;
/** `debrief.news.<n>.description` */
export const newsDescriptionKey = (news: NewsNumber): TextKey => `debrief.news.${news}.description`;
/** `debrief.news.<n>.languageNote`, the article-in-Vietnamese label, EN only (R19.7). */
export const newsLanguageNoteKey = (news: NewsNumber): TextKey => `debrief.news.${news}.languageNote`;

// --- The Required_Key_Set ---------------------------------------------------

const BOTH: readonly TextKeyLanguage[] = LANGUAGES;
const EN_ONLY: readonly TextKeyLanguage[] = ['EN'];

/**
 * The Required_Key_Set for `caseData` (R19.1, design "Text_Key scheme"): the
 * per-ID keys for the clue, Conclusion and choice IDs the data holds, plus the
 * fixed catalog, HUD, flashback and debrief keys. For Case #01 it holds 120
 * keys, 118 of them required in both Languages and the two
 * `debrief.news.<n>.languageNote` keys in EN only (R19.7).
 *
 * Entries follow the order of the design table groups and each key appears once, even when the
 * data repeats an ID; `src/cases` rejects such data separately (R1.3).
 */
export function requiredTextKeys(
  caseData: Pick<CaseData, 'clues' | 'deductions' | 'flashbackChoices'>,
): readonly RequiredTextKey[] {
  const entries = new Map<TextKey, RequiredTextKey>();
  const add = (key: TextKey, languages: readonly TextKeyLanguage[] = BOTH): void => {
    if (!entries.has(key)) entries.set(key, { key, languages });
  };

  // Case_Catalog titles, CASE_SELECT.
  for (const entry of CASE_CATALOG) add(caseTitleKey(entry.caseId));
  add(COMING_SOON_NOTICE_KEY);

  // HUD header, Stages, clock labels.
  add(HUD_LOCATION_KEY);
  add(HUD_CLUE_COUNTER_KEY);
  for (const stage of STAGE_IDS) {
    add(stageObjectiveKey(stage));
    add(stageQuestionKey(stage));
  }
  for (const key of Object.values(CLOCK_KEYS)) add(key);

  // Clue cards, Conclusions, Reconstruct.
  for (const clue of caseData.clues) {
    add(clueTitleKey(clue.id));
    add(clueSummaryKey(clue.id));
  }
  for (const ded of caseData.deductions) {
    add(dedHeadingKey(ded.id));
    add(dedTextKey(ded.id));
  }
  add(RECONSTRUCT_LEAD_LINE_KEY);

  // Phone.
  add(FIND_PASSCODE_KEY);
  add(WRONG_PASSCODE_KEY);
  add(TRAP_WARNING_KEY);

  // Hints.
  for (const obj of OBJ_IDS) add(hintAreaKey(obj));
  add(HINT_PASSCODE_KEY);
  for (const ded of caseData.deductions) add(hintQuestionKey(ded.id));
  add(HINT_PAIR_HIGHLIGHT_KEY);
  add(HINT_FULL_HIGHLIGHT_KEY);
  add(HINT_RECONSTRUCT_KEY);

  // Flashback.
  add(beatContentKey(1));
  add(BEAT1_DEPOSIT_RESULT_KEY);
  add(beatExplanationKey(1));
  add(beatContentKey(2));
  add(beatExplanationKey(2));
  add(beatContentKey(3));
  add(beatExplanationKey(3));
  add(BEAT4_OFFICER_MESSAGE_KEY);
  add(BEAT4_INCOMING_CALL_KEY);
  for (const choice of caseData.flashbackChoices) add(choiceCaptionKey(choice.id));

  // Consequences.
  for (const outcome of OUTCOMES) {
    add(consequenceTitleKey(outcome));
    add(consequenceTextKey(outcome));
    add(consequenceMoneyKey(outcome));
  }

  // Debrief.
  for (const step of TIMELINE_STEPS) add(debriefTimelineKey(step));
  for (const skill of SKILL_IDS) add(skillNameKey(skill));
  for (const level of SKILL_LEVELS) add(skillLevelKey(level));
  for (const [skill, level] of DEBRIEF_LINE_PAIRS) add(debriefLineKey(skill, level));
  add(DEBRIEF_MISTAKEN_TRANSFER_KEY);
  add(DEBRIEF_SHARE_INVITE_KEY);
  add(DEBRIEF_SCAMMED_LINE_KEY);
  add(DEBRIEF_FICTION_NOTE_KEY);
  for (const rule of RULE_NUMBERS) add(debriefRuleKey(rule));
  for (const news of NEWS_NUMBERS) {
    add(newsTitleKey(news));
    add(newsDescriptionKey(news));
    add(newsLanguageNoteKey(news), EN_ONLY);
  }

  return [...entries.values()];
}
