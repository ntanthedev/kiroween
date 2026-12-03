import { act, fireEvent, render, screen } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { describe, expect, test, vi } from 'vitest';
import {
  advanceBeat,
  confirmTestDeposit,
  createStore,
  pressReconstruct,
  setLanguage,
  type Action,
  type EngineState,
} from '../../engine';
import { reachAct3, reachAllSolved, reachBeat4, reachConsequence } from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { readStep } from '../../presentation/router';
import { useEngineState } from '../hooks';
import { Act3Screens } from './Act3Screens';
import { PresentationProvider, usePresentation, useStepRef } from './hooks';

/** A real store, channel (with a fake native Pointer Lock port) and controller, as the Composition_Root wires them. */
function setUp(from: EngineState) {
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
  store.dispatch(setLanguage('EN'));
  return { store, channel, port, controller, clock };
}
type Setup = ReturnType<typeof setUp>;

/** The state after more play, reached on a throwaway store so the controller under test starts there. */
function after(from: EngineState, ...actions: readonly Action[]): EngineState {
  const store = createStore(from);
  for (const action of actions) store.dispatch(action);
  return store.getState();
}

/** Logs the `data-screen` of the screen root in every commit, from a layout effect (after the DOM is updated). */
function Probe({ log }: { log: string[] }) {
  const { store } = usePresentation();
  useEngineState(store);
  useStepRef();
  useLayoutEffect(() => {
    log.push(document.querySelector('[data-testid="act3-screen"]')?.getAttribute('data-screen') ?? 'none');
  });
  return null;
}

function tree(setup: Setup, log: string[] = []) {
  return (
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <Act3Screens />
      <Probe log={log} />
    </PresentationProvider>
  );
}
const mount = (setup: Setup, log: string[] = []) => render(tree(setup, log));

const SCREEN_ROOTS = ['rewind-screen', 'beat-panel', 'consequence-screen'] as const;
const rootsPresent = () => SCREEN_ROOTS.filter((id) => screen.queryByTestId(id) !== null);

describe('Act3Screens', () => {
  test('mounts nothing before ACT3', () => {
    mount(setUp(reachAllSolved()));
    expect(screen.queryByTestId('act3-root')).toBeNull();
    expect(screen.queryByTestId('act3-screen')).toBeNull();
    expect(screen.queryByTestId('act3-hud')).toBeNull();
  });

  test('the first committed ACT3 render after a real pressReconstruct() is the rewind screen', () => {
    const setup = setUp(reachAllSolved());
    const log: string[] = [];
    mount(setup, log);
    expect(log.every((entry) => entry === 'none')).toBe(true);
    act(() => setup.store.dispatch(pressReconstruct()));
    expect(log.find((entry) => entry !== 'none')).toBe('rewind');
    const root = screen.getByTestId('act3-screen');
    expect(root.getAttribute('data-screen')).toBe('rewind');
    expect(root.hasAttribute('data-beat')).toBe(false);
    expect(root.getAttribute('data-step-kind')).toBe('rewind');
    expect(root.getAttribute('data-step-status')).toBe('running');
    expect(rootsPresent()).toEqual(['rewind-screen']);
    expect(screen.getByTestId('act3-hud')).toBeTruthy();
  });

  test('when the rewind ends the Beat 1 panel shows and no overlay is left behind', () => {
    const setup = setUp(reachAllSolved());
    const log: string[] = [];
    mount(setup, log);
    act(() => setup.store.dispatch(pressReconstruct()));
    act(() => setup.clock.advance(4000));
    const root = screen.getByTestId('act3-screen');
    expect(root.getAttribute('data-screen')).toBe('beat');
    expect(root.getAttribute('data-beat')).toBe('1');
    expect(root.getAttribute('data-step-kind')).toBe('rewind');
    expect(root.getAttribute('data-step-status')).toBe('done');
    expect(rootsPresent()).toEqual(['beat-panel']);
    // Nothing from the rewind stays on screen: no rewind element, no effect layer.
    expect(screen.queryByTestId('rewind-screen')).toBeNull();
    expect(document.querySelector('.rewind-screen, .act3-effect, [data-effect]')).toBeNull();
    // The HUD and the panel text are in the document with their own text.
    expect(screen.getByTestId('hud-objective').textContent?.length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('beat-narration').length).toBeGreaterThan(0);
    expect(log[log.length - 1]).toBe('beat');
  });

  const SCREENS: readonly {
    name: string;
    from: () => EngineState;
    screen: 'beat' | 'consequence';
    beat?: string;
    root: (typeof SCREEN_ROOTS)[number];
  }[] = [
    { name: 'Beat 1', from: () => reachAct3(), screen: 'beat', beat: '1', root: 'beat-panel' },
    {
      name: 'Beat 1 after Confirm',
      from: () => after(reachAct3(), confirmTestDeposit()),
      screen: 'beat',
      beat: '1',
      root: 'beat-panel',
    },
    {
      name: 'Beat 2',
      from: () => after(reachAct3(), confirmTestDeposit(), advanceBeat()),
      screen: 'beat',
      beat: '2',
      root: 'beat-panel',
    },
    {
      name: 'Beat 3',
      from: () => after(reachAct3(), confirmTestDeposit(), advanceBeat(), advanceBeat()),
      screen: 'beat',
      beat: '3',
      root: 'beat-panel',
    },
    { name: 'Beat 4', from: () => reachBeat4(true), screen: 'beat', beat: '4', root: 'beat-panel' },
    {
      name: 'Consequence',
      from: () => reachConsequence('CHOICE_B'),
      screen: 'consequence',
      root: 'consequence-screen',
    },
  ];

  test.each(SCREENS)('$name mounts exactly one root and never the rewind', ({ from, screen: kind, beat, root }) => {
    const setup = setUp(from());
    const log: string[] = [];
    mount(setup, log);
    expect(screen.getAllByTestId('act3-screen')).toHaveLength(1);
    expect(screen.getAllByTestId('act3-hud')).toHaveLength(1);
    const node = screen.getByTestId('act3-screen');
    expect(node.getAttribute('data-screen')).toBe(kind);
    expect(node.getAttribute('data-beat')).toBe(beat ?? null);
    expect(rootsPresent()).toEqual([root]);
    expect(log).not.toContain('rewind');
    // The markers mirror the stored step (the controller writes the adopted step on a fresh mount).
    const ref = readStep(setup.store.getState(), setup.channel.presentationContract);
    expect(node.getAttribute('data-step-kind')).toBe(ref?.kind ?? null);
    expect(node.getAttribute('data-step-index')).toBe(ref === null ? null : String(ref.index));
    expect(node.getAttribute('data-step-status')).toBe(ref?.status ?? null);
  });

  test('the step markers follow the contract while a Beat sequence runs', () => {
    const setup = setUp(reachAct3());
    mount(setup);
    act(() => setup.store.dispatch(confirmTestDeposit()));
    act(() => setup.clock.advance(900));
    act(() => setup.store.dispatch(advanceBeat()));
    act(() => setup.clock.advance(1400));
    const node = screen.getByTestId('act3-screen');
    const ref = readStep(setup.store.getState(), setup.channel.presentationContract);
    expect(ref?.kind).toBe('beat2');
    expect(node.getAttribute('data-beat')).toBe('2');
    expect(node.getAttribute('data-step-kind')).toBe('beat2');
    expect(node.getAttribute('data-step-index')).toBe(String(ref?.index));
    expect(node.getAttribute('data-step-status')).toBe(ref?.status);
  });

  test('a remount over the same controller shows the same screen and never replays the rewind', () => {
    const setup = setUp(reachAllSolved());
    const first = mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));
    act(() => setup.clock.advance(4000));
    act(() => setup.store.dispatch(confirmTestDeposit()));
    act(() => setup.store.dispatch(advanceBeat()));
    expect(screen.getByTestId('act3-screen').getAttribute('data-beat')).toBe('2');
    first.unmount();
    expect(screen.queryByTestId('act3-screen')).toBeNull();

    const log: string[] = [];
    mount(setup, log);
    const node = screen.getByTestId('act3-screen');
    expect(node.getAttribute('data-screen')).toBe('beat');
    expect(node.getAttribute('data-beat')).toBe('2');
    expect(rootsPresent()).toEqual(['beat-panel']);
    expect(log).not.toContain('rewind');
    act(() => setup.clock.advance(10000));
    expect(log).not.toContain('rewind');
  });

  test('a Phone_Action click records the one choice and the Consequence screen takes over', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    expect(screen.getByTestId('act3-screen').getAttribute('data-beat')).toBe('4');
    const buttons = screen.getAllByTestId('phone-action');
    expect(buttons).toHaveLength(3);
    fireEvent.click(buttons[0]);
    const node = screen.getByTestId('act3-screen');
    expect(node.getAttribute('data-screen')).toBe('consequence');
    expect(rootsPresent()).toEqual(['consequence-screen']);
  });

  test('it dispatches no pressReconstruct and requests no Pointer Lock through a whole ACT3 pass', () => {
    const setup = setUp(reachAllSolved());
    mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));
    const dispatch = vi.spyOn(setup.store, 'dispatch');
    act(() => setup.clock.advance(4000));
    // Beat 1: Confirm, wait for the explanation, Continue.
    fireEvent.click(screen.getByTestId('beat1-confirm'));
    act(() => setup.clock.advance(2000));
    fireEvent.click(screen.getByTestId('continue'));
    // The pause: the HUD button, then Esc.
    fireEvent.click(screen.getByTestId('hud-pause'));
    act(() => setup.clock.advance(1000));
    const types = dispatch.mock.calls.map(([action]) => (action as Action).type);
    expect(types).toContain('CONFIRM_TEST_DEPOSIT');
    expect(types).not.toContain('PRESS_RECONSTRUCT');
    expect(setup.port.request).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    expect(setup.port.request).not.toHaveBeenCalled();
  });
});
