import { act, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { createStore, getRunIdentity, pressReconstruct, setLanguage, setReduceEffects, type EngineState } from '../../engine';
import { reachAct3, reachAllSolved } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { StepRef } from '../../interaction/presentationContract';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { SEQUENCES } from '../../presentation/sequences';
import { PresentationProvider } from './hooks';
import { VhsNoise } from './VhsNoise';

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
  store.dispatch(setLanguage('EN'));
  return { store, channel, writers, controller, clock };
}

type Setup = ReturnType<typeof setUp>;

function mount(setup: Setup) {
  return render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <VhsNoise />
    </PresentationProvider>,
  );
}

const at = (id: string): number => {
  const step = SEQUENCES.rewind.steps.find((candidate) => candidate.id === id);
  if (step === undefined) throw new Error(`no rewind step ${id}`);
  return step.atMs;
};

describe('VhsNoise', () => {
  test('renders only from the noise step until done, never at cut or after done', () => {
    const setup = setUp();
    mount(setup);
    expect(screen.queryByTestId('vhs-noise')).toBeNull();

    // At `cut` (0 ms): not rendered yet.
    act(() => setup.store.dispatch(pressReconstruct()));
    expect(screen.queryByTestId('vhs-noise')).toBeNull();

    // Still not rendered 1 ms before `noise` (300 ms).
    act(() => setup.clock.advance(at('noise') - 1));
    expect(screen.queryByTestId('vhs-noise')).toBeNull();

    // At `noise` (300 ms): mounts with full variant, non-interactive.
    act(() => setup.clock.advance(1));
    const noise = screen.getByTestId('vhs-noise');
    expect(noise.getAttribute('data-variant')).toBe('full');
    expect(noise.getAttribute('data-paused')).toBe('false');
    expect(noise.getAttribute('aria-hidden')).toBe('true');
    expect(noise.classList.contains('vhs-noise')).toBe(true);

    // Remains mounted across `breath`, `switch`, and `relight` until 1 ms before `done`.
    act(() => setup.clock.advance(at('done') - at('noise') - 1));
    expect(screen.getByTestId('vhs-noise')).toBe(noise);

    // At `done` (4000 ms): unmounts cleanly.
    act(() => setup.clock.advance(1));
    expect(screen.queryByTestId('vhs-noise')).toBeNull();
  });

  test('renders still variant under Reduce effects and switches live without changing step', () => {
    const setup = setUp();
    setup.store.dispatch(setReduceEffects(true));
    mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));
    act(() => setup.clock.advance(at('noise')));

    const noise = screen.getByTestId('vhs-noise');
    expect(noise.getAttribute('data-variant')).toBe('still');

    act(() => setup.store.dispatch(setReduceEffects(false)));
    expect(screen.getByTestId('vhs-noise').getAttribute('data-variant')).toBe('full');

    act(() => setup.store.dispatch(setReduceEffects(true)));
    expect(screen.getByTestId('vhs-noise').getAttribute('data-variant')).toBe('still');
  });

  test('marks paused while held and returns null outside rewind', () => {
    const setup = setUp();
    mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));
    act(() => setup.clock.advance(at('noise')));

    act(() => setup.controller.pause.open());
    expect(screen.getByTestId('vhs-noise').getAttribute('data-paused')).toBe('true');
    act(() => setup.controller.pause.close());
    expect(screen.getByTestId('vhs-noise').getAttribute('data-paused')).toBe('false');

    // Adopted ACT3 state or other sequence kinds render nothing.
    const adopted = setUp(reachAct3());
    const setStep = (ref: StepRef | null) =>
      act(() => adopted.writers.step.set(getRunIdentity(adopted.store.getState()), ref));
    const adoptedView = mount(adopted);
    expect(adoptedView.container.querySelector('[data-testid="vhs-noise"]')).toBeNull();
    setStep({ kind: 'beat2', index: 1, status: 'running' });
    expect(adoptedView.container.querySelector('[data-testid="vhs-noise"]')).toBeNull();
  });
});
