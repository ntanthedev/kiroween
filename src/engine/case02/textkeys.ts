// Language-neutral Text_Key definitions and Required_Key_Set for Case #02.
// Every key uses the `case02.*` namespace (except `caseSelect.case03ComingSoonNotice`)
// so it never collides with Case #01 keys.
import type { TextKey } from '../textkeys';
import {
  CASE02_EVIDENCE_IDS,
  CASE02_HYPOTHESIS_IDS,
  CASE02_LANGUAGES,
  CASE02_OBJ_IDS,
  CASE02_POV_CHOICES,
  CASE02_VERDICTS,
  type Case02Data,
  type Case02EvidenceId,
  type Case02HypothesisId,
  type Case02Language,
  type Case02ObjId,
  type Case02PovChoice,
  type Case02Verdict,
} from './types';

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

// --- Catalog / Shared Notice ------------------------------------------------

export const CASE02_TITLE_KEY: TextKey = 'case02.case.title';
export const CASE03_COMING_SOON_NOTICE_KEY: TextKey = 'caseSelect.case03ComingSoonNotice';

// --- Briefing ---------------------------------------------------------------

export const CASE02_BRIEFING_KEYS = {
  heading: 'case02.briefing.heading',
  caller: 'case02.briefing.caller',
  callerRole: 'case02.briefing.callerRole',
  dialogue: 'case02.briefing.dialogue',
  consentNote: 'case02.briefing.consentNote',
  accept: 'case02.briefing.accept',
} as const satisfies Record<string, TextKey>;

// --- HUD & Clock ------------------------------------------------------------

export const CASE02_HUD_LOCATION_KEY: TextKey = 'case02.hud.location';
export const CASE02_HUD_EVIDENCE_COUNTER_KEY: TextKey = 'case02.hud.evidenceCounter';

export const case02StageObjectiveKey = (stage: Case02StageId): TextKey =>
  `case02.hud.stage.${stage}.objective`;
export const case02StageQuestionKey = (stage: Case02StageId): TextKey =>
  `case02.hud.stage.${stage}.question`;

export const CASE02_CLOCK_KEYS = {
  present: 'case02.clock.present',
  beat1: 'case02.clock.beat1',
  beat2: 'case02.clock.beat2',
  decision: 'case02.clock.decision',
} as const satisfies Record<string, TextKey>;

// --- Room Props & Simulated Dossier Overlays --------------------------------

export const case02ObjNameKey = (obj: Case02ObjId): TextKey => `case02.label.${obj}.name`;
export const case02ObjActionKey = (obj: Case02ObjId): TextKey => `case02.label.${obj}.action`;
export const CASE02_BOARD_LABEL_NAME_KEY: TextKey = 'case02.label.OBJ_06.name';
export const CASE02_BOARD_LABEL_ACTION_KEY: TextKey = 'case02.label.OBJ_06.action';
export const CASE02_SIMULATED_BADGE_KEY: TextKey = 'case02.simulatedBadge';

export const CASE02_ROOM_PROP_KEYS = {
  obj01Heading: 'case02.obj01.heading',
  obj01EntryLabel: 'case02.obj01.entryLabel',
  obj01EntryText: 'case02.obj01.entryText',
  obj01Context: 'case02.obj01.context',
  obj01CheckAction: 'case02.obj01.checkAction',
  obj02Heading: 'case02.obj02.heading',
  obj02Summary: 'case02.obj02.summary',
  obj02Note: 'case02.obj02.note',
  obj02InspectAction: 'case02.obj02.inspectAction',
  obj03Heading: 'case02.obj03.heading',
  obj03Caption: 'case02.obj03.caption',
  obj04Heading: 'case02.obj04.heading',
  obj04Tab1Title: 'case02.obj04.tab1.title',
  obj04Tab1Url: 'case02.obj04.tab1.url',
  obj04Tab1Body: 'case02.obj04.tab1.body',
  obj04Tab1PopupPhone: 'case02.obj04.tab1.popupPhone',
  obj04Tab1Action: 'case02.obj04.tab1.action',
  obj04Tab2Title: 'case02.obj04.tab2.title',
  obj04Tab2SecurityLog: 'case02.obj04.tab2.securityLog',
  obj04Tab2OfficialGuide: 'case02.obj04.tab2.officialGuide',
  obj04Tab2Action: 'case02.obj04.tab2.action',
  obj04SessionLogTitle: 'case02.obj04.sessionLog.title',
  obj04SessionLogBody: 'case02.obj04.sessionLog.body',
  obj04SessionLogAction: 'case02.obj04.sessionLog.action',
  obj04Tab3Title: 'case02.obj04.tab3.title',
  obj04Tab3Article1: 'case02.obj04.tab3.article1',
  obj04Tab3Article2: 'case02.obj04.tab3.article2',
  obj04Tab3TraceAction: 'case02.obj04.tab3.traceAction',
  obj04Tab3BusinessResult: 'case02.obj04.tab3.businessResult',
  obj04Tab3BusinessAction: 'case02.obj04.tab3.businessAction',
  obj05Heading: 'case02.obj05.heading',
  obj05CallEntryTime: 'case02.obj05.callEntryTime',
  obj05CallEntryDirection: 'case02.obj05.callEntryDirection',
  obj05CallEntryNumber: 'case02.obj05.callEntryNumber',
  obj05CheckAction: 'case02.obj05.checkAction',
} as const satisfies Record<string, TextKey>;

// --- Evidences --------------------------------------------------------------

export const case02EvidenceTitleKey = (id: Case02EvidenceId): TextKey =>
  `case02.evidence.${id}.title`;
export const case02EvidenceSummaryKey = (id: Case02EvidenceId): TextKey =>
  `case02.evidence.${id}.summary`;

// --- Hypothesis Board (ACT2) ------------------------------------------------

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

// --- Hints ------------------------------------------------------------------

export const case02HintAreaKey = (obj: Case02ObjId): TextKey => `case02.hint.area.${obj}`;
export const case02HintQuestionKey = (id: Case02HypothesisId): TextKey =>
  `case02.hint.question.${id}`;
export const case02HintGuideKey = (id: Case02HypothesisId): TextKey => `case02.hint.guide.${id}`;
export const CASE02_HINT_RECONSTRUCT_KEY: TextKey = 'case02.hint.reconstruct';

// --- Margaret POV (ACT3) ----------------------------------------------------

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

// --- The Notebook Debrief (ACT4) --------------------------------------------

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
  ruleCardTakeaway: 'case02.debrief.ruleCardTakeaway',
  ftcTitle: 'case02.debrief.ftc.title',
  ftcDescription: 'case02.debrief.ftc.description',
  fictionNote: 'case02.debrief.fictionNote',
} as const satisfies Record<string, TextKey>;

export const case02RuleKey = (rule: Case02RuleNumber): TextKey => `case02.debrief.rule.${rule}`;

/**
 * Returns every required Text_Key for Case #02 in both VI and EN.
 */
export function requiredCase02TextKeys(
  caseData?: Pick<Case02Data, 'evidences' | 'hypotheses' | 'povChoices'>,
): readonly Case02RequiredTextKey[] {
  const entries = new Map<TextKey, Case02RequiredTextKey>();
  const add = (key: TextKey): void => {
    if (!entries.has(key)) entries.set(key, { key, languages: CASE02_LANGUAGES });
  };

  add(CASE02_TITLE_KEY);
  add(CASE03_COMING_SOON_NOTICE_KEY);

  for (const key of Object.values(CASE02_BRIEFING_KEYS)) add(key);

  add(CASE02_HUD_LOCATION_KEY);
  add(CASE02_HUD_EVIDENCE_COUNTER_KEY);
  for (const stage of CASE02_STAGE_IDS) {
    add(case02StageObjectiveKey(stage));
    add(case02StageQuestionKey(stage));
  }
  for (const key of Object.values(CASE02_CLOCK_KEYS)) add(key);

  for (const obj of CASE02_OBJ_IDS) {
    add(case02ObjNameKey(obj));
    add(case02ObjActionKey(obj));
  }
  add(CASE02_BOARD_LABEL_NAME_KEY);
  add(CASE02_BOARD_LABEL_ACTION_KEY);
  add(CASE02_SIMULATED_BADGE_KEY);
  for (const key of Object.values(CASE02_ROOM_PROP_KEYS)) add(key);

  const evidenceIds = caseData ? caseData.evidences.map((e) => e.id) : CASE02_EVIDENCE_IDS;
  for (const id of evidenceIds) {
    add(case02EvidenceTitleKey(id));
    add(case02EvidenceSummaryKey(id));
  }

  for (const verdict of CASE02_VERDICTS) add(case02VerdictKey(verdict));

  const hypothesisIds = caseData ? caseData.hypotheses.map((h) => h.id) : CASE02_HYPOTHESIS_IDS;
  for (const id of hypothesisIds) {
    add(case02HypothesisStatementKey(id));
    add(case02HypothesisSummaryKey(id));
  }
  add(CASE02_H2_CHRONOLOGY_LABEL_KEY);

  for (const key of Object.values(CASE02_BOARD_KEYS)) add(key);
  for (const step of CASE02_TIMELINE_STEPS) add(case02TimelineKey(step));

  for (const obj of CASE02_OBJ_IDS) add(case02HintAreaKey(obj));
  for (const id of hypothesisIds) {
    add(case02HintQuestionKey(id));
    add(case02HintGuideKey(id));
  }
  add(CASE02_HINT_RECONSTRUCT_KEY);

  for (const key of Object.values(CASE02_ACT3_KEYS)) add(key);
  const povChoices = caseData ? caseData.povChoices.map((c) => c.id) : CASE02_POV_CHOICES;
  for (const choice of povChoices) {
    add(case02PovLabelKey(choice));
    add(case02PovReactionKey(choice));
    add(case02PovExplanationKey(choice));
  }

  for (const key of Object.values(CASE02_DEBRIEF_KEYS)) add(key);
  for (const rule of CASE02_RULE_NUMBERS) add(case02RuleKey(rule));

  return [...entries.values()];
}
