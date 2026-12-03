// The choice gate (design "Choice gate", DD-5, DD-15). It stands between a
// Phone_Action_Button's input event and the Engine's `choose` Action: it
// dispatches at most one `choose` per accepted activation, holds an in-flight
// lock from before the dispatch until the Run ends (or until the Engine did not
// record the choice), and leaves the choice itself to the Engine. It holds no
// mapping from a `phoneAction` to a choice.
import {
  choose,
  getFinalChoice,
  getPhoneActions,
  getRestartConfirmation,
  getRunIdentity,
  type ChoiceId,
  type EngineStore,
  type PhoneAction,
} from '../engine';
import type { PresentationContract } from '../interaction/presentationContract';
export type ActivationInput =
  | { kind: 'click'; detail: number } // MouseEvent.detail: 1 for a single click, 2+ for later clicks of a multi-click
  | { kind: 'key'; repeat: boolean }; // Enter or Space keydown on the focused button
export type ChoiceRefusal =
  | 'repeat'
  | 'multiClick'
  | 'inFlight'
  | 'notEnabled'
  | 'alreadyChosen'
  | 'paused'
  | 'restartConfirmation'
  | 'otherRun'
  | 'unlisted';
export type ChoiceResult =
  | { kind: 'refused'; reason: ChoiceRefusal } // nothing dispatched
  | { kind: 'recorded'; choice: ChoiceId } // one choose dispatched and recorded
  | { kind: 'notRecorded' }; // one choose dispatched, getFinalChoice still null
export type ChoiceGateSnapshot = { readonly runId: number; readonly inFlight: boolean };
export interface ChoiceGate {
  activate(phoneAction: PhoneAction, input: ActivationInput): ChoiceResult;
  subscribe(listener: () => void): () => void;
  /** The same object between changes, for `useSyncExternalStore`. */
  getSnapshot(): ChoiceGateSnapshot;
}
export type ChoiceGateDeps = {
  readonly store: EngineStore;
  /** The read side of the Presentation_Contract; the gate reads `pauseOpen` only. */
  readonly contract: PresentationContract;
  /** The Run the controller recorded when Beat 4 started or was adopted, or `null`. */
  readonly beat4RunId: () => number | null;
  /** The controller's run-change check (controller item 1); runs first in `activate`. */
  readonly syncRun: () => void;
};
function refused(reason: ChoiceRefusal): ChoiceResult {
  return { kind: 'refused', reason };
}
export function createChoiceGate(deps: ChoiceGateDeps): ChoiceGate {
  const { store, contract, beat4RunId, syncRun } = deps;
  // The lock carries its Run, so it reads as released as soon as the Run
  // changes, whichever store listener runs first (DD-5).
  let lockRunId: number | null = null;
  // One record per `subscribe` call, so the same function subscribed twice is
  // called twice and each unsubscribe ends only its own subscription.
  const subscriptions = new Set<{ readonly listener: () => void }>();
  let snapshot: ChoiceGateSnapshot = { runId: getRunIdentity(store.getState()), inFlight: false };
  function isInFlight(runId: number): boolean {
    return lockRunId === runId;
  }
  function notify(): void {
    for (const subscription of [...subscriptions]) {
      if (subscriptions.has(subscription)) subscription.listener();
    }
  }
  function getSnapshot(): ChoiceGateSnapshot {
    const runId = getRunIdentity(store.getState());
    const inFlight = isInFlight(runId);
    if (snapshot.runId !== runId || snapshot.inFlight !== inFlight) snapshot = { runId, inFlight };
    return snapshot;
  }
  function refusalFor(phoneAction: PhoneAction, input: ActivationInput): ChoiceRefusal | null {
    const state = store.getState();
    const runId = getRunIdentity(state);
    const phoneActions = getPhoneActions(state);
    if (input.kind === 'key' && input.repeat) return 'repeat';
    if (input.kind === 'click' && input.detail > 1) return 'multiClick';
    if (isInFlight(runId)) return 'inFlight';
    if (phoneActions?.enabled !== true) return 'notEnabled';
    if (getFinalChoice(state) !== null) return 'alreadyChosen';
    if (contract.getPauseOpen()) return 'paused';
    if (getRestartConfirmation(state)) return 'restartConfirmation';
    if (beat4RunId() !== runId) return 'otherRun';
    if (!phoneActions.actions.some((entry) => entry.phoneAction === phoneAction)) return 'unlisted';
    return null;
  }
  return {
    activate(phoneAction, input) {
      syncRun();
      const reason = refusalFor(phoneAction, input);
      if (reason !== null) return refused(reason);
      const runId = getRunIdentity(store.getState());
      lockRunId = runId;
      notify();
      store.dispatch(choose(phoneAction));
      const finalChoice = getFinalChoice(store.getState());
      if (finalChoice !== null) return { kind: 'recorded', choice: finalChoice };
      lockRunId = null;
      notify();
      return { kind: 'notRecorded' };
    },
    subscribe(listener) {
      const subscription = { listener };
      subscriptions.add(subscription);
      return () => {
        subscriptions.delete(subscription);
      };
    },
    getSnapshot,
  };
}
