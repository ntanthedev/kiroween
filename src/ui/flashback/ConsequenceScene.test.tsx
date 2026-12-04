import { act, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  choose,
  createStore,
  getPhoneActions,
  getRunIdentity,
  setLanguage,
  setReduceEffects,
  type ChoiceId,
  type EngineState,
  type Outcome,
} from '../../engine';
import { reachBeat4, reachConsequence } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { StepRef } from '../../interaction/presentationContract';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { ConsequenceScene } from './ConsequenceScene';
import { PresentationProvider } from './hooks';
import { FLASHBACK_UI_KEYS, type FlashbackUiKey } from './uiKeys';

const OUTCOMES: readonly { choice: ChoiceId; outcome: Outcome; key: FlashbackUiKey }[] = [
  { choice: 'CHOICE_A', outcome: 'bad', key: FLASHBACK_UI_KEYS.sceneBad },
  { choice: 'CHOICE_B', outcome: 'neutral', key: FLASHBACK_UI_KEYS.sceneNeutral },
  { choice: 'CHOICE_C', outcome: 'best', key: FLASHBACK_UI_KEYS.sceneBest },
];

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
  return { store, channel, writers, controller, clock };
}

type Setup = ReturnType<typeof setUp>;

function mount(setup: Setup, outcome: Outcome) {
  return render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <ConsequenceScene outcome={outcome} />
    </PresentationProvider>,
  );
}

const setStep = (setup: Setup, ref: StepRef | null) =>
  act(() => setup.writers.step.set(getRunIdentity(setup.store.getState()), ref));

describe.each(OUTCOMES)('ConsequenceScene for $outcome', ({ choice, outcome, key }) => {
  const otherKeys = OUTCOMES.filter((entry) => entry.outcome !== outcome).map((entry) => entry.key);

  test('shows the matching outcome marker, localized caption as Evidence_Text, decorative SVG without text, and nothing of other outcomes', () => {
    const setup = setUp(reachConsequence(choice), 'EN');
    mount(setup, outcome);

    const scene = screen.getByTestId('consequence-scene');
    expect(scene.getAttribute('data-outcome')).toBe(outcome);
    expect(scene.getAttribute('data-variant')).toBe('full');
    expect(scene.classList.contains('consequence-scene--animated')).toBe(true);
    expect(scene.classList.contains('consequence-scene--still')).toBe(false);

    const caption = screen.getByTestId('consequence-scene-caption');
    expect(caption.getAttribute('data-evidence')).toBe(key);
    expect(caption.textContent).toBe(uiEn[key]);

    // Purely decorative SVG with no embedded text.
    const svg = scene.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.querySelectorAll('text')).toHaveLength(0);

    // No text of other outcomes and no implication that the 300,000,000 VND returns.
    const text = scene.textContent ?? '';
    for (const otherKey of otherKeys) {
      expect(text).not.toContain(uiEn[otherKey]);
    }
    expect(text).not.toMatch(/300.*(back|return|recover|refund)/i);

    // Follows Language switch to VI.
    act(() => setup.store.dispatch(setLanguage('VI')));
    expect(caption.textContent).toBe(uiVi[key]);
    for (const otherKey of otherKeys) {
      expect(scene.textContent ?? '').not.toContain(uiVi[otherKey]);
    }
  });

  test('renders still variant with zero motion under Reduce effects and pauses when held', () => {
    const setup = setUp(reachBeat4(true), 'EN');
    const action = getPhoneActions(setup.store.getState())!.actions.find((a) => a.choice === choice)!;
    act(() => setup.store.dispatch(choose(action.phoneAction)));

    mount(setup, outcome);
    const scene = screen.getByTestId('consequence-scene');
    expect(scene.getAttribute('data-variant')).toBe('full');
    expect(scene.getAttribute('data-paused')).toBe('false');

    act(() => setup.controller.pause.open());
    expect(scene.getAttribute('data-paused')).toBe('true');
    act(() => setup.controller.pause.close());
    expect(scene.getAttribute('data-paused')).toBe('false');

    act(() => setup.store.dispatch(setReduceEffects(true)));
    expect(scene.getAttribute('data-variant')).toBe('still');
    expect(scene.classList.contains('consequence-scene--still')).toBe(true);
    expect(scene.classList.contains('consequence-scene--animated')).toBe(false);
  });

  test('starts at scene step (index >= 0) and renders nothing before consequence begins', () => {
    const setup = setUp(reachConsequence(choice), 'EN');
    setStep(setup, { kind: 'beat4', index: 5, status: 'done' });
    mount(setup, outcome);
    expect(screen.queryByTestId('consequence-scene')).toBeNull();

    setStep(setup, { kind: 'consequence', index: 0, status: 'running' });
    expect(screen.getByTestId('consequence-scene').getAttribute('data-outcome')).toBe(outcome);
  });
});
