// Pure deterministic 6-stage reducer pipeline for Case #02: The Other End.
import type { Case02Action } from './actions';
import {
  type Case02Event,
  type Case02EventDraft,
  type Case02EventId,
} from './events';
import { handleCase02Debrief } from './handlers/debrief';
import { handleCase02Deduction } from './handlers/deduction';
import { handleCase02Flashback } from './handlers/flashback';
import { handleCase02Investigation } from './handlers/investigation';
import { handleCase02Lifecycle } from './handlers/lifecycle';
import { handleCase02Preferences } from './handlers/preferences';
import { handleCase02Restart } from './handlers/restart';
import { maybeClearCase02Hint, requestCase02HintOnActive } from './hints';
import type { Case02ActiveState, Case02State } from './state';

export type { Case02Event, Case02EventId };

export type Case02DispatchResult = {
  readonly state: Case02State;
  readonly events: Case02Event[];
};

function handleRequestHint(
  active: Case02ActiveState,
  state: Case02State,
  action: Case02Action,
): Case02ActiveState | null {
  if (action.type !== 'REQUEST_CASE02_HINT') return null;
  if (active.phase !== 'ACT1' && active.phase !== 'ACT2') return active;
  return requestCase02HintOnActive(active, state.caseData);
}

export function dispatchCase02(
  state: Case02State,
  action: Case02Action,
): Case02DispatchResult {
  // Stage 1: Preferences execute in every phase, even while restartConfirmationVisible is true.
  const prefState = handleCase02Preferences(state, action);
  if (prefState !== null) {
    return { state: prefState, events: [] };
  }

  // Stage 2 & 3: Modal restart confirmation guard + global restart/exit transitions.
  const restartState = handleCase02Restart(state, action);
  if (restartState !== null) {
    return { state: restartState, events: [] };
  }

  // Stage 4: Phase-specific pure handlers & draft event collection.
  const drafts: Case02EventDraft[] = [];
  const emit = (draft: Case02EventDraft): void => {
    drafts.push(draft);
  };

  const { active, caseData } = state;
  const handledActive =
    handleCase02Lifecycle(active, action) ??
    handleCase02Investigation(active, action, emit) ??
    handleCase02Deduction(active, caseData, action, emit) ??
    handleCase02Flashback(active, caseData, action) ??
    handleCase02Debrief(active, action) ??
    handleRequestHint(active, state, action) ??
    active;

  if (handledActive === active && drafts.length === 0) {
    return { state, events: [] };
  }

  // Stage 5: Automatic stale-hint clearing & per-run monotonic `{ runId, seq }` stamping.
  const clearedActive = maybeClearCase02Hint(handledActive);
  let seq = active.nextSeq;
  const events: Case02Event[] = drafts.map((draft) => {
    const id: Case02EventId = { runId: clearedActive.runId, seq };
    seq += 1;
    switch (draft.kind) {
      case 'EVIDENCE_COLLECTED':
        return { kind: 'EVIDENCE_COLLECTED', evidenceId: draft.evidenceId, id };
      case 'C2_SCARE':
        return { kind: 'C2_SCARE', scare: draft.scare, id };
      case 'CASE02_RECONSTRUCTED':
        return { kind: 'CASE02_RECONSTRUCTED', id };
    }
  });

  const finalActive: Case02ActiveState =
    seq === clearedActive.nextSeq ? clearedActive : { ...clearedActive, nextSeq: seq };

  // Stage 6: Latch session completion upon entering ACT4.
  const nextPrefs =
    finalActive.phase === 'ACT4' && !state.prefs.case02Finished
      ? { ...state.prefs, case02Finished: true }
      : state.prefs;

  return {
    state: {
      ...state,
      prefs: nextPrefs,
      active: finalActive,
    },
    events,
  };
}
