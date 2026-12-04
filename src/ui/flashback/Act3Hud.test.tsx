import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  createStore,
  getClockLabel,
  getStage,
  pressReconstruct,
  setLanguage,
  setReduceEffects,
  type EngineState,
} from '../../engine';
import { reachAct3, reachAllSolved, reachBeat4 } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { vi as viText } from '../../locales/vi';
import { PauseMenu } from '../pause/PauseMenu';
import { Act3Hud } from './Act3Hud';
import { PresentationProvider, usePauseOpen } from './hooks';
import { useAct3Keys } from './useAct3Keys';
import { useFocusRestore } from './useFocusRestore';
/** A real store, channel (with a fake native Pointer Lock port) and controller, as the Composition_Root wires them. */
function setUp(from: EngineState = reachAllSolved(), language: 'VI' | 'EN' = 'EN') {
  const store = createStore(from);
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel, writers } = createInteractionChannel(store, port);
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
  return { store, channel, port, controller, clock };
}
type Setup = ReturnType<typeof setUp>;
/** What the Act3Screens mount (task 4.5) around the HUD: the keys, the focus restore and the Pause_Menu (the Top_Layer). */
function Host({ setup }: { setup: Setup }) {
  return (
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <Act3Hud />
      <Hooks />
      <Menu setup={setup} />
    </PresentationProvider>
  );
}
function Hooks() {
  useAct3Keys();
  useFocusRestore();
  return null;
}
function Menu({ setup }: { setup: Setup }) {
  return usePauseOpen() ? <PauseMenu store={setup.store} channel={setup.channel} /> : null;
}
const mount = (setup: Setup) => render(<Host setup={setup} />);
const pressKey = (code: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(document.body, { code, key: code, ...init });
describe('Act3Hud text', () => {
  test('shows the objective and the open question of getStage in the Language', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    const stage = getStage(setup.store.getState());
    expect(stage).not.toBeNull();
    expect(screen.getByTestId('hud-objective').textContent).toBe(en[stage!.objectiveKey as keyof typeof en]);
    expect(screen.getByTestId('hud-question').textContent).toBe(en[stage!.questionKey as keyof typeof en]);
    expect(screen.getByTestId('hud-stage').getAttribute('data-stage')).toBe('flashback');
  });
  test('shows the Decision stage text in Beat 4 and Vietnamese under Language VI', () => {
    const setup = setUp(reachBeat4(true), 'VI');
    mount(setup);
    const stage = getStage(setup.store.getState())!;
    expect(stage.stage).toBe('decision');
    expect(screen.getByTestId('hud-objective').textContent).toBe(viText[stage.objectiveKey as keyof typeof viText]);
    expect(screen.getByTestId('hud-clock').textContent).toBe(viText['clock.decision']);
  });
  test('the clock reads the label of getClockLabel once the rewind is over', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    const key = getClockLabel(setup.store.getState())!;
    expect(screen.getByTestId('hud-clock').textContent).toBe(en[key as keyof typeof en]);
    expect(screen.getByTestId('hud-clock').textContent).toBe('Oct 10');
  });
  test('the clock reads 23:40 while the rewind screen shows, then the label', () => {
    const setup = setUp();
    mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));
    expect(setup.channel.presentationContract.getStep(setup.store.getState().run.runId)?.kind).toBe('rewind');
    expect(screen.getByTestId('hud-clock').textContent).toBe('23:40');
    expect(screen.getByTestId('hud-clock').contains(screen.getByTestId('spin-clock'))).toBe(true);
    act(() => setup.clock.advance(4000));
    expect(screen.getByTestId('hud-clock').textContent).toBe('Oct 10');
    expect(screen.queryByTestId('spin-clock')).toBeNull();
  });
  test('the clock spins down via SpinClock during rewind and falls back to getClockLabel at 3400 ms', () => {
    const callbacks = new Map<number, FrameRequestCallback>();
    let nextId = 1;
    const origRaf = window.requestAnimationFrame;
    const origCaf = window.cancelAnimationFrame;
    window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      const id = nextId++;
      callbacks.set(id, cb);
      return id;
    }) as typeof window.requestAnimationFrame;
    window.cancelAnimationFrame = ((id: number) => {
      callbacks.delete(id);
    }) as typeof window.cancelAnimationFrame;
    const flush = () => {
      const batch = [...callbacks.entries()];
      callbacks.clear();
      for (const [, cb] of batch) cb(0);
    };
    try {
      const setup = setUp();
      mount(setup);
      act(() => setup.store.dispatch(pressReconstruct()));
      expect(screen.getByTestId('hud-clock').textContent).toBe('23:40');
      act(() => {
        setup.clock.advance(600);
        flush();
      });
      expect(screen.getByTestId('hud-clock').textContent).toBe('23:10');
      act(() => {
        setup.clock.advance(2800);
        flush();
      });
      expect(screen.getByTestId('hud-clock').textContent).toBe('Oct 10');
    } finally {
      window.requestAnimationFrame = origRaf;
      window.cancelAnimationFrame = origCaf;
    }
  });
  test('the clock reads 23:40 under Reduce effects too', () => {
    const setup = setUp();
    setup.store.dispatch(setReduceEffects(true));
    mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));
    expect(screen.getByTestId('hud-clock').textContent).toBe('23:40');
  });
  test('the Pause button has its label in both Languages', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    const button = screen.getByTestId('hud-pause');
    expect(button.textContent).toBe(uiEn['ui.flashback.pause']);
    expect(button.getAttribute('aria-label')).toBe(uiEn['ui.flashback.pause.label']);
    act(() => setup.store.dispatch(setLanguage('VI')));
    expect(button.getAttribute('aria-label')).toBe(uiVi['ui.flashback.pause.label']);
  });
  test('has no countdown, timer or time-limit element', () => {
    const setup = setUp();
    const { container } = mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));
    expect(container.querySelector('[role="timer"], progress, meter, time')).toBeNull();
    const ids = [...container.querySelectorAll('[data-testid]')].map((node) => node.getAttribute('data-testid') ?? '');
    expect(ids.filter((id) => /timer|countdown|limit/i.test(id))).toEqual([]);
    expect(container.textContent).not.toMatch(/countdown|time left|seconds left/i);
  });
});
describe('Pause button and Esc', () => {
  test('the Pause button opens the pause once and requests no Pointer Lock', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    const notifications = vi.fn();
    setup.channel.presentationContract.subscribe(notifications);
    fireEvent.click(screen.getByTestId('hud-pause'));
    expect(setup.channel.presentationContract.getPauseOpen()).toBe(true);
    expect(notifications).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('pause-menu')).toBeTruthy();
    expect(setup.port.request).not.toHaveBeenCalled();
  });
  test('Esc opens the pause once', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    const notifications = vi.fn();
    setup.channel.presentationContract.subscribe(notifications);
    pressKey('Escape');
    expect(setup.channel.presentationContract.getPauseOpen()).toBe(true);
    expect(notifications).toHaveBeenCalledTimes(1);
    expect(setup.port.request).not.toHaveBeenCalled();
  });
  test('the Esc that closes the Pause_Menu does not reopen it', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    pressKey('Escape');
    expect(setup.channel.presentationContract.getPauseOpen()).toBe(true);
    pressKey('Escape');
    expect(setup.channel.presentationContract.getPauseOpen()).toBe(false);
    expect(screen.queryByTestId('pause-menu')).toBeNull();
    // The next Esc is a new press and opens it again.
    pressKey('Escape');
    expect(setup.channel.presentationContract.getPauseOpen()).toBe(true);
    expect(setup.port.request).not.toHaveBeenCalled();
  });
  test('the closing Esc does not reopen it even when another closing listener runs before the HUD key listener', () => {
    const setup = setUp(reachAct3());
    const closeFirst = (event: KeyboardEvent) => {
      if (event.code === 'Escape' && setup.channel.presentationContract.getPauseOpen()) setup.channel.pause.close();
    };
    window.addEventListener('keydown', closeFirst);
    try {
      render(
        <PresentationProvider
          controller={setup.controller}
          store={setup.store}
          contract={setup.channel.presentationContract}
        >
          <Hooks />
        </PresentationProvider>,
      );
      setup.channel.pause.open();
      pressKey('Escape');
      expect(setup.channel.presentationContract.getPauseOpen()).toBe(false);
    } finally {
      window.removeEventListener('keydown', closeFirst);
    }
  });
  test('a held Esc opens it once', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    pressKey('Escape');
    expect(setup.channel.presentationContract.getPauseOpen()).toBe(true);
    // Close without a key, then a repeat event of the same press does not reopen it.
    act(() => setup.channel.pause.close());
    pressKey('Escape', { repeat: true });
    expect(setup.channel.presentationContract.getPauseOpen()).toBe(false);
  });
});
describe('Keys with no handler in ACT3', () => {
  test('Tab, Q, H and E dispatch nothing, open nothing and keep the browser default', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    const before = setup.store.getState();
    const subscriber = vi.fn();
    setup.store.subscribe(subscriber);
    for (const code of ['Tab', 'KeyQ', 'KeyH', 'KeyE']) {
      const notPrevented = pressKey(code);
      expect(notPrevented).toBe(true);
    }
    expect(setup.store.getState()).toBe(before);
    expect(subscriber).not.toHaveBeenCalled();
    expect(setup.channel.presentationContract.getPauseOpen()).toBe(false);
    expect(setup.channel.overlay.get()).toBeNull();
    expect(setup.port.request).not.toHaveBeenCalled();
  });
});
describe('Focus restore', () => {
  test('focus returns to the control that held it when the Pause_Menu closes', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    const pause = screen.getByTestId('hud-pause');
    pause.focus();
    fireEvent.click(pause);
    expect(document.activeElement).toBe(screen.getByTestId('pause-resume'));
    fireEvent.click(screen.getByTestId('pause-resume'));
    expect(document.activeElement).toBe(pause);
  });
  test('focus returns after Esc closes it', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    const pause = screen.getByTestId('hud-pause');
    pause.focus();
    pressKey('Escape');
    expect(document.activeElement).not.toBe(pause);
    pressKey('Escape');
    expect(document.activeElement).toBe(pause);
  });
  test('restores without a Pause_Menu of its own, so the restore does not rely on it', () => {
    const setup = setUp(reachAct3());
    render(
      <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
        <button type="button" data-testid="held">held</button>
        <button type="button" data-testid="other">other</button>
        <Hooks />
      </PresentationProvider>,
    );
    screen.getByTestId('held').focus();
    act(() => setup.channel.pause.open());
    screen.getByTestId('other').focus();
    act(() => setup.channel.pause.close());
    expect(document.activeElement).toBe(screen.getByTestId('held'));
  });
  test('does not focus an element that left the document', () => {
    const setup = setUp(reachAct3());
    const { rerender } = render(
      <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
        <button type="button" data-testid="held">held</button>
        <Hooks />
      </PresentationProvider>,
    );
    screen.getByTestId('held').focus();
    act(() => setup.channel.pause.open());
    rerender(
      <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
        <Hooks />
      </PresentationProvider>,
    );
    expect(() => act(() => setup.channel.pause.close())).not.toThrow();
  });
});
