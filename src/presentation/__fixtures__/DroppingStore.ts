// An Engine_Store wrapper that drops `CHOOSE` (design "Fakes"). It stands in for
// a Final_Choice the Engine does not record (R10.11): the Action reaches the
// wrapper and is kept in `dropped`, but never reaches the real store. Every
// other Action, and every other member, goes to the real store unchanged.
import type { Action, EngineStore } from '../../engine';

export type DroppingStore = EngineStore & {
  /** The `CHOOSE` Actions this wrapper received and dropped, in order. */
  readonly dropped: readonly Extract<Action, { type: 'CHOOSE' }>[];
};

export function createDroppingStore(inner: EngineStore): DroppingStore {
  const dropped: Extract<Action, { type: 'CHOOSE' }>[] = [];
  return {
    getState: () => inner.getState(),
    dispatch(action) {
      if (action.type === 'CHOOSE') {
        dropped.push(action);
        return;
      }
      inner.dispatch(action);
    },
    subscribe: (listener) => inner.subscribe(listener),
    subscribeEvents: (listener) => inner.subscribeEvents(listener),
    dropped,
  };
}
