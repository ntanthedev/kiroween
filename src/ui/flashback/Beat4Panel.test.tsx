import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  advanceBeat,
  confirmTestDeposit,
  createStore,
  getBeatContentKeys,
  getClockLabel,
  getPhoneActions,
  setLanguage,
  setReduceEffects,
  type Action,
  type EngineState,
  type EngineStore,
} from '../../engine';
import { reachAct3, reachBeat4 } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { vi as viText } from '../../locales/vi';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { SEQUENCES } from '../../presentation/sequences';
import { Act3Hud } from './Act3Hud';
import { Beat4Panel } from './Beat4Panel';
import { PresentationProvider } from './hooks';
import { FLASHBACK_UI_KEYS } from './uiKeys';

type Setup = ReturnType<typeof setUp>;

function setUp(from: EngineState, language: 'VI' | 'EN' = 'EN') {
  const store = createStore(from);
  const { channel, writers } = createInteractionChannel(store);
  const clock = createFakeClock();
  const audio = createFakeAudio(clock);
  const controller = createPresentationController({
    store,
    contract: channel.presentationContract,
    pause: channel.pause,
    pressure: writers.pressure,
    step: writers.step,
    clock,
    audio,
  });
  store.dispatch(setLanguage(language));
  return { store, channel, controller, clock, audio };
}

/** Beat 3 through the play path, so the next `advanceBeat()` starts the Beat 4 sequence. */
function beat3(): EngineState {
  const store = createStore(reachAct3());
  store.dispatch(confirmTestDeposit());
  store.dispatch(advanceBeat());
  store.dispatch(advanceBeat());
  return store.getState();
}

/** Beat 4 entered while the controller runs: the sequence is at its start. */
function enterBeat4(language: 'VI' | 'EN' = 'EN'): Setup {
  const setup = setUp(beat3(), language);
  setup.store.dispatch(advanceBeat());
  return setup;
}

function mount(setup: Setup, withHud = false) {
  return render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      {withHud ? <Act3Hud /> : null}
      <Beat4Panel />
    </PresentationProvider>,
  );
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

const at = (id: string): number => {
  const step = SEQUENCES.beat4.steps.find((candidate) => candidate.id === id);
  if (step === undefined) throw new Error(`no beat4 step ${id}`);
  return step.atMs;
};
const messages = () => screen.queryAllByTestId('beat4-message').map((node) => node.textContent);
const call = () => screen.queryByTestId('beat4-call');
const buttons = () => screen.queryAllByTestId('phone-action') as HTMLButtonElement[];
const OFFICER = en['beat.4.officerMessage'];
const FOLLOW1 = uiEn[FLASHBACK_UI_KEYS.beat4Followup1];
const FOLLOW2 = uiEn[FLASHBACK_UI_KEYS.beat4Followup2];
const CALL = en['beat.4.incomingCall'];

describe('Beat4Panel message sequence', () => {
  test('items appear in order by step and not before', () => {
    const setup = enterBeat4();
    mount(setup);
    // `enter`: the chat window is open, no message yet, the buttons shown and disabled.
    expect(screen.getByTestId('beat4-thread-title').textContent).toBe(uiEn[FLASHBACK_UI_KEYS.beat4Thread]);
    expect(messages()).toEqual([]);
    expect(call()).toBeNull();
    expect(buttons()).toHaveLength(3);
    const checkpoints: [number, (string | undefined)[], boolean][] = [
      [at('officer') - 1, [], false],
      [at('officer'), [OFFICER], false],
      [at('follow1') - 1, [OFFICER], false],
      [at('follow1'), [OFFICER, FOLLOW1], false],
      [at('follow2') - 1, [OFFICER, FOLLOW1], false],
      [at('follow2'), [OFFICER, FOLLOW1, FOLLOW2], false],
      [at('call') - 1, [OFFICER, FOLLOW1, FOLLOW2], false],
      [at('call'), [OFFICER, FOLLOW1, FOLLOW2], true],
    ];
    let now = 0;
    for (const [time, expected, callShown] of checkpoints) {
      act(() => setup.clock.advance(time - now));
      now = time;
      expect(messages()).toEqual(expected);
      expect(call() !== null).toBe(callShown);
      for (const node of buttons()) expect(node.disabled).toBe(true);
    }
    expect(call()?.textContent).toBe(CALL);
    act(() => setup.clock.advance(at('settled') - now));
    expect(getPhoneActions(setup.store.getState())?.enabled).toBe(true);
    for (const node of buttons()) expect(node.disabled).toBe(false);
  });

  test('a later message is added after the earlier ones and never replaces one', () => {
    const setup = enterBeat4();
    mount(setup);
    act(() => setup.clock.advance(at('officer')));
    const officer = screen.getByTestId('beat4-message');
    act(() => setup.clock.advance(at('settled') - at('officer')));
    const list = screen.getByTestId('beat4-messages');
    expect(list.firstElementChild).toBe(officer);
    expect(officer.textContent).toBe(OFFICER);
    // The call and the buttons sit outside the message list, after it.
    const thread = screen.getByTestId('beat4-thread');
    const callNode = call();
    expect(callNode).not.toBeNull();
    expect(thread.contains(callNode)).toBe(false);
    for (const node of [callNode, screen.getByTestId('phone-actions')]) {
      expect(thread.compareDocumentPosition(node as Node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  test('every text is Evidence_Text, shown once, with no explanation line and no Continue', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    const panel = screen.getByTestId('beat-panel');
    const texts = [...panel.querySelectorAll('[data-evidence]')].map((node) => node.textContent);
    expect(texts).toEqual(expect.arrayContaining([OFFICER, FOLLOW1, FOLLOW2, CALL]));
    expect(new Set(texts).size).toBe(texts.length);
    for (const node of screen.getAllByTestId('beat4-message')) expect(node.hasAttribute('data-evidence')).toBe(true);
    expect(call()?.hasAttribute('data-evidence')).toBe(true);
    expect(getBeatContentKeys(setup.store.getState())?.explanationKey).toBeNull();
    expect(screen.queryByTestId('beat-explanation')).toBeNull();
    expect(screen.queryByTestId('continue')).toBeNull();
  });

  test('the officer appears only as text messages and Minh is the only call', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    expect(screen.getAllByTestId('beat4-call')).toHaveLength(1);
    const thread = screen.getByTestId('beat4-thread');
    expect(thread.querySelector('[data-testid="beat4-call"]')).toBeNull();
    expect(thread.querySelectorAll('button')).toHaveLength(0);
  });

  test('text follows the Language', () => {
    const setup = setUp(reachBeat4(true), 'VI');
    mount(setup);
    expect(messages()).toEqual([
      viText['beat.4.officerMessage'],
      uiVi[FLASHBACK_UI_KEYS.beat4Followup1],
      uiVi[FLASHBACK_UI_KEYS.beat4Followup2],
    ]);
    expect(call()?.textContent).toBe(viText['beat.4.incomingCall']);
    expect(screen.getByTestId('beat4-thread-title').textContent).toBe(uiVi[FLASHBACK_UI_KEYS.beat4Thread]);
  });

  test('the HUD reads 23:15 and the Decision Stage while Beat 4 shows', () => {
    const setup = enterBeat4();
    mount(setup, true);
    const clockKey = getClockLabel(setup.store.getState());
    expect(clockKey).not.toBeNull();
    expect(screen.getByTestId('hud-clock').textContent).toBe('23:15');
    expect(screen.getByTestId('hud-objective').textContent).toBe(en['hud.stage.decision.objective']);
    expect(screen.getByTestId('hud-question').textContent).toBe(en['hud.stage.decision.question']);
  });
});

describe('Beat4Panel focus', () => {
  test('default focus is the thread region; Enter and Space there dispatch nothing', () => {
    const setup = setUp(reachBeat4(true));
    mount(setup);
    const thread = screen.getByTestId('beat4-thread');
    expect(document.activeElement).toBe(thread);
    expect(thread.getAttribute('tabindex')).toBe('-1');
    expect(thread.getAttribute('aria-label')).toBe(uiEn[FLASHBACK_UI_KEYS.regionThread]);
    for (const node of buttons()) expect(document.activeElement).not.toBe(node);
    const seen = recordDispatches(setup.store);
    fireEvent.keyDown(thread, { key: 'Enter' });
    fireEvent.keyUp(thread, { key: 'Enter' });
    fireEvent.keyDown(thread, { key: ' ' });
    fireEvent.keyUp(thread, { key: ' ' });
    fireEvent.keyDown(thread, { key: 'Enter', repeat: true });
    expect(seen).toEqual([]);
    expect(buttons()).toHaveLength(3);
  });

  test('focus lands on the thread region when Beat 4 starts', () => {
    const setup = setUp(beat3());
    mount(setup);
    expect(screen.queryByTestId('beat4-thread')).toBeNull();
    act(() => setup.store.dispatch(advanceBeat()));
    expect(document.activeElement).toBe(screen.getByTestId('beat4-thread'));
  });
});

describe('Beat4Panel mount with enabled true (R9.10)', () => {
  test('shows every item at once, starts no step, plays no sound and dispatches no report', () => {
    const setup = setUp(reachBeat4(true));
    const seen = recordDispatches(setup.store);
    const pendingBefore = setup.clock.pendingCount;
    const soundsBefore = setup.audio.calls.length;
    mount(setup);
    expect(messages()).toEqual([OFFICER, FOLLOW1, FOLLOW2]);
    expect(call()?.textContent).toBe(CALL);
    for (const node of buttons()) expect(node.disabled).toBe(false);
    expect(seen).toEqual([]);
    expect(setup.clock.pendingCount).toBe(pendingBefore);
    expect(setup.audio.calls.length).toBe(soundsBefore);
    act(() => setup.clock.advance(60_000));
    expect(seen).toEqual([]);
  });

  test('a remount after the sequence ran shows the same items at once and dispatches nothing', () => {
    const setup = enterBeat4();
    const first = mount(setup);
    act(() => setup.clock.advance(at('settled')));
    expect(getPhoneActions(setup.store.getState())?.enabled).toBe(true);
    first.unmount();
    const seen = recordDispatches(setup.store);
    const soundsBefore = setup.audio.calls.length;
    mount(setup);
    expect(messages()).toEqual([OFFICER, FOLLOW1, FOLLOW2]);
    expect(call()).not.toBeNull();
    expect(seen).toEqual([]);
    expect(setup.audio.calls.length).toBe(soundsBefore);
  });
});

describe('Beat4Panel message arrival motion (12.3)', () => {
  test('marks each officer message and Minh call only at its own step, and never replays on remount', () => {
    const setup = enterBeat4();
    const first = mount(setup);

    // officer (600 ms)
    act(() => setup.clock.advance(at('officer')));
    const atOfficer = screen.getAllByTestId('beat4-message');
    expect(atOfficer[0]!.getAttribute('data-arrival')).toBe('active');
    expect(atOfficer[0]!.getAttribute('data-variant')).toBe('full');

    // follow1 (2200 ms)
    act(() => setup.clock.advance(at('follow1') - at('officer')));
    const atFollow1 = screen.getAllByTestId('beat4-message');
    expect(atFollow1[0]!.getAttribute('data-arrival')).toBeNull();
    expect(atFollow1[1]!.getAttribute('data-arrival')).toBe('active');

    // Remount mid-sequence at follow1 replays no arrival on already shown items.
    first.unmount();
    mount(setup);
    for (const node of screen.getAllByTestId('beat4-message')) {
      expect(node.getAttribute('data-arrival')).toBeNull();
      expect(node.classList.contains('message-arrival--motion')).toBe(false);
    }

    // follow2 (3800 ms) arrives fresh after the remount.
    act(() => setup.clock.advance(at('follow2') - at('follow1')));
    const atFollow2 = screen.getAllByTestId('beat4-message');
    expect(atFollow2[2]!.getAttribute('data-arrival')).toBe('active');
    expect(atFollow2[2]!.getAttribute('data-variant')).toBe('full');

    // call (5400 ms) arrives; follow2 clears.
    act(() => setup.clock.advance(at('call') - at('follow2')));
    expect(screen.getAllByTestId('beat4-message')[2]!.getAttribute('data-arrival')).toBeNull();
    expect(call()?.getAttribute('data-arrival')).toBe('active');
    expect(call()?.getAttribute('data-variant')).toBe('full');

    // settled (6000 ms, done): call clears.
    act(() => setup.clock.advance(at('settled') - at('call')));
    expect(call()?.getAttribute('data-arrival')).toBeNull();
  });

  test('adoption with enabled true plays no arrival on any item', () => {
    const adopted = setUp(reachBeat4(true));
    mount(adopted);
    for (const node of screen.getAllByTestId('beat4-message')) {
      expect(node.getAttribute('data-arrival')).toBeNull();
    }
    expect(screen.getByTestId('beat4-call').getAttribute('data-arrival')).toBeNull();
  });

  test('under Reduce effects shows motionless highlight with no motion class', () => {
    const setup = enterBeat4();
    setup.store.dispatch(setReduceEffects(true));
    mount(setup);
    act(() => setup.clock.advance(at('officer')));
    const officer = screen.getByTestId('beat4-message');
    expect(officer.getAttribute('data-arrival')).toBe('active');
    expect(officer.getAttribute('data-variant')).toBe('still');
    expect(officer.classList.contains('message-arrival--highlight')).toBe(true);
    expect(officer.classList.contains('message-arrival--motion')).toBe(false);
  });
});
