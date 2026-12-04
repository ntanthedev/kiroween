import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  choose,
  createStore,
  getConsequence,
  getPhase,
  getPhoneActions,
  getRunIdentity,
  setLanguage,
  setReduceEffects,
  type Action,
  type ChoiceId,
  type EngineState,
} from '../../engine';
import { reachBeat4, reachConsequence } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { StepRef } from '../../interaction/presentationContract';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { vi as viText } from '../../locales/vi';
import { ConsequenceScreen } from './ConsequenceScreen';
import { PresentationProvider } from './hooks';
import { FLASHBACK_UI_KEYS } from './uiKeys';
const CHOICES: readonly { id: ChoiceId; outcome: 'bad' | 'neutral' | 'best' }[] = [
  { id: 'CHOICE_A', outcome: 'bad' },
  { id: 'CHOICE_B', outcome: 'neutral' },
  { id: 'CHOICE_C', outcome: 'best' },
];
const keysOf = (outcome: 'bad' | 'neutral' | 'best') => ({
  title: `consequence.${outcome}.title`,
  text: `consequence.${outcome}.text`,
  money: `consequence.${outcome}.money`,
  scene:
    outcome === 'bad'
      ? FLASHBACK_UI_KEYS.sceneBad
      : outcome === 'neutral'
        ? FLASHBACK_UI_KEYS.sceneNeutral
        : FLASHBACK_UI_KEYS.sceneBest,
}) as const;
function setUp(from: EngineState, language: 'VI' | 'EN' = 'EN') {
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
const mount = (setup: Setup) =>
  render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <ConsequenceScreen />
    </PresentationProvider>,
  );
const setStep = (setup: Setup, ref: StepRef | null) =>
  act(() => setup.writers.step.set(getRunIdentity(setup.store.getState()), ref));
/** Beat 4 with the buttons enabled, then the real `choose` after the controller exists, so the consequence sequence starts. */
function live(choice: ChoiceId, language: 'VI' | 'EN' = 'EN'): Setup {
  const setup = setUp(reachBeat4(true), language);
  const view = getPhoneActions(setup.store.getState());
  const entry = view?.actions.find((action) => action.choice === choice);
  if (entry === undefined) throw new Error(`no Phone_Action for ${choice}`);
  act(() => setup.store.dispatch(choose(entry.phoneAction)));
  setup.dispatch.mockClear();
  return setup;
}
const types = (setup: Setup): string[] => setup.dispatch.mock.calls.map(([action]) => (action as Action).type);
/**
 * Nothing of another outcome is on the screen: the Evidence_Text keys are exactly this outcome's three, and no
 * title or explanation of another outcome appears in the text. A money line is compared by element, because the
 * best money line begins with the whole neutral money line, so a substring test would match by coincidence.
 */
function expectNoOtherOutcome(
  root: HTMLElement,
  others: readonly ReturnType<typeof keysOf>[],
  texts: Readonly<Record<string, string>>,
  uiTexts: Readonly<Record<string, string>>,
): void {
  const shown = root.textContent ?? '';
  for (const other of others) {
    expect(shown).not.toContain(texts[other.title]);
    expect(shown).not.toContain(texts[other.text]);
    expect(shown).not.toContain(uiTexts[other.scene]);
    for (const node of root.querySelectorAll('[data-evidence]')) {
      expect(node.getAttribute('data-evidence')).not.toBe(other.money);
      expect(node.getAttribute('data-evidence')).not.toBe(other.scene);
      expect(node.textContent).not.toBe(texts[other.money]);
    }
  }
}describe.each(CHOICES)('ConsequenceScreen for $id ($outcome)', ({ id, outcome }) => {
  const own = keysOf(outcome);
  const others = CHOICES.filter((choice) => choice.outcome !== outcome).map((choice) => keysOf(choice.outcome));
  test('shows the title, text and money texts as Evidence_Text, and nothing from the other two outcomes', () => {
    const setup = setUp(reachConsequence(id));
    setStep(setup, null);
    mount(setup);
    const screenNode = screen.getByTestId('consequence-screen');
    expect(screenNode.getAttribute('data-outcome')).toBe(outcome);
    expect(screen.getByTestId('consequence-title').textContent).toBe(en[own.title as keyof typeof en]);
    expect(screen.getByTestId('consequence-text').textContent).toBe(en[own.text as keyof typeof en]);
    expect(screen.getByTestId('consequence-money').textContent).toBe(en[own.money as keyof typeof en]);
    for (const testId of ['consequence-title', 'consequence-text', 'consequence-money']) {
      expect(screen.getByTestId(testId).hasAttribute('data-evidence')).toBe(true);
    }
    expectNoOtherOutcome(screenNode, others, en, uiEn);
  });
  test('the money line states that the 300,000,000 VND was lost before 23:15 and the fate of the 20,000,000 VND', () => {
    const setup = setUp(reachConsequence(id));
    setStep(setup, null);
    mount(setup);
    const money = screen.getByTestId('consequence-money').textContent ?? '';
    expect(money).toContain('300,000,000 VND');
    expect(money).toContain('before 23:15');
    expect(money).toContain('20,000,000 VND');
    expect(money).toContain(outcome === 'bad' ? 'lost another 20,000,000' : 'is kept');
  });
  test('the texts follow the Language', () => {
    const setup = setUp(reachConsequence(id), 'VI');
    setStep(setup, null);
    mount(setup);
    expect(screen.getByTestId('consequence-title').textContent).toBe(viText[own.title as keyof typeof viText]);
    expect(screen.getByTestId('consequence-text').textContent).toBe(viText[own.text as keyof typeof viText]);
    expect(screen.getByTestId('consequence-money').textContent).toBe(viText[own.money as keyof typeof viText]);
    expect(screen.getByTestId('consequence-scene-caption').textContent).toBe(uiVi[own.scene]);
    expectNoOtherOutcome(screen.getByTestId('consequence-screen'), others, viText, uiVi);
  });
  test('the screen holds the three texts, the matching ConsequenceScene caption and the Continue label', () => {
    const setup = setUp(reachConsequence(id));
    setStep(setup, null);
    mount(setup);
    const evidence = [...screen.getByTestId('consequence-screen').querySelectorAll('[data-evidence]')];
    expect(evidence.length).toBe(4);
    const scene = screen.getByTestId('consequence-scene');
    expect(scene.getAttribute('data-outcome')).toBe(outcome);
    expect(screen.getByTestId('consequence-scene-caption').textContent).toBe(uiEn[own.scene]);
    expect(screen.getByTestId('consequence-scene-caption').getAttribute('data-evidence')).toBe(own.scene);
    const total = (screen.getByTestId('consequence-screen').textContent ?? '').length;
    const parts = [own.title, own.text, own.money].map((key) => en[key as keyof typeof en].length);
    expect(total).toBe(
      parts.reduce((sum, length) => sum + length, 0) +
        uiEn[own.scene]!.length +
        uiEn['ui.flashback.continue']!.length,
    );
  });
  test('shows the scene at step scene and renders still variant under Reduce effects', () => {
    const setup = live(id);
    mount(setup);
    const scene = screen.getByTestId('consequence-scene');
    expect(scene.getAttribute('data-outcome')).toBe(outcome);
    expect(scene.getAttribute('data-variant')).toBe('full');
    expect(screen.queryByTestId('continue')).toBeNull();
    act(() => setup.store.dispatch(setReduceEffects(true)));
    expect(scene.getAttribute('data-variant')).toBe('still');
    expect(scene.classList.contains('consequence-scene--still')).toBe(true);
    expect(scene.classList.contains('consequence-scene--animated')).toBe(false);
  });
  test('Continue is hidden before the settled step and shows at it; Continue dispatches proceedFromConsequence once', () => {
    const setup = live(id);
    mount(setup);
    expect(getConsequence(setup.store.getState())?.outcome).toBe(outcome);
    // scene at 0 ms, settled at 1500 ms.
    act(() => setup.clock.advance(1499));
    expect(screen.queryByTestId('continue')).toBeNull();
    expect(screen.queryAllByRole('button').length).toBe(0);
    act(() => setup.clock.advance(1));
    expect(screen.getByTestId('continue').textContent).toBe(uiEn['ui.flashback.continue']);
    setup.dispatch.mockClear();
    act(() => {
      fireEvent.click(screen.getByTestId('continue'), { detail: 1 });
    });
    expect(types(setup)).toEqual(['PROCEED_FROM_CONSEQUENCE']);
    expect(getPhase(setup.store.getState())).toBe('ACT4');
  });
  test('a click with detail 2 and a repeat key dispatch nothing; one key press dispatches once', () => {
    const setup = setUp(reachConsequence(id));
    setStep(setup, null);
    mount(setup);
    const button = screen.getByTestId('continue');
    setup.dispatch.mockClear();
    fireEvent.click(button, { detail: 2 });
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    fireEvent.keyDown(button, { key: ' ', repeat: true });
    expect(setup.dispatch).not.toHaveBeenCalled();
    expect(getPhase(setup.store.getState())).toBe('ACT3');
    act(() => {
      fireEvent.keyDown(button, { key: 'Enter' });
    });
    expect(types(setup)).toEqual(['PROCEED_FROM_CONSEQUENCE']);
  });
  test('with a null ref Continue shows at once, and a remount after settling shows it too', () => {
    const setup = setUp(reachConsequence(id));
    setStep(setup, null);
    const first = mount(setup);
    expect(screen.getByTestId('continue')).not.toBeNull();
    first.unmount();
    const live1 = live(id);
    const second = mount(live1);
    act(() => live1.clock.advance(1500));
    second.unmount();
    mount(live1);
    expect(screen.getByTestId('continue')).not.toBeNull();
  });
  test('a ref of an earlier kind shows no Continue, and the screen has no back or close control', () => {
    const setup = setUp(reachConsequence(id));
    setStep(setup, { kind: 'beat4', index: 5, status: 'done' });
    mount(setup);
    expect(screen.queryByTestId('continue')).toBeNull();
    const node = screen.getByTestId('consequence-screen');
    expect(node.querySelectorAll('button, a, input, select, textarea, [role="button"]').length).toBe(0);
    const dispatch = setup.dispatch;
    dispatch.mockClear();
    fireEvent.keyDown(node, { key: 'Escape' });
    fireEvent.click(node);
    expect(dispatch).not.toHaveBeenCalled();
  });
  test('elapsed time dispatches nothing', () => {
    const setup = live(id);
    mount(setup);
    act(() => setup.clock.advance(60_000));
    expect(setup.dispatch).not.toHaveBeenCalled();
    expect(getPhase(setup.store.getState())).toBe('ACT3');
  });
});
describe('ConsequenceScreen without a Consequence', () => {
  test('renders nothing while Beat 4 has no recorded Final_Choice', () => {
    const setup = setUp(reachBeat4(true));
    const { container } = mount(setup);
    expect(getConsequence(setup.store.getState())).toBeNull();
    expect(container.firstChild).toBeNull();
  });
});
