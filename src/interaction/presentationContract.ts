// The one Presentation_Contract shared with rewind-and-debrief (design
// "`src/interaction`", DD-10, D-17, Requirement 29).
//
// Display-only state for pause and ACT3 presentation progress, kept outside the
// Engine. `createPresentationContract` builds one instance and splits it into a
// read side and one write handle per owner (R29.7). `createInteractionChannel`
// is the only caller: it keeps the `reset` handle and hands out the rest.
// There is no module-level singleton and no elapsed-time field (R29.8).

/** A value tagged with the Run_Identity current when it was written (R29.6). */
export type Tagged<T> = { readonly runId: number; readonly value: T };

/** Off, or on with its pulse rhythm. Drives the red border and the heartbeat. */
export type PressureState = { readonly on: false } | { readonly on: true; readonly periodMs: number };

/** Taken verbatim from the rewind-and-debrief design so that spec imports it unchanged. */
export type SequenceKind = 'rewind' | 'beat1Result' | 'beat2' | 'beat3' | 'beat4' | 'consequence';
export type StepRef = {
  readonly kind: SequenceKind;
  readonly index: number;
  readonly status: 'running' | 'held' | 'done';
};

/**
 * The value `getSnapshot` returns. It keeps the same object identity
 * (`Object.is`) between two field changes, for `useSyncExternalStore` (R29.7).
 */
export type ContractSnapshot = {
  readonly pauseOpen: boolean;
  readonly pressure: Tagged<PressureState>;
  readonly presentationStep: Tagged<StepRef | null>;
};

/** The read side. It has no write and no reset operation (R29.7). */
export interface PresentationContract {
  subscribe(listener: () => void): () => void;
  getSnapshot(): ContractSnapshot;
  getPauseOpen(): boolean;
  /** Off when the stored tag is not `currentRunId` (R29.6). */
  getPressure(currentRunId: number): PressureState;
  /**
   * `null` when the stored tag is not `currentRunId` (R29.6). A `done` value of
   * the current Run is kept, so a remount resumes the right screen (R29.2).
   */
  getStep(currentRunId: number): StepRef | null;
}

/** Opens and closes the Shared_Pause_Component's `pauseOpen` (R29.3). */
export interface PauseHandle {
  open(): void;
  close(): void;
}
/** This spec in ACT1/ACT2, rewind-and-debrief in ACT3. */
export interface PressureWriter {
  set(runId: number, value: PressureState): void;
}
/** rewind-and-debrief only. */
export interface StepWriter {
  set(runId: number, value: StepRef | null): void;
}
/**
 * The Run-change reset (R29.4). Held only by `createInteractionChannel`: never
 * on the channel, never in its writers, never passed to World, UI or RD (R29.7).
 */
export interface ContractReset {
  resetForNewRun(newRunId: number): void;
}

export type PresentationContractBundle = {
  /** The read side injected into both specs' World and UI and RD's controller. */
  contract: PresentationContract;
  pause: PauseHandle;
  pressure: PressureWriter;
  step: StepWriter;
  /** Kept inside `createInteractionChannel` only. */
  reset: ContractReset;
};

/** The new-Run value of `pressure` (R29 table). */
export const PRESSURE_OFF: PressureState = Object.freeze({ on: false });

/**
 * The Run_Identity the fields carry before the first `resetForNewRun`. No Run
 * has it, so every reader returns the new-Run value until a write or a reset.
 */
const NO_RUN = -1;

function samePressure(a: PressureState, b: PressureState): boolean {
  if (!a.on || !b.on) return a.on === b.on;
  return a.periodMs === b.periodMs;
}

function sameStep(a: StepRef | null, b: StepRef | null): boolean {
  if (a === null || b === null) return a === b;
  return a.kind === b.kind && a.index === b.index && a.status === b.status;
}

function freezePressure(value: PressureState): PressureState {
  return Object.freeze(value.on ? { on: true, periodMs: value.periodMs } : { on: false });
}

function freezeStep(value: StepRef | null): StepRef | null {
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
  presentationStep: Tagged<StepRef | null>,
): ContractSnapshot {
  return Object.freeze({ pauseOpen, pressure, presentationStep });
}

/**
 * Creates one Presentation_Contract. A write that changes no field keeps the
 * snapshot object and notifies nobody; any other write replaces the snapshot
 * and notifies every listener once. Values are copied and frozen on write, so a
 * writer cannot change a stored value afterwards.
 */
export function createPresentationContract(): PresentationContractBundle {
  let snapshot = makeSnapshot(false, tag(NO_RUN, PRESSURE_OFF), tag(NO_RUN, null));
  const listeners = new Set<{ readonly listener: () => void }>();

  function commit(next: ContractSnapshot): void {
    snapshot = next;
    for (const subscription of [...listeners]) {
      if (listeners.has(subscription)) subscription.listener();
    }
  }

  function setPauseOpen(open: boolean): void {
    if (snapshot.pauseOpen === open) return;
    commit(makeSnapshot(open, snapshot.pressure, snapshot.presentationStep));
  }

  const contract: PresentationContract = {
    subscribe(listener) {
      const subscription = { listener };
      listeners.add(subscription);
      return () => {
        listeners.delete(subscription);
      };
    },
    getSnapshot: () => snapshot,
    getPauseOpen: () => snapshot.pauseOpen,
    getPressure: (currentRunId) =>
      snapshot.pressure.runId === currentRunId ? snapshot.pressure.value : PRESSURE_OFF,
    getStep: (currentRunId) =>
      snapshot.presentationStep.runId === currentRunId ? snapshot.presentationStep.value : null,
  };

  const pause: PauseHandle = {
    open: () => setPauseOpen(true),
    close: () => setPauseOpen(false),
  };

  const pressure: PressureWriter = {
    set(runId, value) {
      const current = snapshot.pressure;
      if (current.runId === runId && samePressure(current.value, value)) return;
      commit(makeSnapshot(snapshot.pauseOpen, tag(runId, freezePressure(value)), snapshot.presentationStep));
    },
  };

  const step: StepWriter = {
    set(runId, value) {
      const current = snapshot.presentationStep;
      if (current.runId === runId && sameStep(current.value, value)) return;
      commit(makeSnapshot(snapshot.pauseOpen, snapshot.pressure, tag(runId, freezeStep(value))));
    },
  };

  const reset: ContractReset = {
    resetForNewRun(newRunId) {
      const unchanged =
        !snapshot.pauseOpen &&
        snapshot.pressure.runId === newRunId &&
        !snapshot.pressure.value.on &&
        snapshot.presentationStep.runId === newRunId &&
        snapshot.presentationStep.value === null;
      if (unchanged) return;
      commit(makeSnapshot(false, tag(newRunId, PRESSURE_OFF), tag(newRunId, null)));
    },
  };

  return { contract, pause, pressure, step, reset };
}
