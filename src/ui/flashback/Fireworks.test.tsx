import { act, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  confirmTestDeposit,
  createStore,
  getRunIdentity,
  setLanguage,
  setReduceEffects,
  type EngineState,
} from '../../engine';
import { reachAct3 } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { StepRef } from '../../interaction/presentationContract';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { SEQUENCES } from '../../presentation/sequences';
import { Fireworks } from './Fireworks';
import { BEAT1_EFFECT_Z_INDEX, BEAT1_TEXT_Z_INDEX } from './GreenFlash';
import { PresentationProvider } from './hooks';

function setUp(from: EngineState = reachAct3()) {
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
      <Fireworks />
    </PresentationProvider>,
  );
}

const EXPLANATION_AT_MS = SEQUENCES.beat1Result.steps.find((step) => step.id === 'explanation')!.atMs;

describe('Fireworks', () => {
  test('renders burst fireworks only at beat1Result step result and unmounts at done without replaying on remount', () => {
    const setup = setUp();
    const first = mount(setup);
    expect(screen.queryByTestId('fireworks')).toBeNull();

    act(() => setup.store.dispatch(confirmTestDeposit()));
    const fw = screen.getByTestId('fireworks');
    expect(fw.getAttribute('data-variant')).toBe('burst');
    expect(fw.getAttribute('aria-hidden')).toBe('true');
    expect(fw.querySelectorAll('.fireworks-burst').length).toBeGreaterThan(0);
    expect(Number(fw.style.zIndex)).toBe(BEAT1_EFFECT_Z_INDEX);
    expect(Number(fw.style.zIndex)).toBeLessThan(BEAT1_TEXT_Z_INDEX);

    act(() => setup.clock.advance(EXPLANATION_AT_MS));
    expect(screen.queryByTestId('fireworks')).toBeNull();

    first.unmount();
    mount(setup);
    expect(screen.queryByTestId('fireworks')).toBeNull();
  });

  test('under Reduce effects renders a still highlight with zero animated bursts at the same step', () => {
    const setup = setUp();
    setup.store.dispatch(setReduceEffects(true));
    mount(setup);

    act(() => setup.store.dispatch(confirmTestDeposit()));
    const fw = screen.getByTestId('fireworks');
    expect(fw.getAttribute('data-variant')).toBe('still');
    expect(fw.classList.contains('fireworks--still')).toBe(true);
    expect(fw.querySelectorAll('.fireworks-burst').length).toBe(0);
  });

  test('pauses while held and stays unmounted for null ref or other steps', () => {
    const setup = setUp();
    mount(setup);
    act(() => setup.store.dispatch(confirmTestDeposit()));

    act(() => setup.controller.pause.open());
    expect(screen.getByTestId('fireworks').getAttribute('data-paused')).toBe('true');
    act(() => setup.controller.pause.close());
    expect(screen.getByTestId('fireworks').getAttribute('data-paused')).toBe('false');

    const setStep = (ref: StepRef | null) =>
      act(() => setup.writers.step.set(getRunIdentity(setup.store.getState()), ref));
    setStep(null);
    expect(screen.queryByTestId('fireworks')).toBeNull();
    setStep({ kind: 'beat1Result', index: 1, status: 'done' });
    expect(screen.queryByTestId('fireworks')).toBeNull();
  });
});
