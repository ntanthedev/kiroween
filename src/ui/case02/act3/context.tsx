// React context & `useSyncExternalStore` hooks for Case #02 ACT3/ACT4 presentation
// (case-02-rewind-and-notebook/6.1; design §4, R1.5, R2.2, R2.3).
//
// Reads `Case02State` strictly through Engine Selectors (`selectors-only.test.ts`).
import {
  createContext,
  useContext,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  type Case02State,
  type Case02Store,
} from '../../../engine/case02';
import {
  effectiveCase02Step,
  readCase02Step,
  type Case02ChoiceGateSnapshot,
  type Case02PresentationContract,
  type Case02PresentationController,
  type Case02StepRef,
} from '../../../presentation/case02';

export type Case02PresentationContextValue = {
  readonly store: Case02Store;
  readonly contract: Case02PresentationContract;
  readonly controller: Case02PresentationController;
};

const Case02PresentationContext = createContext<Case02PresentationContextValue | null>(null);

export type Case02PresentationProviderProps = Case02PresentationContextValue & {
  readonly children: ReactNode;
};

export function Case02PresentationProvider({
  store,
  contract,
  controller,
  children,
}: Case02PresentationProviderProps) {
  return (
    <Case02PresentationContext.Provider value={{ store, contract, controller }}>
      {children}
    </Case02PresentationContext.Provider>
  );
}

/** Optional reader so ACT4 `Case02Debrief` can also mount standalone in unit tests. */
export function useOptionalCase02Presentation(): Case02PresentationContextValue | null {
  return useContext(Case02PresentationContext);
}

export function useCase02Presentation(): Case02PresentationContextValue {
  const ctx = useContext(Case02PresentationContext);
  if (ctx === null) {
    throw new Error('useCase02Presentation must be used inside <Case02PresentationProvider>.');
  }
  return ctx;
}

/** Memoized `useSyncExternalStore` selector hook that passes `Case02State` only to `selector`. */
export function useCase02StoreSelector<T>(
  store: Case02Store,
  selector: (state: Case02State) => T,
): T {
  const cache = useRef<{
    state: Case02State;
    selector: (state: Case02State) => T;
    value: T;
  } | null>(null);

  const getSnapshot = (): T => {
    const state = store.getState();
    const hit = cache.current;
    if (hit !== null && hit.state === state && hit.selector === selector) {
      return hit.value;
    }
    const value = selector(state);
    cache.current = { state, selector, value };
    return value;
  };

  return useSyncExternalStore(store.subscribe, getSnapshot);
}

export function useCase02PauseOpen(): boolean {
  const { contract } = useCase02Presentation();
  return useSyncExternalStore(contract.subscribe, () => contract.getPauseOpen());
}

export function useCase02StepRef(): Case02StepRef | null {
  const { store, contract } = useCase02Presentation();
  const subscribe = (listener: () => void): (() => void) => {
    const u1 = store.subscribe(listener);
    const u2 = contract.subscribe(listener);
    return () => {
      u1();
      u2();
    };
  };
  return useSyncExternalStore(subscribe, () => readCase02Step(store.getState(), contract));
}

export function useCase02EffectiveStep(): Case02StepRef | null {
  const { store } = useCase02Presentation();
  const stepRef = useCase02StepRef();
  const state = useSyncExternalStore(store.subscribe, store.getState);
  return effectiveCase02Step(state, stepRef);
}

export function useCase02ChoiceGateSnapshot(): Case02ChoiceGateSnapshot {
  const { controller } = useCase02Presentation();
  return useSyncExternalStore(
    controller.choiceGate.subscribe,
    controller.choiceGate.getSnapshot,
  );
}
