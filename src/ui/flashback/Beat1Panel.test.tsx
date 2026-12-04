import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  advanceBeat,
  confirmTestDeposit,
  createStore,
  getBeat,
  getRunIdentity,
  getTestDepositResult,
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
import { Beat1Panel } from './Beat1Panel';
import { PresentationProvider } from './hooks';
function setUp(from: EngineState = reachAct3(), language: 'VI' | 'EN' = 'EN') {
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
      <Beat1Panel />
    </PresentationProvider>,
  );
/** Writes the presentation step as the controller would; `null` is a fresh mount with no ref. */
const setStep = (setup: Setup, ref: StepRef | null) =>
  act(() => setup.writers.step.set(getRunIdentity(setup.store.getState()), ref));
const types = (setup: Setup): string[] => setup.dispatch.mock.calls.map(([action]) => (action as Action).type);
const confirm = () => {
  act(() => {
    fireEvent.click(screen.getByTestId('beat1-confirm'), { detail: 1 });
  });
};
describe('Beat1Panel before Confirm', () => {
  test('shows the narration, the ad, the order and [Confirm] as Evidence_Text', () => {
    const setup = setUp();
    mount(setup);
    expect(screen.getByTestId('beat-narration').textContent).toBe(en['beat.1.content']);
    expect(screen.getByTestId('beat1-ad').textContent).toBe(uiEn['ui.flashback.beat1.ad']);
    expect(screen.getByTestId('beat1-order').textContent).toBe(uiEn['ui.flashback.beat1.order']);
    expect(screen.getByTestId('beat1-confirm').textContent).toBe(uiEn['ui.flashback.beat1.confirm']);
    expect(screen.getByTestId('beat1-ad').hasAttribute('data-evidence')).toBe(true);
    expect(screen.getByTestId('beat1-order').hasAttribute('data-evidence')).toBe(true);
    expect(screen.getByTestId('laptop-screen').getAttribute('aria-label')).toBe(uiEn['ui.flashback.region.laptop']);
  });
  test('the ad names the 20% daily profit and the order names 2,000,000 VND', () => {
    const setup = setUp();
    mount(setup);
    expect(screen.getByTestId('beat1-ad').textContent).toContain('20%');
    expect(screen.getByTestId('beat1-order').textContent).toContain('2,000,000');
  });
  test('shows no result, no explanation and no Continue while the result is null', () => {
    const setup = setUp();
    mount(setup);
    expect(getTestDepositResult(setup.store.getState())).toBeNull();
    expect(screen.queryByTestId('beat1-result')).toBeNull();
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    expect(screen.queryByTestId('continue')).toBeNull();
  });
  test('with a null ref and no result it still shows no explanation and no Continue', () => {
    const setup = setUp();
    setStep(setup, null);
    mount(setup);
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    expect(screen.queryByTestId('continue')).toBeNull();
    expect(screen.getByTestId('beat1-confirm')).not.toBeNull();
  });
  test('texts follow the Language', () => {
    const setup = setUp(reachAct3(), 'VI');
    mount(setup);
    expect(screen.getByTestId('beat-narration').textContent).toBe(viText['beat.1.content']);
    expect(screen.getByTestId('beat1-ad').textContent).toBe(uiVi['ui.flashback.beat1.ad']);
    expect(screen.getByTestId('beat1-order').textContent).toBe(uiVi['ui.flashback.beat1.order']);
    expect(screen.getByTestId('beat1-confirm').textContent).toBe(uiVi['ui.flashback.beat1.confirm']);
  });
  test('renders nothing while another Beat is exposed', () => {
    const base = createStore(reachAct3());
    base.dispatch(confirmTestDeposit());
    base.dispatch(advanceBeat());
    const setup = setUp(base.getState());
    expect(getBeat(setup.store.getState())).toBe(2);
    const { container } = mount(setup);
    expect(container.firstChild).toBeNull();
  });
});
describe('Beat1Panel [Confirm]', () => {
  test('a click dispatches confirmTestDeposit once', () => {
    const setup = setUp();
    mount(setup);
    setup.dispatch.mockClear();
    confirm();
    expect(types(setup)).toEqual(['CONFIRM_TEST_DEPOSIT']);
    expect(getTestDepositResult(setup.store.getState())).toBe('beat.1.depositResult');
  });
  test('Enter and Space dispatch once from keydown and cancel the browser click', () => {
    for (const key of ['Enter', ' ']) {
      const setup = setUp();
      mount(setup);
      setup.dispatch.mockClear();
      let notCancelled = true;
      act(() => {
        notCancelled = fireEvent.keyDown(screen.getByTestId('beat1-confirm'), { key });
      });
      expect(notCancelled).toBe(false);
      expect(types(setup)).toEqual(['CONFIRM_TEST_DEPOSIT']);
      document.body.innerHTML = '';
    }
  });
  test('a click with detail 2 and a repeat key dispatch nothing', () => {
    const setup = setUp();
    mount(setup);
    setup.dispatch.mockClear();
    const button = screen.getByTestId('beat1-confirm');
    fireEvent.click(button, { detail: 2 });
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    fireEvent.keyDown(button, { key: ' ', repeat: true });
    fireEvent.keyUp(button, { key: ' ' });
    expect(setup.dispatch).not.toHaveBeenCalled();
    expect(getTestDepositResult(setup.store.getState())).toBeNull();
  });
  test('other keys dispatch nothing', () => {
    const setup = setUp();
    mount(setup);
    setup.dispatch.mockClear();
    for (const key of ['Escape', 'Tab', 'q']) fireEvent.keyDown(screen.getByTestId('beat1-confirm'), { key });
    expect(setup.dispatch).not.toHaveBeenCalled();
  });
  test('a double click dispatches once: the button is disabled once the result is in', () => {
    const setup = setUp();
    mount(setup);
    setup.dispatch.mockClear();
    const button = screen.getByTestId('beat1-confirm');
    act(() => {
      fireEvent.click(button, { detail: 1 });
    });
    fireEvent.click(button, { detail: 2 });
    expect(types(setup)).toEqual(['CONFIRM_TEST_DEPOSIT']);
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });
  test('elapsed time dispatches nothing', () => {
    const setup = setUp();
    mount(setup);
    setup.dispatch.mockClear();
    act(() => setup.clock.advance(60_000));
    expect(setup.dispatch).not.toHaveBeenCalled();
  });
});
describe('Beat1Panel result, explanation and Continue by step', () => {
  test('the result shows at its step, the explanation and Continue at theirs, and not before', () => {
    const setup = setUp();
    mount(setup);
    confirm();
    // The result step is at 0 ms; the explanation step at 900 ms.
    act(() => setup.clock.advance(0));
    const result = screen.getByTestId('beat1-result');
    expect(result.textContent).toBe(en['beat.1.depositResult']);
    expect(result.hasAttribute('data-evidence')).toBe(true);
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    expect(screen.queryByTestId('continue')).toBeNull();
    act(() => setup.clock.advance(899));
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    expect(screen.queryByTestId('continue')).toBeNull();
    act(() => setup.clock.advance(1));
    expect(screen.getByTestId('beat-explanation').textContent).toBe(en['beat.1.explanation']);
    expect(screen.getByTestId('continue')).not.toBeNull();
  });
  test('the explanation sits under the result', () => {
    const setup = setUp();
    mount(setup);
    confirm();
    act(() => setup.clock.advance(900));
    const result = screen.getByTestId('beat1-result');
    const explanation = screen.getByTestId('beat-explanation');
    expect(result.compareDocumentPosition(explanation) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  test('Continue dispatches advanceBeat once and Beat 2 follows', () => {
    const setup = setUp();
    mount(setup);
    confirm();
    act(() => setup.clock.advance(900));
    setup.dispatch.mockClear();
    act(() => {
      fireEvent.click(screen.getByTestId('continue'), { detail: 1 });
    });
    expect(types(setup)).toEqual(['ADVANCE_BEAT']);
    expect(getBeat(setup.store.getState())).toBe(2);
  });
  test('the result step shows the result before the explanation step is reached (ref written directly)', () => {
    const setup = setUp();
    mount(setup);
    confirm();
    setStep(setup, { kind: 'beat1Result', index: 0, status: 'running' });
    expect(screen.getByTestId('beat1-result')).not.toBeNull();
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    setStep(setup, { kind: 'beat1Result', index: 1, status: 'done' });
    expect(screen.getByTestId('beat-explanation')).not.toBeNull();
    expect(screen.getByTestId('continue')).not.toBeNull();
  });
  test('with ref null after Confirm every item shows at once', () => {
    const base = createStore(reachAct3());
    base.dispatch(confirmTestDeposit());
    const setup = setUp(base.getState());
    setStep(setup, null);
    mount(setup);
    expect(screen.getByTestId('beat1-ad')).not.toBeNull();
    expect(screen.getByTestId('beat1-order')).not.toBeNull();
    expect(screen.getByTestId('beat1-result').textContent).toBe(en['beat.1.depositResult']);
    expect(screen.getByTestId('beat-explanation')).not.toBeNull();
    expect(screen.getByTestId('continue')).not.toBeNull();
    expect((screen.getByTestId('beat1-confirm') as HTMLButtonElement).disabled).toBe(true);
  });
  test('a remount at done shows everything already revealed and dispatches nothing', () => {
    const setup = setUp();
    const first = mount(setup);
    confirm();
    act(() => setup.clock.advance(900));
    first.unmount();
    setup.dispatch.mockClear();
    mount(setup);
    expect(screen.getByTestId('beat1-result')).not.toBeNull();
    expect(screen.getByTestId('beat-explanation')).not.toBeNull();
    expect(screen.getByTestId('continue')).not.toBeNull();
    expect(setup.dispatch).not.toHaveBeenCalled();
  });
  test('a waiting panel adds no new item: nothing changes while the clock runs with no step due', () => {
    const setup = setUp();
    mount(setup);
    const before = screen.getByTestId('beat-panel').innerHTML;
    act(() => setup.clock.advance(30_000));
    expect(screen.getByTestId('beat-panel').innerHTML).toBe(before);
  });
});
describe('Beat1Panel text rules', () => {
  test('no text appears twice on screen, before and after Confirm, in both Languages', () => {
    for (const language of ['EN', 'VI'] as const) {
      const base = createStore(reachAct3());
      base.dispatch(confirmTestDeposit());
      for (const from of [reachAct3(), base.getState()]) {
        const setup = setUp(from, language);
        setStep(setup, null);
        const view = mount(setup);
        const texts = [...screen.getByTestId('beat-panel').querySelectorAll('[data-evidence]')].map(
          (node) => node.textContent,
        );
        expect(new Set(texts).size).toBe(texts.length);
        view.unmount();
      }
    }
  });
  test('every visible text carries data-evidence', () => {
    const base = createStore(reachAct3());
    base.dispatch(confirmTestDeposit());
    const setup = setUp(base.getState());
    setStep(setup, null);
    mount(setup);
    for (const id of ['beat-narration', 'beat1-ad', 'beat1-order', 'beat1-result', 'beat-explanation']) {
      expect(screen.getByTestId(id).hasAttribute('data-evidence')).toBe(true);
    }
  });
});
describe('Beat1Panel green flash and fireworks (12.2)', () => {
  test('shows flash and fireworks at result stacked below the laptop text, then removes them at explanation and on remount', () => {
    const setup = setUp();
    const first = mount(setup);
    expect(screen.queryByTestId('green-flash')).toBeNull();
    expect(screen.queryByTestId('fireworks')).toBeNull();

    confirm();
    const flash = screen.getByTestId('green-flash');
    const fireworks = screen.getByTestId('fireworks');
    const content = screen.getByTestId('beat1-laptop-content');
    const result = screen.getByTestId('beat1-result');
    expect(flash.getAttribute('data-variant')).toBe('flash');
    expect(fireworks.getAttribute('data-variant')).toBe('burst');
    expect(content.contains(result)).toBe(true);
    expect(Number(flash.style.zIndex)).toBeLessThan(Number(content.style.zIndex));
    expect(Number(fireworks.style.zIndex)).toBeLessThan(Number(content.style.zIndex));

    act(() => setup.clock.advance(900));
    expect(screen.queryByTestId('green-flash')).toBeNull();
    expect(screen.queryByTestId('fireworks')).toBeNull();
    expect(screen.getByTestId('beat1-result').textContent).toBe(en['beat.1.depositResult']);
    expect(screen.getByTestId('beat-explanation').textContent).toBe(en['beat.1.explanation']);

    first.unmount();
    mount(setup);
    expect(screen.queryByTestId('green-flash')).toBeNull();
    expect(screen.queryByTestId('fireworks')).toBeNull();
  });

  test('under Reduce effects shows a gradual green tint >= 500 ms and still highlight instead of flash and bursts', () => {
    const setup = setUp();
    setup.store.dispatch(setReduceEffects(true));
    mount(setup);

    confirm();
    const tint = screen.getByTestId('green-flash');
    const highlight = screen.getByTestId('fireworks');
    expect(tint.getAttribute('data-variant')).toBe('tint');
    expect(Number(tint.getAttribute('data-duration-ms'))).toBeGreaterThanOrEqual(500);
    expect(highlight.getAttribute('data-variant')).toBe('still');
    expect(highlight.querySelectorAll('.fireworks-burst')).toHaveLength(0);
    expect(screen.getByTestId('beat1-result').textContent).toBe(en['beat.1.depositResult']);
  });
});
