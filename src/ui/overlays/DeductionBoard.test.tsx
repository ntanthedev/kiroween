import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  createStore,
  getConclusionChain,
  getCurrentHint,
  getNotebook,
  getPhase,
  getReconstruct,
  getSolvedConclusionCards,
  getSolvedCount,
  getWrongCombinationCount,
  openDeductionBoard,
  requestHint,
  setLanguage,
  submitCombination,
  type Action,
  type ClueCard,
  type ClueId,
  type EngineState,
  type EngineStore,
  type HintView,
  type ReconstructView,
  type SolvedConclusionCard,
} from '../../engine';
import {
  freshEngineForTest,
  reachAct1,
  reachAllClues,
  reachAllSolved,
  reachSolved,
} from '../../engine/__fixtures__/reach';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { en } from '../../locales/en';
import { t } from '../../locales/ui';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { vi as viLocale } from '../../locales/vi';
import { UI_KEYS } from '../uiKeys';
import { DeductionBoard } from './DeductionBoard';

// Wrap the Selectors `DeductionBoard` reads so tests can run against the real
// Engine by default and stub individual Selectors for isolated R20.5 / hint tests.
const actualEngine = await vi.hoisted(async () => {
  return await vi.importActual<typeof import('../../engine')>('../../engine');
});

vi.mock('../../engine', async () => {
  const actual = await vi.importActual<typeof import('../../engine')>('../../engine');
  return {
    ...actual,
    getNotebook: vi.fn(actual.getNotebook),
    getSolvedConclusionCards: vi.fn(actual.getSolvedConclusionCards),
    getSolvedCount: vi.fn(actual.getSolvedCount),
    getWrongCombinationCount: vi.fn(actual.getWrongCombinationCount),
    getConclusionChain: vi.fn(actual.getConclusionChain),
    getReconstruct: vi.fn(actual.getReconstruct),
    getCurrentHint: vi.fn(actual.getCurrentHint),
  };
});

beforeEach(() => {
  vi.mocked(getNotebook).mockReset().mockImplementation(actualEngine.getNotebook);
  vi.mocked(getSolvedConclusionCards)
    .mockReset()
    .mockImplementation(actualEngine.getSolvedConclusionCards);
  vi.mocked(getSolvedCount).mockReset().mockImplementation(actualEngine.getSolvedCount);
  vi.mocked(getWrongCombinationCount)
    .mockReset()
    .mockImplementation(actualEngine.getWrongCombinationCount);
  vi.mocked(getConclusionChain).mockReset().mockImplementation(actualEngine.getConclusionChain);
  vi.mocked(getReconstruct).mockReset().mockImplementation(actualEngine.getReconstruct);
  vi.mocked(getCurrentHint).mockReset().mockImplementation(actualEngine.getCurrentHint);
});

function createBoardEnv(
  initialState: EngineState,
  language: 'VI' | 'EN' = 'EN',
) {
  const store = createStore(initialState);
  const port = {
    request: vi.fn<() => void>(),
    exit: vi.fn<() => void>(),
  } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  store.dispatch(setLanguage(language));
  if (getPhase(store.getState()) === 'ACT1') {
    store.dispatch(openDeductionBoard());
  }
  return { store, channel, port };
}

/**
 * Minimal fake store for unit-isolating R20.5 feedback branches and
 * single-dispatch guards without relying on Engine combination rules.
 */
function createStubStore(
  baseState: EngineState,
  onDispatch: (action: Action) => void = () => undefined,
) {
  let state: EngineState = { ...baseState };
  const listeners = new Set<() => void>();
  const dispatched: Action[] = [];

  const notify = () => {
    // Produce a fresh snapshot reference so `useSelector` re-evaluates stubbed Selectors.
    state = { ...state };
    for (const listener of [...listeners]) listener();
  };

  const store: EngineStore = {
    getState: () => state,
    dispatch(action: Action) {
      dispatched.push(action);
      onDispatch(action);
      notify();
      return { state, events: [] };
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    subscribeEvents() {
      return () => undefined;
    },
  };
  const port = {
    request: vi.fn<() => void>(),
    exit: vi.fn<() => void>(),
  } satisfies PointerLockPort;
  const { channel } = createInteractionChannel(store, port);
  return { store, channel, port, dispatched, notify };
}

const SAMPLE_CLUES: readonly ClueCard[] = [
  { clueId: 'CLUE_01', titleKey: 'clue.CLUE_01.title', summaryKey: 'clue.CLUE_01.summary' },
  { clueId: 'CLUE_02', titleKey: 'clue.CLUE_02.title', summaryKey: 'clue.CLUE_02.summary' },
  { clueId: 'CLUE_07', titleKey: 'clue.CLUE_07.title', summaryKey: 'clue.CLUE_07.summary' },
];

const DED_01_CARD: SolvedConclusionCard = {
  ded: 'DED_01',
  headingKey: 'ded.DED_01.heading',
  textKey: 'ded.DED_01.text',
};

const DED_03_CARD: SolvedConclusionCard = {
  ded: 'DED_03',
  headingKey: 'ded.DED_03.heading',
  textKey: 'ded.DED_03.text',
};

describe('DeductionBoard rendering and localization (R20.2, R24.1, R25.1)', () => {
  test('shows empty messages when no clues or conclusions exist yet', () => {
    const { store, channel } = createBoardEnv(reachAct1(), 'EN');
    render(<DeductionBoard store={store} channel={channel} />);

    expect(screen.getByRole('dialog', { name: uiEn[UI_KEYS.boardTitle] })).toBeTruthy();
    expect(screen.getByTestId('board-clues-empty').textContent).toBe(uiEn[UI_KEYS.boardCluesEmpty]);
    expect(screen.getByTestId('board-clues-empty').getAttribute('data-evidence')).toBe('board-clues-empty');
    expect(screen.getByTestId('board-conclusions-empty').textContent).toBe(
      uiEn[UI_KEYS.boardConclusionsEmpty],
    );
    expect(screen.queryByTestId('red-string')).toBeNull();
    expect(screen.queryByTestId('conclusion-chain')).toBeNull();
    expect(screen.queryByTestId('reconstruct-button')).toBeNull();
  });

  test('renders getNotebook clue cards and getSolvedConclusionCards with data-evidence in EN and VI', () => {
    const { store, channel } = createBoardEnv(reachSolved(['DED_03']), 'EN');
    render(<DeductionBoard store={store} channel={channel} />);

    const clueCards = getNotebook(store.getState());
    expect(clueCards).toHaveLength(7);
    for (const card of clueCards) {
      const button = screen.getByTestId(`clue-card-${card.clueId}`);
      expect(button.getAttribute('data-clue-id')).toBe(card.clueId);
      expect(button.getAttribute('data-evidence')).toBe(`board-clue-${card.clueId}`);
      expect(button.textContent).toContain(t('EN', card.titleKey));
      expect(button.textContent).toContain(t('EN', card.summaryKey));
    }

    const ded03 = screen.getByTestId('conclusion-card-DED_03');
    expect(ded03.getAttribute('data-evidence')).toBe('conclusion-DED_03');
    expect(ded03.textContent).toContain(en['ded.DED_03.heading']);
    expect(ded03.textContent).toContain(en['ded.DED_03.text']);

    // Live language switch to VI updates all visible text immediately.
    act(() => {
      store.dispatch(setLanguage('VI'));
    });
    expect(screen.getByRole('dialog', { name: uiVi[UI_KEYS.boardTitle] })).toBeTruthy();
    expect(screen.getByTestId('combine-button').textContent).toBe(uiVi[UI_KEYS.boardCombine]);
    expect(screen.getByTestId('assistant-button').textContent).toBe(uiVi[UI_KEYS.boardAssistant]);
    expect(screen.getByTestId('conclusion-card-DED_03').textContent).toContain(
      viLocale['ded.DED_03.heading'],
    );
    expect(screen.getByTestId('conclusion-card-DED_03').textContent).toContain(
      viLocale['ded.DED_03.text'],
    );
  });
});

describe('Card selection, red string SVG, and Pointer Lock safety (R20.3, R20.8, R27.4)', () => {
  test('toggles selection, renders non-interactive red string for >= 2 selected cards, and never requests Pointer Lock', () => {
    const { store, channel, port } = createBoardEnv(reachAllClues(), 'EN');
    render(<DeductionBoard store={store} channel={channel} />);

    // Board itself holds no Pointer Lock (R20.8).
    expect(channel.pointerLock.get()).toBe('unlocked');

    const card1 = screen.getByTestId('clue-card-CLUE_01');
    const card5 = screen.getByTestId('clue-card-CLUE_05');
    const card6 = screen.getByTestId('clue-card-CLUE_06');

    expect(card1.getAttribute('aria-pressed')).toBe('false');
    expect(card1.getAttribute('data-selected')).toBeNull();
    expect(screen.getByTestId('board-selected-count').textContent).toBe('Selected: 0');
    expect(screen.queryByTestId('red-string')).toBeNull();

    // Select 1 card -> no red string yet.
    fireEvent.click(card1);
    expect(card1.getAttribute('aria-pressed')).toBe('true');
    expect(card1.getAttribute('data-selected')).toBe('true');
    expect(card1.classList.contains('selected')).toBe(true);
    expect(screen.getByTestId('board-selected-count').textContent).toBe('Selected: 1');
    expect(screen.queryByTestId('red-string')).toBeNull();

    // Select 2nd card -> non-interactive red string with 1 segment.
    fireEvent.click(card5);
    expect(screen.getByTestId('board-selected-count').textContent).toBe('Selected: 2');
    const svgTwo = screen.getByTestId('red-string');
    expect(svgTwo.tagName.toLowerCase()).toBe('svg');
    expect(svgTwo.classList.contains('red-string')).toBe(true);
    expect(svgTwo.style.pointerEvents).toBe('none');
    expect(svgTwo.getAttribute('aria-label')).toBe(uiEn[UI_KEYS.boardRedString]);
    expect(svgTwo.querySelectorAll('line')).toHaveLength(1);

    // Select 3rd card -> 2 segments connecting the 3 selected cards.
    fireEvent.click(card6);
    expect(screen.getByTestId('board-selected-count').textContent).toBe('Selected: 3');
    const lines = [...screen.getByTestId('red-string').querySelectorAll('line')];
    expect(lines).toHaveLength(2);
    expect(lines[0]?.getAttribute('data-from')).toBe('CLUE_01');
    expect(lines[0]?.getAttribute('data-to')).toBe('CLUE_05');
    expect(lines[1]?.getAttribute('data-from')).toBe('CLUE_05');
    expect(lines[1]?.getAttribute('data-to')).toBe('CLUE_06');

    // Deselecting 2 cards removes the red string again.
    fireEvent.click(card5);
    fireEvent.click(card6);
    expect(card5.getAttribute('aria-pressed')).toBe('false');
    expect(card5.getAttribute('data-selected')).toBeNull();
    expect(screen.getByTestId('board-selected-count').textContent).toBe('Selected: 1');
    expect(screen.queryByTestId('red-string')).toBeNull();

    // Clicking cards never requests Pointer Lock.
    expect(port.request).not.toHaveBeenCalled();
    expect(channel.pointerLock.get()).toBe('unlocked');
  });
});

describe('R20.5 Combine feedback branches (unit-isolated with stubbed Selectors)', () => {
  function setupStubbedBoard() {
    let solvedCount = 0;
    let wrongCount = 0;
    let solvedCards: readonly SolvedConclusionCard[] = [];
    let nextEffect: 'solved' | 'wrong' | 'neither' = 'neither';

    vi.mocked(getNotebook).mockImplementation(() => SAMPLE_CLUES);
    vi.mocked(getSolvedCount).mockImplementation(() => solvedCount);
    vi.mocked(getWrongCombinationCount).mockImplementation(() => wrongCount);
    vi.mocked(getSolvedConclusionCards).mockImplementation(() => solvedCards);
    vi.mocked(getConclusionChain).mockImplementation(() => null);
    vi.mocked(getReconstruct).mockImplementation(() => ({
      available: false,
      leadLineKey: 'reconstruct.leadLine',
    }));
    vi.mocked(getCurrentHint).mockImplementation(() => null);

    const base = createStore(reachAllClues());
    base.dispatch(setLanguage('EN'));
    base.dispatch(openDeductionBoard());

    const env = createStubStore(base.getState(), (action) => {
      if (action.type !== 'SUBMIT_COMBINATION') return;
      if (nextEffect === 'solved') {
        solvedCount += 1;
        solvedCards = [...solvedCards, solvedCount === 1 ? DED_03_CARD : DED_01_CARD];
      } else if (nextEffect === 'wrong') {
        wrongCount += 1;
      }
    });

    return {
      ...env,
      setNextEffect(effect: 'solved' | 'wrong' | 'neither') {
        nextEffect = effect;
      },
    };
  }

  test('branch 1: solvedCount increases -> shows the new Conclusion once, clears selection and neutral feedback', () => {
    const env = setupStubbedBoard();
    render(<DeductionBoard store={env.store} channel={env.channel} />);

    // First trigger a wrong combination so we verify solving clears any prior neutral message.
    env.setNextEffect('wrong');
    fireEvent.click(screen.getByTestId('clue-card-CLUE_01'));
    fireEvent.click(screen.getByTestId('clue-card-CLUE_02'));
    fireEvent.click(screen.getByTestId('combine-button'));
    expect(screen.getByRole('status').textContent).toBe(uiEn[UI_KEYS.boardNoConclusion]);

    // Now stub solvedCount rising (0 -> 1) without wrongCount rising.
    env.setNextEffect('solved');
    fireEvent.click(screen.getByTestId('clue-card-CLUE_02'));
    fireEvent.click(screen.getByTestId('clue-card-CLUE_07'));
    fireEvent.click(screen.getByTestId('combine-button'));

    expect(env.dispatched.at(-1)).toEqual(submitCombination(['CLUE_02', 'CLUE_07']));
    expect(screen.getByTestId('board-selected-count').textContent).toBe('Selected: 0');
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(uiEn[UI_KEYS.boardNoConclusion])).toBeNull();
    expect(screen.queryByText(uiEn[UI_KEYS.boardNothingFormed])).toBeNull();

    // Newly formed conclusion is shown once and marked newly solved.
    const matches = screen.getAllByText(en['ded.DED_03.heading']);
    expect(matches).toHaveLength(1);
    expect(screen.getByTestId('conclusion-card-DED_03').getAttribute('data-newly-solved')).toBe(
      'true',
    );
    expect(screen.getByTestId('conclusion-card-DED_03').textContent).toContain(en['ded.DED_03.text']);
  });

  test('branch 2: wrongCombinationCount increases without solvedCount -> shows boardNoConclusion once', () => {
    const env = setupStubbedBoard();
    env.setNextEffect('wrong');
    render(<DeductionBoard store={env.store} channel={env.channel} />);

    fireEvent.click(screen.getByTestId('clue-card-CLUE_01'));
    fireEvent.click(screen.getByTestId('clue-card-CLUE_02'));
    fireEvent.click(screen.getByTestId('combine-button'));

    expect(env.dispatched).toEqual([submitCombination(['CLUE_01', 'CLUE_02'])]);
    expect(screen.getByTestId('board-selected-count').textContent).toBe('Selected: 0');
    const statuses = screen.getAllByRole('status');
    expect(statuses).toHaveLength(1);
    expect(statuses[0]?.textContent).toBe(uiEn[UI_KEYS.boardNoConclusion]);
    expect(statuses[0]?.getAttribute('data-feedback')).toBe('no-conclusion');
    expect(screen.queryByText(uiEn[UI_KEYS.boardNothingFormed])).toBeNull();
  });

  test('branch 3: neither solvedCount nor wrongCombinationCount changes -> shows boardNothingFormed once', () => {
    const env = setupStubbedBoard();
    env.setNextEffect('neither');
    render(<DeductionBoard store={env.store} channel={env.channel} />);

    fireEvent.click(screen.getByTestId('clue-card-CLUE_01'));
    fireEvent.click(screen.getByTestId('combine-button'));

    expect(env.dispatched).toEqual([submitCombination(['CLUE_01'])]);
    expect(screen.getByTestId('board-selected-count').textContent).toBe('Selected: 0');
    const statuses = screen.getAllByRole('status');
    expect(statuses).toHaveLength(1);
    expect(statuses[0]?.textContent).toBe(uiEn[UI_KEYS.boardNothingFormed]);
    expect(statuses[0]?.getAttribute('data-feedback')).toBe('nothing-formed');
    expect(screen.queryByText(uiEn[UI_KEYS.boardNoConclusion])).toBeNull();
  });
});

describe('Real Engine Combine flow & Conclusion Chain order (R20.4, R20.5, R20.6)', () => {
  test('solves conclusions in reverse order and renders the chain in exact DED_01 -> DED_02 -> DED_03 order', () => {
    const { store, channel } = createBoardEnv(reachAllClues(), 'EN');
    render(<DeductionBoard store={store} channel={channel} />);

    // 1-card combination -> nothing was formed (no wrong count increase).
    fireEvent.click(screen.getByTestId('clue-card-CLUE_02'));
    fireEvent.click(screen.getByTestId('combine-button'));
    expect(getWrongCombinationCount(store.getState())).toBe(0);
    expect(screen.getByRole('status').textContent).toBe(uiEn[UI_KEYS.boardNothingFormed]);

    // Wrong 2-card combination -> no conclusion.
    fireEvent.click(screen.getByTestId('clue-card-CLUE_01'));
    fireEvent.click(screen.getByTestId('clue-card-CLUE_02'));
    fireEvent.click(screen.getByTestId('combine-button'));
    expect(getWrongCombinationCount(store.getState())).toBe(1);
    expect(screen.getByRole('status').textContent).toBe(uiEn[UI_KEYS.boardNoConclusion]);

    // Solve DED_03 first (CLUE_02 + CLUE_07).
    fireEvent.click(screen.getByTestId('clue-card-CLUE_02'));
    fireEvent.click(screen.getByTestId('clue-card-CLUE_07'));
    fireEvent.click(screen.getByTestId('combine-button'));
    expect(getSolvedCount(store.getState())).toBe(1);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('solved-conclusions')).toBeTruthy();
    expect(screen.queryByTestId('conclusion-chain')).toBeNull();
    expect(screen.queryByTestId('reconstruct-button')).toBeNull();

    // Resubmitting an already-solved conclusion changes neither count -> nothing was formed.
    fireEvent.click(screen.getByTestId('clue-card-CLUE_02'));
    fireEvent.click(screen.getByTestId('clue-card-CLUE_07'));
    fireEvent.click(screen.getByTestId('combine-button'));
    expect(screen.getByRole('status').textContent).toBe(uiEn[UI_KEYS.boardNothingFormed]);

    // Solve DED_02 (CLUE_03 + CLUE_04).
    fireEvent.click(screen.getByTestId('clue-card-CLUE_03'));
    fireEvent.click(screen.getByTestId('clue-card-CLUE_04'));
    fireEvent.click(screen.getByTestId('combine-button'));
    expect(getSolvedCount(store.getState())).toBe(2);
    expect(screen.queryByTestId('conclusion-chain')).toBeNull();
    expect(screen.queryByTestId('reconstruct-button')).toBeNull();

    // Solve DED_01 last (CLUE_01 + CLUE_05 + CLUE_06) -> full chain in DED_01 -> DED_02 -> DED_03 order.
    fireEvent.click(screen.getByTestId('clue-card-CLUE_01'));
    fireEvent.click(screen.getByTestId('clue-card-CLUE_05'));
    fireEvent.click(screen.getByTestId('clue-card-CLUE_06'));
    fireEvent.click(screen.getByTestId('combine-button'));
    expect(getSolvedCount(store.getState())).toBe(3);

    const chain = screen.getByTestId('conclusion-chain');
    expect(chain.tagName.toLowerCase()).toBe('ol');
    expect(chain.classList.contains('conclusion-chain')).toBe(true);
    expect(screen.queryByTestId('solved-conclusions')).toBeNull();

    const items = [...chain.querySelectorAll('li.conclusion-card')];
    expect(items.map((el) => el.getAttribute('data-ded-id'))).toEqual(['DED_01', 'DED_02', 'DED_03']);
    expect(items[0]?.textContent).toContain(en['ded.DED_01.heading']);
    expect(items[1]?.textContent).toContain(en['ded.DED_02.heading']);
    expect(items[2]?.textContent).toContain(en['ded.DED_03.heading']);
    expect(items[0]?.getAttribute('data-newly-solved')).toBe('true');
  });
});

describe('Reconstruct_Action visibility and single-dispatch guard (R1.1, R20.7)', () => {
  test('renders Reconstruct_Action and leadLineKey iff getReconstruct().available === true', () => {
    const { store, channel } = createBoardEnv(reachSolved(['DED_01', 'DED_02']), 'EN');
    const { unmount } = render(<DeductionBoard store={store} channel={channel} />);
    expect(screen.queryByTestId('reconstruct-section')).toBeNull();
    expect(screen.queryByTestId('reconstruct-button')).toBeNull();

    // Solve DED_03 -> Reconstruct becomes available with leadLineKey.
    act(() => {
      store.dispatch(submitCombination(['CLUE_02', 'CLUE_07']));
    });
    expect(screen.getByTestId('reconstruct-section')).toBeTruthy();
    expect(screen.getByTestId('reconstruct-lead').textContent).toBe(en['reconstruct.leadLine']);
    expect(screen.getByTestId('reconstruct-lead').getAttribute('data-evidence')).toBe('reconstruct-lead');
    expect(screen.getByTestId('reconstruct-button').textContent).toBe(uiEn[UI_KEYS.boardReconstruct]);
    unmount();

    // When getReconstruct returns null, Reconstruct_Action is hidden.
    vi.mocked(getReconstruct).mockImplementation(() => null);
    render(<DeductionBoard store={store} channel={channel} />);
    expect(screen.queryByTestId('reconstruct-button')).toBeNull();
  });

  test('clicking Reconstruct once dispatches pressReconstruct() and transitions real store to ACT3', () => {
    const { store, channel } = createBoardEnv(reachAllSolved(), 'EN');
    render(<DeductionBoard store={store} channel={channel} />);

    fireEvent.click(screen.getByTestId('reconstruct-button'), { detail: 1 });
    expect(getPhase(store.getState())).toBe('ACT3');
  });

  test('ignores double-click (detail > 1) and dispatches pressReconstruct() at most once', () => {
    const availableView: ReconstructView = { available: true, leadLineKey: 'reconstruct.leadLine' };
    vi.mocked(getReconstruct).mockImplementation(() => availableView);
    const { store, channel, dispatched } = createStubStore(reachAllSolved());

    render(<DeductionBoard store={store} channel={channel} />);
    const button = screen.getByTestId('reconstruct-button') as HTMLButtonElement;

    // A standalone detail > 1 event is ignored completely.
    fireEvent.click(button, { detail: 2 });
    expect(dispatched.filter((a) => a.type === 'PRESS_RECONSTRUCT')).toHaveLength(0);
    expect(button.disabled).toBe(false);

    // First click dispatches once; subsequent clicks / double-clicks are ignored and button is disabled.
    fireEvent.click(button, { detail: 1 });
    fireEvent.click(button, { detail: 2 });
    fireEvent.click(button, { detail: 1 });
    expect(dispatched.filter((a) => a.type === 'PRESS_RECONSTRUCT')).toHaveLength(1);
    expect(button.disabled).toBe(true);
  });

  test('ignores keyboard repeat events and dispatches pressReconstruct() once per Enter or Space press', () => {
    const availableView: ReconstructView = { available: true, leadLineKey: 'reconstruct.leadLine' };
    vi.mocked(getReconstruct).mockImplementation(() => availableView);
    const { store, channel, dispatched } = createStubStore(reachAllSolved());

    render(<DeductionBoard store={store} channel={channel} />);
    const button = screen.getByTestId('reconstruct-button') as HTMLButtonElement;

    // Auto-repeat Enter/Space and unrelated KeyE dispatch nothing.
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    fireEvent.keyDown(button, { key: ' ', repeat: true });
    fireEvent.keyDown(button, { key: 'e', code: 'KeyE', repeat: false });
    expect(dispatched.filter((a) => a.type === 'PRESS_RECONSTRUCT')).toHaveLength(0);

    // Non-repeat Enter dispatches once; subsequent repeat and click dispatch nothing more.
    fireEvent.keyDown(button, { key: 'Enter', repeat: false });
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    fireEvent.click(button, { detail: 0 });
    expect(dispatched.filter((a) => a.type === 'PRESS_RECONSTRUCT')).toHaveLength(1);
    expect(button.disabled).toBe(true);
  });

  test('Space key dispatches pressReconstruct() once without double activation', () => {
    const availableView: ReconstructView = { available: true, leadLineKey: 'reconstruct.leadLine' };
    vi.mocked(getReconstruct).mockImplementation(() => availableView);
    const { store, channel, dispatched } = createStubStore(reachAllSolved());

    render(<DeductionBoard store={store} channel={channel} />);
    const button = screen.getByTestId('reconstruct-button');

    fireEvent.keyDown(button, { key: ' ', repeat: false });
    fireEvent.keyUp(button, { key: ' ' });
    fireEvent.keyDown(button, { key: ' ', repeat: true });
    expect(dispatched.filter((a) => a.type === 'PRESS_RECONSTRUCT')).toHaveLength(1);
  });
});

describe('Assistant button and Hint highlights (R21.1, R21.3, R21.4, R21.5)', () => {
  const highlightedClueIds = (): ClueId[] =>
    [...document.querySelectorAll<HTMLElement>('.clue-card[data-highlighted="true"]')].map(
      (el) => el.getAttribute('data-clue-id') as ClueId,
    );

  test('Assistant button dispatches requestHint() and highlights PAIR_HIGHLIGHT and FULL_HIGHLIGHT cards', () => {
    const { store, channel } = createBoardEnv(reachAllClues(), 'EN');
    render(<DeductionBoard store={store} channel={channel} />);

    // Initially getCurrentHint is null -> no card highlighted.
    expect(getCurrentHint(store.getState())).toBeNull();
    expect(highlightedClueIds()).toEqual([]);

    // With 0 wrong combinations, Assistant produces CONCLUSION_QUESTION -> no card highlighted.
    fireEvent.click(screen.getByTestId('assistant-button'));
    expect(getCurrentHint(store.getState())?.tier).toBe('CONCLUSION_QUESTION');
    expect(highlightedClueIds()).toEqual([]);

    // After 2 wrong combinations, Assistant produces PAIR_HIGHLIGHT on 2 cards of DED_01.
    act(() => {
      store.dispatch(submitCombination(['CLUE_01', 'CLUE_02']));
      store.dispatch(submitCombination(['CLUE_01', 'CLUE_02']));
    });
    fireEvent.click(screen.getByTestId('assistant-button'));
    const pairHint = getCurrentHint(store.getState());
    expect(pairHint?.tier).toBe('PAIR_HIGHLIGHT');
    if (pairHint?.tier === 'PAIR_HIGHLIGHT') {
      expect(highlightedClueIds().sort()).toEqual([...pairHint.cards].sort());
      for (const id of pairHint.cards) {
        const card = screen.getByTestId(`clue-card-${id}`);
        expect(card.classList.contains('highlighted')).toBe(true);
        expect(card.getAttribute('data-highlighted')).toBe('true');
      }
    }

    // After 4 wrong combinations, Assistant produces FULL_HIGHLIGHT on all 3 cards of DED_01.
    act(() => {
      store.dispatch(submitCombination(['CLUE_01', 'CLUE_02']));
      store.dispatch(submitCombination(['CLUE_01', 'CLUE_02']));
    });
    fireEvent.click(screen.getByTestId('assistant-button'));
    const fullHint = getCurrentHint(store.getState());
    expect(fullHint?.tier).toBe('FULL_HIGHLIGHT');
    if (fullHint?.tier === 'FULL_HIGHLIGHT') {
      expect(highlightedClueIds().sort()).toEqual([...fullHint.cards].sort());
      expect(highlightedClueIds()).toHaveLength(3);
    }

    // Solving DED_01 clears the stale hint -> no card highlighted (R21.5).
    act(() => {
      store.dispatch(submitCombination(['CLUE_01', 'CLUE_05', 'CLUE_06']));
    });
    expect(getCurrentHint(store.getState())).toBeNull();
    expect(highlightedClueIds()).toEqual([]);
  });

  test('marks Reconstruct_Action for RECONSTRUCT_POINTER and marks nothing when hint is null', () => {
    const { store, channel } = createBoardEnv(reachAllSolved(), 'EN');
    render(<DeductionBoard store={store} channel={channel} />);

    const reconstructButton = screen.getByTestId('reconstruct-button');
    expect(reconstructButton.classList.contains('highlighted')).toBe(false);
    expect(reconstructButton.getAttribute('data-highlighted')).toBeNull();
    expect(highlightedClueIds()).toEqual([]);

    // Request hint when all 3 conclusions are solved -> RECONSTRUCT_POINTER.
    fireEvent.click(screen.getByTestId('assistant-button'));
    expect(getCurrentHint(store.getState())?.tier).toBe('RECONSTRUCT_POINTER');
    expect(reconstructButton.classList.contains('highlighted')).toBe(true);
    expect(reconstructButton.getAttribute('data-highlighted')).toBe('true');
    expect(highlightedClueIds()).toEqual([]);
  });

  test('stubbed hint transitions cleanly between PAIR_HIGHLIGHT, FULL_HIGHLIGHT, RECONSTRUCT_POINTER, and null', () => {
    let stubHint: HintView | null = null;
    vi.mocked(getCurrentHint).mockImplementation(() => stubHint);
    const base = createStore(reachAllSolved());
    base.dispatch(setLanguage('EN'));
    const { store, channel, notify } = createStubStore(base.getState());
    render(<DeductionBoard store={store} channel={channel} />);

    expect(highlightedClueIds()).toEqual([]);
    expect(screen.getByTestId('reconstruct-button').getAttribute('data-highlighted')).toBeNull();

    stubHint = {
      tier: 'PAIR_HIGHLIGHT',
      ded: 'DED_01',
      cards: ['CLUE_01', 'CLUE_05'],
      textKey: 'hint.pairHighlight',
    };
    act(() => notify());
    expect(highlightedClueIds()).toEqual(['CLUE_01', 'CLUE_05']);
    expect(screen.getByTestId('reconstruct-button').getAttribute('data-highlighted')).toBeNull();

    stubHint = {
      tier: 'FULL_HIGHLIGHT',
      ded: 'DED_01',
      cards: ['CLUE_01', 'CLUE_05', 'CLUE_06'],
      textKey: 'hint.fullHighlight',
    };
    act(() => notify());
    expect(highlightedClueIds()).toEqual(['CLUE_01', 'CLUE_05', 'CLUE_06']);

    stubHint = { tier: 'RECONSTRUCT_POINTER', textKey: 'hint.reconstruct' };
    act(() => notify());
    expect(highlightedClueIds()).toEqual([]);
    expect(screen.getByTestId('reconstruct-button').getAttribute('data-highlighted')).toBe('true');

    stubHint = null;
    act(() => notify());
    expect(highlightedClueIds()).toEqual([]);
    expect(screen.getByTestId('reconstruct-button').getAttribute('data-highlighted')).toBeNull();
  });

  test('Assistant button dispatches requestHint() even when called on a stub store', () => {
    const { store, channel, dispatched } = createStubStore(
      createStore(freshEngineForTest()).getState(),
    );
    render(<DeductionBoard store={store} channel={channel} />);
    fireEvent.click(screen.getByTestId('assistant-button'));
    expect(dispatched).toContainEqual(requestHint());
  });
});

describe('Safe initial focus and X close button (R9.5, R11.3, R11.6, R27.4, R27.10)', () => {
  test('moves initial focus on mount to the Close button, never Reconstruct or Combine', () => {
    const { store, channel } = createBoardEnv(reachAllSolved(), 'EN');
    render(<DeductionBoard store={store} channel={channel} />);

    const closeButton = screen.getByRole('button', { name: uiEn[UI_KEYS.boardClose] });
    expect(document.activeElement).toBe(closeButton);
    expect(document.activeElement).not.toBe(screen.getByTestId('reconstruct-button'));
    expect(document.activeElement).not.toBe(screen.getByTestId('combine-button'));
  });

  test('X close dispatches closeDeductionBoard() back to ACT1 and synchronously calls pointerLock.request()', () => {
    const { store, channel, port } = createBoardEnv(reachAllClues(), 'EN');
    const requestSpy = vi.spyOn(channel.pointerLock, 'request');
    render(<DeductionBoard store={store} channel={channel} />);

    expect(getPhase(store.getState())).toBe('ACT2');
    expect(channel.pointerLock.get()).toBe('unlocked');

    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.boardClose] }));

    expect(getPhase(store.getState())).toBe('ACT1');
    expect(requestSpy).toHaveBeenCalledTimes(1);
    expect(port.request).toHaveBeenCalledTimes(1);
    expect(channel.pointerLock.get()).toBe('pending');
  });

  test('X close does not request Pointer Lock if Pause_Menu keeps the game out of Room_Mode', () => {
    const { store, channel, port } = createBoardEnv(reachAllClues(), 'EN');
    act(() => channel.pause.open());
    render(<DeductionBoard store={store} channel={channel} />);

    fireEvent.click(screen.getByRole('button', { name: uiEn[UI_KEYS.boardClose] }));

    expect(getPhase(store.getState())).toBe('ACT1');
    expect(port.request).not.toHaveBeenCalled();
  });
});

describe('Pinned Case Subject dossier and unpinned clue slots', () => {
  test('renders pinned FamilyPhotoArt dossier, progress chips, and 7 empty slots when no clues exist', () => {
    const { store, channel } = createBoardEnv(reachAct1(), 'EN');
    const { container } = render(<DeductionBoard store={store} channel={channel} />);

    const dossier = screen.getByTestId('board-subject-dossier');
    expect(dossier).toBeTruthy();

    const photoPin = screen.getByTestId('board-subject-photo');
    expect(photoPin.getAttribute('aria-hidden')).toBe('true');
    const photoImg = photoPin.querySelector('img');
    expect(photoImg).toBeTruthy();
    expect(photoPin.querySelector('[data-evidence]')).toBeNull();

    expect(screen.getByTestId('board-subject-title').textContent).toBe(
      'Case #01 Subject — Ms. Lan & Minh',
    );
    expect(screen.getByTestId('board-subject-meta').textContent).toContain('300M VND');
    expect(screen.getByTestId('board-clue-progress').textContent).toBe('Clues: 0/7');
    expect(screen.getByTestId('board-conclusion-progress').textContent).toBe('Conclusions: 0/3');

    const emptySlots = screen.getByTestId('board-empty-slots');
    expect(emptySlots.getAttribute('aria-hidden')).toBe('true');
    expect(emptySlots.querySelectorAll('.empty-clue-slot')).toHaveLength(7);

    // Readability guard: no CSS url(...) backgroundImage anywhere inside DeductionBoard.
    const styleText = container.querySelector('style')?.textContent ?? '';
    expect(styleText).not.toMatch(/url\s*\(/i);

    act(() => {
      store.dispatch(setLanguage('VI'));
    });
    expect(screen.getByTestId('board-subject-title').textContent).toBe(
      'Hồ sơ #01 — Cô Lan & Minh',
    );
    expect(screen.getByTestId('board-clue-progress').textContent).toBe('Manh mối: 0/7');
    expect(screen.getByTestId('board-conclusion-progress').textContent).toBe('Kết luận: 0/3');
  });

  test('updates dossier chips with collected clues and solved conclusions and hides empty slots', () => {
    const { store, channel } = createBoardEnv(reachSolved(['DED_03']), 'EN');
    render(<DeductionBoard store={store} channel={channel} />);

    expect(screen.getByTestId('board-clue-progress').textContent).toBe('Clues: 7/7');
    expect(screen.getByTestId('board-conclusion-progress').textContent).toBe('Conclusions: 1/3');
    expect(screen.queryByTestId('board-empty-slots')).toBeNull();
  });
});
