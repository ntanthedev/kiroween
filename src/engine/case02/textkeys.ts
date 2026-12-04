// Language-neutral Text_Key definitions and 202-key Required_Key_Set for Case #02.
// Every key uses the `case02.*` namespace (except `caseSelect.case03ComingSoonNotice`)
// so it never collides with Case #01 keys (R18.1-R18.6).
import type { TextKey } from '../textkeys';
import {
  CASE02_EVIDENCE_IDS,
  CASE02_HINT_OBJ_IDS,
  CASE02_HYPOTHESIS_IDS,
  CASE02_LANGUAGES,
  CASE02_OBJ_IDS,
  CASE02_PILLAR_GRADES,
  CASE02_PILLAR_IDS,
  CASE02_POV_CHOICES,
  CASE02_VERDICTS,
  type Case02EvidenceId,
  type Case02HypothesisId,
  type Case02Language,
  type Case02ObjId,
  type Case02PillarGrade,
  type Case02PillarId,
  type Case02PovChoice,
  type Case02Verdict,
} from './ids';
import type { Case02Data } from './types';

export type Case02RequiredTextKey = {
  readonly key: TextKey;
  readonly languages: readonly Case02Language[];
};

export const CASE02_STAGE_IDS = [
  'investigate',
  'matchCall',
  'deduce',
  'reconstruct',
  'flashback',
  'decision',
] as const;
export type Case02StageId = (typeof CASE02_STAGE_IDS)[number];

export const CASE02_TIMELINE_STEPS = [1, 2, 3, 4, 5] as const;
export type Case02TimelineStep = (typeof CASE02_TIMELINE_STEPS)[number];

export const CASE02_RULE_NUMBERS = [1, 2, 3] as const;
export type Case02RuleNumber = (typeof CASE02_RULE_NUMBERS)[number];

// --- 1. Catalog / Shared Notice (2) -----------------------------------------

export const CASE02_TITLE_KEY: TextKey = 'case02.case.title';
export const CASE03_COMING_SOON_NOTICE_KEY: TextKey = 'caseSelect.case03ComingSoonNotice';

// --- 2. Briefing & OhioHouseMapArt SVG (8) ----------------------------------

export const CASE02_BRIEFING_KEYS = {
  heading: 'case02.briefing.heading',
  caller: 'case02.briefing.caller',
  callerRole: 'case02.briefing.callerRole',
  dialogue: 'case02.briefing.dialogue',
  consentNote: 'case02.briefing.consentNote',
  accept: 'case02.briefing.accept',
  backToBoard: 'case02.briefing.backToBoard',
  houseMapAlt: 'case02.briefing.houseMapAlt',
} as const satisfies Record<string, TextKey>;

// --- 3. HUD & Stages (16) ---------------------------------------------------

export const CASE02_HUD_LOCATION_KEY: TextKey = 'case02.hud.location';
export const CASE02_HUD_EVIDENCE_COUNTER_KEY: TextKey = 'case02.hud.evidenceCounter';
export const CASE02_HUD_PENLIGHT_ON_KEY: TextKey = 'case02.hud.penlightOn';
export const CASE02_HUD_PENLIGHT_OFF_KEY: TextKey = 'case02.hud.penlightOff';

export const CASE02_HUD_KEYS = {
  location: CASE02_HUD_LOCATION_KEY,
  evidenceCounter: CASE02_HUD_EVIDENCE_COUNTER_KEY,
  penlightOn: CASE02_HUD_PENLIGHT_ON_KEY,
  penlightOff: CASE02_HUD_PENLIGHT_OFF_KEY,
} as const satisfies Record<string, TextKey>;

export const case02StageObjectiveKey = (stage: Case02StageId): TextKey =>
  `case02.hud.stage.${stage}.objective`;
export const case02StageQuestionKey = (stage: Case02StageId): TextKey =>
  `case02.hud.stage.${stage}.question`;

// --- 4. Clock Labels (4) ----------------------------------------------------

export const CASE02_CLOCK_KEYS = {
  present: 'case02.clock.present',
  beat1: 'case02.clock.beat1',
  beat2: 'case02.clock.beat2',
  decision: 'case02.clock.decision',
} as const satisfies Record<string, TextKey>;

// --- 5. Room Prop Labels & Simulated Dossier Badge (13) ---------------------

export const case02ObjNameKey = (obj: Case02ObjId): TextKey => `case02.label.${obj}.name`;
export const case02ObjActionKey = (obj: Case02ObjId): TextKey => `case02.label.${obj}.action`;
export const CASE02_BOARD_LABEL_NAME_KEY: TextKey = 'case02.label.OBJ_06.name';
export const CASE02_BOARD_LABEL_ACTION_KEY: TextKey = 'case02.label.OBJ_06.action';
export const CASE02_SIMULATED_BADGE_KEY: TextKey = 'case02.simulatedBadge';

// --- 6-8. Room Props, Multi-App Desktop, Phone & SVG Copy (18 + 25 + 9 = 52)

export const CASE02_OBJ01_KEYS = {
  heading: 'case02.obj01.heading',
  entryLabel: 'case02.obj01.entryLabel',
  entryText: 'case02.obj01.entryText',
  context: 'case02.obj01.context',
  checkAction: 'case02.obj01.checkAction',
} as const satisfies Record<string, TextKey>;

export const CASE02_OBJ02_KEYS = {
  heading: 'case02.obj02.heading',
  summary: 'case02.obj02.summary',
  note: 'case02.obj02.note',
  inspectAction: 'case02.obj02.inspectAction',
  wire01: 'case02.obj02.wire01',
  wire02: 'case02.obj02.wire02',
  totalLedger: 'case02.obj02.totalLedger',
} as const satisfies Record<string, TextKey>;

export const CASE02_OBJ03_KEYS = {
  portraitAlt: 'case02.obj03.portraitAlt',
  plaqueAlt: 'case02.obj03.plaqueAlt',
  plaqueHeadline: 'case02.obj03.plaqueHeadline',
  plaqueSchoolLine: 'case02.obj03.plaqueSchoolLine',
  plaqueHonoreeLine: 'case02.obj03.plaqueHonoreeLine',
  mantelClockNote: 'case02.obj03.mantelClockNote',
} as const satisfies Record<string, TextKey>;

export const CASE02_OBJ04_KEYS = {
  heading: 'case02.obj04.heading',
  digestPhotoAlt: 'case02.obj04.digestPhotoAlt',
  tab1Title: 'case02.obj04.tab1.title',
  tab1Url: 'case02.obj04.tab1.url',
  tab1Body: 'case02.obj04.tab1.body',
  tab1PopupPhone: 'case02.obj04.tab1.popupPhone',
  tab1Action: 'case02.obj04.tab1.action',
  devtoolsDomFindings: 'case02.obj04.devtoolsDomFindings',
  tab2Title: 'case02.obj04.tab2.title',
  tab2SecurityLog: 'case02.obj04.tab2.securityLog',
  tab2OfficialGuide: 'case02.obj04.tab2.officialGuide',
  tab2Action: 'case02.obj04.tab2.action',
  sessionLogTitle: 'case02.obj04.sessionLog.title',
  sessionLogBody: 'case02.obj04.sessionLog.body',
  sessionLogAction: 'case02.obj04.sessionLog.action',
  privacyDiagramAlt: 'case02.obj04.privacyDiagramAlt',
  privacyStepLocalScreen: 'case02.obj04.privacyStepLocalScreen',
  privacyStepCurtainMask: 'case02.obj04.privacyStepCurtainMask',
  privacyStepBackgroundTransfer: 'case02.obj04.privacyStepBackgroundTransfer',
  tab3Title: 'case02.obj04.tab3.title',
  tab3Article1: 'case02.obj04.tab3.article1',
  tab3Article2: 'case02.obj04.tab3.article2',
  tab3TraceAction: 'case02.obj04.tab3.traceAction',
  tab3BusinessResult: 'case02.obj04.tab3.businessResult',
  tab3BusinessAction: 'case02.obj04.tab3.businessAction',
} as const satisfies Record<string, TextKey>;

export const CASE02_OBJ05_KEYS = {
  heading: 'case02.obj05.heading',
  callEntryTime: 'case02.obj05.callEntryTime',
  callEntryDirection: 'case02.obj05.callEntryDirection',
  callEntryNumber: 'case02.obj05.callEntryNumber',
  callEntryDuration: 'case02.obj05.callEntryDuration',
  checkAction: 'case02.obj05.checkAction',
  bankFraudSms: 'case02.obj05.bankFraudSms',
  emilyCallbackNote: 'case02.obj05.emilyCallbackNote',
  contactsSummary: 'case02.obj05.contactsSummary',
} as const satisfies Record<string, TextKey>;

/** Unified room prop map (includes backwards-compatible aliases for `701ab88` UI callers). */
export const CASE02_ROOM_PROP_KEYS = {
  obj01Heading: CASE02_OBJ01_KEYS.heading,
  obj01EntryLabel: CASE02_OBJ01_KEYS.entryLabel,
  obj01EntryText: CASE02_OBJ01_KEYS.entryText,
  obj01Context: CASE02_OBJ01_KEYS.context,
  obj01CheckAction: CASE02_OBJ01_KEYS.checkAction,
  obj02Heading: CASE02_OBJ02_KEYS.heading,
  obj02Summary: CASE02_OBJ02_KEYS.summary,
  obj02Note: CASE02_OBJ02_KEYS.note,
  obj02InspectAction: CASE02_OBJ02_KEYS.inspectAction,
  obj02Wire01: CASE02_OBJ02_KEYS.wire01,
  obj02Wire02: CASE02_OBJ02_KEYS.wire02,
  obj02TotalLedger: CASE02_OBJ02_KEYS.totalLedger,
  obj03Heading: CASE02_OBJ03_KEYS.plaqueHeadline,
  obj03Caption: CASE02_OBJ03_KEYS.mantelClockNote,
  obj03PortraitAlt: CASE02_OBJ03_KEYS.portraitAlt,
  obj03PlaqueAlt: CASE02_OBJ03_KEYS.plaqueAlt,
  obj03PlaqueHeadline: CASE02_OBJ03_KEYS.plaqueHeadline,
  obj03PlaqueSchoolLine: CASE02_OBJ03_KEYS.plaqueSchoolLine,
  obj03PlaqueHonoreeLine: CASE02_OBJ03_KEYS.plaqueHonoreeLine,
  obj03MantelClockNote: CASE02_OBJ03_KEYS.mantelClockNote,
  obj04Heading: CASE02_OBJ04_KEYS.heading,
  obj04DigestPhotoAlt: CASE02_OBJ04_KEYS.digestPhotoAlt,
  obj04Tab1Title: CASE02_OBJ04_KEYS.tab1Title,
  obj04Tab1Url: CASE02_OBJ04_KEYS.tab1Url,
  obj04Tab1Body: CASE02_OBJ04_KEYS.tab1Body,
  obj04Tab1PopupPhone: CASE02_OBJ04_KEYS.tab1PopupPhone,
  obj04Tab1Action: CASE02_OBJ04_KEYS.tab1Action,
  obj04DevtoolsDomFindings: CASE02_OBJ04_KEYS.devtoolsDomFindings,
  obj04Tab2Title: CASE02_OBJ04_KEYS.tab2Title,
  obj04Tab2SecurityLog: CASE02_OBJ04_KEYS.tab2SecurityLog,
  obj04Tab2OfficialGuide: CASE02_OBJ04_KEYS.tab2OfficialGuide,
  obj04Tab2Action: CASE02_OBJ04_KEYS.tab2Action,
  obj04SessionLogTitle: CASE02_OBJ04_KEYS.sessionLogTitle,
  obj04SessionLogBody: CASE02_OBJ04_KEYS.sessionLogBody,
  obj04SessionLogAction: CASE02_OBJ04_KEYS.sessionLogAction,
  obj04PrivacyDiagramAlt: CASE02_OBJ04_KEYS.privacyDiagramAlt,
  obj04PrivacyStepLocalScreen: CASE02_OBJ04_KEYS.privacyStepLocalScreen,
  obj04PrivacyStepCurtainMask: CASE02_OBJ04_KEYS.privacyStepCurtainMask,
  obj04PrivacyStepBackgroundTransfer: CASE02_OBJ04_KEYS.privacyStepBackgroundTransfer,
  obj04Tab3Title: CASE02_OBJ04_KEYS.tab3Title,
  obj04Tab3Article1: CASE02_OBJ04_KEYS.tab3Article1,
  obj04Tab3Article2: CASE02_OBJ04_KEYS.tab3Article2,
  obj04Tab3TraceAction: CASE02_OBJ04_KEYS.tab3TraceAction,
  obj04Tab3BusinessResult: CASE02_OBJ04_KEYS.tab3BusinessResult,
  obj04Tab3BusinessAction: CASE02_OBJ04_KEYS.tab3BusinessAction,
  obj05Heading: CASE02_OBJ05_KEYS.heading,
  obj05CallEntryTime: CASE02_OBJ05_KEYS.callEntryTime,
  obj05CallEntryDirection: CASE02_OBJ05_KEYS.callEntryDirection,
  obj05CallEntryNumber: CASE02_OBJ05_KEYS.callEntryNumber,
  obj05CallEntryDuration: CASE02_OBJ05_KEYS.callEntryDuration,
  obj05CheckAction: CASE02_OBJ05_KEYS.checkAction,
  obj05BankFraudSms: CASE02_OBJ05_KEYS.bankFraudSms,
  obj05EmilyCallbackNote: CASE02_OBJ05_KEYS.emilyCallbackNote,
  obj05ContactsSummary: CASE02_OBJ05_KEYS.contactsSummary,
} as const satisfies Record<string, TextKey>;

// --- 9. Evidence Cards (12) -------------------------------------------------

export const case02EvidenceTitleKey = (id: Case02EvidenceId): TextKey =>
  `case02.evidence.${id}.title`;
export const case02EvidenceSummaryKey = (id: Case02EvidenceId): TextKey =>
  `case02.evidence.${id}.summary`;

// --- 10. Hypothesis Board (ACT2) (28) ---------------------------------------

export const case02VerdictKey = (verdict: Case02Verdict): TextKey => `case02.verdict.${verdict}`;
export const case02HypothesisStatementKey = (id: Case02HypothesisId): TextKey =>
  `case02.hypothesis.${id}.statement`;
export const case02HypothesisSummaryKey = (id: Case02HypothesisId): TextKey =>
  `case02.hypothesis.${id}.summary`;
export const CASE02_H2_CHRONOLOGY_LABEL_KEY: TextKey = 'case02.hypothesis.H2.chronologyLabel';

export const CASE02_BOARD_KEYS = {
  title: 'case02.board.title',
  instructions: 'case02.board.instructions',
  submit: 'case02.board.submit',
  close: 'case02.board.close',
  returnToDossier: 'case02.board.returnToDossier',
  selectAnotherVerdict: 'case02.board.selectAnotherVerdict',
  reconstruct: 'case02.board.reconstruct',
  reconstructLead: 'case02.board.reconstructLead',
  h3Callout: 'case02.board.h3Callout',
  wrongEvidence: 'case02.board.feedback.wrongEvidence',
  wrongVerdict: 'case02.board.feedback.wrongVerdict',
  wrongOrder: 'case02.board.feedback.wrongOrder',
  h3SingleSource: 'case02.board.feedback.h3SingleSource',
} as const satisfies Record<string, TextKey>;

export const case02TimelineKey = (step: Case02TimelineStep): TextKey =>
  `case02.timeline.${step}`;

// --- 11. Four-Tier Assistant Hints (14) -------------------------------------

export const case02HintAreaKey = (obj: Case02ObjId): TextKey => `case02.hint.area.${obj}`;
export const case02HintQuestionKey = (id: Case02HypothesisId): TextKey =>
  `case02.hint.question.${id}`;
export const case02HintPairHighlightKey = (id: Case02HypothesisId): TextKey =>
  `case02.hint.pairHighlight.${id}`;
export const case02HintGuideKey = (id: Case02HypothesisId): TextKey => `case02.hint.guide.${id}`;
export const CASE02_HINT_RECONSTRUCT_KEY: TextKey = 'case02.hint.reconstruct';

// --- 12. Margaret POV (ACT3) (15) -------------------------------------------

export const CASE02_ACT3_KEYS = {
  historicalDisclaimer: 'case02.act3.historicalDisclaimer',
  beat1Content: 'case02.act3.beat1.content',
  beat2Content: 'case02.act3.beat2.content',
  decisionPrompt: 'case02.act3.decision.prompt',
  continueAction: 'case02.act3.continue',
  proceedToDebrief: 'case02.act3.proceedToDebrief',
} as const satisfies Record<string, TextKey>;

export const case02PovLabelKey = (choice: Case02PovChoice): TextKey =>
  `case02.pov.${choice}.label`;
export const case02PovReactionKey = (choice: Case02PovChoice): TextKey =>
  `case02.pov.${choice}.reaction`;
export const case02PovExplanationKey = (choice: Case02PovChoice): TextKey =>
  `case02.pov.${choice}.explanation`;

// --- 13. The Notebook Debrief, 4 Pillars & Rule Card (ACT4) (38) ------------

export const CASE02_DEBRIEF_KEYS = {
  heading: 'case02.debrief.heading',
  notebookNote: 'case02.debrief.notebookNote',
  margaretLine: 'case02.debrief.margaretLine',
  emilyLine: 'case02.debrief.emilyLine',
  whatHappened: 'case02.debrief.summary.whatHappened',
  decisiveEvidence: 'case02.debrief.summary.decisiveEvidence',
  whatRemainsUnknown: 'case02.debrief.summary.whatRemainsUnknown',
  historicalDisclaimer: 'case02.debrief.historicalDisclaimer',
  alternativesHeading: 'case02.debrief.alternativesHeading',
  simulatorHeading: 'case02.debrief.alternativesHeading',
  simulatorClear: 'case02.debrief.simulatorClear',
  ruleCardTakeaway: 'case02.debrief.ruleCardTakeaway',
  ruleCardStamp: 'case02.debrief.ruleCardStamp',
  ruleCardTitle: 'case02.debrief.heading',
  ruleCardFooter: 'case02.debrief.ruleCardFooter',
  ftcTitle: 'case02.debrief.ftc.title',
  ftcDescription: 'case02.debrief.ftc.description',
  fictionNote: 'case02.debrief.fictionNote',
} as const satisfies Record<string, TextKey>;

export const case02RuleKey = (rule: Case02RuleNumber): TextKey => `case02.debrief.rule.${rule}`;

export const case02PillarNameKey = (pillarId: Case02PillarId): TextKey =>
  `case02.pillar.${pillarId}.name`;
export const case02PillarGradeKey = (grade: Case02PillarGrade): TextKey =>
  `case02.pillarGrade.${grade}`;
export const case02PillarFeedbackKey = (
  pillarId: Case02PillarId,
  grade: Case02PillarGrade,
): TextKey => `case02.pillar.${pillarId}.${grade}`;

/**
 * Returns every required Text_Key (202 total) for Case #02 in both VI and EN.
 */
export function requiredCase02TextKeys(
  caseData?: Pick<Case02Data, 'evidences' | 'hypotheses' | 'povChoices'>,
): readonly Case02RequiredTextKey[] {
  const entries = new Map<TextKey, Case02RequiredTextKey>();
  const add = (key: TextKey): void => {
    if (!entries.has(key)) entries.set(key, { key, languages: CASE02_LANGUAGES });
  };

  // 1. Catalog & Shared Notice (2)
  add(CASE02_TITLE_KEY);
  add(CASE03_COMING_SOON_NOTICE_KEY);

  // 2. Briefing & Map SVG (8)
  for (const key of Object.values(CASE02_BRIEFING_KEYS)) add(key);

  // 3. HUD & Stages (4 + 12 = 16)
  for (const key of Object.values(CASE02_HUD_KEYS)) add(key);
  for (const stage of CASE02_STAGE_IDS) {
    add(case02StageObjectiveKey(stage));
    add(case02StageQuestionKey(stage));
  }

  // 4. Clock Labels (4)
  for (const key of Object.values(CASE02_CLOCK_KEYS)) add(key);

  // 5. Room Prop Labels & Simulated Badge (12 + 1 = 13)
  for (const obj of CASE02_OBJ_IDS) {
    add(case02ObjNameKey(obj));
    add(case02ObjActionKey(obj));
  }
  add(CASE02_BOARD_LABEL_NAME_KEY);
  add(CASE02_BOARD_LABEL_ACTION_KEY);
  add(CASE02_SIMULATED_BADGE_KEY);

  // 6-8. OBJ_01..OBJ_05 & SVGs (5 + 7 + 6 + 25 + 9 = 52)
  for (const key of Object.values(CASE02_OBJ01_KEYS)) add(key);
  for (const key of Object.values(CASE02_OBJ02_KEYS)) add(key);
  for (const key of Object.values(CASE02_OBJ03_KEYS)) add(key);
  for (const key of Object.values(CASE02_OBJ04_KEYS)) add(key);
  for (const key of Object.values(CASE02_OBJ05_KEYS)) add(key);

  // 9. Evidence Cards (12)
  const evidenceIds = caseData ? caseData.evidences.map((e) => e.id) : CASE02_EVIDENCE_IDS;
  for (const id of evidenceIds) {
    add(case02EvidenceTitleKey(id));
    add(case02EvidenceSummaryKey(id));
  }

  // 10. Hypothesis Board (3 + 6 + 1 + 13 + 5 = 28)
  for (const verdict of CASE02_VERDICTS) add(case02VerdictKey(verdict));
  const hypothesisIds = caseData ? caseData.hypotheses.map((h) => h.id) : CASE02_HYPOTHESIS_IDS;
  for (const id of hypothesisIds) {
    add(case02HypothesisStatementKey(id));
    add(case02HypothesisSummaryKey(id));
  }
  add(CASE02_H2_CHRONOLOGY_LABEL_KEY);
  for (const key of Object.values(CASE02_BOARD_KEYS)) add(key);
  for (const step of CASE02_TIMELINE_STEPS) add(case02TimelineKey(step));

  // 11. 4-Tier Assistant Hints (4 + 3 + 3 + 3 + 1 = 14)
  for (const obj of CASE02_HINT_OBJ_IDS) add(case02HintAreaKey(obj));
  for (const id of hypothesisIds) {
    add(case02HintQuestionKey(id));
    add(case02HintPairHighlightKey(id));
    add(case02HintGuideKey(id));
  }
  add(CASE02_HINT_RECONSTRUCT_KEY);

  // 12. ACT3 Margaret POV (6 + 9 = 15)
  for (const key of Object.values(CASE02_ACT3_KEYS)) add(key);
  const povChoices = caseData ? caseData.povChoices.map((c) => c.id) : CASE02_POV_CHOICES;
  for (const choice of povChoices) {
    add(case02PovLabelKey(choice));
    add(case02PovReactionKey(choice));
    add(case02PovExplanationKey(choice));
  }

  // 13. ACT4 Debrief, 4 Pillars & Rule Card (16 + 3 + 4 + 3 + 12 = 38)
  for (const key of Object.values(CASE02_DEBRIEF_KEYS)) add(key);
  for (const rule of CASE02_RULE_NUMBERS) add(case02RuleKey(rule));
  for (const pillarId of CASE02_PILLAR_IDS) {
    add(case02PillarNameKey(pillarId));
  }
  for (const grade of CASE02_PILLAR_GRADES) {
    add(case02PillarGradeKey(grade));
  }
  for (const pillarId of CASE02_PILLAR_IDS) {
    for (const grade of CASE02_PILLAR_GRADES) {
      add(case02PillarFeedbackKey(pillarId, grade));
    }
  }

  return [...entries.values()];
}
