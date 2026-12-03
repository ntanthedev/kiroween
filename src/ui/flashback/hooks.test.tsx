import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, test } from 'vitest';
import { createStore, getBeat, getPhase, pressReconstruct, setLanguage, type EngineState } from '../../engine';
import { reachAct3, reachAllSolved } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import {
  PresentationProvider,
  useChoiceGateSnapshot,
  usePauseOpen,
  usePresentation,
  usePresentationLanguage,
  usePresentationSelector,
  useStepRef,
} from './hooks';
/** A real store, channel and controller, wired as the Composition_Root wires them. */
function setUp(from: EngineState = reachAllSolved()) {
  const store = createStore(from);
  const { channel, writers } = createInteractionChannel(store);
  const clock = createFakeClock();
  const controller = createPresentationController({
    store,
    contract: channel.presentationContract,
    pause: channel.pause,
    pressure: writers.pressure,
    step: writers.step,
    clock,
    audio: createFakeAudio(clock),
  });
  const wrapper = ({ children }: { children?: ReactNode }) => (
    <PresentationProvider controller={controller} store={store} contract={channel.presentationContract}>
      {children}
    </PresentationProvider>
  );
  return { store, channel, controller, clock, wrapper };
}
describe('PresentationProvider', () => {
  test('gives the controller, the store and the contract to its children', () => {
    const { store, channel, controller, wrapper } = setUp();
    const { result } = renderHook(() => usePresentation(), { wrapper });
    expect(result.current.controller).toBe(controller);
    expect(result.current.store).toBe(store);
    expect(result.current.contract).toBe(channel.presentationContract);
  });
  test('a hook outside the provider throws', () => {
    expect(() => renderHook(() => usePresentation())).toThrow('PresentationProvider');
  });
});
describe('useStepRef', () => {
  test('reads none in ACT2, the running rewind after Reconstruct, then the done rewind', () => {
    const { store, clock, wrapper } = setUp();
    const { result } = renderHook(() => useStepRef(), { wrapper });
    expect(result.current).toBeNull();
    act(() => store.dispatch(pressReconstruct()));
    expect(getPhase(store.getState())).toBe('ACT3');
    expect(result.current?.kind).toBe('rewind');
    expect(result.current?.status).toBe('running');
    act(() => clock.advance(4000));
    expect(result.current).toEqual({ kind: 'rewind', index: 5, status: 'done' });
  });
  test('reads the adopted done ref of a controller created after ACT3 began', () => {
    const { wrapper } = setUp(reachAct3());
    const { result } = renderHook(() => useStepRef(), { wrapper });
    expect(result.current).toEqual({ kind: 'rewind', index: 5, status: 'done' });
  });
  test('a pause toggle does not re-render a reader of the step', () => {
    const { channel, wrapper } = setUp(reachAct3());
    let renders = 0;
    renderHook(
      () => {
        renders += 1;
        return useStepRef();
      },
      { wrapper },
    );
    const before = renders;
    act(() => channel.pause.open());
    act(() => channel.pause.close());
    expect(renders).toBe(before);
  });
});
describe('usePauseOpen', () => {
  test('follows the contract', () => {
    const { channel, wrapper } = setUp();
    const { result } = renderHook(() => usePauseOpen(), { wrapper });
    expect(result.current).toBe(false);
    act(() => channel.pause.open());
    expect(result.current).toBe(true);
    act(() => channel.pause.close());
    expect(result.current).toBe(false);
  });
});
describe('useChoiceGateSnapshot', () => {
  test('returns the gate snapshot, the same object between changes', () => {
    const { controller, wrapper } = setUp(reachAct3());
    const { result, rerender } = renderHook(() => useChoiceGateSnapshot(), { wrapper });
    expect(result.current).toBe(controller.choiceGate.getSnapshot());
    expect(result.current.inFlight).toBe(false);
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
/** Builds a new array on every call, like getNotebook. */
const beatsOf = (state: EngineState) => [getBeat(state)];
describe('Engine hooks over the provided store', () => {
  test('a Selector result is computed once per state snapshot', () => {
    const { wrapper } = setUp(reachAct3());
    const results: unknown[] = [];
    let renders = 0;
    const { rerender } = renderHook(
      () => {
        renders += 1;
        results.push(usePresentationSelector(beatsOf));
      },
      { wrapper },
    );
    rerender();
    expect(renders).toBe(2);
    expect(results[1]).toBe(results[0]);
  });
  test('the Language follows the Engine preference', () => {
    const { store, wrapper } = setUp(reachAct3());
    const { result } = renderHook(() => usePresentationLanguage(), { wrapper });
    act(() => store.dispatch(setLanguage('VI')));
    expect(result.current).toBe('VI');
    act(() => store.dispatch(setLanguage('EN')));
    expect(result.current).toBe('EN');
  });
});
