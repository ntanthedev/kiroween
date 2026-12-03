// The one Interaction_Channel (design "HUD, targeting and the Interaction_Channel
// shape", "Pointer Lock state machine", DD-10, DD-11, DD-12, Requirement 29).
//
// Display-only state shared by World and UI: the Target, the open Overlay, the
// transition flag, the Pointer Lock state and the Presentation_Contract. None of
// it duplicates a run fact the Engine owns (R3.4). Each field is a tiny external
// store (`subscribe`/`get`) for `useSyncExternalStore`.
//
// Native Pointer Lock calls go through the optional `PointerLockPort` that
// src/app implements; this file never makes one itself.
import {
  getPhase,
  getRestartConfirmation,
  getRunIdentity,
  type EngineStore,
  type Phase,
} from '../engine';
import { inputGate } from './inputGate';
import type { PointId } from './targetGeometry';
import { pointerLockReducer, type LockToken, type PointerLockEvent, type PointerLockState } from './pointerLock';
import {
  createPresentationContract,
  type PauseHandle,
  type PresentationContract,
  type PressureWriter,
  type StepWriter,
} from './presentationContract';

/**
 * The open-Overlay field: one of the five Object_Screens or the Notebook. The
 * Deduction_Board (`getPhase === 'ACT2'`), the Restart_Confirmation and the
 * Pause_Menu (`pauseOpen`) are not Overlays here (R29).
 */
export type OverlayKind = 'OBJ_01' | 'WASTEBASKET' | 'CABINET' | 'LAPTOP' | 'PHONE' | 'NOTEBOOK';

/** One readable and writable display field. */
export type ChannelField<T> = {
  subscribe(listener: () => void): () => void;
  get(): T;
  set(value: T): void;
};

export type PointerLockHandle = {
  subscribe(listener: () => void): () => void;
  get(): PointerLockState;
  /** Dispatches REQUEST with the current Run and Phase, and calls `port.request()` in the same task. */
  request(): void;
  /** Dispatches RELEASE and calls `port.exit()`. */
  release(): void;
  /** Called by the one src/app listener pair; computes `acceptable` (R9.12). */
  onLockChange(lockedToTarget: boolean): void;
  onLockError(): void;
};

export type InteractionChannel = {
  /** The Interaction_Point under the crosshair: OBJ_01..OBJ_06 (OBJ_06 is the wall photo). */
  readonly target: ChannelField<PointId | null>;
  readonly overlay: ChannelField<OverlayKind | null>;
  /** The §4 transition or a Scripted_Camera_Move is running; input is off (R6.5, R8.7). */
  readonly transitionPlaying: ChannelField<boolean>;
  readonly pointerLock: PointerLockHandle;
  /** The read side of the one Presentation_Contract (R29.1). */
  readonly presentationContract: PresentationContract;
  /** Opens and closes `pauseOpen`; called by both specs (R29.3). */
  readonly pause: PauseHandle;
  /**
   * Registers a cleanup run on every Run change, after the channel's own reset.
   * Returns a function that unregisters it. The reset itself is not a channel
   * operation, so World and UI cannot reset the contract (R29.7).
   */
  onRunReset(cleanup: () => void): () => void;
};

/** The pressure and step write handles, held only by the Composition_Root (R29.7). */
export type ContractWriters = { pressure: PressureWriter; step: StepWriter };

/**
 * The native Pointer Lock calls, implemented in src/app (task 4.1). `request`
 * asks the browser to lock the Lock_Target; `exit` releases a held lock.
 */
export interface PointerLockPort {
  request(): void;
  exit(): void;
}

type Listener = { readonly listener: () => void };

function notifyAll(listeners: Set<Listener>): void {
  for (const subscription of [...listeners]) {
    if (listeners.has(subscription)) subscription.listener();
  }
}

function addListener(listeners: Set<Listener>, listener: () => void): () => void {
  const subscription: Listener = { listener };
  listeners.add(subscription);
  return () => {
    listeners.delete(subscription);
  };
}

/** A field that notifies only when its value changes (`Object.is`). */
function createField<T>(initial: T, onChange: (previous: T, next: T) => void): ChannelField<T> {
  let value = initial;
  const listeners = new Set<Listener>();
  return {
    subscribe: (listener) => addListener(listeners, listener),
    get: () => value,
    set(next) {
      if (Object.is(value, next)) return;
      const previous = value;
      value = next;
      // Side effects (a lock release) settle before this field's listeners
      // run, so they read a consistent channel.
      onChange(previous, next);
      notifyAll(listeners);
    },
  };
}

/**
 * Creates the one Interaction_Channel for `store`, with the one
 * Presentation_Contract inside it (DD-10). Without `port` no native Pointer Lock
 * call is made.
 *
 * The channel subscribes to the store once. When `getRunIdentity` changes it
 * clears `target` and `overlay`, sets `transitionPlaying` false, releases the
 * lock, resets the contract for the new Run (R29.4) and runs every `onRunReset`
 * cleanup (R3.5, R3.10). It also releases the lock when an Overlay opens,
 * `pauseOpen` turns true, a transition starts or the Phase leaves ACT1
 * (R9.4, R1.2, R20.8).
 *
 * The returned `writers` hold only `pressure` and `step`; the contract's reset
 * handle never leaves this function.
 */
export function createInteractionChannel(
  store: EngineStore,
  port?: PointerLockPort,
): { channel: InteractionChannel; writers: ContractWriters } {
  const bundle = createPresentationContract();
  const { contract, reset } = bundle;

  // --- Pointer Lock -------------------------------------------------------
  let lockState: PointerLockState = 'unlocked';
  let lockToken: LockToken | null = null;
  const lockListeners = new Set<Listener>();

  function apply(event: PointerLockEvent): void {
    const next = pointerLockReducer(lockState, event);
    if (next === 'unlocked') lockToken = null;
    if (next === lockState) return;
    lockState = next;
    notifyAll(lockListeners);
  }

  function currentToken(): LockToken {
    const state = store.getState();
    return { runId: getRunIdentity(state), phase: getPhase(state) };
  }

  function inRoomMode(): boolean {
    const state = store.getState();
    return (
      inputGate(
        getPhase(state),
        overlay.get(),
        contract.getPauseOpen(),
        getRestartConfirmation(state),
        transitionPlaying.get(),
      ) === 'room'
    );
  }

  function release(): void {
    const wasHeld = lockState !== 'unlocked';
    apply({ type: 'RELEASE' });
    if (wasHeld) port?.exit();
  }

  const pointerLock: PointerLockHandle = {
    subscribe: (listener) => addListener(lockListeners, listener),
    get: () => lockState,
    request() {
      if (lockState !== 'unlocked') return;
      const token = currentToken();
      apply({ type: 'REQUEST', token });
      lockToken = token;
      port?.request();
    },
    release,
    onLockChange(lockedToTarget) {
      if (!lockedToTarget) {
        apply({ type: 'LOCK_CHANGE', lockedToTarget: false, acceptable: false });
        return;
      }
      const now = currentToken();
      const acceptable =
        lockToken !== null &&
        lockToken.runId === now.runId &&
        lockToken.phase === now.phase &&
        inRoomMode();
      apply({ type: 'LOCK_CHANGE', lockedToTarget: true, acceptable });
      // A grant the Game no longer wants is handed back at once (R9.12).
      if (lockState !== 'locked') port?.exit();
    },
    onLockError() {
      apply({ type: 'LOCK_ERROR' });
    },
  };

  // --- Display fields -----------------------------------------------------
  const target = createField<PointId | null>(null, () => {});
  const overlay = createField<OverlayKind | null>(null, (previous, next) => {
    if (previous === null && next !== null) release();
  });
  const transitionPlaying = createField<boolean>(false, (previous, next) => {
    if (!previous && next) release();
  });

  let pauseWasOpen = contract.getPauseOpen();
  contract.subscribe(() => {
    const open = contract.getPauseOpen();
    const opened = open && !pauseWasOpen;
    pauseWasOpen = open;
    if (opened) release();
  });

  // --- Run change and Phase change ----------------------------------------
  const runResetCleanups = new Set<Listener>();
  let lastRunId = getRunIdentity(store.getState());
  let lastPhase: Phase = getPhase(store.getState());
  reset.resetForNewRun(lastRunId);

  function resetForRun(newRunId: number): void {
    release();
    target.set(null);
    overlay.set(null);
    transitionPlaying.set(false);
    reset.resetForNewRun(newRunId);
    notifyAll(runResetCleanups);
  }

  store.subscribe(() => {
    const state = store.getState();
    const runId = getRunIdentity(state);
    const phase = getPhase(state);
    const leftAct1 = lastPhase === 'ACT1' && phase !== 'ACT1';
    const runChanged = runId !== lastRunId;
    lastRunId = runId;
    lastPhase = phase;
    if (runChanged) resetForRun(runId);
    else if (leftAct1) release();
  });

  const channel: InteractionChannel = {
    target,
    overlay,
    transitionPlaying,
    pointerLock,
    presentationContract: contract,
    pause: bundle.pause,
    onRunReset: (cleanup) => addListener(runResetCleanups, cleanup),
  };

  return { channel, writers: { pressure: bundle.pressure, step: bundle.step } };
}
