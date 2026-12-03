// Reading state in components (design "Reading state", R3.8). Every hook sits on
// `useSyncExternalStore`, so a dispatch that changes nothing re-renders nothing:
// the Engine_Store only notifies when the state object changes, and selector
// results are memoized on the state snapshot reference.
import { useRef, useSyncExternalStore, type KeyboardEvent } from 'react';
import { getPreferences, type EngineState, type EngineStore } from '../engine';
import type { UiLanguage } from '../locales/ui';

/** The state the committed Engine snapshot holds. */
export function useEngineState(store: EngineStore): EngineState {
  return useSyncExternalStore(store.subscribe, store.getState);
}

/**
 * A Selector's value for the current state. The selector runs again only when
 * the state object or the selector function changes, so a Selector that builds
 * a new array each call (for example `getNotebook`) still gives React a stable
 * snapshot between two dispatches.
 */
export function useSelector<T>(store: EngineStore, selector: (state: EngineState) => T): T {
  const cache = useRef<{ state: EngineState; selector: (state: EngineState) => T; value: T } | null>(null);
  const getSnapshot = (): T => {
    const state = store.getState();
    const hit = cache.current;
    if (hit !== null && hit.state === state && hit.selector === selector) return hit.value;
    const value = selector(state);
    cache.current = { state, selector, value };
    return value;
  };
  return useSyncExternalStore(store.subscribe, getSnapshot);
}

/** A tiny external store: one field of the Interaction_Channel has this shape. */
export type ChannelValue<T> = {
  subscribe(listener: () => void): () => void;
  get(): T;
};

/** The current value of one Interaction_Channel field. */
export function useChannel<T>(sub: ChannelValue<T>): T {
  return useSyncExternalStore(sub.subscribe, sub.get);
}

/** The Language to render text in (`getPreferences(state).language`). */
export function useLanguage(store: EngineStore): UiLanguage {
  return useSelector(store, (state) => getPreferences(state).language);
}

/**
 * Props that make a button act once per click and once per Enter press. A
 * button already turns Enter into a click in a browser; handling keydown here
 * and cancelling its default keeps that to one activation and makes the
 * Enter path observable without a browser.
 */
export function activateProps(onActivate: () => void): {
  onClick: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
} {
  return {
    onClick: onActivate,
    onKeyDown: (event) => {
      if (event.key !== 'Enter' || event.repeat) return;
      event.preventDefault();
      onActivate();
    },
  };
}
