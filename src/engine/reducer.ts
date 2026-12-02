// The pure reducer (design "The dispatch cycle" and "Reducer routing", R2.2, R2.6).
//
// `dispatch` is the only way the Engine state changes. It is pure and total: for
// any `(state, action)` it returns the next state and the events that one Action
// emitted. An Action that is not valid in the current Phase or Run_State, or that
// names an unknown ID, leaves the state unchanged (the same object) and emits no
// event (R2.6, P13).
import type { Action } from './actions';
import type { EngineEvent, EventId } from './events';
import { handleDeduction } from './handlers/deduction';
import { handleFlashback } from './handlers/flashback';
import { handleInvestigation } from './handlers/investigation';
import { handleMenu } from './handlers/menu';
import { routePreferences } from './handlers/preferences';
import { routeRestart } from './handlers/restart';
import { maybeClearHint } from './hints';
import type { Phase } from './phase';
import type { CaseData, EngineState, Preferences, RunState } from './state';

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** An Engine_Event as a handler builds it: the reducer adds the `EventId`. */
export type EventDraft = DistributiveOmit<EngineEvent, 'id'>;

/** A handler calls `emit` once per event, in emission order. */
export type Emit = (event: EventDraft) => void;

/** What a Phase handler may read besides the Run: the Case_Data and the Preferences. */
export type HandlerContext = {
  readonly caseData: CaseData;
  readonly prefs: Preferences;
};

/**
 * A Phase handler is a pure function from the Run to the next Run. It returns
 * the `run` it was given, the same object, for any Action it does not accept in
 * its Phase and for any Action that changes nothing (R2.6, R5.7, P13).
 */
export type PhaseHandler = (
  run: RunState,
  action: Action,
  context: HandlerContext,
  emit: Emit,
) => RunState;

export type DispatchResult = { state: EngineState; events: EngineEvent[] };

/** The handler for a Phase that has no Action yet: every Action is a no-op there. */
const noActions: PhaseHandler = (run) => run;

/**
 * One handler per Phase. ACT4 takes no Action but the Restarts, which the
 * restart step claims before any Phase handler (R15.12), so every Action is a
 * no-op there.
 */
const PHASE_HANDLERS: Readonly<Record<Phase, PhaseHandler>> = {
  START_MENU: handleMenu,
  CASE_SELECT: handleMenu,
  CASE_BRIEFING: handleMenu,
  ACT1: handleInvestigation,
  ACT2: handleDeduction,
  ACT3: handleFlashback,
  ACT4: noActions,
};

function stamp(draft: EventDraft, id: EventId): EngineEvent {
  switch (draft.kind) {
    case 'SCARE':
      return { kind: 'SCARE', scare: draft.scare, id };
    case 'CLUE_COLLECTED':
      return { kind: 'CLUE_COLLECTED', clueId: draft.clueId, id };
  }
}

/**
 * Routing order, top to bottom; the first step that owns the Action handles it:
 *
 * 1. Preference actions: update `prefs` only, in any Phase (R16.2).
 * 2. The Restart_Confirmation guard and 3. Restart routing, before any Phase rule
 *    (R15.11, R15.12).
 * 4. The handler of the current Phase.
 * 5. Hint clearing.
 *
 * Events are numbered from `run.nextSeq` and carry the Run's `runId`, so the
 * same Action sequence always gives the same events (R2.4, R13.5, R15.10).
 */
export function dispatch(state: EngineState, action: Action): DispatchResult {
  const preferenceStep = routePreferences(state, action);
  if (preferenceStep !== null) return { state: preferenceStep, events: [] };

  const restartStep = routeRestart(state, action);
  if (restartStep !== null) return { state: restartStep, events: [] };

  const { run } = state;
  const events: EngineEvent[] = [];
  let seq = run.nextSeq;
  const emit: Emit = (draft) => {
    events.push(stamp(draft, { runId: run.runId, seq }));
    seq += 1;
  };

  const handled = PHASE_HANDLERS[run.phase](
    run,
    action,
    { caseData: state.caseData, prefs: state.prefs },
    emit,
  );
  const cleared = maybeClearHint(handled, state.caseData);
  const nextRun = seq === run.nextSeq ? cleared : { ...cleared, nextSeq: seq };

  // Entering ACT4 sets Case_01_Finished for the rest of the Session (R16.4).
  const prefs =
    nextRun.phase === 'ACT4' && !state.prefs.case01Finished
      ? { ...state.prefs, case01Finished: true }
      : state.prefs;

  if (nextRun === run && prefs === state.prefs) return { state, events };
  return { state: { ...state, run: nextRun, prefs }, events };
}
