// Emitted Engine_Events for Case #02: The Other End (R2.6, R7.1-R7.7).
import type { Case02EvidenceId, Case02ScareId } from './ids';

export type Case02EventId = {
  readonly runId: number;
  readonly seq: number;
};

export type Case02Event =
  | {
      readonly kind: 'EVIDENCE_COLLECTED';
      readonly evidenceId: Case02EvidenceId;
      readonly id: Case02EventId;
    }
  | {
      readonly kind: 'C2_SCARE';
      readonly scare: Case02ScareId;
      readonly id: Case02EventId;
    }
  | {
      readonly kind: 'CASE02_RECONSTRUCTED';
      readonly id: Case02EventId;
    };

export type Case02EventDraft =
  | { readonly kind: 'EVIDENCE_COLLECTED'; readonly evidenceId: Case02EvidenceId }
  | { readonly kind: 'C2_SCARE'; readonly scare: Case02ScareId }
  | { readonly kind: 'CASE02_RECONSTRUCTED' };
