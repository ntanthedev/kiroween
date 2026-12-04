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
import { Beat2Panel } from './Beat2Panel';
import { PresentationProvider } from './hooks';
function atBeat2(): EngineState {
  const store = createStore(reachAct3());
  store.dispatch(confirmTestDeposit());
  store.dispatch(advanceBeat());
  return store.getState();
}
function setUp(from: EngineState = atBeat2(), language: 'VI' | 'EN' = 'EN') {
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
/** Beat 2 entered through the normal path after the controller exists, so the controller starts its sequence. */
function live(): Setup {
  const store = createStore(reachAct3());
  store.dispatch(confirmTestDeposit());
  const setup = setUp(store.getState());
  setup.store.dispatch(advanceBeat());
  setup.dispatch.mockClear();
  return setup;
}
const mount = (setup: Setup) =>
  render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <Beat2Panel />
    </PresentationProvider>,
  );
const setStep = (setup: Setup, ref: StepRef | null) =>
  act(() => setup.writers.step.set(getRunIdentity(setup.store.getState()), ref));
const messages = (): string[] => screen.queryAllByTestId('beat2-message').map((node) => node.textContent ?? '');
const GROUPS_EN = [
  uiEn['ui.flashback.beat2.group.1'],
  uiEn['ui.flashback.beat2.group.2'],
  uiEn['ui.flashback.beat2.group.3'],
  uiEn['ui.flashback.beat2.group.4'],
];
describe('Beat2Panel items by step', () => {
  test('shows the narration, the deposit and then the withdrawal on the laptop, with no message yet', () => {
    const setup = live();
    mount(setup);
    expect(screen.getByTestId('beat-narration').textContent).toBe(en['beat.2.content']);
    const laptop = screen.getByTestId('laptop-screen');
    const deposit = screen.getByTestId('beat2-deposit');
    const withdrawal = screen.getByTestId('beat2-withdrawal');
    expect(deposit.textContent).toBe(uiEn['ui.flashback.beat2.deposit']);
    expect(withdrawal.textContent).toBe(uiEn['ui.flashback.beat2.withdrawal']);
    expect(deposit.textContent).toContain('10,000,000');
    expect(withdrawal.textContent).toContain('12,500,000');
    expect(laptop.contains(deposit) && laptop.contains(withdrawal)).toBe(true);
    expect(deposit.compareDocumentPosition(withdrawal) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(messages()).toEqual([]);
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    expect(screen.queryByTestId('continue')).toBeNull();
  });
  test('the four group messages arrive one after another at g1 to g4, and not before', () => {
    const setup = live();
    mount(setup);
    // g1 400 ms, g2 1400 ms, g3 2400 ms, g4 3400 ms, explanation 4400 ms.
    act(() => setup.clock.advance(399));
    expect(messages()).toEqual([]);
    act(() => setup.clock.advance(1));
    expect(messages()).toEqual(GROUPS_EN.slice(0, 1));
    act(() => setup.clock.advance(999));
    expect(messages()).toEqual(GROUPS_EN.slice(0, 1));
    act(() => setup.clock.advance(1));
    expect(messages()).toEqual(GROUPS_EN.slice(0, 2));
    act(() => setup.clock.advance(1000));
    expect(messages()).toEqual(GROUPS_EN.slice(0, 3));
    act(() => setup.clock.advance(1000));
    expect(messages()).toEqual(GROUPS_EN);
  });
  test('the messages include "Congrats sister Lan!" and the 300M VIP line, in the group thread', () => {
    const setup = setUp();
    mount(setup);
    act(() => setup.clock.advance(3400));
    const texts = messages();
    expect(texts).toContain('Congrats sister Lan!');
    expect(texts).toContain('Get the 300M VIP package before the slots run out!');
    expect(screen.getByTestId('phone-screen').getAttribute('aria-label')).toBe(uiEn['ui.flashback.region.phone']);
    expect(screen.getByTestId('beat2-group-title').textContent).toBe(uiEn['ui.flashback.beat2.groupTitle']);
    expect(screen.getByTestId('phone-screen').contains(screen.getAllByTestId('beat2-message')[0] as HTMLElement)).toBe(true);
  });
  test('the explanation and Continue follow the explanation step, and Continue advances the Beat once', () => {
    const setup = live();
    mount(setup);
    act(() => setup.clock.advance(4399));
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    expect(screen.queryByTestId('continue')).toBeNull();
    act(() => setup.clock.advance(1));
    expect(screen.getByTestId('beat-explanation').textContent).toBe(en['beat.2.explanation']);
    setup.dispatch.mockClear();
    act(() => {
      fireEvent.click(screen.getByTestId('continue'), { detail: 1 });
    });
    expect(setup.dispatch.mock.calls.map(([action]) => (action as Action).type)).toEqual(['ADVANCE_BEAT']);
    expect(getBeat(setup.store.getState())).toBe(3);
  });
  test('with a null ref every item shows at once', () => {
    const setup = setUp();
    setStep(setup, null);
    mount(setup);
    expect(messages()).toEqual(GROUPS_EN);
    expect(screen.getByTestId('beat2-deposit')).not.toBeNull();
    expect(screen.getByTestId('beat-explanation')).not.toBeNull();
    expect(screen.getByTestId('continue')).not.toBeNull();
  });
  test('a ref of an earlier kind shows no message; a ref of a later kind shows them all', () => {
    const setup = setUp();
    mount(setup);
    setStep(setup, { kind: 'beat1Result', index: 1, status: 'done' });
    expect(messages()).toEqual([]);
    setStep(setup, { kind: 'beat3', index: 0, status: 'running' });
    expect(messages()).toEqual(GROUPS_EN);
  });
  test('a remount at step g2 shows g1 and g2 and no more, and dispatches nothing', () => {
    const setup = live();
    const first = mount(setup);
    act(() => setup.clock.advance(1400));
    first.unmount();
    setup.dispatch.mockClear();
    mount(setup);
    expect(messages()).toEqual(GROUPS_EN.slice(0, 2));
    expect(setup.dispatch).not.toHaveBeenCalled();
  });
  test('a waiting panel adds no new item: after the last step nothing changes as the clock runs', () => {
    const setup = live();
    mount(setup);
    act(() => setup.clock.advance(4400));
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
describe('Beat2Panel text rules', () => {
  test('texts follow the Language', () => {
    const setup = setUp(atBeat2(), 'VI');
    setStep(setup, null);
    mount(setup);
    expect(screen.getByTestId('beat-narration').textContent).toBe(viText['beat.2.content']);
    expect(screen.getByTestId('beat2-deposit').textContent).toBe(uiVi['ui.flashback.beat2.deposit']);
    expect(screen.getByTestId('beat2-withdrawal').textContent).toBe(uiVi['ui.flashback.beat2.withdrawal']);
    expect(messages()).toEqual([
      uiVi['ui.flashback.beat2.group.1'],
      uiVi['ui.flashback.beat2.group.2'],
      uiVi['ui.flashback.beat2.group.3'],
      uiVi['ui.flashback.beat2.group.4'],
    ]);
  });
  test('no text appears twice on screen, in both Languages', () => {
    for (const language of ['EN', 'VI'] as const) {
      const setup = setUp(atBeat2(), language);
      setStep(setup, null);
      const view = mount(setup);
      const texts = [...screen.getByTestId('beat-panel').querySelectorAll('[data-evidence]')].map((node) => node.textContent);
      expect(texts.length).toBeGreaterThan(8);
      expect(new Set(texts).size).toBe(texts.length);
      view.unmount();
    }
  });
  test('every text carries data-evidence', () => {
    const setup = setUp();
    setStep(setup, null);
    mount(setup);
    const ids = ['beat-narration', 'beat2-deposit', 'beat2-withdrawal', 'beat2-group-title', 'beat-explanation'];
    for (const id of ids) expect(screen.getByTestId(id).hasAttribute('data-evidence')).toBe(true);
    for (const node of screen.getAllByTestId('beat2-message')) expect(node.hasAttribute('data-evidence')).toBe(true);
  });
});
describe('Beat2Panel message arrival motion (12.3)', () => {
  test('marks only the currently arriving group message and clears on later steps, remount and adoption', () => {
    const setup = live();
    const first = mount(setup);
    act(() => setup.clock.advance(400));
    const atG1 = screen.getAllByTestId('beat2-message');
    expect(atG1[0]!.getAttribute('data-arrival')).toBe('active');
    expect(atG1[0]!.getAttribute('data-variant')).toBe('full');
    expect(atG1[0]!.classList.contains('message-arrival--motion')).toBe(true);

    // Advance to g2: g1 is no longer arriving, only g2 is arriving.
    act(() => setup.clock.advance(1000));
    const atG2 = screen.getAllByTestId('beat2-message');
    expect(atG2[0]!.getAttribute('data-arrival')).toBeNull();
    expect(atG2[1]!.getAttribute('data-arrival')).toBe('active');
    expect(atG2[1]!.getAttribute('data-variant')).toBe('full');

    // Remount at g2 plays no arrival for g1 or g2.
    first.unmount();
    const second = mount(setup);
    for (const node of screen.getAllByTestId('beat2-message')) {
      expect(node.getAttribute('data-arrival')).toBeNull();
      expect(node.classList.contains('message-arrival--motion')).toBe(false);
    }
    second.unmount();

    // Adopted (null ref) shows all messages with no arrival.
    const adopted = setUp();
    setStep(adopted, null);
    mount(adopted);
    for (const node of screen.getAllByTestId('beat2-message')) {
      expect(node.getAttribute('data-arrival')).toBeNull();
    }
  });

  test('under Reduce effects shows motionless highlight and no motion class on arrival', () => {
    const setup = live();
    setup.store.dispatch(setReduceEffects(true));
    mount(setup);
    act(() => setup.clock.advance(400));
    const msg = screen.getByTestId('beat2-message');
    expect(msg.getAttribute('data-arrival')).toBe('active');
    expect(msg.getAttribute('data-variant')).toBe('still');
    expect(msg.classList.contains('message-arrival--highlight')).toBe(true);
    expect(msg.classList.contains('message-arrival--motion')).toBe(false);
  });
});
