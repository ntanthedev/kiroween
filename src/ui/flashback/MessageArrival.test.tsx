import { act, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  advanceBeat,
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
import { PresentationProvider } from './hooks';
import { MessageArrival } from './MessageArrival';

function beat1Confirmed(): EngineState {
  const store = createStore(reachAct3());
  store.dispatch(confirmTestDeposit());
  return store.getState();
}

function setUp(from: EngineState = beat1Confirmed()) {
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

const setStep = (setup: Setup, ref: StepRef | null) =>
  act(() => setup.writers.step.set(getRunIdentity(setup.store.getState()), ref));

describe('MessageArrival', () => {
  test('marks full motion only at the item step, clears on later steps, and never replays on remount', () => {
    const setup = setUp();
    const mountItem = () =>
      render(
        <PresentationProvider
          controller={setup.controller}
          store={setup.store}
          contract={setup.channel.presentationContract}
        >
          <MessageArrival kind="beat2" step={0}>
            Group message 1
          </MessageArrival>
        </PresentationProvider>,
      );

    act(() => setup.store.dispatch(advanceBeat()));
    const first = mountItem();

    // Before step 0 (`index: -1`): no arrival.
    const node = screen.getByTestId('message-arrival');
    expect(node.getAttribute('data-arrival')).toBeNull();
    expect(node.classList.contains('message-arrival--motion')).toBe(false);

    // At step 0 (400 ms): active full motion.
    act(() => setup.clock.advance(400));
    expect(node.getAttribute('data-arrival')).toBe('active');
    expect(node.getAttribute('data-variant')).toBe('full');
    expect(node.classList.contains('message-arrival--motion')).toBe(true);
    expect(node.classList.contains('message-arrival--highlight')).toBe(false);
    expect(node.getAttribute('data-paused')).toBe('false');

    // Pause marks paused without clearing arrival.
    act(() => setup.controller.pause.open());
    expect(node.getAttribute('data-paused')).toBe('true');
    act(() => setup.controller.pause.close());
    expect(node.getAttribute('data-paused')).toBe('false');

    // Remount while still at step 0 plays NO arrival.
    first.unmount();
    const second = mountItem();
    const remounted = screen.getByTestId('message-arrival');
    expect(remounted.getAttribute('data-arrival')).toBeNull();
    expect(remounted.getAttribute('data-variant')).toBeNull();
    expect(remounted.classList.contains('message-arrival--motion')).toBe(false);
    second.unmount();

    // On a later step (step 1 at 1400 ms), step 0 has no arrival either.
    const third = mountItem();
    act(() => setup.clock.advance(1000));
    expect(screen.getByTestId('message-arrival').getAttribute('data-arrival')).toBeNull();
    third.unmount();
  });

  test('under Reduce effects shows motionless highlight with no motion class and switches live', () => {
    const setup = setUp();
    setup.store.dispatch(setReduceEffects(true));
    act(() => setup.store.dispatch(advanceBeat()));
    render(
      <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
        <MessageArrival kind="beat2" step={0}>
          Group message 1
        </MessageArrival>
      </PresentationProvider>,
    );

    act(() => setup.clock.advance(400));
    const node = screen.getByTestId('message-arrival');
    expect(node.getAttribute('data-arrival')).toBe('active');
    expect(node.getAttribute('data-variant')).toBe('still');
    expect(node.classList.contains('message-arrival--highlight')).toBe(true);
    expect(node.classList.contains('message-arrival--motion')).toBe(false);

    // Turning Reduce effects off switches the live arrival to full motion.
    act(() => setup.store.dispatch(setReduceEffects(false)));
    expect(node.getAttribute('data-variant')).toBe('full');
    expect(node.classList.contains('message-arrival--motion')).toBe(true);
    expect(node.classList.contains('message-arrival--highlight')).toBe(false);
  });

  test('plays no arrival on adoption (null ref or done ref)', () => {
    const setup = setUp();
    setStep(setup, null);
    const { rerender } = render(
      <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
        <MessageArrival kind="beat2" step={0}>
          Adopted item
        </MessageArrival>
      </PresentationProvider>,
    );
    expect(screen.getByTestId('message-arrival').getAttribute('data-arrival')).toBeNull();

    setStep(setup, { kind: 'beat2', index: 0, status: 'done' });
    rerender(
      <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
        <MessageArrival kind="beat2" step={0}>
          Adopted item
        </MessageArrival>
      </PresentationProvider>,
    );
    expect(screen.getByTestId('message-arrival').getAttribute('data-arrival')).toBeNull();
  });

  test('beat3Shake effect stays still in DOM under full mode and highlights motionlessly under Reduce effects', () => {
    const setup = setUp();
    setStep(setup, { kind: 'beat3', index: 1, status: 'running' });
    render(
      <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
        <MessageArrival as="p" kind="beat3" step={1} effect="beat3Shake" itemId="balance">
          Balance: 300,000,000 VND
        </MessageArrival>
      </PresentationProvider>,
    );

    const node = screen.getByTestId('message-arrival');
    // Full mode: canvas shakes in World, DOM text does not move.
    expect(node.getAttribute('data-arrival')).toBeNull();
    expect(node.classList.contains('message-arrival--motion')).toBe(false);
    expect(node.classList.contains('message-arrival--highlight')).toBe(false);

    // Reduce effects: motionless highlight replaces the canvas shake.
    act(() => setup.store.dispatch(setReduceEffects(true)));
    expect(node.getAttribute('data-arrival')).toBe('active');
    expect(node.getAttribute('data-variant')).toBe('still');
    expect(node.classList.contains('message-arrival--highlight')).toBe(true);
    expect(node.classList.contains('message-arrival--motion')).toBe(false);
  });
});
