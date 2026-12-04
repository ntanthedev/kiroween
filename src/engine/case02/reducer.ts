// Pure deterministic reducer and Engine_Events for Case #02: The Other End.
import type { Case02Action } from './actions';
import {
  allCase02HypothesesSolved,
  maybeClearCase02Hint,
  requestCase02HintOnActive,
} from './hints';
import {
  addToCase02IdSet,
  freshCase02Active,
  type Case02ActiveState,
  type Case02State,
} from './state';
import {
  CASE02_HYPOTHESIS_IDS,
  CASE02_LANGUAGES,
  CASE02_POV_CHOICES,
  CASE02_VERDICTS,
  type Case02Data,
  type Case02EvidenceId,
  type Case02HypothesisId,
  type Case02LifecyclePhase,
  type Case02PovChoice,
  type Case02Verdict,
} from './types';

export type Case02EventId = { runId: number; seq: number };

export type Case02Event =
  | { kind: 'EVIDENCE_COLLECTED'; evidenceId: Case02EvidenceId; id: Case02EventId }
  | { kind: 'CASE02_RECONSTRUCTED'; id: Case02EventId };

export type Case02DispatchResult = {
  state: Case02State;
  events: Case02Event[];
};

type EventDraft =
  | { kind: 'EVIDENCE_COLLECTED'; evidenceId: Case02EvidenceId }
  | { kind: 'CASE02_RECONSTRUCTED' };

type Emit = (draft: EventDraft) => void;

const PAUSE_PHASES: readonly Case02LifecyclePhase[] = ['ACT1', 'ACT2', 'ACT3'];

function routePreferences(state: Case02State, action: Case02Action): Case02State | null {
  switch (action.type) {
    case 'SET_CASE02_LANGUAGE': {
      if (!CASE02_LANGUAGES.includes(action.language)) return state;
      if (action.language === state.prefs.language) return state;
      return { ...state, prefs: { ...state.prefs, language: action.language } };
    }
    case 'SET_CASE02_REDUCE_EFFECTS': {
      if (typeof action.on !== 'boolean') return state;
      if (action.on === state.prefs.reduceEffects) return state;
      return { ...state, prefs: { ...state.prefs, reduceEffects: action.on } };
    }
    default:
      return null;
  }
}

function restartTo(state: Case02State, target: Case02LifecyclePhase): Case02State {
  return {
    ...state,
    nextRunId: state.nextRunId + 1,
    active: freshCase02Active(target, state.nextRunId),
  };
}

function routeRestart(state: Case02State, action: Case02Action): Case02State | null {
  const { active } = state;

  if (active.restartConfirmationVisible) {
    switch (action.type) {
      case 'CONFIRM_CASE02_RESTART':
        return restartTo(state, 'CASE_BRIEFING');
      case 'CANCEL_CASE02_RESTART':
        return { ...state, active: { ...active, restartConfirmationVisible: false } };
      default:
        return state;
    }
  }

  switch (action.type) {
    case 'REQUEST_CASE02_RESTART':
      return PAUSE_PHASES.includes(active.phase)
        ? { ...state, active: { ...active, restartConfirmationVisible: true } }
        : state;
    case 'RESTART_CASE02_PLAY_AGAIN':
      return active.phase === 'ACT4' ? restartTo(state, 'CASE_BRIEFING') : state;
    case 'EXIT_CASE_02_TO_BOARD':
      return active.phase === 'ACT4' || active.phase === 'CASE_BRIEFING'
        ? restartTo(state, 'IDLE')
        : state;
    case 'CONFIRM_CASE02_RESTART':
    case 'CANCEL_CASE02_RESTART':
      return state;
    default:
      return null;
  }
}

function collectEvidence(
  active: Case02ActiveState,
  evidenceId: Case02EvidenceId,
  emit: Emit,
): Case02ActiveState {
  if (active.collectedEvidence.includes(evidenceId)) return active;
  emit({ kind: 'EVIDENCE_COLLECTED', evidenceId });
  return {
    ...active,
    collectedEvidence: addToCase02IdSet(active.collectedEvidence, evidenceId),
  };
}

function handleAct1(
  active: Case02ActiveState,
  action: Case02Action,
  caseData: Case02Data,
  emit: Emit,
): Case02ActiveState {
  switch (action.type) {
    case 'OPEN_CASE02_BOARD':
      return { ...active, phase: 'ACT2' };
    case 'CHECK_NOTEBOOK_ENTRY': {
      if (active.notebookChecked) return active;
      let next: Case02ActiveState = { ...active, notebookChecked: true };
      if (next.callLogChecked) next = collectEvidence(next, 'E3', emit);
      return next;
    }
    case 'CHECK_OUTGOING_CALL': {
      if (active.callLogChecked) return active;
      let next: Case02ActiveState = { ...active, callLogChecked: true };
      if (next.notebookChecked) next = collectEvidence(next, 'E3', emit);
      return next;
    }
    case 'INSPECT_INVOICES':
      return collectEvidence(active, 'E5', emit);
    case 'INSPECT_SESSION_LOG':
      return collectEvidence(active, 'E4', emit);
    case 'INSPECT_SAVED_ALERT_TAB':
      return collectEvidence(active, 'E1', emit);
    case 'COMPARE_SECURITY_AND_GUIDE':
      return collectEvidence(active, 'E2', emit);
    case 'TRACE_PUBLIC_ARTICLES': {
      if (active.articleSourceTraced) return active;
      let next: Case02ActiveState = { ...active, articleSourceTraced: true };
      if (next.sameNameChecked) next = collectEvidence(next, 'E6', emit);
      return next;
    }
    case 'CHECK_SAME_NAME_BUSINESS': {
      if (active.sameNameChecked) return active;
      let next: Case02ActiveState = { ...active, sameNameChecked: true };
      if (next.articleSourceTraced) next = collectEvidence(next, 'E6', emit);
      return next;
    }
    case 'REQUEST_CASE02_HINT':
      return requestCase02HintOnActive(active, caseData);
    default:
      return active;
  }
}

function isHypothesisId(id: string): id is Case02HypothesisId {
  return (CASE02_HYPOTHESIS_IDS as readonly string[]).includes(id);
}

function isVerdict(v: string): v is Case02Verdict {
  return (CASE02_VERDICTS as readonly string[]).includes(v);
}

function handleSubmitHypothesis(
  active: Case02ActiveState,
  action: Extract<Case02Action, { type: 'SUBMIT_HYPOTHESIS' }>,
  caseData: Case02Data,
): Case02ActiveState {
  if (!isHypothesisId(action.hypothesisId) || !isVerdict(action.verdict)) {
    return active;
  }
  const { hypothesisId, verdict, evidenceIds, chronology } = action;
  if (active.solvedHypotheses.includes(hypothesisId)) return active;

  const spec = caseData.hypotheses.find((h) => h.id === hypothesisId);
  if (spec === undefined) return active;

  // Special H3 single-source misconception: selecting SUPPORTED on H3
  // highlights "According to the announcement..." without removing evidence.
  if (hypothesisId === 'H3' && verdict === 'SUPPORTED') {
    return {
      ...active,
      wrongAttempts: active.wrongAttempts + 1,
      h3SingleSourceCalloutVisible: true,
      lastFeedback: 'H3_SINGLE_SOURCE',
    };
  }

  const uniqueIds = [...new Set(evidenceIds)];
  const evidenceMatches =
    evidenceIds.length === spec.requiredEvidence.length &&
    uniqueIds.length === spec.requiredEvidence.length &&
    spec.requiredEvidence.every((id) => uniqueIds.includes(id)) &&
    uniqueIds.every((id) =>
      active.collectedEvidence.includes(id as Case02EvidenceId),
    );

  if (!evidenceMatches) {
    return {
      ...active,
      wrongAttempts: active.wrongAttempts + 1,
      h3SingleSourceCalloutVisible: false,
      lastFeedback: 'WRONG_EVIDENCE',
    };
  }

  if (verdict !== spec.expectedVerdict) {
    return {
      ...active,
      wrongAttempts: active.wrongAttempts + 1,
      h3SingleSourceCalloutVisible: false,
      lastFeedback: 'WRONG_VERDICT',
    };
  }

  if (spec.requiresChronology && spec.expectedChronology !== undefined) {
    const orderMatches =
      chronology !== undefined &&
      chronology[0] === spec.expectedChronology[0] &&
      chronology[1] === spec.expectedChronology[1];
    if (!orderMatches) {
      return {
        ...active,
        wrongAttempts: active.wrongAttempts + 1,
        h3SingleSourceCalloutVisible: false,
        lastFeedback: 'WRONG_ORDER',
      };
    }
  }

  return {
    ...active,
    solvedHypotheses: addToCase02IdSet(active.solvedHypotheses, hypothesisId),
    h3SingleSourceCalloutVisible: false,
    lastFeedback: null,
  };
}

function handleAct2(
  active: Case02ActiveState,
  action: Case02Action,
  caseData: Case02Data,
  emit: Emit,
): Case02ActiveState {
  switch (action.type) {
    case 'CLOSE_CASE02_BOARD':
      return { ...active, phase: 'ACT1' };
    case 'DISMISS_H3_CALLOUT':
      return active.h3SingleSourceCalloutVisible || active.lastFeedback === 'H3_SINGLE_SOURCE'
        ? {
            ...active,
            h3SingleSourceCalloutVisible: false,
            lastFeedback:
              active.lastFeedback === 'H3_SINGLE_SOURCE' ? null : active.lastFeedback,
          }
        : active;
    case 'SUBMIT_HYPOTHESIS':
      return handleSubmitHypothesis(active, action, caseData);
    case 'PRESS_CASE02_RECONSTRUCT': {
      if (!allCase02HypothesesSolved(active) || active.rewindHappened) return active;
      emit({ kind: 'CASE02_RECONSTRUCTED' });
      return {
        ...active,
        phase: 'ACT3',
        rewindHappened: true,
        act3Step: 'BEAT_1',
        attentionActive: true,
        h3SingleSourceCalloutVisible: false,
        lastFeedback: null,
        currentHint: null,
      };
    }
    case 'REQUEST_CASE02_HINT':
      return requestCase02HintOnActive(active, caseData);
    default:
      return active;
  }
}

function isPovChoice(choice: unknown): choice is Case02PovChoice {
  return typeof choice === 'string' && (CASE02_POV_CHOICES as readonly string[]).includes(choice);
}

function handleAct3(
  active: Case02ActiveState,
  action: Case02Action,
): Case02ActiveState {
  switch (action.type) {
    case 'ADVANCE_CASE02_ACT3': {
      if (active.act3Step === 'BEAT_1') {
        return { ...active, act3Step: 'BEAT_2' };
      }
      if (active.act3Step === 'BEAT_2') {
        return { ...active, act3Step: 'DECISION' };
      }
      return active;
    }
    case 'CHOOSE_CASE02_POV': {
      if (active.act3Step !== 'DECISION' || !isPovChoice(action.choice)) return active;
      return {
        ...active,
        primaryPovChoice: action.choice,
        act3Step: 'OUTCOME',
        attentionActive: action.choice === 'CALL_POPUP',
      };
    }
    case 'PROCEED_TO_CASE02_DEBRIEF': {
      if (active.act3Step !== 'OUTCOME' || active.primaryPovChoice === null) return active;
      return {
        ...active,
        phase: 'ACT4',
        act3Step: null,
        attentionActive: false,
      };
    }
    default:
      return active;
  }
}

function handleAct4(
  active: Case02ActiveState,
  action: Case02Action,
): Case02ActiveState {
  if (action.type !== 'PREVIEW_CASE02_DEBRIEF_CHOICE') return active;
  if (action.choice !== null && !isPovChoice(action.choice)) return active;
  if (action.choice === active.debriefPreviewChoice) return active;
  return { ...active, debriefPreviewChoice: action.choice };
}

function handlePhase(
  active: Case02ActiveState,
  action: Case02Action,
  caseData: Case02Data,
  emit: Emit,
): Case02ActiveState {
  switch (active.phase) {
    case 'IDLE':
      return action.type === 'SELECT_CASE_02'
        ? { ...active, phase: 'CASE_BRIEFING' }
        : active;
    case 'CASE_BRIEFING':
      return action.type === 'ACCEPT_CASE_02' ? { ...active, phase: 'ACT1' } : active;
    case 'ACT1':
      return handleAct1(active, action, caseData, emit);
    case 'ACT2':
      return handleAct2(active, action, caseData, emit);
    case 'ACT3':
      return handleAct3(active, action);
    case 'ACT4':
      return handleAct4(active, action);
  }
}

export function dispatchCase02(
  state: Case02State,
  action: Case02Action,
): Case02DispatchResult {
  const prefStep = routePreferences(state, action);
  if (prefStep !== null) return { state: prefStep, events: [] };

  const restartStep = routeRestart(state, action);
  if (restartStep !== null) return { state: restartStep, events: [] };

  const { active } = state;
  const events: Case02Event[] = [];
  let seq = active.nextSeq;
  const emit: Emit = (draft) => {
    const id: Case02EventId = { runId: active.runId, seq };
    seq += 1;
    if (draft.kind === 'EVIDENCE_COLLECTED') {
      events.push({ kind: 'EVIDENCE_COLLECTED', evidenceId: draft.evidenceId, id });
    } else {
      events.push({ kind: 'CASE02_RECONSTRUCTED', id });
    }
  };

  const handled = handlePhase(active, action, state.caseData, emit);
  const cleared = maybeClearCase02Hint(handled);
  const nextActive = seq === active.nextSeq ? cleared : { ...cleared, nextSeq: seq };

  const prefs =
    nextActive.phase === 'ACT4' && !state.prefs.case02Finished
      ? { ...state.prefs, case02Finished: true }
      : state.prefs;

  if (nextActive === active && prefs === state.prefs) {
    return { state, events };
  }
  return { state: { ...state, active: nextActive, prefs }, events };
}
