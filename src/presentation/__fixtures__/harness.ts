// The presentation test harness (design "Fakes", task 1.7). Test-only code.
//
// It builds a real Engine_Store from a state reached through the normal play
// path (`src/engine/__fixtures__/reach.ts`), the real Presentation_Contract
// bundle from `src/interaction`, a `FakeClock` and a `FakeAudio`, and creates
// the presentation controller over them exactly as the Composition_Root will:
// the controller gets the read side, the pause handle and the two writers, and
// never the bundle's `reset`. The harness keeps `reset` for a test-only store
// listener that calls `resetForNewRun(newRunId)` on a Run change, as the
// Interaction_Channel does (IR-R29.4); the test chooses whether that listener
// is subscribed before or after the controller.
//
// It also mounts a stand-in for the ACT3 screens: one subscription each to the
// store, the contract and the choice gate, logging what a screen would render.
// `remount()` drops those subscriptions and makes new ones over the same
// controller and contract, which is what a React remount does.
import {
  confirmRestart,
  getPhase,
  getRunIdentity,
  pressReconstruct,
  requestRestart,
  restartPlayAgain,
  createStore,
  type Action,
  type EngineEvent,
  type EngineEventListener,
  type EngineState,
  type EngineStore,
  type Phase,
} from '../../engine';
import { cachedStarts, reachAct3, reachAllSolved, reachBeat4 } from '../../engine/__fixtures__/reach';
import {
  createPresentationContract,
  type PresentationContractBundle,
  type PressureState,
  type StepRef,
} from '../../interaction/presentationContract';
import { beat4StateOf, type Beat4State } from '../beat4State';
import { createPresentationController, type PresentationController } from '../controller';
import { act3ScreenFor, readStep, type Act3Screen } from '../router';
import { createFakeAudio, type FakeAudio } from './FakeAudio';
import { createFakeClock, type FakeClock } from './FakeClock';

/**
 * Named start states, all reached through the normal play path:
 * `ACT2` all Conclusions solved, before Reconstruct; `ACT3` Beat 1 after the
 * Rewind; `BEAT4` Beat 4 with Beat4_Presented not recorded; `BEAT4_PRESENTED`
 * Beat 4 with it recorded. A test may also pass any Engine state.
 */
export type HarnessStart = 'ACT2' | 'ACT3' | 'BEAT4' | 'BEAT4_PRESENTED';

export type HarnessOptions = {
  readonly start: HarnessStart | EngineState;
  /**
   * Where the stand-in for the Interaction_Channel's Run-reset listener sits in
   * the store's listener order: subscribed `before` the controller (as in the
   * Composition_Root, where the channel is created first) or `after` it.
   */
  readonly resetListener?: 'before' | 'after';
  /** Actions for which this returns true reach the harness store but not the Engine. */
  readonly drop?: (action: Action) => boolean;
};

/** One `step.set` call the controller made, with the Phase at the moment of the write. */
export type StepWrite = {
  readonly runId: number;
  readonly ref: StepRef | null;
  readonly phase: Phase;
  /** `clock.now()` at the write. */
  readonly atMs: number;
};
export type PressureWrite = {
  readonly runId: number;
  readonly value: PressureState;
  readonly phase: Phase;
  readonly atMs: number;
};

/** What a screen would render: once per notification, after the dispatch that caused it. */
export type ScreenView = {
  readonly phase: Phase;
  readonly runId: number;
  /** `readStep(state, contract)`. */
  readonly ref: StepRef | null;
  /** `act3ScreenFor(state, ref)` in ACT3, `null` otherwise. */
  readonly screen: Act3Screen | null;
  readonly beat4: Beat4State | null;
  readonly inFlight: boolean;
};

export type Screens = {
  /** How many times the screens have mounted; 1 after creation. */
  readonly mounts: number;
  /** Every view rendered, in order, across all mounts. */
  readonly views: readonly ScreenView[];
  /** The view a screen would render now. */
  view(): ScreenView;
};

export type Harness = {
  /** The store the controller sees: the real store, with dispatches logged and `drop` applied. */
  readonly store: EngineStore;
  readonly bundle: PresentationContractBundle;
  readonly controller: PresentationController;
  readonly clock: FakeClock;
  readonly audio: FakeAudio;
  /** Every Action dispatched through `store`, dropped ones included, in order. */
  readonly dispatched: readonly Action[];
  /** The Actions `drop` kept from the Engine. */
  readonly dropped: readonly Action[];
  /** Every Engine_Event the real store delivered. */
  readonly events: readonly EngineEvent[];
  /** Every `step.set` the controller made. */
  readonly stepWrites: readonly StepWrite[];
  /** Every `pressure.set` the controller made (RD-M1: none). */
  readonly pressureWrites: readonly PressureWrite[];
  readonly screens: Screens;
  state(): EngineState;
  runId(): number;
  /** `readStep(state, contract)`: what a screen reads as `presentationStep`. */
  step(): StepRef | null;
  /** How many `reportBeat4Presented()` Actions were dispatched through `store`. */
  reports(): number;
  advance(ms: number): void;
  /** Presses the Reconstruct_Action: ACT2 -> ACT3 with SCARE_05. */
  reconstruct(): void;
  /** Drops the screens' subscriptions and makes new ones over the same controller. */
  remount(): void;
  /** Restart through the normal play path: the Pause_Menu request and confirm in ACT1-ACT3, "Play again" in ACT4. */
  restart(): void;
  openPause(): void;
  closePause(): void;
  /** Delivers `event` again to every Event_Listener subscribed through `store` (a duplicate delivery). */
  deliverEvent(event: EngineEvent): void;
  dispose(): void;
};

const startState = cachedStarts<HarnessStart>((start) => {
  switch (start) {
    case 'ACT2':
      return reachAllSolved();
    case 'ACT3':
      return reachAct3();
    case 'BEAT4':
      return reachBeat4(false);
    case 'BEAT4_PRESENTED':
      return reachBeat4(true);
  }
});

export function createHarness(options: HarnessOptions): Harness {
  const { start, resetListener = 'before', drop } = options;
  const inner = createStore(typeof start === 'string' ? startState(start) : start);

  const dispatched: Action[] = [];
  const dropped: Action[] = [];
  const events: EngineEvent[] = [];
  const stepWrites: StepWrite[] = [];
  const pressureWrites: PressureWrite[] = [];
  const eventListeners = new Set<{ readonly listener: EngineEventListener }>();
  /** Nesting depth of `store.dispatch` calls; the screens render when it returns to 0. */
  let dispatchDepth = 0;
  let afterDispatch = (): void => {};

  const store: EngineStore = {
    getState: () => inner.getState(),
    dispatch(action) {
      dispatched.push(action);
      if (drop?.(action) === true) {
        dropped.push(action);
        return;
      }
      dispatchDepth += 1;
      try {
        inner.dispatch(action);
      } finally {
        dispatchDepth -= 1;
        if (dispatchDepth === 0) afterDispatch();
      }
    },
    subscribe: (listener) => inner.subscribe(listener),
    subscribeEvents(listener) {
      const record = { listener };
      eventListeners.add(record);
      const unsubscribe = inner.subscribeEvents(listener);
      return () => {
        eventListeners.delete(record);
        unsubscribe();
      };
    },
  };

  const bundle = createPresentationContract();
  const clock = createFakeClock();
  const audio = createFakeAudio(clock);
  const phaseNow = (): Phase => getPhase(inner.getState());

  // The Interaction_Channel resets the contract once at creation and again on
  // every Run change (src/interaction/channel.ts).
  let lastRunId = getRunIdentity(inner.getState());
  bundle.reset.resetForNewRun(lastRunId);
  const subscribeReset = (): (() => void) =>
    inner.subscribe(() => {
      const runId = getRunIdentity(inner.getState());
      if (runId === lastRunId) return;
      lastRunId = runId;
      bundle.reset.resetForNewRun(runId);
    });

  const cleanups: (() => void)[] = [];
  if (resetListener === 'before') cleanups.push(subscribeReset());
  const controller = createPresentationController({
    store,
    contract: bundle.contract,
    pause: bundle.pause,
    pressure: {
      set(runId, value) {
        pressureWrites.push({ runId, value, phase: phaseNow(), atMs: clock.now() });
        bundle.pressure.set(runId, value);
      },
    },
    step: {
      set(runId, ref) {
        stepWrites.push({ runId, ref, phase: phaseNow(), atMs: clock.now() });
        bundle.step.set(runId, ref);
      },
    },
    clock,
    audio,
  });
  if (resetListener === 'after') cleanups.push(subscribeReset());
  cleanups.push(inner.subscribeEvents((event) => events.push(event)));

  // --- The stand-in for the ACT3 screens ------------------------------------
  const views: ScreenView[] = [];
  let mounts = 0;
  let screenSubscriptions: (() => void)[] = [];

  function view(): ScreenView {
    const state = inner.getState();
    const ref = readStep(state, bundle.contract);
    const phase = getPhase(state);
    return {
      phase,
      runId: getRunIdentity(state),
      ref,
      screen: phase === 'ACT3' ? act3ScreenFor(state, ref) : null,
      beat4: beat4StateOf(state, ref),
      inFlight: controller.choiceGate.getSnapshot().inFlight,
    };
  }
  // As in React, a notification inside a dispatch only schedules a render, and
  // the render happens after that dispatch returns. A notification outside any
  // dispatch (a timer step, a pause) renders at once.
  let renderPending = false;
  const render = (): void => {
    if (dispatchDepth > 0) {
      renderPending = true;
      return;
    }
    renderPending = false;
    views.push(view());
  };
  afterDispatch = () => {
    if (renderPending) render();
  };
  function mountScreens(): void {
    mounts += 1;
    screenSubscriptions = [
      store.subscribe(render),
      bundle.contract.subscribe(render),
      controller.choiceGate.subscribe(render),
    ];
    render();
  }
  function unmountScreens(): void {
    for (const unsubscribe of screenSubscriptions) unsubscribe();
    screenSubscriptions = [];
  }
  mountScreens();

  const screens: Screens = {
    get mounts() {
      return mounts;
    },
    views,
    view,
  };

  return {
    store,
    bundle,
    controller,
    clock,
    audio,
    dispatched,
    dropped,
    events,
    stepWrites,
    pressureWrites,
    screens,
    state: () => inner.getState(),
    runId: () => getRunIdentity(inner.getState()),
    step: () => readStep(inner.getState(), bundle.contract),
    reports: () => dispatched.filter((action) => action.type === 'REPORT_BEAT4_PRESENTED').length,
    advance: (ms) => clock.advance(ms),
    reconstruct: () => store.dispatch(pressReconstruct()),
    remount() {
      unmountScreens();
      mountScreens();
    },
    restart() {
      if (phaseNow() === 'ACT4') {
        store.dispatch(restartPlayAgain());
        return;
      }
      store.dispatch(requestRestart());
      store.dispatch(confirmRestart());
    },
    openPause: () => bundle.pause.open(),
    closePause: () => bundle.pause.close(),
    deliverEvent(event) {
      for (const record of [...eventListeners]) {
        if (eventListeners.has(record)) record.listener(event);
      }
    },
    dispose() {
      unmountScreens();
      controller.dispose();
      for (const cleanup of cleanups) cleanup();
    },
  };
}
