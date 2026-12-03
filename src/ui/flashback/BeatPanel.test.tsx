import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { advanceBeat, confirmTestDeposit, createStore, setLanguage, type EngineState } from '../../engine';
import { reachAct3, reachAllSolved, reachBeat4 } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { en } from '../../locales/en';
import { vi as viText } from '../../locales/vi';
import { BeatPanel, type BeatPanelProps } from './BeatPanel';
import { ContinueControl } from './ContinueControl';
import { PresentationProvider } from './hooks';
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
  return { store, channel, controller };
}
function mount(setup: ReturnType<typeof setUp>, props: BeatPanelProps = {}) {
  const view = render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <BeatPanel {...props} />
    </PresentationProvider>,
  );
  return view;
}
describe('BeatPanel frame', () => {
  test('shows the narration of getBeatContentKeys as Evidence_Text', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    const narration = screen.getAllByTestId('beat-narration');
    expect(narration.map((node) => node.textContent)).toEqual([en['beat.1.content']]);
    expect(narration[0]?.hasAttribute('data-evidence')).toBe(true);
    expect(screen.getByTestId('beat-panel').getAttribute('data-beat')).toBe('1');
  });
  test('narration follows the Language', () => {
    const setup = setUp(reachAct3(), 'VI');
    mount(setup);
    expect(screen.getByTestId('beat-narration').textContent).toBe(viText['beat.1.content']);
  });
  test('Beats 2 and 3 show their own narration', () => {
    const store = createStore(reachAct3());
    store.dispatch(confirmTestDeposit());
    store.dispatch(advanceBeat());
    const second = setUp(store.getState());
    const { unmount } = mount(second);
    expect(screen.getByTestId('beat-narration').textContent).toBe(en['beat.2.content']);
    unmount();
    store.dispatch(advanceBeat());
    const third = setUp(store.getState());
    mount(third);
    expect(screen.getByTestId('beat-narration').textContent).toBe(en['beat.3.content']);
  });
  test('Beat 4 content keys are left to the Beat 4 panel, so the frame shows no narration', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    expect(screen.getByTestId('beat-panel').getAttribute('data-beat')).toBe('4');
    expect(screen.queryByTestId('beat-narration')).toBeNull();
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
  });
  test('renders the body slot and the Continue slot', () => {
    const setup = setUp(reachAct3());
    mount(setup, {
      children: <p data-testid="item">an item</p>,
      continueSlot: <ContinueControl action={advanceBeat()} />,
    });
    expect(screen.getByTestId('beat-body').contains(screen.getByTestId('item'))).toBe(true);
    expect(screen.getByTestId('beat-continue').contains(screen.getByTestId('continue'))).toBe(true);
  });
  test('shows no body and no Continue slot when none is given', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    expect(screen.queryByTestId('beat-body')).toBeNull();
    expect(screen.queryByTestId('beat-continue')).toBeNull();
    expect(screen.queryByTestId('continue')).toBeNull();
  });
  test('has no back, close or skip control: with no slot filled it holds no control at all', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    const panel = screen.getByTestId('beat-panel');
    expect(panel.querySelectorAll('button, a, input, select, textarea, [role="button"]').length).toBe(0);
    const dispatch = vi.spyOn(setup.store, 'dispatch');
    fireEvent.keyDown(panel, { key: 'Escape' });
    fireEvent.click(panel);
    expect(dispatch).not.toHaveBeenCalled();
  });
  test('the explanation shows only when the panel says so and the Engine returned it', () => {
    const before = setUp(reachAct3());
    const first = mount(before, { explanationVisible: true });
    // Beat 1 before Confirm: the Engine returns no explanation key.
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    first.unmount();
    const store = createStore(reachAct3());
    store.dispatch(confirmTestDeposit());
    const confirmed = setUp(store.getState());
    const hidden = mount(confirmed);
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    hidden.unmount();
    mount(confirmed, { explanationVisible: true });
    const explanation = screen.getByTestId('beat-explanation');
    expect(explanation.textContent).toBe(en['beat.1.explanation']);
    expect(explanation.hasAttribute('data-evidence')).toBe(true);
  });
  test('no narration sentence appears twice', () => {
    const store = createStore(reachAct3());
    store.dispatch(confirmTestDeposit());
    const setup = setUp(store.getState());
    mount(setup, { explanationVisible: true });
    const texts = [...screen.getByTestId('beat-panel').querySelectorAll('[data-evidence]')].map((node) => node.textContent);
    expect(new Set(texts).size).toBe(texts.length);
  });
  test('renders nothing when no Beat is exposed', () => {
    const setup = setUp(reachAllSolved());
    const { container } = mount(setup);
    expect(container.firstChild).toBeNull();
  });
});
