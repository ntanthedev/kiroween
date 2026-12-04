// Canonical readonly ID tuples and literal union types for Case #02: The Other End.
// Plain deterministic TypeScript only (obeys eslint src/engine/** boundaries).

export const CASE02_ID = 'case_02' as const;

export const CASE02_LANGUAGES = ['VI', 'EN'] as const;
export type Case02Language = (typeof CASE02_LANGUAGES)[number];

export const CASE02_OBJ_IDS = ['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05'] as const;
export type Case02ObjId = (typeof CASE02_OBJ_IDS)[number];

/** Hintable / evidence-bearing room objects (`OBJ_03` is decorative non-gating per R6.12, R10.1). */
export const CASE02_HINT_OBJ_IDS = ['OBJ_01', 'OBJ_02', 'OBJ_04', 'OBJ_05'] as const;
export type Case02HintObjId = (typeof CASE02_HINT_OBJ_IDS)[number];

export const CASE02_EVIDENCE_IDS = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6'] as const;
export type Case02EvidenceId = (typeof CASE02_EVIDENCE_IDS)[number];

export const CASE02_E1_DOM_ANOMALIES = [
  'NEWS_ARTICLE_ORIGIN',
  'MODAL_ONMOUSELEAVE_TRAP',
] as const;
export type Case02E1DomAnomaly = (typeof CASE02_E1_DOM_ANOMALIES)[number];

export const CASE02_HYPOTHESIS_IDS = ['H1', 'H2', 'H3'] as const;
export type Case02HypothesisId = (typeof CASE02_HYPOTHESIS_IDS)[number];

export const CASE02_VERDICTS = ['REFUTED', 'SUPPORTED', 'INSUFFICIENT'] as const;
export type Case02Verdict = (typeof CASE02_VERDICTS)[number];

export const CASE02_POV_CHOICES = [
  'CALL_POPUP',
  'BOOKMARKED_SUPPORT',
  'CALL_EMILY',
] as const;
export type Case02PovChoice = (typeof CASE02_POV_CHOICES)[number];

export const CASE02_ACT3_STEPS = ['BEAT_1', 'BEAT_2', 'DECISION', 'OUTCOME'] as const;
export type Case02Act3Step = (typeof CASE02_ACT3_STEPS)[number];

export const CASE02_SCARE_IDS = [
  'C2_SCARE_01',
  'C2_SCARE_02',
  'C2_SCARE_03',
  'C2_SCARE_04',
  'C2_SCARE_05',
  'C2_SCARE_06',
] as const;
export type Case02ScareId = (typeof CASE02_SCARE_IDS)[number];

export const CASE02_PILLAR_IDS = [
  'originVerification',
  'sequenceReconstruction',
  'sourceIndependence',
  'epistemicRestraint',
] as const;
export type Case02PillarId = (typeof CASE02_PILLAR_IDS)[number];

export const CASE02_PILLAR_GRADES = ['NEEDS_ATTENTION', 'VERIFIED', 'EXEMPLARY'] as const;
export type Case02PillarGrade = (typeof CASE02_PILLAR_GRADES)[number];

export const CASE02_FORENSIC_TOOLS = [
  'BrowserDevToolsInspector',
  'TimelineSyncComparator',
  'CrossMatchWidget',
  'DocumentForensicsLighttable',
  'SourceDiffTracer',
] as const;
export type Case02ForensicTool = (typeof CASE02_FORENSIC_TOOLS)[number];

export const CASE02_WIRE_IDS = ['WIRE_01', 'WIRE_02'] as const;
export type Case02WireId = (typeof CASE02_WIRE_IDS)[number];
