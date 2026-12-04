import { act, fireEvent, render, screen } from '@testing-library/react';
import fc from 'fast-check';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import {
  acceptCase,
  createStore,
  setLanguage,
  startGame,
  selectCase,
  type EngineStore,
} from '../../engine';
import { composeApp } from '../../app/compose';
import {
  CASE02_OBJ_IDS,
  createCase02Engine,
  createCase02Store,
  getCase02CollectedEvidence,
  getCase02CurrentHint,
  getCase02LifecyclePhase,
  openCase02Board,
  requestCase02Restart,
  selectCase02,
  acceptCase02,
  setCase02Language,
  type Case02Store,
} from '../../engine/case02';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
import { uiVi } from '../../locales/ui.vi';
import { Case02Briefing } from './Case02Briefing';
import { CASE02_CLUE_NOTICE_MS } from './Case02ClueNotice';
import { Case02Hud } from './Case02Hud';
import { Case02OverlayLayer } from './Case02OverlayLayer';
import type { UiSound } from '../sound';
import { useCase02RoomKeys } from './useCase02RoomKeys';

function createBridgeStore(language: 'VI' | 'EN' = 'EN'): EngineStore {
  const composed = composeApp();
  if (!composed.ok) throw new Error('composeApp failed');
  const bridge = createStore(composed.store.getState());
  bridge.dispatch(startGame());
  bridge.dispatch(selectCase('case_01_dem_xe_so'));
  bridge.dispatch(acceptCase());
  bridge.dispatch(setLanguage(language));
  return bridge;
}

function setupCase02(options: { phase?: 'CASE_BRIEFING' | 'ACT1'; language?: 'VI' | 'EN' } = {}) {
  const { phase = 'ACT1', language = 'EN' } = options;
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');

  const case02Store: Case02Store = createCase02Store(engine.state);
  case02Store.dispatch(setCase02Language(language));
  case02Store.dispatch(selectCase02());
  if (phase === 'ACT1') case02Store.dispatch(acceptCase02());

  const bridgeStore = createBridgeStore(language);
  const port = {
    request: vi.fn<() => void>(),
    exit: vi.fn<() => void>(),
  } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(bridgeStore, port);

  return { case02Store, bridgeStore, channel, port };
}

function RoomHarness({
  case02Store,
  bridgeStore,
  channel,
}: {
  case02Store: Case02Store;
  bridgeStore: EngineStore;
  channel: ReturnType<typeof createInteractionChannel>['channel'];
}) {
  useCase02RoomKeys(case02Store, bridgeStore, channel);
  return (
    <>
      <Case02Hud case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />
      <Case02OverlayLayer
        case02Store={case02Store}
        bridgeStore={bridgeStore}
        channel={channel}
      />
    </>
  );
}

const pressKey = (code: string, init: KeyboardEventInit = {}) =>
  act(() => {
    fireEvent.keyDown(window, { code, ...init });
  });

afterEach(() => {
  vi.useRealTimers();
});

// Bug condition exploration (investigation-board-q-toggle-fix, task 1). Fails on unfixed code.
describe('Case02 room keys: Q on the Evidence_Board', () => {
  test('Q closes the board back to the room with no Pointer Lock request (Validates: Requirements 1.2, 2.2)', () => {
    const { case02Store, bridgeStore, channel, port } = setupCase02({ phase: 'ACT1' });
    const types: string[] = [];
    const spyStore: Case02Store = {
      ...case02Store,
      dispatch: (action) => {
        types.push(action.type);
        case02Store.dispatch(action);
      },
    };
    render(<RoomHarness case02Store={spyStore} bridgeStore={bridgeStore} channel={channel} />);
    pressKey('KeyQ');
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
    types.length = 0;
    pressKey('KeyQ');
    expect(types).toEqual(['CLOSE_CASE02_BOARD']);
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT1');
    expect(port.request).not.toHaveBeenCalled();
  });

  test('an already-prevented Q does not close the board (Validates: Requirements 2.2, 3.2)', () => {
    const { case02Store, bridgeStore, channel } = setupCase02({ phase: 'ACT1' });
    const types: string[] = [];
    const spyStore: Case02Store = {
      ...case02Store,
      dispatch: (action) => {
        types.push(action.type);
        case02Store.dispatch(action);
      },
    };
    render(<RoomHarness case02Store={spyStore} bridgeStore={bridgeStore} channel={channel} />);
    pressKey('KeyQ');
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
    types.length = 0;
    act(() => {
      const ev = new KeyboardEvent('keydown', { code: 'KeyQ', cancelable: true });
      ev.preventDefault();
      window.dispatchEvent(ev);
    });
    expect(types).toEqual([]);
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
  });

  test('Q with repeat, with Ctrl/Alt/Meta, or from an <input> does nothing on the board (Validates: Requirements 2.3, 3.6, 3.7)', () => {
    const { case02Store, bridgeStore, channel, port } = setupCase02({ phase: 'ACT1' });
    const types: string[] = [];
    const spyStore: Case02Store = {
      ...case02Store,
      dispatch: (action) => {
        types.push(action.type);
        case02Store.dispatch(action);
      },
    };
    render(<RoomHarness case02Store={spyStore} bridgeStore={bridgeStore} channel={channel} />);
    pressKey('KeyQ');
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
    types.length = 0;
    pressKey('KeyQ', { repeat: true });
    for (const mod of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) pressKey('KeyQ', mod);
    const input = document.body.appendChild(document.createElement('input'));
    act(() => {
      fireEvent.keyDown(input, { code: 'KeyQ' });
    });
    input.remove();
    expect(types).toEqual([]);
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
    expect(port.request).not.toHaveBeenCalled();
  });

  test('a held Q from the room (keydown then repeat keydown) leaves the board open (Validates: Requirements 2.3)', () => {
    const { case02Store, bridgeStore, channel } = setupCase02({ phase: 'ACT1' });
    render(<RoomHarness case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />);
    pressKey('KeyQ');
    pressKey('KeyQ', { repeat: true });
    pressKey('KeyQ', { repeat: true });
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
  });

  test('property: odd Q presses leave the board open, even closed (Validates: Requirements 2.2, 3.1)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 8 }), (count) => {
        const { case02Store, bridgeStore, channel } = setupCase02({ phase: 'ACT1' });
        const { unmount } = render(
          <RoomHarness case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />,
        );
        try {
          for (let i = 0; i < count; i += 1) pressKey('KeyQ');
          return getCase02LifecyclePhase(case02Store.getState()) === (count % 2 === 1 ? 'ACT2' : 'ACT1');
        } finally {
          unmount();
        }
      }),
      { numRuns: 20 },
    );
  }, 30_000);
});

// Preservation (investigation-board-q-toggle-fix, task 2). Passes on unfixed and fixed code.
describe('Case02 room keys: preservation of every key that is not the Q-on-board bug condition', () => {
  const codes = ['Escape', 'KeyH', 'KeyE', 'Tab', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ'] as const;
  const mods = [{}, { ctrlKey: true }, { altKey: true }, { metaKey: true }] as const;
  const keyEvent = fc.record({
    code: fc.constantFrom(...codes),
    repeat: fc.boolean(),
    mod: fc.constantFrom(...mods),
    editable: fc.boolean(),
  });
  type Gen = { code: (typeof codes)[number]; repeat: boolean; mod: (typeof mods)[number]; editable: boolean };
  const isBug = (e: Gen) => e.code === 'KeyQ' && !e.repeat && Object.keys(e.mod).length === 0 && !e.editable;

  function spied(case02Store: Case02Store) {
    const types: string[] = [];
    const store: Case02Store = {
      ...case02Store,
      dispatch: (action) => {
        types.push(action.type);
        case02Store.dispatch(action);
      },
    };
    return { store, types };
  }

  function fireOn(e: Gen): boolean {
    const el = e.editable ? document.body.appendChild(document.createElement('input')) : null;
    let notPrevented = true;
    try {
      act(() => {
        notPrevented = fireEvent.keyDown(el ?? window, { code: e.code, repeat: e.repeat, cancelable: true, ...e.mod });
      });
    } finally {
      el?.remove();
    }
    return !notPrevented;
  }

  test('property: on the Evidence_Board every non-bug key event matches the unfixed routing table (Validates: Requirements 3.2, 3.3, 3.6, 3.7)', () => {
    fc.assert(
      fc.property(keyEvent.filter((e) => !isBug(e)), (e) => {
        const { case02Store, bridgeStore, channel, port } = setupCase02({ phase: 'ACT1' });
        const { store, types } = spied(case02Store);
        const { unmount } = render(<RoomHarness case02Store={store} bridgeStore={bridgeStore} channel={channel} />);
        try {
          act(() => case02Store.dispatch(openCase02Board()));
          expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
          types.length = 0;
          const prevented = fireOn(e);
          const plain = Object.keys(e.mod).length === 0 && !e.repeat;
          let expected: string[] = [];
          if (plain && e.code === 'Escape') expected = ['CLOSE_CASE02_BOARD'];
          if (plain && e.code === 'KeyH' && !e.editable) expected = ['REQUEST_CASE02_HINT'];
          return (
            JSON.stringify(types) === JSON.stringify(expected) &&
            getCase02LifecyclePhase(case02Store.getState()) === (expected[0] === 'CLOSE_CASE02_BOARD' ? 'ACT1' : 'ACT2') &&
            !prevented &&
            channel.overlay.get() === null &&
            port.request.mock.calls.length === 0
          );
        } finally {
          unmount();
        }
      }),
      { numRuns: 60 },
    );
  }, 30_000);

  test('property: in Room_Mode Q opens the board only when plain, non-repeat and non-editable (Validates: Requirements 3.1, 3.7)', () => {
    fc.assert(
      fc.property(
        keyEvent.filter((e) => e.code === 'KeyQ'),
        (e) => {
          const { case02Store, bridgeStore, channel } = setupCase02({ phase: 'ACT1' });
          const { store, types } = spied(case02Store);
          const { unmount } = render(<RoomHarness case02Store={store} bridgeStore={bridgeStore} channel={channel} />);
          try {
            fireOn(e);
            return (
              JSON.stringify(types) === JSON.stringify(isBug(e) ? ['OPEN_CASE02_BOARD'] : []) &&
              getCase02LifecyclePhase(case02Store.getState()) === (isBug(e) ? 'ACT2' : 'ACT1')
            );
          } finally {
            unmount();
          }
        },
      ),
      { numRuns: 40 },
    );
  }, 30_000);

  test('property: Q dispatches nothing under any Overlay, Pause_Menu, Restart_Confirmation or transition (Validates: Requirements 3.4, 3.5)', () => {
    const blockers = ['OBJ_01', 'WASTEBASKET', 'CABINET', 'LAPTOP', 'PHONE', 'NOTEBOOK', 'pause', 'restart', 'transition'] as const;
    fc.assert(
      fc.property(fc.constantFrom(...blockers), fc.boolean(), (blocker, repeat) => {
        const { case02Store, bridgeStore, channel } = setupCase02({ phase: 'ACT1' });
        const { store, types } = spied(case02Store);
        const { unmount } = render(<RoomHarness case02Store={store} bridgeStore={bridgeStore} channel={channel} />);
        try {
          act(() => {
            if (blocker === 'pause') channel.pause.open();
            else if (blocker === 'restart') case02Store.dispatch(requestCase02Restart());
            else if (blocker === 'transition') channel.transitionPlaying.set(true);
            else channel.overlay.set(blocker);
          });
          types.length = 0;
          pressKey('KeyQ', { repeat });
          return types.length === 0 && getCase02LifecyclePhase(case02Store.getState()) === 'ACT1';
        } finally {
          unmount();
        }
      }),
      { numRuns: 30 },
    );
  }, 30_000);
});

describe('Case02Briefing', () => {
  test('renders Margaret Wilson, dialogue, and consent note in EN and VI, plays callRingWithRain and stops on unmount', () => {
    const { case02Store } = setupCase02({ phase: 'CASE_BRIEFING', language: 'EN' });
    const sound: UiSound = {
      play: vi.fn<UiSound['play']>(),
      stopAll: vi.fn<UiSound['stopAll']>(),
    };

    const { unmount } = render(<Case02Briefing case02Store={case02Store} sound={sound} />);
    const briefing = screen.getByTestId('case02-briefing');
    expect(briefing.textContent).toContain(case02En['case02.briefing.caller']);
    expect(briefing.textContent).toContain(case02En['case02.briefing.callerRole']);
    expect(briefing.textContent).toContain(case02En['case02.briefing.dialogue']);
    expect(briefing.textContent).toContain(case02En['case02.briefing.consentNote']);
    expect(sound.play).toHaveBeenCalledWith('callRingWithRain');
    expect(sound.stopAll).not.toHaveBeenCalled();

    act(() => {
      case02Store.dispatch(setCase02Language('VI'));
    });
    expect(briefing.textContent).toContain(case02Vi['case02.briefing.callerRole']);
    expect(briefing.textContent).toContain(case02Vi['case02.briefing.dialogue']);
    expect(briefing.textContent).toContain(case02Vi['case02.briefing.consentNote']);

    fireEvent.click(screen.getByTestId('case02-briefing-accept'));
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT1');

    unmount();
    expect(sound.stopAll).toHaveBeenCalledTimes(1);
  });
});

describe('Case02Hud, LabelBar, ClueNotice, and HintPanel', () => {
  test('renders counter, stage, clock 20:15, bottom bar, pause, crosshair, and label bar in EN/VI', () => {
    const { case02Store, bridgeStore, channel } = setupCase02({ phase: 'ACT1', language: 'EN' });
    render(<RoomHarness case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />);

    expect(screen.getByTestId('hud')).toBeTruthy();
    expect(screen.getByTestId('clue-counter').textContent).toBe('Evidence collected: 0/6');
    expect(screen.getByTestId('hud-stage').getAttribute('data-stage')).toBe('investigate');
    expect(screen.getByTestId('hud-clock').textContent).toBe('20:15');
    expect(screen.getByTestId('hud-bottom-bar').textContent).toBe(
      'Tab: Journal | Q: Evidence Board | H: Assistant',
    );
    expect(screen.getByTestId('click-to-continue')).toBeTruthy();
    expect(screen.queryByTestId('crosshair')).toBeNull();

    // Pointer lock shows crosshair; pause button opens pause menu
    act(() => {
      channel.pointerLock.request();
      channel.pointerLock.onLockChange(true);
    });
    expect(screen.getByTestId('crosshair')).toBeTruthy();

    fireEvent.click(screen.getByTestId('hud-pause'));
    expect(channel.presentationContract.getPauseOpen()).toBe(true);
    act(() => {
      channel.pause.close();
    });

    // LabelBar covers OBJ_01..OBJ_06
    for (const objId of [...CASE02_OBJ_IDS, 'OBJ_06'] as const) {
      act(() => {
        channel.target.set(objId);
      });
      const bar = screen.getByTestId('label-bar');
      expect(bar.textContent).toContain(case02En[`case02.label.${objId}.name`]);
      expect(bar.textContent).toContain(case02En[`case02.label.${objId}.action`]);
    }

    // Switching language to VI updates HUD and LabelBar
    act(() => {
      case02Store.dispatch(setCase02Language('VI'));
    });
    expect(screen.getByTestId('clue-counter').textContent).toBe('Chứng cứ thu thập: 0/6');
    expect(screen.getByTestId('hud-bottom-bar').textContent).toBe(
      'Tab: Nhật ký | Q: Bảng chứng cứ | H: Trợ lý',
    );
    expect(screen.getByTestId('label-bar').textContent).toContain(
      case02Vi['case02.label.OBJ_06.name'],
    );
  });

  test('ClueNotice appears on EVIDENCE_COLLECTED and clears after 3s; H shows HintPanel', () => {
    vi.useFakeTimers();
    const { case02Store, bridgeStore, channel } = setupCase02({ phase: 'ACT1', language: 'EN' });
    render(<RoomHarness case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />);

    // Request hint with H
    pressKey('KeyH');
    expect(getCase02CurrentHint(case02Store.getState())).not.toBeNull();
    expect(screen.getByTestId('hint-panel')).toBeTruthy();

    // Collect E5 via OBJ_02 overlay
    act(() => {
      channel.target.set('OBJ_02');
    });
    pressKey('KeyE');
    fireEvent.click(screen.getByTestId('case02-obj02-inspect'));

    const notice = screen.getByTestId('clue-notice');
    expect(notice.getAttribute('data-evidence-id')).toBe('E5');
    expect(notice.textContent).toContain(case02En['case02.evidence.E5.title']);
    expect(screen.getByTestId('clue-counter').textContent).toBe('Evidence collected: 1/6');

    act(() => {
      vi.advanceTimersByTime(CASE02_CLUE_NOTICE_MS);
    });
    expect(screen.queryByTestId('clue-notice')).toBeNull();
  });
});

describe('Case02 ACT1 Investigation Overlays, E1–E6 collection, and Key Routing', () => {
  test('collects E1, E2, E4, E5, E6 and bidirectional E3 (OBJ_01 -> OBJ_05 and OBJ_05 -> OBJ_01)', () => {
    const { case02Store, bridgeStore, channel, port } = setupCase02({
      phase: 'ACT1',
      language: 'EN',
    });
    render(<RoomHarness case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />);

    // 1. OBJ_01 Teacher's Notebook
    act(() => channel.target.set('OBJ_01'));
    pressKey('KeyE');
    const obj01 = screen.getByTestId('case02-obj01-screen');
    expect(obj01.textContent).toContain('Daniel — Westbridge Support');
    fireEvent.click(screen.getByTestId('case02-obj01-check'));
    expect(getCase02CollectedEvidence(case02Store.getState())).toEqual([]);
    // Close via X requests pointer lock
    fireEvent.click(screen.getByTestId('case02-overlay-close'));
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).toHaveBeenCalledTimes(1);

    // 2. OBJ_05 Margaret's Phone -> completes E3
    act(() => channel.target.set('OBJ_05'));
    pressKey('KeyE');
    const obj05 = screen.getByTestId('case02-obj05-screen');
    expect(obj05.textContent).toContain('19:14');
    expect(obj05.textContent).toContain('+1 (800) 555-0194');
    fireEvent.click(screen.getByTestId('case02-obj05-check'));
    expect(getCase02CollectedEvidence(case02Store.getState())).toContain('E3');
    // Close via Escape does NOT request pointer lock
    port.request.mockClear();
    pressKey('Escape');
    expect(channel.overlay.get()).toBeNull();
    expect(port.request).not.toHaveBeenCalled();

    // 3. OBJ_02 Invoices -> collects E5
    act(() => channel.target.set('OBJ_02'));
    pressKey('KeyE');
    expect(screen.getByTestId('case02-obj02-screen').textContent).toContain('$48,500');
    fireEvent.click(screen.getByTestId('case02-obj02-inspect'));
    expect(getCase02CollectedEvidence(case02Store.getState())).toContain('E5');
    pressKey('Escape');

    // 4. OBJ_03 Family Photo -> decorative, closes cleanly
    act(() => channel.target.set('OBJ_03'));
    pressKey('KeyE');
    expect(screen.getByTestId('case02-obj03-screen').textContent).toContain(
      case02En['case02.obj03.caption'],
    );
    fireEvent.click(screen.getByTestId('case02-overlay-close'));
    expect(channel.overlay.get()).toBeNull();

    // 5. OBJ_04 Margaret's Computer -> all 4 tabs badged "Simulated dossier material", collects E1, E2, E4, E6
    act(() => channel.target.set('OBJ_04'));
    pressKey('KeyE');
    const computer = screen.getByTestId('case02-obj04-screen');

    // Tab 1 -> E1
    expect(computer.textContent).toContain(case02En['case02.simulatedBadge']);
    expect(computer.textContent).toContain('+1 (800) 555-0194');
    fireEvent.click(screen.getByTestId('case02-obj04-tab1-action'));
    expect(getCase02CollectedEvidence(case02Store.getState())).toContain('E1');

    // Tab 2 -> E2
    fireEvent.click(screen.getByTestId('case02-computer-tab-2'));
    expect(screen.getByTestId('case02-obj04-panel-tab2').textContent).toContain(
      case02En['case02.simulatedBadge'],
    );
    fireEvent.click(screen.getByTestId('case02-obj04-tab2-action'));
    expect(getCase02CollectedEvidence(case02Store.getState())).toContain('E2');

    // Session Log -> E4
    fireEvent.click(screen.getByTestId('case02-computer-tab-session'));
    expect(screen.getByTestId('case02-obj04-panel-session').textContent).toContain('19:22');
    expect(screen.getByTestId('case02-obj04-panel-session').textContent).toContain(
      case02En['case02.simulatedBadge'],
    );
    fireEvent.click(screen.getByTestId('case02-obj04-session-action'));
    expect(getCase02CollectedEvidence(case02Store.getState())).toContain('E4');

    // Tab 3 -> E6 requires both tracePublicArticles and checkSameNameBusiness
    fireEvent.click(screen.getByTestId('case02-computer-tab-3'));
    const tab3Panel = screen.getByTestId('case02-obj04-panel-tab3');
    expect(tab3Panel.textContent).toContain(case02En['case02.simulatedBadge']);
    expect(tab3Panel.textContent).toContain('According to the announcement');
    fireEvent.click(screen.getByTestId('case02-obj04-trace-action'));
    expect(getCase02CollectedEvidence(case02Store.getState())).not.toContain('E6');
    fireEvent.click(screen.getByTestId('case02-obj04-business-action'));
    expect(getCase02CollectedEvidence(case02Store.getState())).toEqual([
      'E1',
      'E2',
      'E3',
      'E4',
      'E5',
      'E6',
    ]);
    pressKey('Escape');

    // 6. Tab opens Journal listing all 6 cards, Tab closes it
    pressKey('Tab');
    const journal = screen.getByTestId('case02-journal');
    expect(journal.textContent).toContain(case02En['case02.evidence.E1.title']);
    expect(journal.textContent).toContain(case02En['case02.evidence.E6.summary']);
    pressKey('Tab');
    expect(channel.overlay.get()).toBeNull();
  });

  test('E3 bidirectional pairing works in reverse order (OBJ_05 -> OBJ_01) and Q/OBJ_06/ACT2 keys work', () => {
    const { case02Store, bridgeStore, channel } = setupCase02({ phase: 'ACT1', language: 'VI' });
    render(<RoomHarness case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />);

    // Empty journal in VI
    pressKey('Tab');
    expect(screen.getByTestId('case02-journal').textContent).toContain(
      uiVi['ui.notebook.empty'],
    );
    fireEvent.click(screen.getByTestId('case02-overlay-close'));

    // Check OBJ_05 first -> E3 not yet collected
    act(() => channel.target.set('OBJ_05'));
    pressKey('KeyE');
    fireEvent.click(screen.getByTestId('case02-obj05-check'));
    expect(getCase02CollectedEvidence(case02Store.getState())).toEqual([]);
    pressKey('Escape');

    // Check OBJ_01 second -> E3 unlocked!
    act(() => channel.target.set('OBJ_01'));
    pressKey('KeyE');
    fireEvent.click(screen.getByTestId('case02-obj01-check'));
    expect(getCase02CollectedEvidence(case02Store.getState())).toEqual(['E3']);
    pressKey('Escape');

    // OBJ_06 + E opens board (ACT2); Esc closes board back to ACT1
    act(() => channel.target.set('OBJ_06'));
    pressKey('KeyE');
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
    pressKey('KeyH');
    expect(getCase02CurrentHint(case02Store.getState())).not.toBeNull();
    pressKey('Escape');
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT1');

    // Q opens board; restart confirmation blocks keys
    pressKey('KeyQ');
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
    act(() => {
      case02Store.dispatch(requestCase02Restart());
    });
    pressKey('Escape');
    expect(getCase02LifecyclePhase(case02Store.getState())).toBe('ACT2');
  });
});
