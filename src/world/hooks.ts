// Reading the Engine_Store and the Interaction_Channel from World components
// (design "src/world", R3.8). Everything sits on `useSyncExternalStore`, so a
// dispatch that changes nothing re-renders nothing. World reads the same
// store and channel as the UI, through the context `Scene` mounts inside the
// Canvas (a React context from outside the Canvas does not cross the renderer).
import { createContext, useContext, useRef, useSyncExternalStore } from 'react';
import { getPhase, getRestartConfirmation, type EngineState, type EngineStore } from '../engine';
import type { InteractionChannel } from '../interaction/channel';
import { inputGate, type InputMode } from '../interaction/inputGate';

/** The Camera position (rounded to 0.01 m) and yaw, for the observation-only `data-camera` marker. */
export type CameraPoseReport = { x: number; z: number; yawDeg: number };

export type WorldContextValue = {
  store: EngineStore;
  channel: InteractionChannel;
  /** Called by PlayerRig at most every 100 ms. */
  onPose?: ((pose: CameraPoseReport) => void) | undefined;
};

export const WorldContext = createContext<WorldContextValue | null>(null);

/** The store and channel `Scene` provides. Throws outside a `Scene`. */
export function useWorld(): WorldContextValue {
  const value = useContext(WorldContext);
  if (value === null) throw new Error('useWorld must be used inside <Scene>.');
  return value;
}

/** A Selector's value, computed once per state snapshot and selector. */
export function useEngineSelector<T>(store: EngineStore, selector: (state: EngineState) => T): T {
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

/** One Interaction_Channel field as a tiny external store. */
export type ChannelValue<T> = {
  subscribe(listener: () => void): () => void;
  get(): T;
};

export function useChannelValue<T>(sub: ChannelValue<T>): T {
  return useSyncExternalStore(sub.subscribe, sub.get);
}

/** What input is live right now, read outside React (event handlers, frame callbacks). */
export function readInputMode({ store, channel }: WorldContextValue): InputMode {
  const state = store.getState();
  return inputGate(
    getPhase(state),
    channel.overlay.get(),
    channel.presentationContract.getPauseOpen(),
    getRestartConfirmation(state),
    channel.transitionPlaying.get(),
  );
}
