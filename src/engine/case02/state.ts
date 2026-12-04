// State model and factory for Case #02: The Other End.
// NOTE: `Case02State` names the active attempt slice `active` (NEVER `run`) to comply
// with `src/ui/selectors-only.test.ts` (R2.1, R2.9).
import type { Language } from '../ids';
import {
  CASE02_E1_DOM_ANOMALIES,
  CASE02_EVIDENCE_IDS,
  CASE02_HYPOTHESIS_IDS,
  CASE02_SCARE_IDS,
  type Case02Act3Step,
  type Case02E1DomAnomaly,
  type Case02EvidenceId,
  type Case02HintObjId,
  type Case02HypothesisId,
  type Case02PovChoice,
  type Case02ScareId,
  type Case02Verdict,
} from './ids';
import type { Case02LifecyclePhase } from './phase';
import type {
  Case02Data,
  Case02ValidationIssue,
  Case02ValidationResult,
  Case02WireTransferSpec,
} from './types';

export type Case02Preferences = {
  readonly language: Language;
  readonly reduceEffects: boolean;
  readonly case02Finished: boolean;
};

export type Case02BoardFeedback =
  | 'WRONG_EVIDENCE'
  | 'WRONG_VERDICT'
  | 'WRONG_ORDER'
  | 'H3_SINGLE_SOURCE';

export type Case02Hint =
  | { readonly tier: 'AREA'; readonly object: Case02HintObjId }
  | { readonly tier: 'HYPOTHESIS_QUESTION'; readonly hypothesisId: Case02HypothesisId }
  | {
      readonly tier: 'HYPOTHESIS_PAIR_HIGHLIGHT';
      readonly hypothesisId: Case02HypothesisId;
      readonly evidenceIds: readonly [Case02EvidenceId, Case02EvidenceId];
    }
  | {
      readonly tier: 'HYPOTHESIS_FULL_GUIDE';
      readonly hypothesisId: Case02HypothesisId;
      readonly evidenceIds: readonly [Case02EvidenceId, Case02EvidenceId];
      readonly verdict: Case02Verdict;
      readonly chronology: readonly [Case02EvidenceId, Case02EvidenceId] | null;
    }
  | {
      readonly tier: 'HYPOTHESIS_GUIDE';
      readonly hypothesisId: Case02HypothesisId;
      readonly evidenceIds: readonly [Case02EvidenceId, Case02EvidenceId];
      readonly verdict: Case02Verdict;
    }
  | { readonly tier: 'RECONSTRUCT_POINTER' };

export type Case02IdSet<T extends string> = readonly T[];

export type Case02ActiveState = {
  readonly runId: number;
  readonly nextSeq: number;
  readonly phase: Case02LifecyclePhase;

  // ACT1 5-Tool Granular Inspection_Marks & Collected Evidence
  readonly e1AlertTabOpened: boolean;
  readonly e1DomFlags: Case02IdSet<Case02E1DomAnomaly>;
  readonly e2SecurityCompared: boolean;
  readonly e2GuideChecked: boolean;
  readonly notebookChecked: boolean;
  readonly callLogChecked: boolean;
  readonly e4SessionInspected: boolean;
  readonly e5InvoicesMatched: boolean;
  readonly articleSourceTraced: boolean;
  readonly sameNameChecked: boolean;
  readonly collectedEvidence: Case02IdSet<Case02EvidenceId>;

  // ACT2 Three-Verdict Corkboard & Epistemic Tracking
  readonly solvedHypotheses: Case02IdSet<Case02HypothesisId>;
  readonly h3SingleSourceCalloutVisible: boolean;
  readonly h1WrongAttempts: number;
  readonly h2ChronologyReversed: boolean;
  readonly h2WrongAttempts: number;
  readonly h3SingleSourceTriggered: boolean;
  readonly h3WrongAttempts: number;
  readonly wrongAttempts: number;
  readonly lastFeedback: Case02BoardFeedback | null;
  readonly rewindHappened: boolean;

  // One-Shot Psychological Cyber-Intrusion Scares
  readonly playedScares: Case02IdSet<Case02ScareId>;

  // Four-Tier Assistant Hints
  readonly hintCount: number;
  readonly currentHint: Case02Hint | null;

  // ACT3 19:12-19:14 Margaret POV & Presentation Marker
  readonly act3Step: Case02Act3Step | null;
  readonly decisionPresented: boolean;
  readonly primaryPovChoice: Case02PovChoice | null;
  readonly attentionActive: boolean;

  // ACT4 The Notebook Inline 19:14 Simulator
  readonly debriefPreviewChoice: Case02PovChoice | null;

  // Shared Pause / Restart Modal Guard
  readonly restartConfirmationVisible: boolean;
};

export type Case02State = {
  readonly prefs: Case02Preferences;
  readonly nextRunId: number;
  readonly caseData: Case02Data;
  readonly active: Case02ActiveState;
};

const EMPTY_FROZEN: readonly never[] = Object.freeze([]);
const emptyIdSet = <T extends string>(): Case02IdSet<T> => EMPTY_FROZEN;

export function addToCase02Ordered<T extends string>(
  set: Case02IdSet<T>,
  id: T,
  canonicalOrder: readonly T[],
): Case02IdSet<T> {
  if (set.includes(id)) return set;
  const combined = new Set<T>([...set, id]);
  return Object.freeze(canonicalOrder.filter((candidate) => combined.has(candidate)));
}

export function addCase02Evidence(
  set: Case02IdSet<Case02EvidenceId>,
  id: Case02EvidenceId,
): Case02IdSet<Case02EvidenceId> {
  return addToCase02Ordered(set, id, CASE02_EVIDENCE_IDS);
}

export function addCase02DomFlag(
  set: Case02IdSet<Case02E1DomAnomaly>,
  flag: Case02E1DomAnomaly,
): Case02IdSet<Case02E1DomAnomaly> {
  return addToCase02Ordered(set, flag, CASE02_E1_DOM_ANOMALIES);
}

export function addCase02SolvedHypothesis(
  set: Case02IdSet<Case02HypothesisId>,
  id: Case02HypothesisId,
): Case02IdSet<Case02HypothesisId> {
  return addToCase02Ordered(set, id, CASE02_HYPOTHESIS_IDS);
}

export function addCase02PlayedScare(
  set: Case02IdSet<Case02ScareId>,
  scare: Case02ScareId,
): Case02IdSet<Case02ScareId> {
  return addToCase02Ordered(set, scare, CASE02_SCARE_IDS);
}

const compareLex = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

export function addToCase02IdSet<T extends string>(
  set: Case02IdSet<T>,
  id: T,
): Case02IdSet<T> {
  if (set.includes(id)) return set;
  return Object.freeze([...set, id].sort(compareLex));
}

export function freshCase02Active(
  phase: Case02LifecyclePhase,
  runId: number,
): Case02ActiveState {
  return {
    runId,
    nextSeq: 0,
    phase,
    e1AlertTabOpened: false,
    e1DomFlags: emptyIdSet(),
    e2SecurityCompared: false,
    e2GuideChecked: false,
    notebookChecked: false,
    callLogChecked: false,
    e4SessionInspected: false,
    e5InvoicesMatched: false,
    articleSourceTraced: false,
    sameNameChecked: false,
    collectedEvidence: emptyIdSet(),
    solvedHypotheses: emptyIdSet(),
    h3SingleSourceCalloutVisible: false,
    h1WrongAttempts: 0,
    h2ChronologyReversed: false,
    h2WrongAttempts: 0,
    h3SingleSourceTriggered: false,
    h3WrongAttempts: 0,
    wrongAttempts: 0,
    lastFeedback: null,
    rewindHappened: false,
    playedScares: emptyIdSet(),
    hintCount: 0,
    currentHint: null,
    act3Step: phase === 'ACT3' ? 'BEAT_1' : null,
    decisionPresented: false,
    primaryPovChoice: null,
    attentionActive: phase === 'ACT3',
    debriefPreviewChoice: null,
    restartConfirmationVisible: false,
  };
}

function freezeWireTransfer(w: Case02WireTransferSpec): Case02WireTransferSpec {
  return Object.freeze({
    id: w.id,
    time: w.time,
    amountUsd: w.amountUsd,
  });
}

function frozenCase02Data(data: Case02Data): Case02Data {
  const wires: readonly [Case02WireTransferSpec, Case02WireTransferSpec] = Object.freeze([
    freezeWireTransfer(data.wireTransfers[0]),
    freezeWireTransfer(data.wireTransfers[1]),
  ]);

  const copy: Case02Data = {
    caseId: data.caseId,
    ...(data.devTitle === undefined ? {} : { devTitle: data.devTitle }),
    presentTime: data.presentTime,
    preCallStartTime: data.preCallStartTime,
    outgoingCallTime: data.outgoingCallTime,
    outgoingCallDuration: data.outgoingCallDuration,
    remoteSessionTime: data.remoteSessionTime,
    remoteSessionExactTime: data.remoteSessionExactTime,
    fraudAlertSmsTime: data.fraudAlertSmsTime,
    emilyCallTime: data.emilyCallTime,
    lossAmountUsd: data.lossAmountUsd,
    wireTransfers: wires,
    evidences: Object.freeze(
      data.evidences.map((e) =>
        Object.freeze({
          id: e.id,
          sourceObjects: Object.freeze([...e.sourceObjects]),
          forensicTool: e.forensicTool,
          pillarTag: e.pillarTag,
        }),
      ),
    ),
    hypotheses: Object.freeze(
      data.hypotheses.map((h) =>
        Object.freeze({
          id: h.id,
          expectedVerdict: h.expectedVerdict,
          requiredEvidence: Object.freeze([
            h.requiredEvidence[0],
            h.requiredEvidence[1],
          ] as const),
          requiresChronology: h.requiresChronology,
          ...(h.expectedChronology === undefined
            ? {}
            : {
                expectedChronology: Object.freeze([
                  h.expectedChronology[0],
                  h.expectedChronology[1],
                ] as const),
              }),
        }),
      ),
    ),
    povChoices: Object.freeze(
      data.povChoices.map((c) =>
        Object.freeze({
          id: c.id,
          easesAttention: c.easesAttention,
        }),
      ),
    ),
    ftcResourceUrl: data.ftcResourceUrl,
  };
  return Object.freeze(copy);
}

export function freshCase02Engine(caseData: Case02Data): Case02State {
  return {
    prefs: { language: 'EN', reduceEffects: false, case02Finished: false },
    nextRunId: 1001,
    caseData: frozenCase02Data(caseData),
    active: freshCase02Active('IDLE', 1000),
  };
}

export type Case02LoadError = {
  readonly kind: 'INVALID_CASE_DATA';
  readonly issues: Case02ValidationIssue[];
};

export type CreateCase02EngineResult =
  | { readonly ok: true; readonly state: Case02State }
  | { readonly ok: false; readonly error: Case02LoadError };

export function createCase02Engine(
  validation: Case02ValidationResult,
): CreateCase02EngineResult {
  if (!validation.ok) {
    const issues: Case02ValidationIssue[] = validation.issues.map((issue) => ({
      path: [...issue.path],
      message: issue.message,
    }));
    return { ok: false, error: { kind: 'INVALID_CASE_DATA', issues } };
  }
  return { ok: true, state: freshCase02Engine(validation.data) };
}
