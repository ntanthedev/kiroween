// Reading Case #02 engine state in components via useSyncExternalStore.
// Selector results are memoized with Object.is on the state snapshot and
// returned value so dispatches that do not change a slice avoid re-renders.
import { useRef, useSyncExternalStore } from 'react';
import {
  getCase02Preferences,
  type Case02Language,
  type Case02State,
  type Case02Store,
} from '../../engine/case02';

/**
 * Reads a derived slice from `case02Store` through a pure Selector function,
 * caching the last snapshot and result with `Object.is`.
 */
export function useCase02Selector<T>(
  case02Store: Case02Store,
  selector: (state: Case02State) => T,
): T {
  const cache = useRef<{
    state: Case02State;
    selector: (state: Case02State) => T;
    value: T;
  } | null>(null);

  const getSnapshot = (): T => {
    const state = case02Store.getState();
    const hit = cache.current;
    if (hit !== null && Object.is(hit.state, state) && Object.is(hit.selector, selector)) {
      return hit.value;
    }
    const nextValue = selector(state);
    if (hit !== null && Object.is(hit.value, nextValue) && Object.is(hit.selector, selector)) {
      cache.current = { state, selector, value: hit.value };
      return hit.value;
    }
    cache.current = { state, selector, value: nextValue };
    return nextValue;
  };

  return useSyncExternalStore(case02Store.subscribe, getSnapshot);
}

/** Current Case #02 language preference (`'VI' | 'EN'`). */
export function useCase02Language(case02Store: Case02Store): Case02Language {
  return useCase02Selector(case02Store, (state) => getCase02Preferences(state).language);
}
