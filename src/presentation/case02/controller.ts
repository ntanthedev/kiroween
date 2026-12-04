// Case #02 ACT3/ACT4 Presentation Controller
// (case-02-rewind-and-notebook/1.7; design §2.6, R1.2, R1.5, R2.3, R3.1, R3.8,
// R5.3, R10.2–R10.4, R12.2, R17.3, R17.4, R18.1).
//
// Plain TypeScript: zero React, Three, DOM, or timer/clock globals.
import {
  getCase02Act3View,
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RunId,
  isCase02AttentionAlertActive,
  type Case02Act3Step,
  type Case02Event,
  type Case02LifecyclePhase,
  type Case02Store,
} from '../../engine/case02';
import { createCase02ChoiceGate, type Case02ChoiceGate } from './choiceGate';
import type {
  Case02PresentationContract,
  Case02SequenceKind,
  Case02StepWriter,
  PauseHandle,
  PressureState,
  PressureWriter,
} from './contract';
import type { Case02AudioPort, Clock, SoundHandle } from './ports';
import { adoptedCase02StepFor } from './router';
import { createCase02Sequencer, type Case02Sequencer } from './sequencer';
import { CASE02_SEQUENCES } from './sequences';

export interface Case02PresentationClock {
  elapsedMs(): number;
  current(): { readonly runId: number; readonly kind: Case02SequenceKind } | null;
}

export interface Case02PresentationController {
  readonly choiceGate: Case02ChoiceGate;
  readonly presentationClock: Case02PresentationClock;
  readonly pause: PauseHandle;
  dispose(): void;
}

export type CreateCase02PresentationControllerArgs = {
  readonly store: Case02Store;
  readonly contract: Case02PresentationContract;
  readonly pause: PauseHandle;
  readonly pressure: PressureWriter;
  readonly step: Case02StepWriter;
  readonly clock: Clock;
  readonly audio: Case02AudioPort;
};

export const CASE02_ACT3_PRESSURE_PERIOD_MS = 620;

const PRESSURE_ON: PressureState = Object.freeze({
  on: true,
  periodMs: CASE02_ACT3_PRESSURE_PERIOD_MS,
});
const PRESSURE_OFF: PressureState = Object.freeze({ on: false });

function sequenceKindForAct3Step(step: Case02Act3Step): Case02SequenceKind {
  switch (step) {
    case 'BEAT_1':
      return 'beat1';
    case 'BEAT_2':
      return 'beat2';
    case 'DECISION':
      return 'decision';
    case 'OUTCOME':
      return 'outcome';
  }
}

export function createCase02PresentationController(
  args: CreateCase02PresentationControllerArgs,
): Case02PresentationController {
  const { store, contract, pause, pressure, step, clock, audio } = args;

  let disposed = false;
  let lastRunId = getCase02RunId(store.getState());
  let lastPhase: Case02LifecyclePhase = getCase02LifecyclePhase(store.getState());
  let lastAct3Step: Case02Act3Step | null = getCase02Act3View(store.getState())?.step ?? null;

  let act3Run: number | null = null;
  let choicesReadyRun: number | null = null;
  let rewindStartedRun: number | null = null;
  let activeSequencer: Case02Sequencer | null = null;
  let activeKind: Case02SequenceKind | null = null;
  let outlivingHandles: SoundHandle[] = [];
  const playedScareSeqs = new Set<number>();

  function stopOutlivingHandles(): void {
    const handles = outlivingHandles;
    outlivingHandles = [];
    for (const h of handles) {
      try {
        h.stop();
      } catch {
        // Ignore audio teardown errors.
      }
    }
  }

  function cancelActiveSequencer(): void {
    if (activeSequencer !== null) {
      const seq = activeSequencer;
      activeSequencer = null;
      activeKind = null;
      seq.cancel();
    }
    stopOutlivingHandles();
  }

  function isCurrentRun(candidateRunId: number): boolean {
    return !disposed && getCase02RunId(store.getState()) === candidateRunId;
  }

  function syncPressureForAct3(runId: number): void {
    const state = store.getState();
    const alertOn = isCase02AttentionAlertActive(state);
    pressure.set(runId, alertOn ? PRESSURE_ON : PRESSURE_OFF);
  }

  const choiceGate = createCase02ChoiceGate({
    store,
    contract,
    act3RunId: () => act3Run,
    isChoicesReady: () => choicesReadyRun === lastRunId,
    syncRun,
  });

  /**
   * Synchronously reconciles controller run state against `getCase02RunId(store.getState())`.
   * Must run first on every store, event, contract, clock, and choiceGate entry point.
   */
  function syncRun(): number {
    const state = store.getState();
    const currentRunId = getCase02RunId(state);
    if (currentRunId === lastRunId) return currentRunId;

    lastRunId = currentRunId;
    cancelActiveSequencer();
    playedScareSeqs.clear();
    act3Run = null;
    choicesReadyRun = null;
    rewindStartedRun = null;

    lastPhase = getCase02LifecyclePhase(state);
    lastAct3Step = getCase02Act3View(state)?.step ?? null;

    choiceGate.clearGateForRun(currentRunId);
    return currentRunId;
  }

  function startSequence(kind: Case02SequenceKind, runId: number): void {
    cancelActiveSequencer();
    if (disposed || !isCurrentRun(runId)) return;

    const def = CASE02_SEQUENCES[kind];
    const lastIdx = def.steps.length - 1;
    activeKind = kind;

    const seq = createCase02Sequencer({
      def,
      runId,
      isCurrentRun,
      getReduceEffects: () => getCase02Preferences(store.getState()).reduceEffects,
      clock,
      audio,
      onStep: (index, stepDef) => {
        const liveRun = syncRun();
        if (disposed || liveRun !== runId || activeSequencer !== seq && seq.status !== 'done') {
          return;
        }
        const isFinalStep = index === lastIdx;
        if (kind === 'decision' && stepDef.id === 'choices_ready') {
          choicesReadyRun = runId;
        }

        const stepStatus = isFinalStep
          ? 'done'
          : contract.getPauseOpen()
            ? 'held'
            : 'running';
        step.set(runId, { kind, index, status: stepStatus });
        choiceGate.syncFromStore();

        if (isFinalStep) {
          const loops = seq.outlivingLoops();
          if (loops.length > 0) {
            outlivingHandles.push(...loops);
          }
          if (kind === 'rewind') {
            const stateNow = store.getState();
            if (
              getCase02LifecyclePhase(stateNow) === 'ACT3' &&
              getCase02Act3View(stateNow)?.step === 'BEAT_1'
            ) {
              startSequence('beat1', runId);
            }
          }
        }
      },
    });

    activeSequencer = seq;
    seq.start();

    if (
      activeSequencer === seq &&
      contract.getPauseOpen() &&
      seq.status === 'running'
    ) {
      seq.pause();
      step.set(runId, {
        kind,
        index: Math.max(0, seq.reached),
        status: 'held',
      });
      choiceGate.syncFromStore();
    }
  }

  function onStateChange(): void {
    if (disposed) return;
    const prevRunId = lastRunId;
    const prevPhase = lastPhase;
    const prevStep = lastAct3Step;
    const runId = syncRun();
    if (runId !== prevRunId) {
      // If a brand-new run somehow booted directly into ACT3/ACT4, adopt cleanly.
      adoptCurrentPhaseIfActive(runId);
      return;
    }

    const state = store.getState();
    const nextPhase = getCase02LifecyclePhase(state);
    const act3View = getCase02Act3View(state);
    const nextStep = act3View?.step ?? null;

    lastPhase = nextPhase;
    lastAct3Step = nextStep;

    if (nextPhase === 'ACT3' && act3View !== null && nextStep !== null) {
      act3Run = runId;
      syncPressureForAct3(runId);

      if (prevPhase !== 'ACT3') {
        choicesReadyRun = null;
        choiceGate.syncFromStore();
        // On normal `ACT2 -> ACT3` (`BEAT_1`), `C2_SCARE_06` fires immediately after
        // state listeners inside `store.dispatch(pressCase02Reconstruct())` and starts
        // `rewind`. If entered directly at a later step, start that step's sequence.
        if (nextStep !== 'BEAT_1') {
          startSequence(sequenceKindForAct3Step(nextStep), runId);
        }
        return;
      }

      if (nextStep !== prevStep) {
        if (nextStep === 'DECISION') {
          choicesReadyRun = null;
        }
        choiceGate.syncFromStore();
        startSequence(sequenceKindForAct3Step(nextStep), runId);
        return;
      }

      choiceGate.syncFromStore();
      return;
    }

    if (nextPhase === 'ACT4') {
      if (prevPhase === 'ACT3') {
        pressure.set(runId, PRESSURE_OFF);
      }
      act3Run = null;
      choicesReadyRun = null;
      choiceGate.syncFromStore();
      if (prevPhase !== 'ACT4') {
        startSequence('notebookEntry', runId);
      }
      return;
    }

    if (prevPhase === 'ACT3' || prevPhase === 'ACT4') {
      cancelActiveSequencer();
      act3Run = null;
      choicesReadyRun = null;
      if (prevPhase === 'ACT3') {
        pressure.set(runId, PRESSURE_OFF);
      }
      step.set(runId, null);
      choiceGate.syncFromStore();
    }
  }

  function onEvent(event: Case02Event): void {
    if (disposed) return;
    const runId = syncRun();
    if (event.id.runId !== runId) return;
    if (event.kind !== 'C2_SCARE' || event.scare !== 'C2_SCARE_06') return;
    if (playedScareSeqs.has(event.id.seq) || rewindStartedRun === runId) return;

    const state = store.getState();
    if (getCase02LifecyclePhase(state) !== 'ACT3') return;

    playedScareSeqs.add(event.id.seq);
    rewindStartedRun = runId;
    act3Run = runId;
    choicesReadyRun = null;
    syncPressureForAct3(runId);
    startSequence('rewind', runId);
  }

  function onContractChange(): void {
    if (disposed) return;
    const prevRunId = lastRunId;
    const runId = syncRun();
    if (runId !== prevRunId) return;

    const pauseOpen = contract.getPauseOpen();
    if (pauseOpen) {
      if (activeSequencer !== null) {
        const wasRunning = activeSequencer.status === 'running';
        activeSequencer.pause();
        if (wasRunning && activeKind !== null) {
          step.set(runId, {
            kind: activeKind,
            index: Math.max(0, activeSequencer.reached),
            status: 'held',
          });
        }
      }
      for (const h of outlivingHandles) {
        try {
          h.pause();
        } catch {
          // Ignore audio errors.
        }
      }
      choiceGate.syncFromStore();
    } else {
      if (activeSequencer !== null) {
        const wasHeld = activeSequencer.status === 'held';
        if (wasHeld && activeKind !== null) {
          step.set(runId, {
            kind: activeKind,
            index: Math.max(0, activeSequencer.reached),
            status: 'running',
          });
        }
        activeSequencer.resume();
      }
      for (const h of outlivingHandles) {
        try {
          h.resume();
        } catch {
          // Ignore audio errors.
        }
      }
      choiceGate.syncFromStore();
    }
  }

  function adoptCurrentPhaseIfActive(runId: number): void {
    const state = store.getState();
    const phase = getCase02LifecyclePhase(state);
    if (phase === 'ACT3') {
      act3Run = runId;
      const view = getCase02Act3View(state);
      if (view !== null && (view.step === 'DECISION' || view.step === 'OUTCOME')) {
        choicesReadyRun = runId;
      }
      const adopted = adoptedCase02StepFor(state);
      if (adopted !== null) {
        step.set(runId, adopted);
      }
      syncPressureForAct3(runId);
      choiceGate.syncFromStore();
    } else if (phase === 'ACT4') {
      const adopted = adoptedCase02StepFor(state);
      if (adopted !== null) {
        step.set(runId, adopted);
      }
      choiceGate.syncFromStore();
    }
  }

  // Late-adoption initialization if constructed over an already-active ACT3/ACT4 state.
  adoptCurrentPhaseIfActive(lastRunId);

  const unsubState = store.subscribe(onStateChange);
  const unsubEvents = store.subscribeEvents(onEvent);
  const unsubContract = contract.subscribe(onContractChange);

  const presentationClock: Case02PresentationClock = {
    elapsedMs(): number {
      if (disposed) return 0;
      syncRun();
      return activeSequencer !== null ? activeSequencer.elapsedMs() : 0;
    },
    current() {
      if (disposed) return null;
      const runId = syncRun();
      if (
        activeSequencer === null ||
        activeKind === null ||
        activeSequencer.status === 'cancelled'
      ) {
        return null;
      }
      return { runId, kind: activeKind };
    },
  };

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    unsubState();
    unsubEvents();
    unsubContract();
    cancelActiveSequencer();
  }

  return {
    choiceGate,
    presentationClock,
    pause,
    dispose,
  };
}
