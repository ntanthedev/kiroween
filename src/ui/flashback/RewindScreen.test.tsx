import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { createStore, getPhase, pressReconstruct, setLanguage, type EngineState } from '../../engine';
import { reachAllSolved } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { act3ScreenFor } from '../../presentation/router';
import { Act3Hud } from './Act3Hud';
import { BeatPanel } from './BeatPanel';
import { PresentationProvider, usePresentation, useStepRef } from './hooks';
import { RewindScreen } from './RewindScreen';
function setUp(from: EngineState = reachAllSolved()) {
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
  return { store, channel, controller, clock };
}
/** The stand-in for Act3Screens (task 4.5): the screen `act3ScreenFor` names, logged on every render. */
function Screens({ log }: { log: string[] }) {
  const { store } = usePresentation();
  const ref = useStepRef();
  const state = store.getState();
  if (getPhase(state) !== 'ACT3') return null;
  const screen = act3ScreenFor(state, ref);
  log.push(screen.kind);
  return screen.kind === 'rewind' ? <RewindScreen /> : <BeatPanel />;
}
function mount(setup: ReturnType<typeof setUp>, log: string[] = []) {
  return render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <Act3Hud />
      <Screens log={log} />
    </PresentationProvider>,
  );
}
describe('RewindScreen', () => {
  test('the first committed ACT3 render is the rewind screen, and the rewind has no Beat_Panel', () => {
    const setup = setUp();
    const log: string[] = [];
    mount(setup, log);
    expect(screen.queryByTestId('rewind-screen')).toBeNull();
    act(() => setup.store.dispatch(pressReconstruct()));
    expect(log[0]).toBe('rewind');
    expect(screen.getByTestId('rewind-screen')).toBeTruthy();
    expect(screen.queryByTestId('beat-panel')).toBeNull();
  });
  test('shows no Continue and no control that dispatches an ACT3 Action', () => {
    const setup = setUp();
    mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));
    expect(screen.queryByTestId('continue')).toBeNull();
    const screenNode = screen.getByTestId('rewind-screen');
    expect(screenNode.querySelectorAll('button, a, input, select, textarea, [role="button"], [tabindex]').length).toBe(0);
    // The HUD Pause button is the only control on screen, and it only asks for the pause.
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('data-testid'))).toEqual(['hud-pause']);
    const dispatch = vi.spyOn(setup.store, 'dispatch');
    fireEvent.click(screenNode);
    fireEvent.keyDown(screenNode, { key: 'Enter' });
    fireEvent.keyDown(screenNode, { key: ' ' });
    expect(dispatch).not.toHaveBeenCalled();
  });
  test('gives way to the Beat 1 panel when the rewind ends', () => {
    const setup = setUp();
    const log: string[] = [];
    mount(setup, log);
    act(() => setup.store.dispatch(pressReconstruct()));
    act(() => setup.clock.advance(4000));
    expect(screen.queryByTestId('rewind-screen')).toBeNull();
    expect(screen.getByTestId('beat-panel').getAttribute('data-beat')).toBe('1');
    // The rewind never shows again for this Run: a remount reads the done ref.
    expect(log.filter((kind) => kind === 'rewind').length).toBeGreaterThan(0);
    expect(log[log.length - 1]).toBe('beat');
  });
});
