// Channel-bridged Presentation_Contract for Case #02 ACT3/ACT4
// (case-02-rewind-and-notebook/1.2; design §2.2, DD-2, R2.3, R17.3).
//
// Imports ONLY `./presentationContract` so `eslint.config.js` `interactionBoundary`
// passes cleanly. In production (`9.1`), `backing` bridges directly onto
// `case02.channel` (`presentationContract`, `pause`, `pressureWriter`) so `<TopLayer>`
// (`PauseMenu`) `pauseOpen` toggles reach `Case02PresentationController` and ACT3
// `pressure` writes reach `<EffectLayer>`. When `backing` is omitted in standalone
// unit tests, an internal `createPresentationContract()` instance backs pause/pressure.
import {
  createPresentationContract,
  PRESSURE_OFF,
  type PauseHandle,
  type PresentationContract,
  type PressureState,
  type PressureWriter,
  type Tagged,
} from './presentationContract';

export type Case02SequenceKind =
  | 'rewind'
  | 'beat1'
  | 'beat2'
  | 'decision'
  | 'outcome'
  | 'notebookEntry';

export type Case02StepRef = {
  readonly kind: Case02SequenceKind;
  readonly index: number;
  readonly status: 'running' | 'held' | 'done';
};

export type Case02ContractSnapshot = {
  readonly pauseOpen: boolean;
  readonly pressure: Tagged<PressureState>;
  readonly presentationStep: Tagged<Case02StepRef | null>;
};

export interface Case02PresentationContract {
  subscribe(listener: () => void): () => void;
  getSnapshot(): Case02ContractSnapshot;
  getPauseOpen(): boolean;
  getPressure(currentRunId: number): PressureState;
  getStep(currentRunId: number): Case02StepRef | null;
}

export interface Case02StepWriter {
  set(runId: number, value: Case02StepRef | null): void;
}

export interface Case02ContractReset {
  resetCase02ForNewRun(newRunId: number): void;
}

export type Case02ContractBacking = {
  readonly contract: PresentationContract;
  readonly pause: PauseHandle;
  readonly pressure: PressureWriter;
};

export type Case02ContractBundle = {
  readonly contract: Case02PresentationContract;
  readonly pause: PauseHandle;
  readonly pressure: PressureWriter;
  readonly step: Case02StepWriter;
  readonly reset: Case02ContractReset;
};

const NO_RUN = -1;

function sameCase02Step(a: Case02StepRef | null, b: Case02StepRef | null): boolean {
  if (a === null || b === null) return a === b;
  return a.kind === b.kind && a.index === b.index && a.status === b.status;
}

function freezeCase02Step(value: Case02StepRef | null): Case02StepRef | null {
  return value === null
    ? null
    : Object.freeze({ kind: value.kind, index: value.index, status: value.status });
}

function tag<T>(runId: number, value: T): Tagged<T> {
  return Object.freeze({ runId, value });
}

function makeSnapshot(
  pauseOpen: boolean,
  pressure: Tagged<PressureState>,
  presentationStep: Tagged<Case02StepRef | null>,
): Case02ContractSnapshot {
  return Object.freeze({ pauseOpen, pressure, presentationStep });
}

export function createCase02PresentationContract(
  backing?: Case02ContractBacking,
): Case02ContractBundle {
  const internal = backing === undefined ? createPresentationContract() : null;
  const target: Case02ContractBacking =
    backing ?? {
      contract: internal!.contract,
      pause: internal!.pause,
      pressure: internal!.pressure,
    };

  let stepTagged: Tagged<Case02StepRef | null> = tag(NO_RUN, null);
  const initialBacking = target.contract.getSnapshot();
  let snapshot: Case02ContractSnapshot = makeSnapshot(
    initialBacking.pauseOpen,
    initialBacking.pressure,
    stepTagged,
  );

  const listeners = new Set<{ readonly listener: () => void }>();
  let backingUnsub: (() => void) | null = null;
  let batching = false;

  /** Updates `snapshot` if any field changed; returns true iff replaced. */
  function syncSnapshot(): boolean {
    const backingSnap = target.contract.getSnapshot();
    if (
      snapshot.pauseOpen === backingSnap.pauseOpen &&
      snapshot.pressure === backingSnap.pressure &&
      snapshot.presentationStep === stepTagged
    ) {
      return false;
    }
    snapshot = makeSnapshot(backingSnap.pauseOpen, backingSnap.pressure, stepTagged);
    return true;
  }

  function notifyListeners(): void {
    for (const sub of [...listeners]) {
      if (listeners.has(sub)) sub.listener();
    }
  }

  function onBackingChange(): void {
    if (batching) return;
    if (syncSnapshot()) notifyListeners();
  }

  const contract: Case02PresentationContract = {
    subscribe(listener) {
      if (listeners.size === 0 && backingUnsub === null) {
        syncSnapshot();
        backingUnsub = target.contract.subscribe(onBackingChange);
      }
      const sub = { listener };
      listeners.add(sub);
      return () => {
        listeners.delete(sub);
        if (listeners.size === 0 && backingUnsub !== null) {
          const unsub = backingUnsub;
          backingUnsub = null;
          unsub();
        }
      };
    },
    getSnapshot() {
      syncSnapshot();
      return snapshot;
    },
    getPauseOpen: () => target.contract.getPauseOpen(),
    getPressure: (currentRunId) => target.contract.getPressure(currentRunId),
    getStep: (currentRunId) =>
      stepTagged.runId === currentRunId ? stepTagged.value : null,
  };

  const pause: PauseHandle = {
    open: () => target.pause.open(),
    close: () => target.pause.close(),
  };

  const pressure: PressureWriter = {
    set: (runId, value) => target.pressure.set(runId, value),
  };

  const step: Case02StepWriter = {
    set(runId, value) {
      if (stepTagged.runId === runId && sameCase02Step(stepTagged.value, value)) return;
      stepTagged = tag(runId, freezeCase02Step(value));
      if (syncSnapshot()) notifyListeners();
    },
  };

  const reset: Case02ContractReset = {
    resetCase02ForNewRun(newRunId) {
      const stepUnchanged = stepTagged.runId === newRunId && stepTagged.value === null;
      const backingSnap = target.contract.getSnapshot();
      const backingUnchanged =
        !backingSnap.pauseOpen &&
        backingSnap.pressure.runId === newRunId &&
        !backingSnap.pressure.value.on;
      if (stepUnchanged && backingUnchanged) return;

      batching = true;
      try {
        if (!stepUnchanged) {
          stepTagged = tag(newRunId, null);
        }
        if (internal !== null) {
          internal.reset.resetForNewRun(newRunId);
        } else {
          target.pause.close();
          target.pressure.set(newRunId, PRESSURE_OFF);
        }
      } finally {
        batching = false;
      }
      if (syncSnapshot()) notifyListeners();
    },
  };

  return { contract, pause, pressure, step, reset };
}

export { PRESSURE_OFF };
export type { PauseHandle, PresentationContract, PressureState, PressureWriter, Tagged };
