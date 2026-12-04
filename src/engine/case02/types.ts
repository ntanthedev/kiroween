// Core types and ID tuples for Case #02: The Other End ("Hồ sơ #02 — Đầu dây bên kia").
// Plain deterministic TypeScript only (obeys eslint src/engine/** boundaries).

export const CASE02_ID = 'case_02' as const;

export const CASE02_EVIDENCE_IDS = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6'] as const;
export type Case02EvidenceId = (typeof CASE02_EVIDENCE_IDS)[number];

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

export const CASE02_OBJ_IDS = ['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05'] as const;
export type Case02ObjId = (typeof CASE02_OBJ_IDS)[number];

export const CASE02_LANGUAGES = ['VI', 'EN'] as const;
export type Case02Language = (typeof CASE02_LANGUAGES)[number];

export type Case02LifecyclePhase =
  | 'IDLE'
  | 'CASE_BRIEFING'
  | 'ACT1'
  | 'ACT2'
  | 'ACT3'
  | 'ACT4';

export type Case02EnginePhase =
  | 'CASE_SELECT'
  | 'CASE_BRIEFING'
  | 'ACT1'
  | 'ACT2'
  | 'ACT3'
  | 'ACT4';

export type Case02EvidenceSpec = {
  readonly id: Case02EvidenceId;
  readonly sourceObjects: readonly Case02ObjId[];
};

export type Case02HypothesisSpec = {
  readonly id: Case02HypothesisId;
  readonly expectedVerdict: Case02Verdict;
  readonly requiredEvidence: readonly Case02EvidenceId[];
  readonly requiresChronology: boolean;
  readonly expectedChronology?: readonly [Case02EvidenceId, Case02EvidenceId];
};

export type Case02PovChoiceSpec = {
  readonly id: Case02PovChoice;
  readonly easesAttention: boolean;
};

export type Case02Data = {
  readonly caseId: typeof CASE02_ID;
  readonly devTitle?: string;
  readonly lossAmountUsd: number;
  readonly outgoingCallTime: string;
  readonly remoteSessionTime: string;
  readonly evidences: readonly Case02EvidenceSpec[];
  readonly hypotheses: readonly Case02HypothesisSpec[];
  readonly povChoices: readonly Case02PovChoiceSpec[];
  readonly ftcResourceUrl: string;
};

export type Case02ValidationIssue = {
  path: (string | number)[];
  message: string;
};

export type Case02ValidationResult =
  | { ok: true; data: Case02Data }
  | { ok: false; issues: Case02ValidationIssue[] };
