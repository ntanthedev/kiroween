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
import { BEAT1_EFFECT_Z_INDEX, BEAT1_TEXT_Z_INDEX, GREEN_TINT_MIN_MS, GreenFlash } from './GreenFlash';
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
      <GreenFlash />
    </PresentationProvider>,
  );
}

const EXPLANATION_AT_MS = SEQUENCES.beat1Result.steps.find((step) => step.id === 'explanation')!.atMs;

describe('GreenFlash', () => {
  test('renders flash only while beat1Result is at step result (index 0, not done) and never replays on remount at done', () => {
    const setup = setUp();
    const first = mount(setup);
    expect(screen.queryByTestId('green-flash')).toBeNull();

    act(() => setup.store.dispatch(confirmTestDeposit()));
    const flash = screen.getByTestId('green-flash');
    expect(flash.getAttribute('data-variant')).toBe('flash');
    expect(flash.classList.contains('green-flash--flash')).toBe(true);
    expect(flash.classList.contains('green-flash--tint')).toBe(false);
    expect(flash.getAttribute('aria-hidden')).toBe('true');
    expect(Number(flash.style.zIndex)).toBe(BEAT1_EFFECT_Z_INDEX);
    expect(Number(flash.style.zIndex)).toBeLessThan(BEAT1_TEXT_Z_INDEX);

    // Still active 1 ms before explanation.
    act(() => setup.clock.advance(EXPLANATION_AT_MS - 1));
    expect(screen.getByTestId('green-flash')).toBe(flash);

    // Ends at explanation (done).
    act(() => setup.clock.advance(1));
    expect(screen.queryByTestId('green-flash')).toBeNull();

    // Remount at done shows no flash.
    first.unmount();
    mount(setup);
    expect(screen.queryByTestId('green-flash')).toBeNull();
  });

  test('under Reduce effects renders a gradual green tint >= 500 ms at the same step with zero flash', () => {
    const setup = setUp();
    setup.store.dispatch(setReduceEffects(true));
    mount(setup);

    act(() => setup.store.dispatch(confirmTestDeposit()));
    const tint = screen.getByTestId('green-flash');
    expect(tint.getAttribute('data-variant')).toBe('tint');
    expect(tint.classList.contains('green-flash--tint')).toBe(true);
    expect(tint.classList.contains('green-flash--flash')).toBe(false);
    const durationMs = Number(tint.getAttribute('data-duration-ms'));
    expect(durationMs).toBeGreaterThanOrEqual(GREEN_TINT_MIN_MS);
    expect(parseFloat(tint.style.animationDuration)).toBeGreaterThanOrEqual(GREEN_TINT_MIN_MS);

    // Live preference switch updates the variant on the next render.
    act(() => setup.store.dispatch(setReduceEffects(false)));
    expect(screen.getByTestId('green-flash').getAttribute('data-variant')).toBe('flash');
  });

  test('pauses while held and renders nothing on adoption or other steps', () => {
    const setup = setUp();
    mount(setup);
    act(() => setup.store.dispatch(confirmTestDeposit()));

    act(() => setup.controller.pause.open());
    const held = screen.getByTestId('green-flash');
    expect(held.getAttribute('data-paused')).toBe('true');
    expect(held.style.animationPlayState).toBe('paused');

    act(() => setup.controller.pause.close());
    expect(screen.getByTestId('green-flash').getAttribute('data-paused')).toBe('false');

    const setStep = (ref: StepRef | null) =>
      act(() => setup.writers.step.set(getRunIdentity(setup.store.getState()), ref));
    setStep(null);
    expect(screen.queryByTestId('green-flash')).toBeNull();
    setStep({ kind: 'beat1Result', index: 0, status: 'done' });
    expect(screen.queryByTestId('green-flash')).toBeNull();
    setStep({ kind: 'beat2', index: 0, status: 'running' });
    expect(screen.queryByTestId('green-flash')).toBeNull();
  });
});
