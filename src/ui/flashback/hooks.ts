// Reading state in the ACT3 screens (design "Reading state", DD-2). One context
// gives them the PresentationController, the Engine_Store and the read side of
// the Presentation_Contract. Every hook sits on `useSyncExternalStore`, so a
// dispatch or a contract write that changes nothing re-renders nothing. The
// Engine hooks (`useSelector`, `useLanguage`) come from investigation-room's
// `src/ui/hooks.ts`; they memoize a Selector's result on the state snapshot.
import { createContext, createElement, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { getPreferences, type EngineState, type EngineStore } from '../../engine';
import type { PresentationContract, StepRef } from '../../interaction/presentationContract';
import type { ChoiceGateSnapshot } from '../../presentation/choiceGate';
import type { PresentationController } from '../../presentation/controller';
import { readStep } from '../../presentation/router';
import type { UiLanguage } from '../../locales/ui';
import { useLanguage, useSelector } from '../hooks';
export type PresentationContext = {
  readonly controller: PresentationController;
  readonly store: EngineStore;
  /** `channel.presentationContract`, the read side. */
  readonly contract: PresentationContract;
};
const Context = createContext<PresentationContext | null>(null);
/** Gives the ACT3 screens the controller, the store and the contract. */
export function PresentationProvider({
  controller,
  store,
  contract,
  children,
}: PresentationContext & { children?: ReactNode }): ReactNode {
  const value = useMemo(() => ({ controller, store, contract }), [controller, store, contract]);
  return createElement(Context.Provider, { value }, children);
}
/** The provided controller, store and contract. Throws outside a `PresentationProvider`. */
export function usePresentation(): PresentationContext {
  const value = useContext(Context);
  if (value === null) throw new Error('usePresentation needs a PresentationProvider.');
  return value;
}
/** `readStep(state, contract)`: the stored step in ACT3, `null` otherwise or for another Run. */
export function useStepRef(): StepRef | null {
  const { store, contract } = usePresentation();
  const subscribe = useMemo(
    () => (listener: () => void) => {
      // The ref reads as none outside ACT3, so a Phase change matters as well as a contract write.
      const offStore = store.subscribe(listener);
      const offContract = contract.subscribe(listener);
      return () => {
        offStore();
        offContract();
      };
    },
    [store, contract],
  );
  // The contract returns the one frozen stored object until it is written again.
  return useSyncExternalStore(subscribe, () => readStep(store.getState(), contract));
}
/** Whether the Shared_Pause_Component is open (`contract.getPauseOpen()`). */
export function usePauseOpen(): boolean {
  const { contract } = usePresentation();
  return useSyncExternalStore(contract.subscribe, contract.getPauseOpen);
}
/** The choice gate's snapshot; the same object between changes. */
export function useChoiceGateSnapshot(): ChoiceGateSnapshot {
  const { controller } = usePresentation();
  const gate = controller.choiceGate;
  return useSyncExternalStore(gate.subscribe, gate.getSnapshot);
}
/** A Selector's value for the provided store, memoized on the state snapshot. */
export function usePresentationSelector<T>(selector: (state: EngineState) => T): T {
  return useSelector(usePresentation().store, selector);
}
/** The Language to render text in. */
export function usePresentationLanguage(): UiLanguage {
  return useLanguage(usePresentation().store);
}
/** The Reduce effects preference. */
export function useReduceEffects(): boolean {
  return usePresentationSelector((state) => getPreferences(state).reduceEffects);
}
