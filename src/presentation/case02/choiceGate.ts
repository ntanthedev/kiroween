// Staged input-readiness & single-choice gate for `19:14` Margaret POV `DECISION`
// (case-02-rewind-and-notebook/1.6; design §2.5, DD-4, Property 5, R2.4, R6.2, R9.2–R9.4).
import {
  chooseCase02Pov,
  getCase02Act3View,
  getCase02LifecyclePhase,
  getCase02RestartConfirmation,
  getCase02RunId,
  type Case02PovChoice,
  type Case02Store,
} from '../../engine/case02';
import type { Case02PresentationContract } from './contract';

export type ActivationInput =
  | { readonly kind: 'click'; readonly detail: number }
  | { readonly kind: 'key'; readonly repeat: boolean };

export type Case02ChoiceRefusal =
  | 'repeat'
  | 'multiClick'
  | 'inFlight'
  | 'notReady'
  | 'alreadyChosen'
  | 'paused'
  | 'restartConfirmation'
  | 'otherRun'
  | 'unlisted';

export type Case02ChoiceResult =
  | { readonly kind: 'refused'; readonly reason: Case02ChoiceRefusal }
  | { readonly kind: 'recorded'; readonly choice: Case02PovChoice }
  | { readonly kind: 'notRecorded' };

export type Case02ChoiceGateSnapshot = {
  readonly runId: number;
  readonly inFlight: boolean;
  readonly choicesReady: boolean;
};

export interface Case02ChoiceGate {
  activate(choice: Case02PovChoice, input: ActivationInput): Case02ChoiceResult;
  subscribe(listener: () => void): () => void;
  getSnapshot(): Case02ChoiceGateSnapshot;
}

export interface InternalCase02ChoiceGate extends Case02ChoiceGate {
  syncFromStore(): void;
  clearGateForRun(newRunId: number): void;
}

export type CreateCase02ChoiceGateArgs = {
  readonly store: Case02Store;
  readonly contract: Case02PresentationContract;
  readonly act3RunId: () => number | null;
  readonly isChoicesReady: () => boolean;
  readonly syncRun: () => number;
};

function makeGateSnapshot(
  runId: number,
  inFlight: boolean,
  choicesReady: boolean,
): Case02ChoiceGateSnapshot {
  return Object.freeze({ runId, inFlight, choicesReady });
}

export function createCase02ChoiceGate(
  args: CreateCase02ChoiceGateArgs,
): InternalCase02ChoiceGate {
  const { store, contract, act3RunId, isChoicesReady, syncRun } = args;

  let lockRunId: number | null = null;
  const listeners = new Set<{ readonly listener: () => void }>();

  function computeSnapshot(): {
    readonly runId: number;
    readonly inFlight: boolean;
    readonly choicesReady: boolean;
  } {
    const state = store.getState();
    const runId = getCase02RunId(state);
    const phase = getCase02LifecyclePhase(state);
    const view = getCase02Act3View(state);
    const alreadyChosen = phase === 'ACT3' && view !== null && view.chosenPov !== null;
    const inFlight = lockRunId === runId || alreadyChosen;
    const ready =
      phase === 'ACT3' &&
      act3RunId() === runId &&
      view !== null &&
      view.step === 'DECISION' &&
      !alreadyChosen &&
      !inFlight &&
      !contract.getPauseOpen() &&
      !getCase02RestartConfirmation(state) &&
      isChoicesReady();
    return { runId, inFlight, choicesReady: ready };
  }

  const initial = computeSnapshot();
  let snapshot: Case02ChoiceGateSnapshot = makeGateSnapshot(
    initial.runId,
    initial.inFlight,
    initial.choicesReady,
  );

  function refreshAndNotify(): void {
    const next = computeSnapshot();
    if (
      snapshot.runId === next.runId &&
      snapshot.inFlight === next.inFlight &&
      snapshot.choicesReady === next.choicesReady
    ) {
      return;
    }
    snapshot = makeGateSnapshot(next.runId, next.inFlight, next.choicesReady);
    for (const sub of [...listeners]) {
      if (listeners.has(sub)) sub.listener();
    }
  }

  function clearGateForRun(newRunId: number): void {
    if (lockRunId !== null && lockRunId !== newRunId) {
      lockRunId = null;
    } else if (lockRunId === newRunId) {
      lockRunId = null;
    }
    refreshAndNotify();
  }

  function activate(choice: Case02PovChoice, input: ActivationInput): Case02ChoiceResult {
    const runId = syncRun();

    // 1. Held key repeat
    if (input.kind === 'key' && input.repeat) {
      return { kind: 'refused', reason: 'repeat' };
    }
    // 2. Multi-click (`detail > 1`, or synthetic `detail < 0`)
    if (input.kind === 'click' && input.detail > 1) {
      return { kind: 'refused', reason: 'multiClick' };
    }

    const state = store.getState();
    const phase = getCase02LifecyclePhase(state);
    const view = getCase02Act3View(state);

    // 3. Outside ACT3 or mismatched controller runId
    if (phase !== 'ACT3' || view === null || act3RunId() !== runId) {
      return { kind: 'refused', reason: 'otherRun' };
    }
    // 4. PauseMenu open
    if (contract.getPauseOpen()) {
      return { kind: 'refused', reason: 'paused' };
    }
    // 5. Restart confirmation dialog open
    if (getCase02RestartConfirmation(state)) {
      return { kind: 'refused', reason: 'restartConfirmation' };
    }
    // 6. Primary POV choice already committed in this run
    if (view.chosenPov !== null) {
      return { kind: 'refused', reason: 'alreadyChosen' };
    }
    // 7. Synchronous dispatch already in flight for this run
    if (lockRunId === runId) {
      return { kind: 'refused', reason: 'inFlight' };
    }
    // 8. Not yet in DECISION or `450 ms` `choices_ready` step not reached
    if (view.step !== 'DECISION' || !isChoicesReady()) {
      return { kind: 'refused', reason: 'notReady' };
    }
    // 9. Choice ID not listed in active DECISION choices
    if (!view.choices.some((item) => item.choice === choice)) {
      return { kind: 'refused', reason: 'unlisted' };
    }

    // Lock synchronously and notify before dispatching.
    lockRunId = runId;
    refreshAndNotify();

    store.dispatch(chooseCase02Pov(choice));

    const afterState = store.getState();
    const afterRunId = syncRun();
    if (afterRunId !== runId) {
      return { kind: 'notRecorded' };
    }

    const afterView = getCase02Act3View(afterState);
    if (afterView !== null && afterView.chosenPov !== null) {
      refreshAndNotify();
      return { kind: 'recorded', choice: afterView.chosenPov };
    }

    // Defensive recovery if a wrapper/mock store dropped `CHOOSE_CASE02_POV` (R9.4).
    lockRunId = null;
    refreshAndNotify();
    return { kind: 'notRecorded' };
  }

  return {
    activate,
    subscribe(listener) {
      const sub = { listener };
      listeners.add(sub);
      return () => {
        listeners.delete(sub);
      };
    },
    getSnapshot() {
      const next = computeSnapshot();
      if (
        snapshot.runId !== next.runId ||
        snapshot.inFlight !== next.inFlight ||
        snapshot.choicesReady !== next.choicesReady
      ) {
        snapshot = makeGateSnapshot(next.runId, next.inFlight, next.choicesReady);
      }
      return snapshot;
    },
    syncFromStore: refreshAndNotify,
    clearGateForRun,
  };
}
