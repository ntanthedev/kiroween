// The Beat 4 state table, cell by cell, for the rows that need no sound (task
// 4.6; design "Beat 4 states" and "Testing Strategy", DD-14; R5.3, R9.10,
// R9.11, R9.14, R9.15, R10.4, R10.5, R10.11, R17.1, R17.4, R18.6, R20.2,
// R22.12). The three states are `running`, `done` and `chosen`; the rows are
// on screen, buttons, remount, Pause, held Enter, Restart, Language change and
// Reduce effects. The sound row is task 9.3. Every test runs the real Engine
// store, the real Interaction_Channel, the real controller and the real
// `Act3Screens`, with `FakeClock` only. A remount is an unmount and a mount of
// the screens over the same controller.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  advanceBeat,
  confirmRestart,
  confirmTestDeposit,
  createStore,
  getFinalChoice,
  getPhase,
  getPhoneActions,
  getRunIdentity,
  requestRestart,
  setLanguage,
  setReduceEffects,
  type Action,
  type EngineState,
  type EngineStore,
} from '../../engine';
import { applyAll, reachAct3, reachBeat4, reachConsequence } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import type { StepRef } from '../../interaction/presentationContract';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { vi as viText } from '../../locales/vi';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { SEQUENCES } from '../../presentation/sequences';
import { Act3Screens } from './Act3Screens';
import { PresentationProvider } from './hooks';
import { FLASHBACK_UI_KEYS } from './uiKeys';

/** An Engine_Store over a real one that keeps the Actions `drop` names from the Engine. */
function createFilteringStore(inner: EngineStore, drop: (action: Action) => boolean): EngineStore {
  return {
    getState: () => inner.getState(),
    dispatch(action) {
      if (drop(action)) return;
      inner.dispatch(action);
    },
    subscribe: (listener) => inner.subscribe(listener),
    subscribeEvents: (listener) => inner.subscribeEvents(listener),
  };
}

type SetupOptions = {
  /** Actions for which this returns true never reach the Engine. */
  readonly drop?: (action: Action) => boolean;
};

/** A real store, channel and controller as the Composition_Root wires them, with every step write recorded. */
function setUp(from: EngineState, options: SetupOptions = {}) {
  const inner = createStore(from);
  const store: EngineStore = options.drop === undefined ? inner : createFilteringStore(inner, options.drop);
  const { channel, writers } = createInteractionChannel(store);
  const clock = createFakeClock();
  const stepWrites: { runId: number; ref: StepRef | null }[] = [];
  const controller = createPresentationController({
    store,
    contract: channel.presentationContract,
    pause: channel.pause,
    pressure: writers.pressure,
    step: {
      set(runId, ref) {
        stepWrites.push({ runId, ref });
        writers.step.set(runId, ref);
      },
    },
    clock,
    audio: createFakeAudio(clock),
  });
  store.dispatch(setLanguage('EN'));
  return { store, channel, controller, clock, stepWrites };
}
type Setup = ReturnType<typeof setUp>;

/** Beat 3 reached through the play path, so the next `advanceBeat()` starts the Beat 4 sequence. */
const BEAT3: EngineState = applyAll(reachAct3(), [confirmTestDeposit(), advanceBeat(), advanceBeat()]).state;

/** The Beat 4 sequence is at its start (`enter`) and the controller runs it. */
function enterBeat4(options: SetupOptions = {}): Setup {
  const setup = setUp(BEAT3, options);
  setup.store.dispatch(advanceBeat());
  return setup;
}

function mount(setup: Setup) {
  return render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <Act3Screens />
    </PresentationProvider>,
  );
}

/** Unmounts the screens and mounts them again over the same controller. */
function remount(setup: Setup, mounted: ReturnType<typeof mount>) {
  mounted.unmount();
  expect(screen.queryByTestId('act3-screen')).toBeNull();
  return mount(setup);
}

function recordDispatches(store: EngineStore): Action[] {
  const seen: Action[] = [];
  const original = store.dispatch.bind(store);
  vi.spyOn(store, 'dispatch').mockImplementation((action) => {
    seen.push(action);
    original(action);
  });
  return seen;
}

const stepAt = (id: string): number => {
  const step = SEQUENCES.beat4.steps.find((candidate) => candidate.id === id);
  if (step === undefined) throw new Error(`no beat4 step ${id}`);
  return step.atMs;
};
const SETTLED = stepAt('settled');

const advance = (setup: Setup, ms: number) => act(() => setup.clock.advance(ms));
const openPause = (setup: Setup) => act(() => setup.controller.pause.open());
const closePause = (setup: Setup) => act(() => setup.controller.pause.close());
const dispatch = (setup: Setup, action: Action) => act(() => setup.store.dispatch(action));
const restartFromPauseMenu = (setup: Setup) => {
  openPause(setup);
  dispatch(setup, requestRestart());
  dispatch(setup, confirmRestart());
  if (setup.channel.presentationContract.getPauseOpen()) closePause(setup);
};

const types = (actions: readonly Action[]) => actions.map((action) => action.type);
const reports = (actions: readonly Action[]) => actions.filter((action) => action.type === 'REPORT_BEAT4_PRESENTED');
const chooses = (actions: readonly Action[]) => actions.filter((action) => action.type === 'CHOOSE');
const dropFirstReports = (count: number): ((action: Action) => boolean) => {
  let left = count;
  return (action) => {
    if (action.type !== 'REPORT_BEAT4_PRESENTED' || left === 0) return false;
    left -= 1;
    return true;
  };
};

const messages = () => screen.queryAllByTestId('beat4-message').map((node) => node.textContent);
const messageNodes = () => screen.queryAllByTestId('beat4-message');
const call = () => screen.queryByTestId('beat4-call');
const thread = () => screen.getByTestId('beat4-thread');
const buttons = () => screen.queryAllByTestId('phone-action') as HTMLButtonElement[];
const button = (phoneAction: string) => {
  const found = buttons().find((node) => node.getAttribute('data-phone-action') === phoneAction);
  if (found === undefined) throw new Error(`no ${phoneAction} button`);
  return found;
};
const root = () => screen.getByTestId('act3-screen');
/** What the screen root mirrors of the stored step. */
const marks = () => ({
  screen: root().getAttribute('data-screen'),
  beat: root().getAttribute('data-beat'),
  kind: root().getAttribute('data-step-kind'),
  index: root().getAttribute('data-step-index'),
  status: root().getAttribute('data-step-status'),
});
const enabled = (setup: Setup) => getPhoneActions(setup.store.getState())?.enabled === true;

const OFFICER = en['beat.4.officerMessage'];
const CALL = en['beat.4.incomingCall'];
const FOLLOW1 = uiEn[FLASHBACK_UI_KEYS.beat4Followup1];
const FOLLOW2 = uiEn[FLASHBACK_UI_KEYS.beat4Followup2];
const ALL_EN = [OFFICER, FOLLOW1, FOLLOW2];
const ALL_VI = [
  viText['beat.4.officerMessage'],
  uiVi[FLASHBACK_UI_KEYS.beat4Followup1],
  uiVi[FLASHBACK_UI_KEYS.beat4Followup2],
];
const click = { detail: 1 } as const;

describe('Beat 4 state running: on screen', () => {
  test('shows the items whose step is reached, the HUD clock and the buttons disabled', () => {
    const setup = enterBeat4();
    mount(setup);
    expect(marks()).toMatchObject({ screen: 'beat', beat: '4', kind: 'beat4', index: '0', status: 'running' });
    expect(screen.getByTestId('hud-clock').textContent).toBe('23:15');
    expect(messages()).toEqual([]);
    expect(call()).toBeNull();
    expect(buttons()).toHaveLength(3);
    const checkpoints: [number, (string | undefined)[], boolean][] = [
      [stepAt('officer'), [OFFICER], false],
      [stepAt('follow1'), [OFFICER, FOLLOW1], false],
      [stepAt('follow2'), ALL_EN, false],
      [stepAt('call'), ALL_EN, true],
    ];
    let now = 0;
    for (const [time, expected, callShown] of checkpoints) {
      act(() => setup.clock.advance(time - now));
      now = time;
      expect(messages()).toEqual(expected);
      expect(call() !== null).toBe(callShown);
      expect(marks().status).toBe('running');
      expect(screen.getByTestId('hud-clock').textContent).toBe('23:15');
      for (const node of buttons()) expect(node.disabled).toBe(true);
    }
    expect(call()?.textContent).toBe(CALL);
  });
});

describe('Beat 4 state running: Phone_Action_Buttons', () => {
  test('are shown and disabled, and the gate refuses notEnabled for each', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, stepAt('call'));
    expect(buttons().map((node) => node.getAttribute('data-phone-action'))).toEqual(['TRANSFER', 'DECLINE', 'ANSWER']);
    for (const node of buttons()) expect(node.disabled).toBe(true);
    const seen = recordDispatches(setup.store);
    for (const phoneAction of ['TRANSFER', 'DECLINE', 'ANSWER'] as const) {
      expect(setup.controller.choiceGate.activate(phoneAction, { kind: 'click', detail: 1 })).toEqual({
        kind: 'refused',
        reason: 'notEnabled',
      });
    }
    for (const node of buttons()) fireEvent.click(node, click);
    expect(seen).toEqual([]);
    expect(getFinalChoice(setup.store.getState())).toBeNull();
  });
});

describe('Beat 4 state running: remount (R9.10)', () => {
  test('rebuilds the same items from { beat4, i, running }, replays no arrival and sends no report', () => {
    const setup = enterBeat4();
    const first = mount(setup);
    advance(setup, 2500);
    expect(messages()).toEqual([OFFICER, FOLLOW1]);
    const writes = setup.stepWrites.length;
    const seen = recordDispatches(setup.store);
    const second = remount(setup, first);
    expect(messages()).toEqual([OFFICER, FOLLOW1]);
    expect(call()).toBeNull();
    expect(marks()).toMatchObject({ kind: 'beat4', index: '2', status: 'running' });
    // The remount wrote no step and so replayed no `enter` or arrival.
    expect(setup.stepWrites).toHaveLength(writes);
    expect(setup.stepWrites.slice(writes)).toEqual([]);
    expect(seen).toEqual([]);
    // The sequencer went on in the controller: the next step arrives on time, once.
    advance(setup, stepAt('follow2') - 2500 - 1);
    expect(messages()).toEqual([OFFICER, FOLLOW1]);
    advance(setup, 1);
    expect(messages()).toEqual(ALL_EN);
    advance(setup, 60_000);
    expect(reports(seen)).toHaveLength(1);
    expect(setup.stepWrites.filter((write) => write.ref?.kind === 'beat4' && write.ref.index === -1)).toHaveLength(1);
    second.unmount();
  });
});

describe('Beat 4 state running: Pause opens, then closes (R5.3, R9.11)', () => {
  test('holds at step i, shows no item again on close and resumes with the remaining time', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, 2500);
    const shown = messageNodes();
    expect(messages()).toEqual([OFFICER, FOLLOW1]);
    const seen = recordDispatches(setup.store);
    openPause(setup);
    expect(marks()).toMatchObject({ kind: 'beat4', index: '2', status: 'held' });
    // However far the clock moves, nothing arrives while the pause is open.
    advance(setup, 20_000);
    expect(messages()).toEqual([OFFICER, FOLLOW1]);
    expect(call()).toBeNull();
    expect(marks()).toMatchObject({ index: '2', status: 'held' });
    for (const node of buttons()) expect(node.disabled).toBe(true);
    closePause(setup);
    expect(marks()).toMatchObject({ index: '2', status: 'running' });
    // The two items already shown are the same elements: nothing arrived again.
    expect(messageNodes()).toEqual(shown);
    // The pause came at 2500, after follow1 (2200) and before follow2 (3800): 1300 ms remain.
    advance(setup, stepAt('follow2') - 2500 - 1);
    expect(messages()).toEqual([OFFICER, FOLLOW1]);
    advance(setup, 1);
    expect(messages()).toEqual(ALL_EN);
    expect(messageNodes().slice(0, 2)).toEqual(shown);
    advance(setup, 60_000);
    expect(reports(seen)).toHaveLength(1);
    expect(enabled(setup)).toBe(true);
  });
});

describe('Beat 4 state running: held Enter', () => {
  test('focus is on the thread, disabled buttons take no focus and nothing is dispatched', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, stepAt('call'));
    expect(document.activeElement).toBe(thread());
    const seen = recordDispatches(setup.store);
    for (const node of buttons()) {
      node.focus();
      expect(document.activeElement).toBe(thread());
      fireEvent.keyDown(node, { key: 'Enter' });
      fireEvent.keyDown(node, { key: 'Enter', repeat: true });
      fireEvent.keyDown(node, { key: ' ', repeat: true });
    }
    fireEvent.keyDown(thread(), { key: 'Enter' });
    fireEvent.keyDown(thread(), { key: 'Enter', repeat: true });
    expect(seen).toEqual([]);
    expect(getFinalChoice(setup.store.getState())).toBeNull();
    expect(document.activeElement).toBe(thread());
  });
});

describe('Beat 4 state running: Restart confirmed from the Pause_Menu (R9.15, R17.4)', () => {
  test('cancels the sequencer, sends no report and writes no later step', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, 2500);
    const seen = recordDispatches(setup.store);
    restartFromPauseMenu(setup);
    expect(getPhase(setup.store.getState())).not.toBe('ACT3');
    expect(screen.queryByTestId('act3-screen')).toBeNull();
    expect(setup.clock.pendingCount).toBe(0);
    const writes = setup.stepWrites.length;
    seen.length = 0;
    advance(setup, 600_000);
    openPause(setup);
    closePause(setup);
    advance(setup, 600_000);
    expect(setup.stepWrites).toHaveLength(writes);
    expect(reports(seen)).toEqual([]);
    expect(seen).toEqual([]);
    expect(setup.channel.presentationContract.getStep(getRunIdentity(setup.store.getState()))).toBeNull();
  });

  test('a Restart confirmed while held is discarded, not resumed', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, 4000);
    openPause(setup);
    expect(marks().status).toBe('held');
    dispatch(setup, requestRestart());
    dispatch(setup, confirmRestart());
    const writes = setup.stepWrites.length;
    const seen = recordDispatches(setup.store);
    closePause(setup);
    advance(setup, 600_000);
    expect(setup.stepWrites).toHaveLength(writes);
    expect(reports(seen)).toEqual([]);
    expect(setup.clock.pendingCount).toBe(0);
  });
});

describe('Beat 4 state running: Language change (R20.2)', () => {
  test('re-renders the text and leaves step, timers, enabled state and focus unchanged', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, 2500);
    expect(messages()).toEqual([OFFICER, FOLLOW1]);
    const before = marks();
    const pending = setup.clock.pendingCount;
    const writes = setup.stepWrites.length;
    const focused = document.activeElement;
    expect(focused).toBe(thread());
    const seen = recordDispatches(setup.store);
    dispatch(setup, setLanguage('VI'));
    expect(messages()).toEqual([ALL_VI[0], ALL_VI[1]]);
    expect(screen.getAllByTestId('phone-action-label').map((node) => node.textContent)).toEqual([
      uiVi[FLASHBACK_UI_KEYS.phoneTransfer],
      uiVi[FLASHBACK_UI_KEYS.phoneDecline],
      uiVi[FLASHBACK_UI_KEYS.phoneAnswer],
    ]);
    expect(marks()).toEqual(before);
    expect(setup.clock.pendingCount).toBe(pending);
    expect(setup.stepWrites).toHaveLength(writes);
    expect(document.activeElement).toBe(focused);
    for (const node of buttons()) expect(node.disabled).toBe(true);
    expect(types(seen)).toEqual(['SET_LANGUAGE']);
    advance(setup, SETTLED - 2500);
    expect(messages()).toEqual(ALL_VI);
    expect(call()?.textContent).toBe(viText['beat.4.incomingCall']);
    expect(marks()).toMatchObject({ kind: 'beat4', index: '5', status: 'done' });
    expect(reports(seen)).toHaveLength(1);
  });
});

describe('Beat 4 state running: Reduce effects change (R18.6)', () => {
  test('leaves the exposed Beat and step, the timers and the items unchanged', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, 2500);
    const before = marks();
    const pending = setup.clock.pendingCount;
    const writes = setup.stepWrites.length;
    const seen = recordDispatches(setup.store);
    dispatch(setup, setReduceEffects(true));
    expect(marks()).toEqual(before);
    expect(setup.clock.pendingCount).toBe(pending);
    expect(setup.stepWrites).toHaveLength(writes);
    expect(messages()).toEqual([OFFICER, FOLLOW1]);
    expect(types(seen)).toEqual(['SET_REDUCE_EFFECTS']);
    advance(setup, SETTLED - 2500);
    expect(marks()).toMatchObject({ kind: 'beat4', index: '5', status: 'done' });
    dispatch(setup, setReduceEffects(false));
    expect(marks()).toMatchObject({ kind: 'beat4', index: '5', status: 'done' });
    expect(messages()).toEqual(ALL_EN);
    expect(reports(seen)).toHaveLength(1);
  });
});

describe('Beat 4 state done: on screen', () => {
  test('shows every item, and the buttons are enabled once the report is recorded', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    expect(marks()).toMatchObject({ kind: 'beat4', index: '5', status: 'done' });
    expect(messages()).toEqual(ALL_EN);
    expect(call()?.textContent).toBe(CALL);
    expect(screen.getByTestId('hud-clock').textContent).toBe('23:15');
    expect(enabled(setup)).toBe(true);
    for (const node of buttons()) expect(node.disabled).toBe(false);
  });

  test('a mount over Beat 4 with no step shows every item at once', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    expect(messages()).toEqual(ALL_EN);
    expect(call()?.textContent).toBe(CALL);
    expect(buttons()).toHaveLength(3);
  });
});

describe('Beat 4 state done: Phone_Action_Buttons', () => {
  test('are enabled while enabled is true and no lock is held, and disabled otherwise', () => {
    const setup = enterBeat4({ drop: dropFirstReports(1) });
    mount(setup);
    advance(setup, SETTLED);
    // The Engine did not record the report: enabled is false, so the buttons stay disabled.
    expect(enabled(setup)).toBe(false);
    for (const node of buttons()) expect(node.disabled).toBe(true);
    expect(setup.controller.choiceGate.activate('ANSWER', { kind: 'click', detail: 1 })).toEqual({
      kind: 'refused',
      reason: 'notEnabled',
    });
    // The retry on a pause close is recorded.
    openPause(setup);
    closePause(setup);
    expect(enabled(setup)).toBe(true);
    for (const node of buttons()) expect(node.disabled).toBe(false);
    expect(setup.controller.choiceGate.getSnapshot().inFlight).toBe(false);
  });

  test('one click disables all three through the lock and records one choice', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    const seen = recordDispatches(setup.store);
    fireEvent.click(button('DECLINE'), click);
    expect(chooses(seen)).toEqual([{ type: 'CHOOSE', phoneAction: 'DECLINE' }]);
    expect(getFinalChoice(setup.store.getState())).toBe('CHOICE_B');
    expect(setup.controller.choiceGate.getSnapshot().inFlight).toBe(true);
  });
});

describe('Beat 4 state done: remount (R9.10)', () => {
  test('shows every item at once, with no arrival step, no report and nothing replayed', () => {
    const setup = enterBeat4();
    const first = mount(setup);
    advance(setup, SETTLED);
    const writes = setup.stepWrites.length;
    const seen = recordDispatches(setup.store);
    const second = remount(setup, first);
    expect(marks()).toMatchObject({ kind: 'beat4', index: '5', status: 'done' });
    expect(messages()).toEqual(ALL_EN);
    expect(call()?.textContent).toBe(CALL);
    expect(enabled(setup)).toBe(true);
    for (const node of buttons()) expect(node.disabled).toBe(false);
    advance(setup, 600_000);
    expect(setup.stepWrites).toHaveLength(writes);
    expect(seen).toEqual([]);
    second.unmount();
  });

  test('a fresh controller over a presented Beat 4 shows every item at once and reports nothing', () => {
    const setup = setUp(reachBeat4(true));
    const seen = recordDispatches(setup.store);
    mount(setup);
    expect(messages()).toEqual(ALL_EN);
    expect(reports(seen)).toEqual([]);
    advance(setup, 600_000);
    expect(reports(seen)).toEqual([]);
  });
});

describe('Beat 4 state done: Pause opens, then closes (R9.6)', () => {
  test('with enabled true nothing changes on close and no report is sent', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    const shown = messageNodes();
    const seen = recordDispatches(setup.store);
    openPause(setup);
    expect(setup.controller.choiceGate.activate('ANSWER', { kind: 'click', detail: 1 })).toEqual({
      kind: 'refused',
      reason: 'paused',
    });
    closePause(setup);
    expect(messageNodes()).toEqual(shown);
    expect(messages()).toEqual(ALL_EN);
    expect(enabled(setup)).toBe(true);
    for (const node of buttons()) expect(node.disabled).toBe(false);
    expect(seen).toEqual([]);
  });

  test('with enabled false the close sends the retry, once per close, until the Engine records it', () => {
    const setup = enterBeat4({ drop: dropFirstReports(2) });
    mount(setup);
    advance(setup, SETTLED);
    const seen = recordDispatches(setup.store);
    expect(enabled(setup)).toBe(false);
    openPause(setup);
    expect(reports(seen)).toHaveLength(0);
    closePause(setup);
    expect(reports(seen)).toHaveLength(1);
    expect(enabled(setup)).toBe(false);
    for (const node of buttons()) expect(node.disabled).toBe(true);
    openPause(setup);
    closePause(setup);
    expect(reports(seen)).toHaveLength(2);
    expect(enabled(setup)).toBe(true);
    for (const node of buttons()) expect(node.disabled).toBe(false);
    openPause(setup);
    closePause(setup);
    expect(reports(seen)).toHaveLength(2);
    expect(messages()).toEqual(ALL_EN);
  });
});

describe('Beat 4 state done: held Enter (R10.4, R10.11)', () => {
  test('the first keydown is one activation and every keydown with repeat is prevented and refused', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    const node = button('ANSWER');
    node.focus();
    const seen = recordDispatches(setup.store);
    // The key was already held when the button gained focus: repeats only.
    expect(fireEvent.keyDown(node, { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(node, { key: ' ', repeat: true })).toBe(false);
    expect(seen).toEqual([]);
    expect(getFinalChoice(setup.store.getState())).toBeNull();
    // The press itself is one activation.
    expect(fireEvent.keyDown(node, { key: 'Enter' })).toBe(false);
    expect(chooses(seen)).toEqual([{ type: 'CHOOSE', phoneAction: 'ANSWER' }]);
    expect(getFinalChoice(setup.store.getState())).toBe('CHOICE_C');
    // The key stays held: the repeats reach nothing.
    fireEvent.keyDown(node, { key: 'Enter', repeat: true });
    fireEvent.keyDown(document.body, { key: 'Enter', repeat: true });
    fireEvent.keyDown(window, { key: 'Enter', repeat: true });
    expect(chooses(seen)).toHaveLength(1);
  });

  test('a choose the Engine did not record leaves the buttons enabled and the held key sends nothing more', () => {
    const setup = enterBeat4({ drop: (action) => action.type === 'CHOOSE' });
    mount(setup);
    advance(setup, SETTLED);
    const node = button('ANSWER');
    node.focus();
    const seen = recordDispatches(setup.store);
    fireEvent.keyDown(node, { key: 'Enter' });
    expect(chooses(seen)).toHaveLength(1);
    expect(getFinalChoice(setup.store.getState())).toBeNull();
    expect(setup.controller.choiceGate.getSnapshot().inFlight).toBe(false);
    expect(buttons()).toHaveLength(3);
    for (const other of buttons()) expect(other.disabled).toBe(false);
    // The key is still down: each repeat is prevented and sends nothing.
    for (let count = 0; count < 5; count += 1) {
      expect(fireEvent.keyDown(button('ANSWER'), { key: 'Enter', repeat: true })).toBe(false);
    }
    expect(chooses(seen)).toHaveLength(1);
    for (const other of buttons()) expect(other.disabled).toBe(false);
    // A new press is a new attempt.
    fireEvent.keyDown(button('TRANSFER'), { key: 'Enter' });
    expect(chooses(seen).map((action) => (action as { phoneAction: string }).phoneAction)).toEqual([
      'ANSWER',
      'TRANSFER',
    ]);
  });
});

describe('Beat 4 state done: Restart confirmed from the Pause_Menu (R17.4)', () => {
  test('clears the Beat 4 Run: no retry, no report and no step however far the clock advances', () => {
    const setup = enterBeat4({ drop: dropFirstReports(1) });
    mount(setup);
    advance(setup, SETTLED);
    expect(enabled(setup)).toBe(false);
    const seen = recordDispatches(setup.store);
    restartFromPauseMenu(setup);
    expect(screen.queryByTestId('act3-screen')).toBeNull();
    expect(setup.controller.choiceGate.getSnapshot().inFlight).toBe(false);
    expect(setup.clock.pendingCount).toBe(0);
    const writes = setup.stepWrites.length;
    seen.length = 0;
    openPause(setup);
    closePause(setup);
    advance(setup, 600_000);
    expect(reports(seen)).toEqual([]);
    expect(setup.stepWrites).toHaveLength(writes);
    expect(setup.channel.presentationContract.getStep(getRunIdentity(setup.store.getState()))).toBeNull();
  });
});

describe('Beat 4 state done: Language change (R20.2)', () => {
  test('the buttons keep their enabled state and focus, and the lock is untouched', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    const node = button('DECLINE');
    node.focus();
    const before = marks();
    const writes = setup.stepWrites.length;
    const seen = recordDispatches(setup.store);
    dispatch(setup, setLanguage('VI'));
    expect(button('DECLINE')).toBe(node);
    expect(document.activeElement).toBe(node);
    expect(node.textContent).toBe(uiVi[FLASHBACK_UI_KEYS.phoneDecline]);
    for (const other of buttons()) expect(other.disabled).toBe(false);
    expect(messages()).toEqual(ALL_VI);
    expect(marks()).toEqual(before);
    expect(setup.stepWrites).toHaveLength(writes);
    expect(setup.controller.choiceGate.getSnapshot().inFlight).toBe(false);
    expect(seen.map((action) => action.type)).toEqual(['SET_LANGUAGE']);
    // The lock is still free: the focused button records the choice.
    fireEvent.click(node, click);
    expect(getFinalChoice(setup.store.getState())).toBe('CHOICE_B');
  });

  test('a disabled button stays disabled across a Language change', () => {
    const setup = enterBeat4({ drop: dropFirstReports(1) });
    mount(setup);
    advance(setup, SETTLED);
    expect(enabled(setup)).toBe(false);
    dispatch(setup, setLanguage('VI'));
    for (const node of buttons()) expect(node.disabled).toBe(true);
    expect(messages()).toEqual(ALL_VI);
  });
});

describe('Beat 4 state done: Reduce effects change (R18.6)', () => {
  test('leaves the exposed Beat and step and the enabled buttons unchanged', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    const before = marks();
    const writes = setup.stepWrites.length;
    const seen = recordDispatches(setup.store);
    dispatch(setup, setReduceEffects(true));
    expect(marks()).toEqual(before);
    expect(setup.stepWrites).toHaveLength(writes);
    expect(messages()).toEqual(ALL_EN);
    for (const node of buttons()) expect(node.disabled).toBe(false);
    expect(seen.map((action) => action.type)).toEqual(['SET_REDUCE_EFFECTS']);
  });
});

describe('Beat 4 state chosen: on screen (R10.5)', () => {
  test('the Phone_Action_Buttons are gone and the Consequence screen takes over', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    fireEvent.click(button('TRANSFER'), click);
    expect(getFinalChoice(setup.store.getState())).toBe('CHOICE_A');
    expect(marks()).toMatchObject({ screen: 'consequence', kind: 'consequence', index: '0', status: 'running' });
    expect(screen.getByTestId('consequence-screen')).toBeTruthy();
    expect(buttons()).toEqual([]);
    expect(screen.queryByTestId('phone-actions')).toBeNull();
    expect(screen.queryByTestId('beat4-thread')).toBeNull();
    expect(screen.queryByTestId('beat-panel')).toBeNull();
  });
});

describe('Beat 4 state chosen: Phone_Action_Buttons', () => {
  test('stay removed for the Run and the gate refuses every activation', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    fireEvent.click(button('DECLINE'), click);
    advance(setup, 600_000);
    expect(buttons()).toEqual([]);
    const seen = recordDispatches(setup.store);
    for (const phoneAction of ['TRANSFER', 'DECLINE', 'ANSWER'] as const) {
      expect(setup.controller.choiceGate.activate(phoneAction, { kind: 'click', detail: 1 }).kind).toBe('refused');
    }
    expect(seen).toEqual([]);
  });

  test('a fresh controller over a recorded Final_Choice refuses and dispatches nothing', () => {
    const setup = setUp(reachConsequence('CHOICE_B'));
    mount(setup);
    const seen = recordDispatches(setup.store);
    expect(buttons()).toEqual([]);
    expect(setup.controller.choiceGate.activate('ANSWER', { kind: 'click', detail: 1 }).kind).toBe('refused');
    expect(seen).toEqual([]);
    expect(getFinalChoice(setup.store.getState())).toBe('CHOICE_B');
  });
});

describe('Beat 4 state chosen: remount', () => {
  test('shows the Consequence screen from the consequence step and no Beat 4 control', () => {
    const setup = enterBeat4();
    const first = mount(setup);
    advance(setup, SETTLED);
    fireEvent.click(button('ANSWER'), click);
    advance(setup, 500);
    const writes = setup.stepWrites.length;
    const seen = recordDispatches(setup.store);
    const second = remount(setup, first);
    expect(marks()).toMatchObject({ screen: 'consequence', kind: 'consequence' });
    expect(screen.getByTestId('consequence-screen')).toBeTruthy();
    expect(buttons()).toEqual([]);
    expect(screen.queryByTestId('beat4-thread')).toBeNull();
    expect(setup.stepWrites).toHaveLength(writes);
    expect(seen).toEqual([]);
    second.unmount();
  });

  test('a fresh controller shows the Consequence screen with its content from no step', () => {
    const setup = setUp(reachConsequence('CHOICE_A'));
    mount(setup);
    expect(marks()).toMatchObject({ screen: 'consequence', beat: null });
    expect(screen.getByTestId('consequence-screen')).toBeTruthy();
    expect(buttons()).toEqual([]);
    expect(screen.queryByTestId('beat4-thread')).toBeNull();
  });
});

describe('Beat 4 state chosen: Pause opens, then closes', () => {
  test('holds the consequence sequence and resumes it, with no Beat 4 control returning', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    fireEvent.click(button('ANSWER'), click);
    advance(setup, 500);
    const seen = recordDispatches(setup.store);
    openPause(setup);
    expect(marks()).toMatchObject({ screen: 'consequence', kind: 'consequence', status: 'held' });
    advance(setup, 60_000);
    expect(marks()).toMatchObject({ kind: 'consequence', index: '0', status: 'held' });
    closePause(setup);
    expect(marks()).toMatchObject({ screen: 'consequence', kind: 'consequence', status: 'running' });
    expect(buttons()).toEqual([]);
    expect(screen.queryByTestId('beat4-thread')).toBeNull();
    advance(setup, 60_000);
    expect(marks()).toMatchObject({ kind: 'consequence', status: 'done' });
    expect(reports(seen)).toEqual([]);
  });
});

describe('Beat 4 state chosen: held Enter', () => {
  test('there is no button to activate and a held Enter dispatches nothing', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    button('TRANSFER').focus();
    fireEvent.keyDown(button('TRANSFER'), { key: 'Enter' });
    expect(getFinalChoice(setup.store.getState())).toBe('CHOICE_A');
    const seen = recordDispatches(setup.store);
    for (const target of [document.body, document, window, root()]) {
      fireEvent.keyDown(target, { key: 'Enter' });
      fireEvent.keyDown(target, { key: 'Enter', repeat: true });
    }
    expect(seen).toEqual([]);
    expect(buttons()).toEqual([]);
  });
});

describe('Beat 4 state chosen: Restart confirmed from the Pause_Menu (R17.1)', () => {
  test('cancels the consequence sequence and clears the lock', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    fireEvent.click(button('ANSWER'), click);
    advance(setup, 500);
    expect(setup.controller.choiceGate.getSnapshot().inFlight).toBe(true);
    restartFromPauseMenu(setup);
    expect(screen.queryByTestId('act3-screen')).toBeNull();
    const writes = setup.stepWrites.length;
    const seen = recordDispatches(setup.store);
    advance(setup, 600_000);
    expect(setup.stepWrites).toHaveLength(writes);
    expect(setup.clock.pendingCount).toBe(0);
    expect(setup.controller.choiceGate.getSnapshot().inFlight).toBe(false);
    expect(seen).toEqual([]);
  });
});

describe('Beat 4 state chosen: Language change (R20.2)', () => {
  test('the same Consequence stays and no control returns to Beat 4', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    fireEvent.click(button('DECLINE'), click);
    advance(setup, 500);
    const before = marks();
    const writes = setup.stepWrites.length;
    const seen = recordDispatches(setup.store);
    dispatch(setup, setLanguage('VI'));
    expect(marks()).toEqual(before);
    expect(screen.getByTestId('consequence-screen')).toBeTruthy();
    expect(buttons()).toEqual([]);
    expect(screen.queryByTestId('beat4-thread')).toBeNull();
    expect(setup.stepWrites).toHaveLength(writes);
    expect(getFinalChoice(setup.store.getState())).toBe('CHOICE_B');
    expect(seen.map((action) => action.type)).toEqual(['SET_LANGUAGE']);
  });
});

describe('Beat 4 state chosen: Reduce effects change (R18.6)', () => {
  test('leaves the exposed Beat and step unchanged', () => {
    const setup = enterBeat4();
    mount(setup);
    advance(setup, SETTLED);
    fireEvent.click(button('ANSWER'), click);
    advance(setup, 500);
    const before = marks();
    dispatch(setup, setReduceEffects(true));
    expect(marks()).toEqual(before);
    expect(buttons()).toEqual([]);
  });
});
