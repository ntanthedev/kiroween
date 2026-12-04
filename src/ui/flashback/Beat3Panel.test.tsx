import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  advanceBeat,
  confirmTestDeposit,
  createStore,
  getBeat,
  getRunIdentity,
  setLanguage,
  setReduceEffects,
  type Action,
  type EngineState,
} from '../../engine';
import { reachAct3 } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { StepRef } from '../../interaction/presentationContract';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { vi as viText } from '../../locales/vi';
import { Beat3Panel } from './Beat3Panel';
import { PresentationProvider } from './hooks';
function atBeat3(): EngineState {
  const store = createStore(reachAct3());
  store.dispatch(confirmTestDeposit());
  store.dispatch(advanceBeat());
  store.dispatch(advanceBeat());
  return store.getState();
}
function setUp(from: EngineState = atBeat3(), language: 'VI' | 'EN' = 'EN') {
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
  store.dispatch(setLanguage(language));
  const dispatch = vi.spyOn(store, 'dispatch');
  return { store, channel, writers, controller, clock, dispatch };
}
type Setup = ReturnType<typeof setUp>;
/** Beat 3 entered through the normal path after the controller exists, so the controller starts its sequence. */
function live(): Setup {
  const store = createStore(reachAct3());
  store.dispatch(confirmTestDeposit());
  store.dispatch(advanceBeat());
  const setup = setUp(store.getState());
  setup.store.dispatch(advanceBeat());
  setup.dispatch.mockClear();
  return setup;
}
const mount = (setup: Setup) =>
  render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <Beat3Panel />
    </PresentationProvider>,
  );
const setStep = (setup: Setup, ref: StepRef | null) =>
  act(() => setup.writers.step.set(getRunIdentity(setup.store.getState()), ref));
describe('Beat3Panel items by step', () => {
  test('first shows the narration and the last-slot message, with no laptop, no gone line, no explanation', () => {
    const setup = live();
    mount(setup);
    expect(screen.getByTestId('beat-narration').textContent).toBe(en['beat.3.content']);
    expect(screen.getByTestId('beat3-last-slot').textContent).toBe(uiEn['ui.flashback.beat3.lastSlot']);
    expect(screen.getByTestId('phone-screen').getAttribute('aria-label')).toBe(uiEn['ui.flashback.region.phone']);
    expect(screen.queryByTestId('laptop-screen')).toBeNull();
    expect(screen.queryByTestId('beat3-balance')).toBeNull();
    expect(screen.queryByTestId('beat3-frozen')).toBeNull();
    expect(screen.queryByTestId('beat3-gone')).toBeNull();
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    expect(screen.queryByTestId('continue')).toBeNull();
  });
  test('at frozen the laptop shows the 300,000,000 VND balance in the alert tone with ACCOUNT FROZEN', () => {
    const setup = live();
    mount(setup);
    act(() => setup.clock.advance(2199));
    expect(screen.queryByTestId('beat3-frozen')).toBeNull();
    act(() => setup.clock.advance(1));
    const laptop = screen.getByTestId('laptop-screen');
    expect(laptop.getAttribute('data-tone')).toBe('alert');
    expect(laptop.getAttribute('aria-label')).toBe(uiEn['ui.flashback.region.laptop']);
    expect(screen.getByTestId('beat3-balance').textContent).toBe(uiEn['ui.flashback.beat3.balance']);
    expect(screen.getByTestId('beat3-balance').textContent).toContain('300,000,000');
    expect(screen.getByTestId('beat3-frozen').textContent).toBe('ACCOUNT FROZEN — SYNTAX ERROR');
    // The Master Quang message is still there until `gone`.
    expect(screen.getByTestId('beat3-last-slot')).not.toBeNull();
    expect(screen.queryByTestId('beat3-gone')).toBeNull();
  });
  test('at gone the Master Quang message is replaced by "User does not exist"', () => {
    const setup = live();
    mount(setup);
    act(() => setup.clock.advance(3999));
    expect(screen.queryByTestId('beat3-gone')).toBeNull();
    act(() => setup.clock.advance(1));
    expect(screen.getByTestId('beat3-gone').textContent).toBe('User does not exist');
    expect(screen.queryByTestId('beat3-last-slot')).toBeNull();
    expect(screen.getByTestId('beat3-frozen')).not.toBeNull();
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    expect(screen.queryByTestId('continue')).toBeNull();
  });
  test('the explanation and Continue follow, and Continue advances the Beat once', () => {
    const setup = live();
    mount(setup);
    act(() => setup.clock.advance(5199));
    expect(screen.queryByTestId('continue')).toBeNull();
    act(() => setup.clock.advance(1));
    expect(screen.getByTestId('beat-explanation').textContent).toBe(en['beat.3.explanation']);
    setup.dispatch.mockClear();
    act(() => {
      fireEvent.click(screen.getByTestId('continue'), { detail: 1 });
    });
    expect(setup.dispatch.mock.calls.map(([action]) => (action as Action).type)).toEqual(['ADVANCE_BEAT']);
    expect(getBeat(setup.store.getState())).toBe(4);
  });
  test('with a null ref every item shows at once, the gone line in place of the last-slot message', () => {
    const setup = setUp();
    setStep(setup, null);
    mount(setup);
    expect(screen.getByTestId('beat3-gone')).not.toBeNull();
    expect(screen.queryByTestId('beat3-last-slot')).toBeNull();
    expect(screen.getByTestId('beat3-balance')).not.toBeNull();
    expect(screen.getByTestId('beat3-frozen')).not.toBeNull();
    expect(screen.getByTestId('beat-explanation')).not.toBeNull();
    expect(screen.getByTestId('continue')).not.toBeNull();
  });
  test('a remount at frozen shows the frozen laptop and not the gone line, and dispatches nothing', () => {
    const setup = live();
    const first = mount(setup);
    act(() => setup.clock.advance(2200));
    first.unmount();
    setup.dispatch.mockClear();
    mount(setup);
    expect(screen.getByTestId('beat3-frozen')).not.toBeNull();
    expect(screen.queryByTestId('beat3-gone')).toBeNull();
    expect(setup.dispatch).not.toHaveBeenCalled();
  });
  test('a waiting panel adds no new item once the explanation is shown', () => {
    const setup = live();
    mount(setup);
    act(() => setup.clock.advance(5200));
    const before = screen.getByTestId('beat-panel').innerHTML;
    act(() => setup.clock.advance(30_000));
    expect(screen.getByTestId('beat-panel').innerHTML).toBe(before);
  });
  test('renders nothing while another Beat is exposed', () => {
    const setup = setUp(reachAct3());
    const { container } = mount(setup);
    expect(container.firstChild).toBeNull();
  });
});
describe('Beat3Panel text rules', () => {
  test('texts follow the Language', () => {
    const setup = setUp(atBeat3(), 'VI');
    setStep(setup, { kind: 'beat3', index: 2, status: 'running' });
    mount(setup);
    expect(screen.getByTestId('beat-narration').textContent).toBe(viText['beat.3.content']);
    expect(screen.getByTestId('beat3-balance').textContent).toBe(uiVi['ui.flashback.beat3.balance']);
    expect(screen.getByTestId('beat3-frozen').textContent).toBe(uiVi['ui.flashback.beat3.frozen']);
    expect(screen.getByTestId('beat3-gone').textContent).toBe(uiVi['ui.flashback.beat3.gone']);
  });
  test('no text appears twice on screen, in both Languages', () => {
    for (const language of ['EN', 'VI'] as const) {
      const setup = setUp(atBeat3(), language);
      setStep(setup, null);
      const view = mount(setup);
      const texts = [...screen.getByTestId('beat-panel').querySelectorAll('[data-evidence]')].map((node) => node.textContent);
      expect(texts.length).toBe(5);
      expect(new Set(texts).size).toBe(texts.length);
      view.unmount();
    }
  });
  test('every text carries data-evidence', () => {
    const setup = setUp();
    setStep(setup, null);
    mount(setup);
    const ids = ['beat-narration', 'beat3-gone', 'beat3-balance', 'beat3-frozen', 'beat-explanation'];
    for (const id of ids) expect(screen.getByTestId(id).hasAttribute('data-evidence')).toBe(true);
  });
});
describe('Beat3Panel arrival motion and frozen highlight (12.3)', () => {
  test('applies arrival motion to phone messages at their steps and keeps frozen balance still in full mode', () => {
    const setup = live();
    mount(setup);
    // At intro (0 ms): last-slot arrives with full motion.
    expect(screen.getByTestId('beat3-last-slot').getAttribute('data-arrival')).toBe('active');
    expect(screen.getByTestId('beat3-last-slot').getAttribute('data-variant')).toBe('full');

    // At frozen (2200 ms): last-slot clears arrival; balance stays still in DOM (World shakes canvas).
    act(() => setup.clock.advance(2200));
    expect(screen.getByTestId('beat3-last-slot').getAttribute('data-arrival')).toBeNull();
    const balance = screen.getByTestId('beat3-balance');
    expect(balance.classList.contains('message-arrival--motion')).toBe(false);
    expect(balance.getAttribute('data-arrival')).toBeNull();

    // At gone (4000 ms): "User does not exist" arrives.
    act(() => setup.clock.advance(1800));
    const gone = screen.getByTestId('beat3-gone');
    expect(gone.getAttribute('data-arrival')).toBe('active');
    expect(gone.getAttribute('data-variant')).toBe('full');

    // At explanation (5200 ms): gone clears arrival.
    act(() => setup.clock.advance(1200));
    expect(screen.getByTestId('beat3-gone').getAttribute('data-arrival')).toBeNull();
  });

  test('under Reduce effects shows motionless highlight on the frozen balance at frozen and not after remount', () => {
    const setup = live();
    setup.store.dispatch(setReduceEffects(true));
    const first = mount(setup);
    expect(screen.getByTestId('beat3-last-slot').getAttribute('data-variant')).toBe('still');
    expect(screen.getByTestId('beat3-last-slot').classList.contains('message-arrival--motion')).toBe(false);

    act(() => setup.clock.advance(2200));
    const balance = screen.getByTestId('beat3-balance');
    expect(balance.getAttribute('data-arrival')).toBe('active');
    expect(balance.getAttribute('data-variant')).toBe('still');
    expect(balance.classList.contains('message-arrival--highlight')).toBe(true);
    expect(balance.classList.contains('message-arrival--motion')).toBe(false);

    // Remount at frozen replays no highlight.
    first.unmount();
    mount(setup);
    expect(screen.getByTestId('beat3-balance').getAttribute('data-arrival')).toBeNull();
    expect(screen.getByTestId('beat3-balance').classList.contains('message-arrival--highlight')).toBe(false);
  });
});
