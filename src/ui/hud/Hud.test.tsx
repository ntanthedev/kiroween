import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  createStore,
  getCurrentHint,
  getPhase,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  requestHint,
  setLanguage,
  type EngineEvent,
  type EngineStore,
} from '../../engine';
import {
  ACT1_PREFIX,
  freshEngineForTest,
  reachAct3,
  reachAllClues,
  reachAllSolved,
} from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { vi as viText } from '../../locales/vi';
import { UI_KEYS } from '../uiKeys';
import { CLUE_NOTICE_MS } from './ClueNotice';
import { HintPanel } from './HintPanel';
import { Hud } from './Hud';

/** A real store in ACT1 (English), a real channel with a fake native port, and a hand to feed events. */
function setUp() {
  const real = createStore(freshEngineForTest());
  const listeners = new Set<(event: EngineEvent) => void>();
  const store: EngineStore = {
    ...real,
    subscribeEvents: (listener) => {
      listeners.add(listener);
      const off = real.subscribeEvents(listener);
      return () => {
        listeners.delete(listener);
        off();
      };
    },
  };
  const port = { request: vi.fn<() => void>(), exit: vi.fn<() => void>() } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  for (const action of ACT1_PREFIX) store.dispatch(action);
  store.dispatch(setLanguage('EN'));
  expect(getPhase(store.getState())).toBe('ACT1');
  const emit = (event: EngineEvent) => act(() => listeners.forEach((l) => l(event)));
  return { store, channel, port, emit };
}

/** The input gate is 'room' only once nothing blocks it: the entry flag is clear by default. */
const lock = (channel: ReturnType<typeof setUp>['channel']) => {
  channel.pointerLock.request();
  channel.pointerLock.onLockChange(true);
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Hud counter', () => {
  test('shows the case title, the location and the counter from getHudHeader', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    expect(screen.getByTestId('hud-top-left').textContent).toContain(en['hud.location']);
    expect(screen.getByTestId('clue-counter').textContent).toBe('Clues found: 0/7');
  });

  test('reads 1/7 after CLUE_01 and does not count the same clue twice', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => store.dispatch(openObj01Closeup()));
    expect(screen.getByTestId('clue-counter').textContent).toBe('Clues found: 1/7');
    act(() => store.dispatch(openObj01Closeup()));
    expect(screen.getByTestId('clue-counter').textContent).toBe('Clues found: 1/7');
  });

  test('renders nothing outside ACT1 and ACT2', () => {
    const store = createStore(freshEngineForTest());
    const { channel } = createInteractionChannel(store);
    render(<Hud store={store} channel={channel} />);
    expect(screen.queryByTestId('hud')).toBeNull();
  });
});

describe('Clue_Notice', () => {
  test('appears once for the first collection and hides after 3 s', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => store.dispatch(openObj01Closeup()));
    expect(screen.getByTestId('clue-notice').textContent).toBe(`Clue found: ${en['clue.CLUE_01.title']}`);
    act(() => vi.advanceTimersByTime(CLUE_NOTICE_MS - 1));
    expect(screen.queryByTestId('clue-notice')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByTestId('clue-notice')).toBeNull();
    // Reopening collects nothing, so no second notice.
    act(() => store.dispatch(openObj01Closeup()));
    expect(screen.queryByTestId('clue-notice')).toBeNull();
  });

  test('a duplicate event id plays once, a stale run is ignored, a new id plays again', () => {
    const { store, channel, emit } = setUp();
    render(<Hud store={store} channel={channel} />);
    const runId = store.getState().run.runId;
    emit({ kind: 'CLUE_COLLECTED', clueId: 'CLUE_01', id: { runId, seq: 1 } });
    expect(screen.getByTestId('clue-notice').getAttribute('data-clue')).toBe('CLUE_01');
    act(() => vi.advanceTimersByTime(CLUE_NOTICE_MS));
    expect(screen.queryByTestId('clue-notice')).toBeNull();

    emit({ kind: 'CLUE_COLLECTED', clueId: 'CLUE_01', id: { runId, seq: 1 } });
    expect(screen.queryByTestId('clue-notice')).toBeNull();

    emit({ kind: 'CLUE_COLLECTED', clueId: 'CLUE_02', id: { runId: runId + 99, seq: 2 } });
    expect(screen.queryByTestId('clue-notice')).toBeNull();

    emit({ kind: 'CLUE_COLLECTED', clueId: 'CLUE_03', id: { runId, seq: 3 } });
    expect(screen.getByTestId('clue-notice').getAttribute('data-clue')).toBe('CLUE_03');
  });

  test('is cleared on unmount without a pending timer', () => {
    const { store, channel } = setUp();
    const { unmount } = render(<Hud store={store} channel={channel} />);
    act(() => store.dispatch(openObj01Closeup()));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Click_To_Continue and the crosshair', () => {
  test('shown while unlocked in Room_Mode, one request per click, hidden once locked', () => {
    const { store, channel, port } = setUp();
    render(<Hud store={store} channel={channel} />);
    const button = screen.getByTestId('click-to-continue');
    expect(button.textContent).toBe(uiEn[UI_KEYS.clickToContinue]);
    expect(screen.queryByTestId('crosshair')).toBeNull();

    fireEvent.click(button);
    fireEvent.click(button);
    expect(port.request).toHaveBeenCalledTimes(1);

    act(() => channel.pointerLock.onLockChange(true));
    expect(channel.pointerLock.get()).toBe('locked');
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
    expect(screen.getByTestId('crosshair')).toBeTruthy();
  });

  test('a refused lock shows no error text and keeps the button', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    fireEvent.click(screen.getByTestId('click-to-continue'));
    act(() => channel.pointerLock.onLockError());
    expect(channel.pointerLock.get()).toBe('unlocked');
    expect(screen.getByTestId('click-to-continue')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('hidden while an Overlay is open and while a transition plays', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => channel.overlay.set('OBJ_01'));
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
    act(() => channel.overlay.set(null));
    expect(screen.getByTestId('click-to-continue')).toBeTruthy();
    act(() => channel.transitionPlaying.set(true));
    expect(screen.queryByTestId('click-to-continue')).toBeNull();
  });

  test('the crosshair goes away when the lock is lost', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => lock(channel));
    expect(screen.getByTestId('crosshair')).toBeTruthy();
    act(() => channel.pointerLock.onLockChange(false));
    expect(screen.queryByTestId('crosshair')).toBeNull();
  });
});

describe('Label_Bar', () => {
  test('shows [name • E: action] for the Target and hides without one', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    expect(screen.queryByTestId('label-bar')).toBeNull();
    act(() => channel.target.set('OBJ_01'));
    expect(screen.getByTestId('label-bar').textContent).toBe(
      `[${uiEn[UI_KEYS.labelObj01Name]} • E: ${uiEn[UI_KEYS.labelObj01Action]}]`,
    );
    act(() => channel.target.set(null));
    expect(screen.queryByTestId('label-bar')).toBeNull();
  });
});

describe('Label_Bar rows of OBJ_02 to OBJ_06', () => {
  const rows = [
    ['OBJ_02', UI_KEYS.labelObj02Name, UI_KEYS.labelObj02Action],
    ['OBJ_03', UI_KEYS.labelObj03Name, UI_KEYS.labelObj03Action],
    ['OBJ_04', UI_KEYS.labelObj04Name, UI_KEYS.labelObj04Action],
    ['OBJ_05', UI_KEYS.labelObj05Name, UI_KEYS.labelObj05Action],
    ['OBJ_06', UI_KEYS.labelObj06Name, UI_KEYS.labelObj06Action],
  ] as const;
  test.each(rows)('%s shows its name and E action in English and in Vietnamese', (point, name, action) => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => channel.target.set(point));
    expect(screen.getByTestId('label-bar').textContent).toBe(`[${uiEn[name]} • E: ${uiEn[action]}]`);
    expect(screen.getByTestId('label-bar').getAttribute('data-target')).toBe(point);
    act(() => store.dispatch(setLanguage('VI')));
    expect(screen.getByTestId('label-bar').textContent).toBe(`[${uiVi[name]} • E: ${uiVi[action]}]`);
  });
  test('OBJ_06 renders the Deduction Board pinboard prompt in EN and VI', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => channel.target.set('OBJ_06'));
    expect(screen.getByTestId('label-bar').textContent).toBe('[Pinboard • E: Open the Deduction Board]');
    act(() => store.dispatch(setLanguage('VI')));
    expect(screen.getByTestId('label-bar').textContent).toBe('[Bảng ghim • E: Mở bảng suy luận]');
  });
});
describe('Stage and clock', () => {
  test('ACT1 starts at the arrival Stage with the 23:40 clock', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    expect(screen.getByTestId('hud-stage').getAttribute('data-stage')).toBe('arrival');
    expect(screen.getByTestId('hud-objective').textContent).toBe(en['hud.stage.arrival.objective']);
    expect(screen.getByTestId('hud-question').textContent).toBe(en['hud.stage.arrival.question']);
    expect(screen.getByTestId('hud-top-left').contains(screen.getByTestId('hud-stage'))).toBe(true);
    expect(screen.getByTestId('hud-clock').textContent).toBe(en['clock.present']);
    expect(screen.getByTestId('hud-top-right').contains(screen.getByTestId('hud-clock'))).toBe(true);
  });
  test('follows getStage when the run moves on and re-renders in the other Language', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => store.dispatch(openPhone()));
    expect(screen.getByTestId('hud-stage').getAttribute('data-stage')).toBe('phoneLocked');
    expect(screen.getByTestId('hud-objective').textContent).toBe(en['hud.stage.phoneLocked.objective']);
    act(() => store.dispatch(setLanguage('VI')));
    expect(screen.getByTestId('hud-objective').textContent).toBe(viText['hud.stage.phoneLocked.objective']);
    expect(screen.getByTestId('hud-question').textContent).toBe(viText['hud.stage.phoneLocked.question']);
    expect(screen.getByTestId('hud-clock').textContent).toBe(viText['clock.present']);
  });
  test('shows the allClues Stage, the clock and the Pause button in ACT2', () => {
    const store = createStore(reachAllClues());
    const { channel } = createInteractionChannel(store);
    store.dispatch(openDeductionBoard());
    store.dispatch(setLanguage('EN'));
    expect(getPhase(store.getState())).toBe('ACT2');
    render(<Hud store={store} channel={channel} />);
    expect(screen.getByTestId('hud-stage').getAttribute('data-stage')).toBe('allClues');
    expect(screen.getByTestId('hud-objective').textContent).toBe(en['hud.stage.allClues.objective']);
    expect(screen.getByTestId('hud-clock').textContent).toBe(en['clock.present']);
    expect(screen.getByTestId('hud-pause')).toBeTruthy();
  });
  test('the whole HUD is absent in ACT3', () => {
    const store = createStore(reachAct3());
    const { channel } = createInteractionChannel(store);
    render(<Hud store={store} channel={channel} />);
    expect(screen.queryByTestId('hud')).toBeNull();
    expect(screen.queryByTestId('hud-clock')).toBeNull();
    expect(screen.queryByTestId('hud-pause')).toBeNull();
    expect(screen.queryByTestId('hud-bottom-bar')).toBeNull();
    expect(screen.queryByTestId('hint-panel')).toBeNull();
  });
});
describe('Pause button', () => {
  test('shows II with the Pause label and opens the Pause_Menu without requesting a lock', () => {
    const { store, channel, port } = setUp();
    render(<Hud store={store} channel={channel} />);
    const button = screen.getByTestId('hud-pause');
    expect(button.textContent).toBe(uiEn[UI_KEYS.hudPause]);
    expect(button.getAttribute('aria-label')).toBe(uiEn[UI_KEYS.hudPauseLabel]);
    expect(channel.presentationContract.getPauseOpen()).toBe(false);
    fireEvent.click(button);
    expect(channel.presentationContract.getPauseOpen()).toBe(true);
    expect(port.request).not.toHaveBeenCalled();
    expect(channel.pointerLock.get()).toBe('unlocked');
  });
  test('Enter on the focused button opens it once', () => {
    const { store, channel, port } = setUp();
    const onOpen = vi.spyOn(channel.pause, 'open');
    render(<Hud store={store} channel={channel} />);
    fireEvent.keyDown(screen.getByTestId('hud-pause'), { key: 'Enter' });
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(channel.presentationContract.getPauseOpen()).toBe(true);
    expect(port.request).not.toHaveBeenCalled();
  });
  test('stays in the HUD while an Object_Screen is open, and opens the Pause_Menu above it', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => channel.overlay.set('OBJ_01'));
    expect(screen.getByTestId('hud-pause')).toBeTruthy();
    expect(screen.getByTestId('clue-counter')).toBeTruthy();
    fireEvent.click(screen.getByTestId('hud-pause'));
    expect(channel.presentationContract.getPauseOpen()).toBe(true);
    expect(channel.overlay.get()).toBe('OBJ_01');
  });
  test('is also there while the lock is held', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    act(() => lock(channel));
    expect(screen.getByTestId('hud-pause')).toBeTruthy();
  });
});
describe('Bottom bar', () => {
  test('shows the three keys in the current Language in ACT1', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);
    expect(screen.getByTestId('hud-bottom-bar').textContent).toBe('Tab: Notebook | Q: Deduction board | H: Assistant (Hints)');
    act(() => store.dispatch(setLanguage('VI')));
    expect(screen.getByTestId('hud-bottom-bar').textContent).toBe(
      [uiVi[UI_KEYS.hudBarNotebook], uiVi[UI_KEYS.hudBarBoard], uiVi[UI_KEYS.hudBarHints]].join(' | '),
    );
  });
  test('is still shown in ACT2', () => {
    const store = createStore(reachAllClues());
    const { channel } = createInteractionChannel(store);
    store.dispatch(openDeductionBoard());
    store.dispatch(setLanguage('EN'));
    expect(getPhase(store.getState())).toBe('ACT2');
    render(<Hud store={store} channel={channel} />);
    expect(screen.getByTestId('hud-bottom-bar').textContent).toBe('Tab: Notebook | Q: Deduction board | H: Assistant (Hints)');
  });
});

describe('HintPanel', () => {
  test('renders nothing while getCurrentHint returns null', () => {
    const { store, channel } = setUp();
    expect(getCurrentHint(store.getState())).toBeNull();
    render(<Hud store={store} channel={channel} />);
    expect(screen.queryByTestId('hint-panel')).toBeNull();
  });

  test('renders heading and localized hint text when active, and updates on language switch', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);

    act(() => store.dispatch(requestHint()));
    const hint = getCurrentHint(store.getState());
    expect(hint).not.toBeNull();

    const panel = screen.getByTestId('hint-panel');
    expect(panel.tagName).toBe('ASIDE');
    expect(panel.className).toBe('hint-panel');
    expect(panel.getAttribute('role')).toBe('status');
    expect(panel.getAttribute('data-hint-tier')).toBe(hint!.tier);
    expect(panel.style.pointerEvents).toBe('none');
    expect(screen.getByTestId('hint-heading').textContent).toBe(uiEn[UI_KEYS.hintHeading]);
    expect(screen.getByTestId('hint-text').textContent).toBe(en[hint!.textKey]);
    expect(screen.getByTestId('hint-text').getAttribute('data-evidence')).toBe('hint-text');

    act(() => store.dispatch(setLanguage('VI')));
    expect(screen.getByTestId('hint-heading').textContent).toBe(uiVi[UI_KEYS.hintHeading]);
    expect(screen.getByTestId('hint-text').textContent).toBe(viText[hint!.textKey]);

    act(() => store.dispatch(setLanguage('EN')));
    expect(screen.getByTestId('hint-heading').textContent).toBe(uiEn[UI_KEYS.hintHeading]);
    expect(screen.getByTestId('hint-text').textContent).toBe(en[hint!.textKey]);
  });

  test('hides again when progress clears the current hint and shows the next hint on a new request', () => {
    const { store, channel } = setUp();
    render(<Hud store={store} channel={channel} />);

    act(() => store.dispatch(requestHint()));
    expect(screen.getByTestId('hint-text').textContent).toBe(en['hint.passcode']);

    act(() => store.dispatch(openObj01Closeup()));
    expect(getCurrentHint(store.getState())).toBeNull();
    expect(screen.queryByTestId('hint-panel')).toBeNull();

    act(() => store.dispatch(requestHint()));
    expect(screen.getByTestId('hint-panel').getAttribute('data-hint-tier')).toBe('AREA');
    expect(screen.getByTestId('hint-text').textContent).toBe(en['hint.area.OBJ_02']);
  });

  test('shows conclusion and reconstruct hints in ACT2 and renders nothing in ACT3', () => {
    const boardStore = createStore(reachAllClues());
    const { channel } = createInteractionChannel(boardStore);
    boardStore.dispatch(openDeductionBoard());
    boardStore.dispatch(setLanguage('EN'));
    const { unmount } = render(<Hud store={boardStore} channel={channel} />);
    expect(screen.queryByTestId('hint-panel')).toBeNull();

    act(() => boardStore.dispatch(requestHint()));
    expect(screen.getByTestId('hint-panel').getAttribute('data-hint-tier')).toBe('CONCLUSION_QUESTION');
    expect(screen.getByTestId('hint-text').textContent).toBe(en['hint.question.DED_01']);
    unmount();

    const solvedStore = createStore(reachAllSolved());
    const { channel: solvedChannel } = createInteractionChannel(solvedStore);
    solvedStore.dispatch(setLanguage('EN'));
    const { unmount: unmountSolved } = render(<Hud store={solvedStore} channel={solvedChannel} />);
    act(() => solvedStore.dispatch(requestHint()));
    expect(screen.getByTestId('hint-panel').getAttribute('data-hint-tier')).toBe('RECONSTRUCT_POINTER');
    expect(screen.getByTestId('hint-text').textContent).toBe(en['hint.reconstruct']);
    unmountSolved();

    const act3Store = createStore(reachAct3());
    render(<HintPanel store={act3Store} />);
    expect(screen.queryByTestId('hint-panel')).toBeNull();
  });
});
