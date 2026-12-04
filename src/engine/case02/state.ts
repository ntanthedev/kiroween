// State model and factory for Case #02: The Other End.
// NOTE: `Case02State` names the active run field `active` (NEVER `run`) to comply
// with `src/ui/selectors-only.test.ts`.
import type { Language } from '../ids';
import type {
  Case02Act3Step,
  Case02Data,
  Case02EvidenceId,
  Case02HypothesisId,
  Case02LifecyclePhase,
  Case02ObjId,
  Case02PovChoice,
  Case02ValidationIssue,
  Case02ValidationResult,
  Case02Verdict,
} from './types';

export type Case02Preferences = {
  language: Language;
  reduceEffects: boolean;
  case02Finished: boolean;
};

export type Case02BoardFeedback =
  | 'WRONG_EVIDENCE'
  | 'WRONG_VERDICT'
  | 'WRONG_ORDER'
  | 'H3_SINGLE_SOURCE';

export type Case02Hint =
  | { tier: 'AREA'; object: Case02ObjId }
  | { tier: 'HYPOTHESIS_QUESTION'; hypothesisId: Case02HypothesisId }
  | {
      tier: 'HYPOTHESIS_GUIDE';
      hypothesisId: Case02HypothesisId;
      evidenceIds: readonly Case02EvidenceId[];
      verdict: Case02Verdict;
    }
  | { tier: 'RECONSTRUCT_POINTER' };

export type Case02IdSet<T extends string> = readonly T[];

export type Case02ActiveState = {
  runId: number;
  nextSeq: number;
  phase: Case02LifecyclePhase;

  // investigation marks & collected evidence
  notebookChecked: boolean;
  callLogChecked: boolean;
  articleSourceTraced: boolean;
  sameNameChecked: boolean;
  collectedEvidence: Case02IdSet<Case02EvidenceId>;

  // deduction board
  solvedHypotheses: Case02IdSet<Case02HypothesisId>;
  h3SingleSourceCalloutVisible: boolean;
  lastFeedback: Case02BoardFeedback | null;
  wrongAttempts: number;
  rewindHappened: boolean;

  // hints
  hintCount: number;
  currentHint: Case02Hint | null;

  // ACT3 Margaret POV
  act3Step: Case02Act3Step | null;
  primaryPovChoice: Case02PovChoice | null;
  attentionActive: boolean;

  // ACT4 debrief
  debriefPreviewChoice: Case02PovChoice | null;

  // pause / restart confirmation
  restartConfirmationVisible: boolean;
};

export type Case02State = {
  prefs: Case02Preferences;
  nextRunId: number;
  caseData: Case02Data;
  active: Case02ActiveState;
};

const compareIds = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const emptyIdSet = <T extends string>(): Case02IdSet<T> => Object.freeze([]);

export function addToCase02IdSet<T extends string>(
  set: Case02IdSet<T>,
  id: T,
): Case02IdSet<T> {
  if (set.includes(id)) return set;
  return Object.freeze([...set, id].sort(compareIds));
}

export function freshCase02Active(
  phase: Case02LifecyclePhase,
  runId: number,
): Case02ActiveState {
  return {
    runId,
    nextSeq: 0,
    phase,
    notebookChecked: false,
    callLogChecked: false,
    articleSourceTraced: false,
    sameNameChecked: false,
    collectedEvidence: emptyIdSet(),
    solvedHypotheses: emptyIdSet(),
    h3SingleSourceCalloutVisible: false,
    lastFeedback: null,
    wrongAttempts: 0,
    rewindHappened: false,
    hintCount: 0,
    currentHint: null,
    act3Step: phase === 'ACT3' ? 'BEAT_1' : null,
    primaryPovChoice: null,
    attentionActive: phase === 'ACT3',
    debriefPreviewChoice: null,
    restartConfirmationVisible: false,
  };
}

function frozenCase02Data(data: Case02Data): Case02Data {
  const copy: Case02Data = {
    caseId: data.caseId,
    ...(data.devTitle === undefined ? {} : { devTitle: data.devTitle }),
    lossAmountUsd: data.lossAmountUsd,
    outgoingCallTime: data.outgoingCallTime,
    remoteSessionTime: data.remoteSessionTime,
    evidences: Object.freeze(
      data.evidences.map((e) =>
        Object.freeze({
          id: e.id,
          sourceObjects: Object.freeze([...e.sourceObjects]),
        }),
      ),
    ),
    hypotheses: Object.freeze(
      data.hypotheses.map((h) =>
        Object.freeze({
          id: h.id,
          expectedVerdict: h.expectedVerdict,
          requiredEvidence: Object.freeze([...h.requiredEvidence]),
          requiresChronology: h.requiresChronology,
          ...(h.expectedChronology === undefined
            ? {}
            : { expectedChronology: Object.freeze([...h.expectedChronology]) as readonly [Case02EvidenceId, Case02EvidenceId] }),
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
  kind: 'INVALID_CASE_DATA';
  issues: Case02ValidationIssue[];
};

export type CreateCase02EngineResult =
  | { ok: true; state: Case02State }
  | { ok: false; error: Case02LoadError };

export function createCase02Engine(
  validation: Case02ValidationResult,
): CreateCase02EngineResult {
  if (!validation.ok) {
    const issues = validation.issues.map((issue) => ({
      path: [...issue.path],
      message: issue.message,
    }));
    return { ok: false, error: { kind: 'INVALID_CASE_DATA', issues } };
  }
  return { ok: true, state: freshCase02Engine(validation.data) };
}
