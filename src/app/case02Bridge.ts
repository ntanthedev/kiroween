// Bridge adapter projecting Case02Store into an EngineStore so shared Case #01
// infrastructure (InteractionChannel, Scene, PlayerRig, TopLayer, PauseMenu,
// RestartConfirmation, SettingsControls, closeOverlay) works seamlessly in Case #02.
import {
  getPreferences,
  type Action,
  type EngineState,
  type EngineStore,
  type RunState,
  type Unsubscribe,
} from '../engine';
import {
  cancelCase02Restart,
  closeCase02Board,
  confirmCase02Restart,
  getCase02EnginePhase,
  getCase02Preferences,
  getCase02RestartConfirmation,
  getCase02RunId,
  openCase02Board,
  requestCase02Hint,
  requestCase02Restart,
  setCase02Language,
  setCase02ReduceEffects,
  type Case02State,
  type Case02Store,
} from '../engine/case02';

type Subscription = { readonly listener: () => void };

const BASE_RUN: Omit<RunState, 'runId' | 'phase' | 'restartConfirmationVisible'> = Object.freeze({
  nextSeq: 0,
  collectedClues: Object.freeze([]),
  obj01EverOpened: false,
  pinKnown: false,
  phoneUnlocked: false,
  wrongPasscodeVisible: false,
  obj05OpenedWhileLocked: false,
  leafletRead: false,
  tab2: Object.freeze({ sixFinger: false, certText: false }),
  trap: 'UNOPENED',
  mistakenTransfer: false,
  officerFindings: Object.freeze([]),
  solvedConclusions: Object.freeze([]),
  wrongCombinations: 0,
  rewindHappened: false,
  hintRequestCount: 0,
  currentHint: null,
  beat: null,
  beat1Confirmed: false,
  beat4Presented: false,
  finalChoice: null,
  emittedScares: Object.freeze([]),
  comingSoonNoticeVisible: false,
});

export function createCase02BridgeStore(
  case01Store: EngineStore,
  case02Store: Case02Store,
): EngineStore {
  const baseCaseData = case01Store.getState().caseData;
  const subscriptions = new Set<Subscription>();

  function project(case01Finished: boolean, c2: Case02State): EngineState {
    const c2Prefs = getCase02Preferences(c2);
    return {
      prefs: {
        language: c2Prefs.language,
        reduceEffects: c2Prefs.reduceEffects,
        case01Finished,
      },
      nextRunOrdinal: 1,
      caseData: baseCaseData,
      run: {
        ...BASE_RUN,
        runId: getCase02RunId(c2),
        phase: getCase02EnginePhase(c2),
        restartConfirmationVisible: getCase02RestartConfirmation(c2),
      },
    };
  }

  let lastCase02 = case02Store.getState();
  let lastCase01Finished = getPreferences(case01Store.getState()).case01Finished;
  let snapshot = project(lastCase01Finished, lastCase02);

  function refresh(): void {
    const nextCase02 = case02Store.getState();
    const nextCase01Finished = getPreferences(case01Store.getState()).case01Finished;
    if (nextCase02 === lastCase02 && nextCase01Finished === lastCase01Finished) return;
    lastCase02 = nextCase02;
    lastCase01Finished = nextCase01Finished;
    snapshot = project(nextCase01Finished, nextCase02);
    for (const sub of [...subscriptions]) {
      if (subscriptions.has(sub)) sub.listener();
    }
  }

  case02Store.subscribe(refresh);
  case01Store.subscribe(refresh);

  function dispatch(action: Action): void {
    switch (action.type) {
      case 'SET_LANGUAGE':
        case02Store.dispatch(setCase02Language(action.language));
        return;
      case 'SET_REDUCE_EFFECTS':
        case02Store.dispatch(setCase02ReduceEffects(action.on));
        return;
      case 'OPEN_DEDUCTION_BOARD':
        case02Store.dispatch(openCase02Board());
        return;
      case 'CLOSE_DEDUCTION_BOARD':
        case02Store.dispatch(closeCase02Board());
        return;
      case 'REQUEST_HINT':
        case02Store.dispatch(requestCase02Hint());
        return;
      case 'REQUEST_RESTART':
        case02Store.dispatch(requestCase02Restart());
        return;
      case 'CONFIRM_RESTART':
        case02Store.dispatch(confirmCase02Restart());
        return;
      case 'CANCEL_RESTART':
        case02Store.dispatch(cancelCase02Restart());
        return;
      default:
        return;
    }
  }

  function subscribe(listener: () => void): Unsubscribe {
    const sub: Subscription = { listener };
    subscriptions.add(sub);
    return () => {
      subscriptions.delete(sub);
    };
  }

  function subscribeEvents(): Unsubscribe {
    return () => {};
  }

  return {
    getState: () => snapshot,
    dispatch,
    subscribe,
    subscribeEvents,
  };
}
