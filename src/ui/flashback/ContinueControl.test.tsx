import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  advanceBeat,
  confirmTestDeposit,
  createStore,
  getBeat,
  getPhase,
  proceedFromConsequence,
  setLanguage,
  type Action,
  type EngineState,
} from '../../engine';
import { reachAct3 } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { ContinueControl } from './ContinueControl';
import { PresentationProvider } from './hooks';
/** Beat 1 with Confirm pressed, so `advanceBeat()` moves to Beat 2. */
function confirmedBeat1(): EngineState {
  const store = createStore(reachAct3());
  store.dispatch(confirmTestDeposit());
  return store.getState();
}
function setUp(from: EngineState = confirmedBeat1()) {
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
  const dispatch = vi.spyOn(store, 'dispatch');
  return { store, dispatch, controller, channel };
}
function mount(setup: ReturnType<typeof setUp>, action: Action = advanceBeat()) {
  render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <ContinueControl action={action} />
    </PresentationProvider>,
  );
  return screen.getByTestId('continue');
}
describe('ContinueControl', () => {
  test('carries data-testid="continue" and the Continue label in the Language', () => {
    const setup = setUp();
    const button = mount(setup);
    expect(button.textContent).toBe(uiEn['ui.flashback.continue']);
    expect(button.tagName).toBe('BUTTON');
  });
  test('shows the Vietnamese label under Language VI', () => {
    const setup = setUp();
    setup.store.dispatch(setLanguage('VI'));
    setup.dispatch.mockClear();
    expect(mount(setup).textContent).toBe(uiVi['ui.flashback.continue']);
  });
  test('a single click dispatches the given Action once', () => {
    const setup = setUp();
    const action = advanceBeat();
    const button = mount(setup, action);
    setup.dispatch.mockClear();
    fireEvent.click(button, { detail: 1 });
    expect(setup.dispatch).toHaveBeenCalledTimes(1);
    expect(setup.dispatch).toHaveBeenCalledWith(action);
    expect(getBeat(setup.store.getState())).toBe(2);
  });
  test('a click with detail 2 dispatches nothing', () => {
    const setup = setUp();
    const button = mount(setup);
    setup.dispatch.mockClear();
    fireEvent.click(button, { detail: 2 });
    fireEvent.click(button, { detail: 3 });
    expect(setup.dispatch).not.toHaveBeenCalled();
    expect(getBeat(setup.store.getState())).toBe(1);
  });
  test('a double click dispatches once: the first click acts, the second is ignored', () => {
    const setup = setUp();
    const button = mount(setup);
    setup.dispatch.mockClear();
    fireEvent.click(button, { detail: 1 });
    fireEvent.click(button, { detail: 2 });
    expect(setup.dispatch).toHaveBeenCalledTimes(1);
    expect(getBeat(setup.store.getState())).toBe(2);
  });
  test('Enter and Space dispatch once from keydown and cancel the browser click', () => {
    for (const key of ['Enter', ' ']) {
      const setup = setUp();
      const button = mount(setup);
      setup.dispatch.mockClear();
      const notCancelled = fireEvent.keyDown(button, { key });
      expect(notCancelled).toBe(false);
      expect(setup.dispatch).toHaveBeenCalledTimes(1);
      fireEvent.keyUp(button, { key });
      expect(setup.dispatch).toHaveBeenCalledTimes(1);
      document.body.innerHTML = '';
    }
  });
  test('a held key (repeat) dispatches nothing more', () => {
    const setup = setUp();
    const button = mount(setup);
    setup.dispatch.mockClear();
    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    expect(setup.dispatch).toHaveBeenCalledTimes(1);
    expect(getBeat(setup.store.getState())).toBe(2);
  });
  test('a repeat key event alone dispatches nothing', () => {
    const setup = setUp();
    const button = mount(setup);
    setup.dispatch.mockClear();
    fireEvent.keyDown(button, { key: ' ', repeat: true });
    expect(setup.dispatch).not.toHaveBeenCalled();
  });
  test('other keys do nothing', () => {
    const setup = setUp();
    const button = mount(setup);
    setup.dispatch.mockClear();
    for (const key of ['Escape', 'Tab', 'q', 'a']) fireEvent.keyDown(button, { key });
    expect(setup.dispatch).not.toHaveBeenCalled();
  });
  test('dispatches the Action it is given, so the Consequence Continue proceeds to ACT4', () => {
    const setup = setUp();
    const button = mount(setup, proceedFromConsequence());
    setup.dispatch.mockClear();
    fireEvent.click(button, { detail: 1 });
    expect(setup.dispatch).toHaveBeenCalledTimes(1);
    expect(setup.dispatch.mock.calls[0]?.[0]).toEqual(proceedFromConsequence());
    // Beat 1 is not the Consequence, so the Engine ignores it: the Phase is unchanged.
    expect(getPhase(setup.store.getState())).toBe('ACT3');
  });
  test('elapsed time dispatches nothing', () => {
    vi.useFakeTimers();
    try {
      const setup = setUp();
      mount(setup);
      setup.dispatch.mockClear();
      vi.advanceTimersByTime(60_000);
      expect(setup.dispatch).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
