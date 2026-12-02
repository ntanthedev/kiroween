// The Engine_Store (design "Engine_Store", Requirement 18).
//
// One shared store around the pure reducer. World and UI dispatch Actions
// through it and read the committed state through Selectors. The reducer
// computes every change; the store only commits the result and notifies
// listeners. It imports nothing but Engine modules (R18.1) and notifies
// synchronously, inside the `dispatch` call that processes the Action, so it
// needs no timer or deferred job.
import type { Action } from './actions';
import type { EngineEvent } from './events';
import { dispatch as reduce } from './reducer';
import type { EngineState } from './state';

/** Ends one subscription. Calling it again does nothing. */
export type Unsubscribe = () => void;

/**
 * Called once for each processed Action that changes Run_State or the
 * Preferences (R18.3). It reads the new state with `getState()`.
 */
export type StateListener = () => void;

/** Called once with each Engine_Event of each Action it is eligible for (R18.5). */
export type EngineEventListener = (event: EngineEvent) => void;

/**
 * The four members are plain functions that never read `this`, so a consumer
 * may pass `store.subscribe` or `store.getState` on their own, for example to a
 * UI framework's external-store hook.
 */
export type EngineStore = {
  /**
   * The committed Engine state. An Action that changes nothing keeps the same
   * object, so the value is a stable snapshot between notifications. The
   * current Run_Identity is `getState().run.runId` (R18.8).
   */
  readonly getState: () => EngineState;
  /** Processes `action`, or only queues it while the store is processing (R18.12). */
  readonly dispatch: (action: Action) => void;
  /** Subscribes a State_Listener (R18.3, R18.7, R18.14). */
  readonly subscribe: (listener: StateListener) => Unsubscribe;
  /** Subscribes an Event_Listener (R18.5, R18.6, R18.7, R18.14). */
  readonly subscribeEvents: (listener: EngineEventListener) => Unsubscribe;
};

/**
 * One `subscribe` or `subscribeEvents` call. Each call makes its own record, so
 * the same function subscribed twice is two subscriptions: it is called twice
 * per notification, and each Unsubscribe ends only its own subscription.
 */
type Subscription<L> = { readonly listener: L };

function addSubscription<L>(subscriptions: Set<Subscription<L>>, listener: L): Unsubscribe {
  const subscription: Subscription<L> = { listener };
  subscriptions.add(subscription);
  return () => {
    subscriptions.delete(subscription);
  };
}

/**
 * Creates an Engine_Store holding `initial`, normally the state of an accepted
 * `createEngine` result. The Composition_Root creates exactly one (R18.11).
 *
 * Processing one Action:
 *
 * 1. The pure reducer computes the next state and the Action's Engine_Events
 *    from the committed state (R18.2).
 * 2. The reducer returns the state object it was given for every Action that
 *    changes nothing, and such an Action emits no event. In that case no
 *    listener is notified (R18.4).
 * 3. Otherwise the next state is committed before any listener is called, so
 *    every listener reads it through `getState()` (R18.2).
 * 4. The notifications begin: the store copies its State_Listener list and its
 *    Event_Listener list. Only the subscriptions in these copies are eligible
 *    for this Action (R18.3, R18.5). A listener subscribed during the
 *    notifications is not called for this Action and is eligible for every
 *    Action processed later, queued ones included (R18.14). The Action's events
 *    were emitted in step 1, before that subscription, so an Event_Listener
 *    subscribed now receives none of them (R18.6).
 * 5. Each eligible State_Listener is called once, in subscription order. Then
 *    the events are delivered: the outer loop runs over the events in emission
 *    order, the inner loop over the eligible Event_Listeners in subscription
 *    order. So every State_Listener has run before the first event is
 *    delivered, and each Event_Listener receives the events in emission order.
 * 6. Before each call the store checks that the subscription is still active,
 *    so an Unsubscribe takes effect at once, including later in the same round
 *    (R18.7).
 *
 * Re-entrant dispatch (R18.12, R18.13): while the store is processing, a
 * `dispatch` call, for example from a listener, only appends its Action to a
 * first-in-first-out queue and returns. The outermost call processes the queued
 * Actions in call order, each through steps 1 to 6 after every notification of
 * the Action before it, and returns once the queue is empty. Inside a listener
 * notified for the k-th processed Action, `getState()` therefore equals the
 * reducer applied to the first k processed Actions, also right after that
 * listener's own `dispatch` call returns. When the outermost call returns, it
 * equals the reducer applied to every processed Action.
 *
 * Restart (R18.9): an event is delivered while the Action that emitted it is
 * processed, and the reducer gives a Restart's Fresh_Run a new Run_Identity with
 * `seq` 0. So once a Restart has been processed, every event delivered carries
 * the new Run_Identity. A Restart dispatched from a listener is queued, so the
 * remaining events of the Action being notified are delivered before it.
 *
 * Listener errors (not specified by Requirement 18): if a listener throws, the
 * rest of that round is not delivered, the queued Actions are dropped and the
 * error propagates out of the outermost `dispatch` call. The state committed in
 * step 3 stays committed, and the store accepts the next `dispatch` normally.
 */
export function createStore(initial: EngineState): EngineStore {
  let committed = initial;
  const stateSubscriptions = new Set<Subscription<StateListener>>();
  const eventSubscriptions = new Set<Subscription<EngineEventListener>>();
  const queue: Action[] = [];
  let processing = false;

  function processAction(action: Action): void {
    const { state: next, events } = reduce(committed, action);
    if (next === committed) return;
    committed = next;

    const eligibleState = [...stateSubscriptions];
    const eligibleEvents = [...eventSubscriptions];
    for (const subscription of eligibleState) {
      if (stateSubscriptions.has(subscription)) subscription.listener();
    }
    for (const event of events) {
      for (const subscription of eligibleEvents) {
        if (eventSubscriptions.has(subscription)) subscription.listener(event);
      }
    }
  }

  function dispatch(action: Action): void {
    queue.push(action);
    if (processing) return;
    processing = true;
    try {
      // `queue.length` is read on every pass, so Actions that listeners queue
      // during the loop are processed too, in call order.
      for (let i = 0; i < queue.length; i += 1) processAction(queue[i]);
    } finally {
      queue.length = 0;
      processing = false;
    }
  }

  return {
    getState: () => committed,
    dispatch,
    subscribe: (listener) => addSubscription(stateSubscriptions, listener),
    subscribeEvents: (listener) => addSubscription(eventSubscriptions, listener),
  };
}
