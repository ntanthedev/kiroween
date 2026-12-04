// Structural types for Case #02: The Other End ("Hồ sơ #02 — Đầu dây bên kia").
// Plain deterministic TypeScript only (obeys eslint src/engine/** boundaries).
import type {
  CASE02_ID,
  Case02EvidenceId,
  Case02ForensicTool,
  Case02HintObjId,
  Case02HypothesisId,
  Case02PillarId,
  Case02PovChoice,
  Case02Verdict,
  Case02WireId,
} from './ids';

export * from './ids';
export * from './phase';

export type Case02WireTransferSpec = {
  readonly id: Case02WireId;
  readonly time: string;
  readonly amountUsd: number;
};

export type Case02EvidenceSpec = {
  readonly id: Case02EvidenceId;
  readonly sourceObjects: readonly Case02HintObjId[];
  readonly forensicTool: Case02ForensicTool;
  readonly pillarTag: Case02PillarId;
};

export type Case02HypothesisSpec = {
  readonly id: Case02HypothesisId;
  readonly expectedVerdict: Case02Verdict;
  readonly requiredEvidence: readonly [Case02EvidenceId, Case02EvidenceId];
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
  readonly presentTime: string;
  readonly preCallStartTime: string;
  readonly outgoingCallTime: string;
  readonly outgoingCallDuration: string;
  readonly remoteSessionTime: string;
  readonly remoteSessionExactTime: string;
  readonly fraudAlertSmsTime: string;
  readonly emilyCallTime: string;
  readonly lossAmountUsd: number;
  readonly wireTransfers: readonly [Case02WireTransferSpec, Case02WireTransferSpec];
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
  | { readonly ok: true; readonly data: Case02Data }
  | { readonly ok: false; readonly issues: Case02ValidationIssue[] };
