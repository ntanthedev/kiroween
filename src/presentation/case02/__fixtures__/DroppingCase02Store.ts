// Store wrapper for tests that silently drops `CHOOSE_CASE02_POV` so `Case02ChoiceGate`
// recovery (`inFlight = false`, `'notRecorded'`) can be verified deterministically (R9.4).
import type { Case02Action, Case02Store } from '../../../engine/case02';

export interface DroppingCase02Store extends Case02Store {
  readonly droppedActions: readonly Case02Action[];
  setDropChoosePov(drop: boolean): void;
}

export function createDroppingCase02Store(
  inner: Case02Store,
  initialDrop = true,
): DroppingCase02Store {
  let dropChoosePov = initialDrop;
  const droppedActions: Case02Action[] = [];

  return {
    getState: () => inner.getState(),
    subscribe: (listener) => inner.subscribe(listener),
    subscribeEvents: (listener) => inner.subscribeEvents(listener),
    dispatch(action: Case02Action): void {
      if (dropChoosePov && action.type === 'CHOOSE_CASE02_POV') {
        droppedActions.push(action);
        return;
      }
      inner.dispatch(action);
    },
    droppedActions,
    setDropChoosePov(drop: boolean): void {
      dropChoosePov = drop;
    },
  };
}
