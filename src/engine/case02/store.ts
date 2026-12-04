// Store around the pure Case #02 reducer, matching src/engine/store.ts.
import type { Case02Action } from './actions';
import { dispatchCase02, type Case02Event } from './reducer';
import type { Case02State } from './state';

export type Case02Unsubscribe = () => void;
export type Case02StateListener = () => void;
export type Case02EventListener = (event: Case02Event) => void;

export type Case02Store = {
  readonly getState: () => Case02State;
  readonly dispatch: (action: Case02Action) => void;
  readonly subscribe: (listener: Case02StateListener) => Case02Unsubscribe;
  readonly subscribeEvents: (listener: Case02EventListener) => Case02Unsubscribe;
};

type Subscription<L> = { readonly listener: L };

function addSubscription<L>(
  subscriptions: Set<Subscription<L>>,
  listener: L,
): Case02Unsubscribe {
  const subscription: Subscription<L> = { listener };
  subscriptions.add(subscription);
  return () => {
    subscriptions.delete(subscription);
  };
}

export function createCase02Store(initial: Case02State): Case02Store {
  let committed = initial;
  const stateSubscriptions = new Set<Subscription<Case02StateListener>>();
  const eventSubscriptions = new Set<Subscription<Case02EventListener>>();
  const queue: Case02Action[] = [];
  let processing = false;

  function processAction(action: Case02Action): void {
    const { state: next, events } = dispatchCase02(committed, action);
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

  function dispatch(action: Case02Action): void {
    queue.push(action);
    if (processing) return;
    processing = true;
    try {
      for (let i = 0; i < queue.length; i += 1) {
        processAction(queue[i]!);
      }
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
