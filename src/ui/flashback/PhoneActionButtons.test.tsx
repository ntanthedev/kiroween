import { act, fireEvent, render, screen } from '@testing-library/react';
import { flushSync } from 'react-dom';
import { describe, expect, test, vi } from 'vitest';
import {
  advanceBeat,
  confirmTestDeposit,
  createStore,
  getFinalChoice,
  getPhoneActions,
  setLanguage,
  type Action,
  type EngineState,
  type EngineStore,
} from '../../engine';
import { reachAct3, reachBeat4 } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { vi as viText } from '../../locales/vi';
import { createDroppingStore } from '../../presentation/__fixtures__/DroppingStore';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { SEQUENCES } from '../../presentation/sequences';
import { PresentationProvider } from './hooks';
import { PhoneActionButtons } from './PhoneActionButtons';
import { FLASHBACK_UI_KEYS } from './uiKeys';

type Setup = ReturnType<typeof setUp>;

/** A real store (or a wrapper over one), the real channel and controller, a FakeClock. */
function setUp(from: EngineState, options: { dropChoose?: boolean; language?: 'VI' | 'EN' } = {}) {
  const inner = createStore(from);
  const dropping = options.dropChoose === true ? createDroppingStore(inner) : null;
  const store: EngineStore = dropping ?? inner;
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
  store.dispatch(setLanguage(options.language ?? 'EN'));
  return { store, inner, dropping, channel, controller, clock };
}

function mount(setup: Setup) {
  return render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <PhoneActionButtons />
    </PresentationProvider>,
  );
}

/** Records every Action dispatched through the store from now on. */
function recordDispatches(store: EngineStore): Action[] {
  const seen: Action[] = [];
  const original = store.dispatch.bind(store);
  vi.spyOn(store, 'dispatch').mockImplementation((action) => {
    seen.push(action);
    original(action);
  });
  return seen;
}

const chooses = (actions: readonly Action[]) => actions.filter((action) => action.type === 'CHOOSE');
const buttons = () => screen.queryAllByTestId('phone-action') as HTMLButtonElement[];
const button = (phoneAction: string) => {
  const found = buttons().find((node) => node.getAttribute('data-phone-action') === phoneAction);
  if (found === undefined) throw new Error(`no ${phoneAction} button`);
  return found;
};

describe('PhoneActionButtons rendering', () => {
  test('renders the entries of getPhoneActions in the order returned, with label and full caption as Evidence_Text', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    const entries = getPhoneActions(setup.store.getState())?.actions ?? [];
    expect(entries).toHaveLength(3);
    expect(buttons().map((node) => node.getAttribute('data-phone-action'))).toEqual(
      entries.map((entry) => entry.phoneAction),
    );
    const labels = screen.getAllByTestId('phone-action-label');
    expect(labels.map((node) => node.textContent)).toEqual([
      uiEn[FLASHBACK_UI_KEYS.phoneTransfer],
      uiEn[FLASHBACK_UI_KEYS.phoneDecline],
      uiEn[FLASHBACK_UI_KEYS.phoneAnswer],
    ]);
    const captions = screen.getAllByTestId('phone-action-caption');
    expect(captions.map((node) => node.textContent)).toEqual(entries.map((entry) => en[entry.captionKey]));
    for (const node of [...labels, ...captions]) expect(node.hasAttribute('data-evidence')).toBe(true);
    // Each caption describes its own button.
    buttons().forEach((node, index) => {
      expect(node.getAttribute('aria-describedby')).toBe(captions[index]?.id);
      expect(node.contains(captions[index] ?? null)).toBe(false);
    });
    expect(screen.getByRole('group', { name: uiEn[FLASHBACK_UI_KEYS.regionPhoneActions] })).toBeTruthy();
  });

  test('captions and labels follow the Language', () => {
    const setup = setUp(reachBeat4(true), { language: 'VI' });
    mount(setup);
    const entries = getPhoneActions(setup.store.getState())?.actions ?? [];
    expect(screen.getAllByTestId('phone-action-caption').map((node) => node.textContent)).toEqual(
      entries.map((entry) => viText[entry.captionKey]),
    );
  });

  test('renders nothing outside Beat 4', () => {
    const setup = setUp(reachAct3());
    const { container } = mount(setup);
    expect(container.firstChild).toBeNull();
  });
});

describe('PhoneActionButtons enabled state', () => {
  test('disabled until the Engine reports enabled; a click on a disabled button dispatches nothing', () => {
    // Beat 3, then Beat 4 through the play path, so the controller runs the sequence.
    const store = createStore(reachAct3());
    store.dispatch(confirmTestDeposit());
    store.dispatch(advanceBeat());
    store.dispatch(advanceBeat());
    const setup = setUp(store.getState());
    act(() => setup.store.dispatch(advanceBeat()));
    mount(setup);
    const seen = recordDispatches(setup.store);
    const settledAt = SEQUENCES.beat4.steps.find((step) => step.id === 'settled')?.atMs ?? 0;
    expect(buttons()).toHaveLength(3);
    act(() => setup.clock.advance(settledAt - 1));
    expect(getPhoneActions(setup.store.getState())?.enabled).toBe(false);
    for (const node of buttons()) {
      expect(node.disabled).toBe(true);
      fireEvent.click(node, { detail: 1 });
      fireEvent.keyDown(node, { key: 'Enter' });
    }
    expect(seen).toEqual([]);
    act(() => setup.clock.advance(1));
    // The controller's report is the only dispatch, and only then are the buttons enabled.
    expect(seen.map((action) => action.type)).toEqual(['REPORT_BEAT4_PRESENTED']);
    expect(getPhoneActions(setup.store.getState())?.enabled).toBe(true);
    for (const node of buttons()) expect(node.disabled).toBe(false);
  });
});

describe('PhoneActionButtons activation', () => {
  test('a click disables all three in the same event and dispatches one choose with the listed phoneAction', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    const seen: Action[] = [];
    const disabledDuringChoose: boolean[][] = [];
    const inFlightDuringChoose: boolean[] = [];
    const original = setup.store.dispatch.bind(setup.store);
    vi.spyOn(setup.store, 'dispatch').mockImplementation((action) => {
      seen.push(action);
      if (action.type === 'CHOOSE') {
        inFlightDuringChoose.push(setup.controller.choiceGate.getSnapshot().inFlight);
        // Commit what React scheduled so far in this event: the lock's render.
        flushSync(() => {});
        disabledDuringChoose.push(buttons().map((node) => node.disabled));
        // A second activation inside the same event reaches nothing.
        fireEvent.click(button('ANSWER'), { detail: 1 });
      }
      original(action);
    });
    fireEvent.click(button('DECLINE'), { detail: 1 });
    expect(chooses(seen)).toEqual([{ type: 'CHOOSE', phoneAction: 'DECLINE' }]);
    expect(inFlightDuringChoose).toEqual([true]);
    expect(disabledDuringChoose).toEqual([[true, true, true]]);
    expect(getFinalChoice(setup.store.getState())).not.toBeNull();
  });

  test('a detail 2 click dispatches nothing and leaves the buttons enabled', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    const seen = recordDispatches(setup.store);
    fireEvent.click(button('TRANSFER'), { detail: 2 });
    fireEvent.click(button('ANSWER'), { detail: 3 });
    expect(seen).toEqual([]);
    for (const node of buttons()) expect(node.disabled).toBe(false);
  });

  test.each([
    ['Enter', 'Enter'],
    ['Space', ' '],
  ])('a %s key event with repeat dispatches nothing and is prevented', (_name, key) => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    const seen = recordDispatches(setup.store);
    const node = button('ANSWER');
    node.focus();
    const notPrevented = fireEvent.keyDown(node, { key, repeat: true });
    expect(notPrevented).toBe(false);
    expect(seen).toEqual([]);
    expect(getFinalChoice(setup.store.getState())).toBeNull();
  });

  test.each([
    ['Enter', 'Enter'],
    ['Space', ' '],
  ])('one %s press reaches the gate once, as a key event', (_name, key) => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    const activate = vi.spyOn(setup.controller.choiceGate, 'activate');
    const seen = recordDispatches(setup.store);
    const node = button('ANSWER');
    node.focus();
    expect(fireEvent.keyDown(node, { key })).toBe(false);
    // The press ends with a keyup; the browser would turn a Space keyup into a click.
    fireEvent.keyUp(node, { key });
    expect(activate).toHaveBeenCalledTimes(1);
    expect(activate).toHaveBeenCalledWith('ANSWER', { kind: 'key', repeat: false });
    expect(chooses(seen)).toEqual([{ type: 'CHOOSE', phoneAction: 'ANSWER' }]);
  });

  test('a Space keyup is prevented, so the browser synthesizes no click', () => {
    const setup = setUp(reachBeat4(true), { dropChoose: true });
    mount(setup);
    expect(fireEvent.keyUp(button('TRANSFER'), { key: ' ' })).toBe(false);
    expect(fireEvent.keyUp(button('TRANSFER'), { key: 'Enter' })).toBe(true);
  });

  test('each button passes the phoneAction value getPhoneActions listed for it', () => {
    // CHOOSE is dropped, so each button can be activated in turn.
    const setup = setUp(reachBeat4(true), { dropChoose: true });
    mount(setup);
    const activate = vi.spyOn(setup.controller.choiceGate, 'activate');
    const listed = (getPhoneActions(setup.store.getState())?.actions ?? []).map((entry) => entry.phoneAction);
    for (const node of buttons()) fireEvent.click(node, { detail: 1 });
    expect(activate.mock.calls.map(([phoneAction]) => phoneAction)).toEqual(listed);
    expect(setup.dropping?.dropped.map((action) => action.phoneAction)).toEqual(listed);
  });

  test('buttons are removed after a Final_Choice and stay removed after a Language change', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    fireEvent.click(button('TRANSFER'), { detail: 1 });
    expect(getFinalChoice(setup.store.getState())).not.toBeNull();
    expect(buttons()).toEqual([]);
    expect(screen.queryByTestId('phone-actions')).toBeNull();
    act(() => setup.store.dispatch(setLanguage('VI')));
    expect(buttons()).toEqual([]);
  });

  test('with DroppingStore the buttons come back enabled and nothing more is sent', () => {
    const setup = setUp(reachBeat4(true), { dropChoose: true });
    mount(setup);
    fireEvent.click(button('TRANSFER'), { detail: 1 });
    expect(setup.dropping?.dropped).toHaveLength(1);
    expect(getFinalChoice(setup.store.getState())).toBeNull();
    expect(setup.controller.choiceGate.getSnapshot().inFlight).toBe(false);
    expect(buttons()).toHaveLength(3);
    for (const node of buttons()) expect(node.disabled).toBe(false);
    act(() => setup.clock.advance(60_000));
    expect(setup.dropping?.dropped).toHaveLength(1);
    // A new activation is a new attempt.
    fireEvent.click(button('ANSWER'), { detail: 1 });
    expect(setup.dropping?.dropped.map((action) => action.phoneAction)).toEqual(['TRANSFER', 'ANSWER']);
  });
});
