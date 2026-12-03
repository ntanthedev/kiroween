// ID unions shared by the engine, the case data and the Text_Key builders
// (case-engine design: "Case_Data schema and cross-reference", "Text_Key scheme").
//
// Each union is derived from an `as const` tuple so the same list can feed a
// Zod `z.enum(...)` in `src/cases` without a second copy of the values.

/** The seven clues of Case #01. */
export const CLUE_IDS = [
  'CLUE_01',
  'CLUE_02',
  'CLUE_03',
  'CLUE_04',
  'CLUE_05',
  'CLUE_06',
  'CLUE_07',
] as const;
export type ClueId = (typeof CLUE_IDS)[number];

/**
 * The interaction points that can hold a clue. OBJ_06 (the deduction board)
 * holds no clue (R1.3), so it is not part of this union.
 */
export const OBJ_IDS = ['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05'] as const;
export type ObjId = (typeof OBJ_IDS)[number];

/** The three Conclusions of the Deduction_Board, in their fixed order. */
export const DED_IDS = ['DED_01', 'DED_02', 'DED_03'] as const;
export type DedId = (typeof DED_IDS)[number];

/** The three Final_Choice options of the 23:15 decision. */
export const CHOICE_IDS = ['CHOICE_A', 'CHOICE_B', 'CHOICE_C'] as const;
export type ChoiceId = (typeof CHOICE_IDS)[number];

/** The five scare events (script section 8). */
export const SCARE_IDS = ['SCARE_01', 'SCARE_02', 'SCARE_03', 'SCARE_04', 'SCARE_05'] as const;
export type ScareId = (typeof SCARE_IDS)[number];

/** The outcome each flashback choice leads to. */
export const OUTCOMES = ['bad', 'neutral', 'best'] as const;
export type Outcome = (typeof OUTCOMES)[number];

/**
 * The only values a clue's `skillTag` may take (R1.4). Validated only, never
 * read by scoring (R14.10).
 */
export const SKILL_TAGS = ['source_check', 'analyze', 'evaluate'] as const;
export type SkillTag = (typeof SKILL_TAGS)[number];

/**
 * The five debrief skills. The values are the `<skill>` segment of the
 * `debrief.skill.<skill>.name` and `debrief.line.<skill>.<level>` Text_Keys.
 */
export const SKILL_IDS = [
  'findSource',
  'analyze',
  'evaluate',
  'actCorrectly',
  'shareResponsibly',
] as const;
export type SkillId = (typeof SKILL_IDS)[number];

/**
 * The three Skill_Level labels. The values are the `<level>` segment of the
 * `debrief.level.<level>` and `debrief.line.<skill>.<level>` Text_Keys.
 */
export const SKILL_LEVELS = ['good', 'pass', 'needsAttention'] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

/** The two Languages of the game (R16.2). */
export const LANGUAGES = ['VI', 'EN'] as const;
export type Language = (typeof LANGUAGES)[number];

/** The three evidence marks of the officer's messages (R7.7). */
export const OFFICER_FINDINGS = ['INSIGNIA', 'NAMEPLATE', 'ACCOUNT'] as const;
export type OfficerFinding = (typeof OFFICER_FINDINGS)[number];

/** The four Beats of the flashback (R10.*). */
export type Beat = 1 | 2 | 3 | 4;

/**
 * The three Phone_Actions of Beat 4, each with the Final_Choice it records
 * (R11.6). The order is the order of the buttons on the Beat 4 screen.
 */
export const PHONE_ACTION_CHOICES = [
  { phoneAction: 'TRANSFER', choice: 'CHOICE_A' },
  { phoneAction: 'DECLINE', choice: 'CHOICE_B' },
  { phoneAction: 'ANSWER', choice: 'CHOICE_C' },
] as const satisfies readonly { readonly phoneAction: string; readonly choice: ChoiceId }[];
export type PhoneAction = (typeof PHONE_ACTION_CHOICES)[number]['phoneAction'];