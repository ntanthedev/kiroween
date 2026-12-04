// The presentation controller (design "Controller", "Time model", DD-2, DD-3,
// DD-12, DD-13, DD-16). It turns Engine events and Selector changes into ACT3
// sequences, mirrors their progress to the Presentation_Contract's
// `presentationStep`, writes ACT3 `pressure` during Beat 4, holds sequences
// and outliving loops (ringtone) while the Pause_Menu is open, sends the
// Beat 4 report and owns the choice gate's Beat 4 Run. It holds no gameplay
// state: every rule it follows reads the Engine through Selectors.
import {
  getBeat,
  getConsequence,
  getFinalChoice,
  getPhase,
  getPhoneActions,
  getRestartConfirmation,
  getRunIdentity,
  getTestDepositResult,
  reportBeat4Presented,
  type Beat,
  type EngineEvent,
  type EngineState,
  type EngineStore,
} from '../engine';
import type {
  PauseHandle,
  PresentationContract,
  PressureWriter,
  SequenceKind,
  StepRef,
  StepWriter,
} from '../interaction/presentationContract';
import { shouldReport, type ReportTrigger } from './beat4Reporter';
import { createChoiceGate, type ChoiceGate } from './choiceGate';
import type { AudioPort, Clock, SoundHandle } from './ports';
import { adoptedStepFor, readStep } from './router';
import { createSequencer, type Sequencer } from './sequencer';
import { SEQUENCES, SEQUENCE_KIND_ORDER } from './sequences';

export interface PresentationClock {
  /** Running time of the current sequence in ms; frozen while it is held; 0 when none runs. */
  elapsedMs(): number;
  /** The sequence that time belongs to, or null. */
  current(): { runId: number; kind: SequenceKind } | null;
}

export interface PresentationController {
  readonly choiceGate: ChoiceGate;
  readonly presentationClock: PresentationClock;
  /** channel.pause, passed on unchanged for this spec's ACT3 screens; the controller never calls it. */
  readonly pause: PauseHandle;
  /** Ends every subscription and cancels every sequence. Writes nothing to the contract. */
  dispose(): void;
}

export type PresentationControllerArgs = {
  store: EngineStore;
  /** channel.presentationContract, the read side. */
  contract: PresentationContract;
  /** channel.pause. */
  pause: PauseHandle;
  /** writers.pressure, written in ACT3 only (Beat 4 on; Final_Choice/Consequence off). */
  pressure: PressureWriter;
  /** writers.step, the only StepWriter. */
  step: StepWriter;
  clock: Clock;
  audio: AudioPort;
};

/** One started sequence of the current Run. */
type Running = {
  readonly kind: SequenceKind;
  readonly runId: number;
  readonly sequencer: Sequencer;
  /** Every sound this sequencer started, in play order. */
  readonly sounds: SoundHandle[];
  /** The value `presentationClock.current()` returns for it. */
  readonly identity: { readonly runId: number; readonly kind: SequenceKind };
};

/** The Selector values whose changes start a sequence or retry the report. */
type Watched = {
  readonly beat: Beat | null;
  readonly depositShown: boolean;
  readonly consequenceShown: boolean;
  readonly confirmationVisible: boolean;
};

function watchedOf(state: EngineState): Watched {
  return {
    beat: getBeat(state),
    depositShown: getTestDepositResult(state) !== null,
    consequenceShown: getConsequence(state) !== null,
    confirmationVisible: getRestartConfirmation(state),
  };
}

/** The Beat sequences each new `getBeat` value starts (controller item 3). */
const BEAT_SEQUENCE: Partial<Record<Beat, SequenceKind>> = { 2: 'beat2', 3: 'beat3', 4: 'beat4' };

/** The index of Beat 4's `enter` step: the moment Beat 4 `pressure` turns on (R9.4). */
const BEAT4_ENTER_INDEX = SEQUENCES.beat4.steps.findIndex((step) => step.id === 'enter');
/** The index of Beat 4's `settled` step: the moment the first report is sent (R9.5). */
const BEAT4_SETTLED_INDEX = SEQUENCES.beat4.steps.findIndex((step) => step.id === 'settled');
/** Beat 4 heartbeat / red-border rhythm in ms (design "Controller" item 6). */
const BEAT4_PRESSURE_PERIOD_MS = 450;

/** A failing handle never breaks the controller (design "Error Handling"). */
function pauseQuietly(handle: SoundHandle): void {
  try {
    handle.pause();
  } catch {
    // Audio is optional.
  }
}

function resumeQuietly(handle: SoundHandle): void {
  try {
    handle.resume();
  } catch {
    // Audio is optional.
  }
}

function stopQuietly(handle: SoundHandle): void {
  try {
    handle.stop();
  } catch {
    // Audio is optional.
  }
}

/** Ensures a sound handle is stopped at most once and ignores pause/resume after stop. */
function trackHandle(raw: SoundHandle): SoundHandle {
  let stopped = false;
  return {
    get positionMs() {
      return raw.positionMs;
    },
    pause() {
      if (!stopped) raw.pause();
    },
    resume() {
      if (!stopped) raw.resume();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      raw.stop();
    },
  };
}

function isRewindEvent(event: EngineEvent): event is Extract<EngineEvent, { kind: 'SCARE' }> {
  return event.kind === 'SCARE' && event.scare === 'SCARE_05';
}

export function createPresentationController(args: PresentationControllerArgs): PresentationController {
  const { store, contract, pause, pressure, step, clock, audio } = args;

  const initial = store.getState();

  // --- Per-Run state, cleared by `syncRun()` on a Run change (item 1) -------
  let lastRunId = getRunIdentity(initial);
  /** Every sequencer started in this Run, done ones included (they may hold loops). */
  let owned: Running[] = [];
  /** The sequence `presentationStep` names and `presentationClock` reads. */
  let current: Running | null = null;
  /** The Run recorded when Beat 4 started or was adopted (item 3, item 4). */
  let beat4RunId: number | null = null;
  /** Beat 4's `settled` step was reached, or Beat 4 was adopted as done. */
  let beat4Complete = false;
  /** Whether this controller turned Beat 4 `pressure` on for the current Run (item 6). */
  let beat4PressureOn = false;
  /** Outliving loop handles (ringtone) taken over when a sequence ends (item 5, item 6). */
  let heldLoops: SoundHandle[] = [];

  /** The SCARE_05 `EventId.seq` values already played in this Run (DD-3). */
  let playedRewinds = new Set<number>();
  let watched = watchedOf(initial);
  let pauseWasOpen = contract.getPauseOpen();

  let disposed = false;

  function pauseHeldLoops(): void {
    for (const handle of heldLoops) pauseQuietly(handle);
  }

  function resumeHeldLoops(): void {
    for (const handle of heldLoops) resumeQuietly(handle);
  }

  function stopHeldLoops(): void {
    const loops = heldLoops;
    heldLoops = [];
    for (const handle of loops) stopQuietly(handle);
  }

  /** Stops held loops and any running Beat 4 sequence's ringtone (item 6). */
  function stopBeat4Ringtone(): void {
    stopHeldLoops();
    for (const running of owned) {
      if (running.kind !== 'beat4') continue;
      if (running.sequencer.status === 'running' || running.sequencer.status === 'held') {
        running.sequencer.cancel();
      }
      for (const handle of running.sequencer.outlivingLoops()) stopQuietly(handle);
    }
  }

  /** Takes over outliving loop handles (ringtone) when a sequence finishes (item 6). */
  function takeOverLoops(running: Running): void {
    const loops = running.sequencer.outlivingLoops();
    if (loops.length === 0) return;
    const paused = contract.getPauseOpen();
    for (const handle of loops) {
      if (!heldLoops.includes(handle)) {
        heldLoops.push(handle);
        if (paused) pauseQuietly(handle);
      }
    }
  }

  /**
   * Ends one sequence and every sound it started, each sound stopped once.
   * cancel() stops what the sequencer still holds: everything while it runs
   * or is held, only the stopAt: 'never' loops once it is done. A finished
   * sequence lets its one-shot sounds play out, so those are stopped here.
   */
  function stopSequence(running: Running): void {
    const { sequencer } = running;
    if (sequencer.status === 'done') {
      const held = sequencer.outlivingLoops();
      for (const handle of running.sounds) if (!held.includes(handle)) stopQuietly(handle);
    }
    sequencer.cancel();
  }

  /** Item 1: cancels every sequencer of the Run that ends and stops its sounds, loops included. */
  function stopAll(): void {
    const stale = owned;
    const loops = heldLoops;
    owned = [];
    heldLoops = [];
    current = null;
    for (const running of stale) stopSequence(running);
    for (const handle of loops) stopQuietly(handle);
  }

  function syncRun(): void {
    const state = store.getState();
    const runId = getRunIdentity(state);
    if (runId === lastRunId) return;
    lastRunId = runId;
    beat4RunId = null;
    beat4Complete = false;
    beat4PressureOn = false;
    playedRewinds = new Set();
    watched = watchedOf(state);
    pauseWasOpen = contract.getPauseOpen();
    // Cancel last: a sequencer that is stopping must find the new Run already set.
    stopAll();
  }

  function isCurrentRun(runId: number): boolean {
    syncRun();
    return !disposed && runId === lastRunId;
  }

  /** Item 7: the contract is written only in ACT3 and only for the current Run. */
  function writeStep(running: Running, ref: StepRef): void {
    if (disposed || running.runId !== lastRunId || current !== running) return;
    if (getPhase(store.getState()) !== 'ACT3') return;
    step.set(running.runId, ref);
  }

  /** Item 8: one report when the decision of `shouldReport` allows it. */
  function tryReport(trigger: ReportTrigger): void {
    if (disposed || beat4RunId === null) return;
    const state = store.getState();
    const send = shouldReport(trigger, {
      sequenceRunId: beat4RunId,
      currentRunId: getRunIdentity(state),
      beat: getBeat(state),
      presented: getPhoneActions(state)?.enabled === true,
      sequenceComplete: beat4Complete,
      restartConfirmationVisible: getRestartConfirmation(state),
    });
    if (send) store.dispatch(reportBeat4Presented());
  }

  function onStep(running: Running, index: number): void {
    if (disposed || running.runId !== lastRunId) return;
    const status = running.sequencer.status === 'done' ? 'done' : 'running';
    if (status === 'done') takeOverLoops(running);
    writeStep(running, { kind: running.kind, index, status });
    if (running.kind === 'beat4' && index === BEAT4_ENTER_INDEX) {
      const state = store.getState();
      if (
        !disposed &&
        running.runId === lastRunId &&
        getPhase(state) === 'ACT3' &&
        getFinalChoice(state) === null &&
        getConsequence(state) === null
      ) {
        beat4PressureOn = true;
        pressure.set(running.runId, { on: true, periodMs: BEAT4_PRESSURE_PERIOD_MS });
      }
    }
    if (running.kind === 'beat4' && index === BEAT4_SETTLED_INDEX) {
      beat4Complete = true;
      tryReport('settled');
    }
  }

  /** Item 2 and item 3: starts `kind` for the current Run and names it at once. */
  function startSequence(kind: SequenceKind): void {
    const runId = lastRunId;
    // A later sequence replaces an earlier one that has not ended, so the
    // contract never names an earlier sequence while a later one runs.
    if (current !== null && (current.sequencer.status === 'running' || current.sequencer.status === 'held')) {
      current.sequencer.cancel();
    }
    if (kind === 'beat4') {
      beat4RunId = runId;
      beat4Complete = false;
    }
    let self: Running | null = null;
    const sounds: SoundHandle[] = [];
    const sequencer = createSequencer({
      def: SEQUENCES[kind],
      runId,
      isCurrentRun,
      clock,
      audio: {
        play(cue, opts) {
          const handle = trackHandle(audio.play(cue, opts));
          sounds.push(handle);
          return handle;
        },
      },
      onStep: (index) => {
        if (self !== null) onStep(self, index);
      },
    });
    const running: Running = { kind, runId, sequencer, sounds, identity: Object.freeze({ runId, kind }) };
    self = running;
    owned.push(running);
    current = running;
    writeStep(running, { kind, index: -1, status: 'running' });
    sequencer.start();
    // R5.3: a sequence that starts while the Pause_Menu is open is held at once.
    if (contract.getPauseOpen()) holdCurrent();
  }

  function holdCurrent(): void {
    const running = current;
    if (running === null || running.sequencer.status !== 'running') return;
    running.sequencer.pause();
    writeStep(running, { kind: running.kind, index: running.sequencer.reached, status: 'held' });
  }

  function resumeCurrent(): void {
    const running = current;
    if (running === null || running.sequencer.status !== 'held') return;
    if (running.runId !== lastRunId) return;
    writeStep(running, { kind: running.kind, index: running.sequencer.reached, status: 'running' });
    running.sequencer.resume();
  }

  // --- Listeners -----------------------------------------------------------

  function onState(): void {
    if (disposed) return;
    syncRun();
    const runAtEntry = lastRunId;
    const state = store.getState();
    const before = watched;
    const now = watchedOf(state);
    watched = now;

    const phase = getPhase(state);
    if (phase !== 'ACT3') {
      beat4PressureOn = false;
      stopBeat4Ringtone();
      return;
    }

    if (getFinalChoice(state) !== null || getConsequence(state) !== null) {
      if (beat4PressureOn) {
        beat4PressureOn = false;
        pressure.set(lastRunId, { on: false });
      }
      stopBeat4Ringtone();
      if (disposed || lastRunId !== runAtEntry || getPhase(store.getState()) !== 'ACT3') return;
    }

    const starts = new Set<SequenceKind>();
    if (!before.depositShown && now.depositShown) starts.add('beat1Result');
    if (now.beat !== before.beat && now.beat !== null) {
      const kind = BEAT_SEQUENCE[now.beat];
      if (kind !== undefined) starts.add(kind);
    }
    if (!before.consequenceShown && now.consequenceShown) starts.add('consequence');
    // In kind order, so the latest kind is the one left running.
    for (const kind of SEQUENCE_KIND_ORDER) {
      if (starts.has(kind)) startSequence(kind);
    }

    const confirmationCancelled =
      before.confirmationVisible && !now.confirmationVisible && getPhase(store.getState()) === 'ACT3';
    if (confirmationCancelled) tryReport('confirmationCancelled');
  }

  function onEvent(event: EngineEvent): void {
    if (disposed) return;
    syncRun();
    if (!isRewindEvent(event)) return;
    const state = store.getState();
    if (event.id.runId !== getRunIdentity(state)) return;
    if (playedRewinds.has(event.id.seq)) return;
    if (getPhase(state) !== 'ACT3') return;
    playedRewinds.add(event.id.seq);
    startSequence('rewind');
  }

  function onContract(): void {
    if (disposed) return;
    syncRun();
    const open = contract.getPauseOpen();
    if (open === pauseWasOpen) return;
    pauseWasOpen = open;
    if (open) {
      holdCurrent();
      pauseHeldLoops();
      return;
    }
    resumeCurrent();
    resumeHeldLoops();
    tryReport('pauseClosed');
  }

  const unsubscribers = [store.subscribe(onState), store.subscribeEvents(onEvent), contract.subscribe(onContract)];

  const choiceGate = createChoiceGate({
    store,
    contract,
    beat4RunId: () => beat4RunId,
    syncRun,
  });

  const presentationClock: PresentationClock = {
    elapsedMs: () => (current === null ? 0 : current.sequencer.elapsedMs()),
    current: () => (current === null ? null : current.identity),
  };

  // --- Item 4: adoption, only at creation ----------------------------------
  if (getPhase(initial) === 'ACT3' && readStep(initial, contract) === null) {
    step.set(lastRunId, adoptedStepFor(initial));
    if (getBeat(initial) === 4 && getFinalChoice(initial) === null && getConsequence(initial) === null) {
      beat4RunId = lastRunId;
      beat4Complete = true;
      beat4PressureOn = true;
      pressure.set(lastRunId, { on: true, periodMs: BEAT4_PRESSURE_PERIOD_MS });
      tryReport('adopted');
    }
  }

  return {
    choiceGate,
    presentationClock,
    pause,
    dispose() {
      if (disposed) return;
      disposed = true;
      beat4PressureOn = false;
      for (const unsubscribe of unsubscribers) unsubscribe();
      stopAll();
    },
  };
}
