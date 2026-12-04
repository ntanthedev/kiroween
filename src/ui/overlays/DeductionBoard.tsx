// The Deduction_Board and Reconstruct_Action (script section 7; R1.1, R9.5,
// R11.3, R11.6, R20.2-R20.8, R21.1, R21.3-R21.5, R24.1, D-5).
//
// Shown in the Overlay layer while `getPhase` returns ACT2. It renders the
// collected Clue_Cards of `getNotebook`, the solved Conclusions of
// `getSolvedConclusionCards`, the ordered `DED_01 -> DED_02 -> DED_03` chain of
// `getConclusionChain` once all three are solved, and `Reconstruct_Action` with
// `leadLineKey` iff `getReconstruct().available === true`.
//
// The UI copies no combination rule (D-5): every Combine press dispatches
// `submitCombination(selected)`, clears the selection, and derives R20.5
// feedback strictly by comparing `getSolvedCount` and `getWrongCombinationCount`
// before and after the dispatch. Esc and H are routed by `useRoomKeys`; X
// dispatches `closeDeductionBoard()` and synchronously calls
// `channel.pointerLock.request()` when the click returns the Game to Room_Mode.
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import {
  closeDeductionBoard,
  getConclusionChain,
  getCurrentHint,
  getNotebook,
  getPhase,
  getReconstruct,
  getRestartConfirmation,
  getRunIdentity,
  getSolvedConclusionCards,
  getSolvedCount,
  getWrongCombinationCount,
  pressReconstruct,
  requestHint,
  submitCombination,
  type ClueCard,
  type ClueId,
  type DedId,
  type EngineStore,
} from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { inputGate } from '../../interaction/inputGate';
import { t, type UiLanguage } from '../../locales/ui';
import { useLanguage, useSelector } from '../hooks';
import { UI_KEYS } from '../uiKeys';
import { FamilyPhotoArt } from './photos/FamilyPhotoArt';

export type DeductionBoardProps = {
  store: EngineStore;
  channel: InteractionChannel;
};

type CombinationFeedback =
  | { readonly kind: 'none' }
  | { readonly kind: 'solved'; readonly ded: DedId | null }
  | { readonly kind: 'noConclusion' }
  | { readonly kind: 'nothingFormed' };

type StringSegment = {
  readonly from: ClueId;
  readonly to: ClueId;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
};

type RedStringGeometry = {
  readonly viewBox: string;
  readonly segments: readonly StringSegment[];
};

const NONE_FEEDBACK: CombinationFeedback = { kind: 'none' };
const TOTAL_CLUE_SLOTS = 7;
const TOTAL_CONCLUSION_SLOTS = 3;

const BOARD_SUBJECT_FALLBACKS = {
  'ui.board.subject.title': {
    EN: 'Case #01 Subject — Ms. Lan & Minh',
    VI: 'Hồ sơ #01 — Cô Lan & Minh',
  },
  'ui.board.subject.meta': {
    EN: '23:40 Living Room • 300M VND passbook torn • Missing in heavy rain',
    VI: 'Phòng khách 23:40 • Sổ tiết kiệm 300 triệu bị xé • Lao ra ngoài trời mưa',
  },
} as const;

function resolveSubjectText(
  language: UiLanguage,
  key: keyof typeof BOARD_SUBJECT_FALLBACKS,
): string {
  try {
    return t(language, key);
  } catch {
    return BOARD_SUBJECT_FALLBACKS[key][language];
  }
}

/**
 * Zero-specificity (`:where(...)`) fallback theme so the board stays >= 16 px,
 * opaque, and >= 4.5:1 contrast (R24.1, R24.5, R24.6) even before the external
 * `deduction-board.css` stylesheet is loaded, while letting any loaded rule in
 * `deduction-board.css` override every visual property cleanly.
 */
const FALLBACK_CSS = `
:where(.deduction-board) {
  box-sizing: border-box;
  width: min(60rem, calc(100% - 4rem));
  max-height: calc(100% - 9rem);
  overflow-x: hidden;
  overflow-y: auto;
  padding: 0.85rem 1.35rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.72rem;
  color: #f4f1e6;
  background: #10141c;
  border: 1px solid #5b6b8a;
  border-radius: 8px;
  font-size: max(1rem, 16px);
  line-height: 1.5;
  pointer-events: auto;
}
:where(.deduction-board header) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}
:where(.deduction-board h2, .deduction-board h3, .deduction-board h4) {
  margin: 0;
}
:where(.deduction-board p) {
  margin: 0;
}
:where(.deduction-board .close) {
  min-width: 2.5rem;
  padding: 0.25rem 0.6rem;
  color: #eceff4;
  background: #3a2230;
  border: 1px solid #a05a73;
  border-radius: 4px;
  font-weight: 700;
}
:where(.deduction-board .board-dossier) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 0.55rem 0.75rem;
  background-color: #141d1b;
  background-image: linear-gradient(135deg, rgba(24, 34, 32, 0.96), rgba(14, 21, 20, 0.98));
  border: 1px solid #a68b60;
  border-left: 3px solid #b83d39;
  border-radius: 6px;
}
:where(.deduction-board .dossier-photo-pin) {
  position: relative;
  flex: 0 0 auto;
  width: 4.5rem;
  padding-top: 0.3rem;
}
:where(.deduction-board .dossier-pushpin) {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  pointer-events: none;
}
:where(.deduction-board .dossier-photo-frame) {
  padding: 0.2rem 0.2rem 0.36rem;
  background: #dfd3b6;
  border: 1px solid #a68b60;
  border-radius: 2px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55);
  transform: rotate(-3deg);
}
:where(.deduction-board .dossier-meta-col) {
  flex: 1 1 16rem;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.22rem;
}
:where(.deduction-board .dossier-subject-title) {
  font-size: max(1.05rem, 16px);
  line-height: 1.35;
  color: #e9cf95;
}
:where(.deduction-board .dossier-subject-meta) {
  font-size: max(1rem, 16px);
  line-height: 1.4;
  color: #ede6d6;
}
:where(.deduction-board .dossier-chips) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.15rem;
}
:where(.deduction-board .dossier-chip) {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.18rem 0.65rem;
  font-size: max(1rem, 16px);
  font-weight: 700;
  line-height: 1.35;
  color: #f4f1e6;
  background: #281819;
  border: 1px solid #c95246;
  border-radius: 999px;
}
:where(.deduction-board .dossier-pin-dot) {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background: #e05252;
  flex: 0 0 auto;
}
:where(.deduction-board .dossier-chip-thread) {
  width: 1.25rem;
  height: 2px;
  background: #c95246;
  flex: 0 0 auto;
}
:where(.deduction-board [data-evidence]) {
  font-size: max(1rem, 16px);
  line-height: 1.5;
}
:where(.deduction-board .board-clues-empty) {
  color: #f4f1e6;
  font-size: max(1rem, 16px);
}
:where(.deduction-board .board-empty-slots) {
  margin-top: 0.45rem;
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.45rem;
}
@media (max-width: 720px) {
  :where(.deduction-board .board-empty-slots) {
    grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr));
  }
}
:where(.deduction-board .empty-clue-slot) {
  position: relative;
  min-height: 2.1rem;
  padding: 0.45rem 0.5rem 0.4rem;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 0.24rem;
  background: rgba(15, 23, 22, 0.78);
  border: 1px dashed rgba(212, 180, 124, 0.36);
  border-radius: 4px;
}
:where(.deduction-board .empty-slot-pin) {
  position: absolute;
  top: 0.24rem;
  left: 50%;
  transform: translateX(-50%);
  width: 0.38rem;
  height: 0.38rem;
  border-radius: 50%;
  background: #4a1f21;
  border: 1.5px solid #b84b47;
}
:where(.deduction-board .empty-slot-bar) {
  display: block;
  height: 0.35rem;
  border-radius: 2px;
  background: rgba(212, 180, 124, 0.18);
}
:where(.deduction-board .empty-slot-bar.short) {
  width: 58%;
}
:where(.deduction-board .empty-slot-bar.long) {
  width: 86%;
}
:where(.deduction-board .board-canvas) {
  position: relative;
}
:where(.deduction-board .red-string line) {
  stroke: #d94c4c;
  stroke-width: 3;
  stroke-linecap: round;
}
:where(.deduction-board .clue-cards) {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 0.75rem;
}
:where(.deduction-board .clue-card) {
  box-sizing: border-box;
  width: 100%;
  padding: 0.75rem 0.9rem;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  text-align: left;
  font-size: max(1rem, 16px);
  line-height: 1.45;
  color: #f4f1e6;
  background: #1c2433;
  border: 1px solid #5b6b8a;
  border-radius: 6px;
}
:where(.deduction-board .clue-card.selected) {
  color: #f4f1e6;
  background: #2e1d24;
  border: 2px solid #e05252;
}
:where(.deduction-board .clue-card.highlighted) {
  color: #1b1f1b;
  background: #f2e5b2;
  border: 2px solid #e6be4c;
}
:where(.deduction-board .clue-card.selected.highlighted) {
  color: #1b1f1b;
  background: #f2e5b2;
  border: 2px solid #c93b3b;
  box-shadow: 0 0 0 2px #e6be4c;
}
:where(.deduction-board .board-actions) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
:where(.deduction-board .combine-button, .deduction-board .assistant-button) {
  padding: 0.5rem 1.1rem;
  color: #f4f1e6;
  background: #1c2433;
  border: 1px solid #5b6b8a;
  border-radius: 5px;
  font-size: 1rem;
  font-weight: 700;
}
:where(.deduction-board .deduction-feedback) {
  padding: 0.6rem 0.9rem;
  color: #f4f1e6;
  background: #18202c;
  border: 1px solid #5b6b8a;
  border-left: 3px solid #ffd36b;
  border-radius: 4px;
  font-size: max(1rem, 16px);
}
:where(.deduction-board .solved-conclusions, .deduction-board .conclusion-chain) {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
:where(.deduction-board .conclusion-card) {
  padding: 0.75rem 1rem;
  color: #f4f1e6;
  background: #161c26;
  border: 1px solid #5b6b8a;
  border-left: 4px solid #d94c4c;
  border-radius: 5px;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: max(1rem, 16px);
}
:where(.deduction-board .conclusion-chain) {
  padding: 0.9rem 1rem;
  border: 1.5px solid #ffd36b;
  border-radius: 6px;
}
:where(.deduction-board .reconstruct-section) {
  padding: 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  text-align: center;
  background: #161c26;
  border: 1.5px solid #ffd36b;
  border-radius: 6px;
}
:where(.deduction-board .reconstruct-lead) {
  font-size: 1.15rem;
  font-style: italic;
  color: #ffd36b;
}
:where(.deduction-board .reconstruct-button) {
  min-width: 15rem;
  padding: 0.7rem 1.5rem;
  color: #f6eee2;
  background: #5a1f24;
  border: 1.5px solid #ffd36b;
  border-radius: 5px;
  font-size: 1.05rem;
  font-weight: 700;
}
:where(.deduction-board .reconstruct-button.highlighted) {
  border-color: #f2c94c;
  box-shadow: 0 0 0 3px rgba(242, 201, 76, 0.55);
}
`;

function buildFallbackGeometry(
  cards: readonly ClueCard[],
  selected: readonly ClueId[],
): RedStringGeometry {
  if (selected.length < 2) return { viewBox: '0 0 100 100', segments: [] };
  const rows = Math.max(1, Math.ceil(cards.length / 2));
  const points = selected.map((clueId, order) => {
    const index = cards.findIndex((card) => card.clueId === clueId);
    const slot = index >= 0 ? index : order;
    const col = slot % 2;
    const row = Math.floor(slot / 2);
    return {
      clueId,
      x: col === 0 ? 25 : 75,
      y: ((row + 0.5) / rows) * 100,
    };
  });
  const segments: StringSegment[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (a !== undefined && b !== undefined) {
      segments.push({ from: a.clueId, to: b.clueId, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }
  }
  return { viewBox: '0 0 100 100', segments };
}

function measureDomGeometry(
  canvas: HTMLDivElement | null,
  cardNodes: ReadonlyMap<ClueId, HTMLButtonElement>,
  selected: readonly ClueId[],
): RedStringGeometry | null {
  if (canvas === null || selected.length < 2) return null;
  const canvasRect = canvas.getBoundingClientRect();
  if (canvasRect.width <= 0 || canvasRect.height <= 0) return null;
  const points: { clueId: ClueId; x: number; y: number }[] = [];
  for (const clueId of selected) {
    const node = cardNodes.get(clueId);
    if (node === undefined) return null;
    const rect = node.getBoundingClientRect();
    points.push({
      clueId,
      x: rect.left - canvasRect.left + rect.width / 2,
      y: rect.top - canvasRect.top + rect.height / 2,
    });
  }
  const segments: StringSegment[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (a !== undefined && b !== undefined) {
      segments.push({ from: a.clueId, to: b.clueId, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }
  }
  return { viewBox: `0 0 ${canvasRect.width} ${canvasRect.height}`, segments };
}

export function DeductionBoard({ store, channel }: DeductionBoardProps) {
  const language = useLanguage(store);
  const runId = useSelector(store, getRunIdentity);
  const cards = useSelector(store, getNotebook);
  const solvedCards = useSelector(store, getSolvedConclusionCards);
  const solvedCount = useSelector(store, getSolvedCount);
  const conclusionChain = useSelector(store, getConclusionChain);
  const reconstruct = useSelector(store, getReconstruct);
  const hint = useSelector(store, getCurrentHint);

  const [selected, setSelected] = useState<ClueId[]>([]);
  const [feedback, setFeedback] = useState<CombinationFeedback>(NONE_FEEDBACK);
  const [reconstructPending, setReconstructPending] = useState(false);
  const [measured, setMeasured] = useState<{
    readonly key: string;
    readonly geometry: RedStringGeometry;
  } | null>(null);

  const closeButton = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const cardNodesRef = useRef<Map<ClueId, HTMLButtonElement>>(new Map());
  const reconstructDispatchedRef = useRef(false);
  const lastRunIdRef = useRef(runId);

  // R11.6: move focus on open onto a safe control (never Reconstruct or Combine).
  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  // Clear local UI state if a new Run starts while mounted.
  useEffect(() => {
    if (lastRunIdRef.current === runId) return;
    lastRunIdRef.current = runId;
    reconstructDispatchedRef.current = false;
    setSelected([]);
    setFeedback(NONE_FEEDBACK);
    setReconstructPending(false);
  }, [runId]);

  const showReconstruct = reconstruct?.available === true;

  // Release the Reconstruct single-dispatch guard if the action becomes unavailable again.
  useEffect(() => {
    if (!showReconstruct) {
      reconstructDispatchedRef.current = false;
      setReconstructPending(false);
    }
  }, [showReconstruct]);

  const collectedIds = useMemo(() => new Set(cards.map((card) => card.clueId)), [cards]);
  const effectiveSelected = useMemo(
    () => selected.filter((clueId) => collectedIds.has(clueId)),
    [selected, collectedIds],
  );
  const selectionKey = `${cards.map((c) => c.clueId).join(',')}|${effectiveSelected.join(',')}`;

  const fallbackGeometry = useMemo(
    () => buildFallbackGeometry(cards, effectiveSelected),
    [cards, effectiveSelected],
  );

  useLayoutEffect(() => {
    if (effectiveSelected.length < 2) return;
    const sync = () => {
      const next = measureDomGeometry(canvasRef.current, cardNodesRef.current, effectiveSelected);
      if (next !== null) setMeasured({ key: selectionKey, geometry: next });
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [effectiveSelected, selectionKey]);

  const redStringGeometry =
    measured !== null && measured.key === selectionKey ? measured.geometry : fallbackGeometry;

  const hintedClues = useMemo<ReadonlySet<ClueId>>(() => {
    if (hint !== null && (hint.tier === 'PAIR_HIGHLIGHT' || hint.tier === 'FULL_HIGHLIGHT')) {
      return new Set<ClueId>(hint.cards);
    }
    return new Set<ClueId>();
  }, [hint]);

  const reconstructHighlighted = hint?.tier === 'RECONSTRUCT_POINTER';

  const toggleCard = (clueId: ClueId) => {
    setSelected((prev) =>
      prev.includes(clueId) ? prev.filter((id) => id !== clueId) : [...prev, clueId],
    );
  };

  // R20.4, R20.5, D-5: always dispatch submitCombination(selected), clear the
  // selection, and derive feedback strictly from before/after Selector counts.
  const handleCombine = () => {
    const beforeState = store.getState();
    const beforeSolvedCount = getSolvedCount(beforeState);
    const beforeWrongCount = getWrongCombinationCount(beforeState);
    const beforeSolvedIds = new Set(getSolvedConclusionCards(beforeState).map((card) => card.ded));

    store.dispatch(submitCombination(effectiveSelected));
    setSelected([]);

    const afterState = store.getState();
    const afterSolvedCount = getSolvedCount(afterState);
    const afterWrongCount = getWrongCombinationCount(afterState);

    if (afterSolvedCount > beforeSolvedCount) {
      const newest = getSolvedConclusionCards(afterState).find((card) => !beforeSolvedIds.has(card.ded));
      setFeedback({ kind: 'solved', ded: newest?.ded ?? null });
    } else if (afterWrongCount > beforeWrongCount) {
      setFeedback({ kind: 'noConclusion' });
    } else {
      setFeedback({ kind: 'nothingFormed' });
    }
  };

  // R1.1: dispatch pressReconstruct() once per press (ignore repeat keys,
  // double-click detail > 1, and any subsequent activation post-dispatch).
  const dispatchReconstructOnce = () => {
    if (reconstructDispatchedRef.current) return;
    reconstructDispatchedRef.current = true;
    setReconstructPending(true);
    store.dispatch(pressReconstruct());
  };

  const handleReconstructClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail > 1) return;
    dispatchReconstructOnce();
  };

  const handleReconstructKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (event.repeat) return;
    dispatchReconstructOnce();
  };

  const handleReconstructKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === ' ') event.preventDefault();
  };

  // R9.5, R11.3: X dispatches closeDeductionBoard() and synchronously requests
  // Pointer Lock when the click returns the Game to Room_Mode.
  const handleClose = () => {
    store.dispatch(closeDeductionBoard());
    const state = store.getState();
    const mode = inputGate(
      getPhase(state),
      channel.overlay.get(),
      channel.presentationContract.getPauseOpen(),
      getRestartConfirmation(state),
      channel.transitionPlaying.get(),
    );
    if (mode === 'room') channel.pointerLock.request();
  };

  return (
    <section
      className="deduction-board"
      data-testid="deduction-board"
      role="dialog"
      aria-label={t(language, UI_KEYS.boardTitle)}
      style={{
        position: 'absolute',
        top: '7.5rem',
        left: '50%',
        transform: 'translateX(-50%)',
        padding: '0.85rem 1.35rem 1rem',
        gap: '0.72rem',
      }}
    >
      <style>{FALLBACK_CSS}</style>
      <header>
        <h2>{t(language, UI_KEYS.boardTitle)}</h2>
        <button
          ref={closeButton}
          type="button"
          className="close"
          data-testid="board-close"
          aria-label={t(language, UI_KEYS.boardClose)}
          onClick={handleClose}
        >
          X
        </button>
      </header>

      <div className="board-dossier" data-testid="board-subject-dossier">
        <div className="dossier-photo-pin" data-testid="board-subject-photo" aria-hidden="true">
          <svg
            className="dossier-pushpin"
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
          >
            <circle cx="9" cy="9" r="6" fill="#9e2424" stroke="#f0c8a8" strokeWidth="1.2" />
            <circle cx="7.5" cy="7.5" r="2.2" fill="#e5635d" />
          </svg>
          <div className="dossier-photo-frame">
            <FamilyPhotoArt />
          </div>
        </div>
        <div className="dossier-meta-col">
          <h3 className="dossier-subject-title" data-testid="board-subject-title">
            {resolveSubjectText(language, 'ui.board.subject.title')}
          </h3>
          <p className="dossier-subject-meta" data-testid="board-subject-meta">
            {resolveSubjectText(language, 'ui.board.subject.meta')}
          </p>
          <div className="dossier-chips">
            <span className="dossier-chip" data-testid="board-clue-progress">
              <span className="dossier-pin-dot" aria-hidden="true" />
              {language === 'VI'
                ? `Manh mối: ${cards.length}/${TOTAL_CLUE_SLOTS}`
                : `Clues: ${cards.length}/${TOTAL_CLUE_SLOTS}`}
            </span>
            <span className="dossier-chip-thread" aria-hidden="true" />
            <span className="dossier-chip" data-testid="board-conclusion-progress">
              <span className="dossier-pin-dot" aria-hidden="true" />
              {language === 'VI'
                ? `Kết luận: ${solvedCount}/${TOTAL_CONCLUSION_SLOTS}`
                : `Conclusions: ${solvedCount}/${TOTAL_CONCLUSION_SLOTS}`}
            </span>
          </div>
        </div>
      </div>

      <p className="board-instructions" data-testid="board-instructions">
        {t(language, UI_KEYS.boardInstructions)}
      </p>

      <div className="board-clues-section">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: '0.75rem',
            marginBottom: '0.35rem',
          }}
        >
          <h3>{t(language, UI_KEYS.boardCluesHeading)}</h3>
          <p className="board-selected-count" data-testid="board-selected-count">
            {t(language, UI_KEYS.boardSelectedCount, { count: effectiveSelected.length })}
          </p>
        </div>

        {cards.length === 0 ? (
          <>
            <p
              className="board-clues-empty"
              data-testid="board-clues-empty"
              data-evidence="board-clues-empty"
            >
              {t(language, UI_KEYS.boardCluesEmpty)}
            </p>
            <div
              className="board-empty-slots"
              data-testid="board-empty-slots"
              aria-hidden="true"
            >
              {Array.from({ length: TOTAL_CLUE_SLOTS }, (_, idx) => (
                <div key={idx} className="empty-clue-slot">
                  <span className="empty-slot-pin" />
                  <span className="empty-slot-bar short" />
                  <span className="empty-slot-bar long" />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="board-canvas" ref={canvasRef}>
            {effectiveSelected.length >= 2 ? (
              <svg
                className="red-string"
                data-testid="red-string"
                role="img"
                aria-label={t(language, UI_KEYS.boardRedString)}
                viewBox={redStringGeometry.viewBox}
                preserveAspectRatio="none"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                  zIndex: 0,
                }}
              >
                {redStringGeometry.segments.map((seg) => (
                  <line
                    key={`${seg.from}-${seg.to}`}
                    data-from={seg.from}
                    data-to={seg.to}
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                  />
                ))}
              </svg>
            ) : null}

            <ul className="clue-cards" style={{ position: 'relative', zIndex: 1 }}>
              {cards.map((card) => {
                const isSelected = effectiveSelected.includes(card.clueId);
                const isHighlighted = hintedClues.has(card.clueId);
                const cardClass = [
                  'clue-card',
                  isSelected ? 'selected' : '',
                  isHighlighted ? 'highlighted' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <li key={card.clueId}>
                    <button
                      ref={(node) => {
                        if (node === null) cardNodesRef.current.delete(card.clueId);
                        else cardNodesRef.current.set(card.clueId, node);
                      }}
                      type="button"
                      className={cardClass}
                      data-testid={`clue-card-${card.clueId}`}
                      data-clue-id={card.clueId}
                      aria-pressed={isSelected}
                      data-selected={isSelected ? 'true' : undefined}
                      data-highlighted={isHighlighted ? 'true' : undefined}
                      data-evidence={`board-clue-${card.clueId}`}
                      onClick={() => toggleCard(card.clueId)}
                    >
                      <strong>{t(language, card.titleKey)}</strong>
                      <span>{t(language, card.summaryKey)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="board-actions">
        <button
          type="button"
          className="combine-button"
          data-testid="combine-button"
          onClick={handleCombine}
        >
          {t(language, UI_KEYS.boardCombine)}
        </button>
        <button
          type="button"
          className="assistant-button"
          data-testid="assistant-button"
          onClick={() => store.dispatch(requestHint())}
        >
          {t(language, UI_KEYS.boardAssistant)}
        </button>
      </div>

      {feedback.kind === 'noConclusion' ? (
        <p
          className="deduction-feedback"
          role="status"
          data-testid="deduction-feedback"
          data-feedback="no-conclusion"
        >
          {t(language, UI_KEYS.boardNoConclusion)}
        </p>
      ) : feedback.kind === 'nothingFormed' ? (
        <p
          className="deduction-feedback"
          role="status"
          data-testid="deduction-feedback"
          data-feedback="nothing-formed"
        >
          {t(language, UI_KEYS.boardNothingFormed)}
        </p>
      ) : null}

      {conclusionChain !== null ? (
        <div className="board-chain-section">
          <h3 style={{ marginBottom: '0.5rem' }}>{t(language, UI_KEYS.boardChainHeading)}</h3>
          <ol className="conclusion-chain" data-testid="conclusion-chain">
            {conclusionChain.map((card) => (
              <li
                key={card.ded}
                className="conclusion-card"
                data-testid={`conclusion-card-${card.ded}`}
                data-ded-id={card.ded}
                data-newly-solved={
                  feedback.kind === 'solved' && feedback.ded === card.ded ? 'true' : undefined
                }
                data-evidence={`conclusion-${card.ded}`}
              >
                <h4>{t(language, card.headingKey)}</h4>
                <p>{t(language, card.textKey)}</p>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <div className="board-conclusions-section">
          <h3 style={{ marginBottom: '0.35rem' }}>{t(language, UI_KEYS.boardConclusionsHeading)}</h3>
          {solvedCards.length === 0 ? (
            <p data-testid="board-conclusions-empty">{t(language, UI_KEYS.boardConclusionsEmpty)}</p>
          ) : (
            <ul className="solved-conclusions" data-testid="solved-conclusions">
              {solvedCards.map((card) => (
                <li
                  key={card.ded}
                  className="conclusion-card"
                  data-testid={`conclusion-card-${card.ded}`}
                  data-ded-id={card.ded}
                  data-newly-solved={
                    feedback.kind === 'solved' && feedback.ded === card.ded ? 'true' : undefined
                  }
                  data-evidence={`conclusion-${card.ded}`}
                >
                  <h4>{t(language, card.headingKey)}</h4>
                  <p>{t(language, card.textKey)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {showReconstruct && reconstruct !== null ? (
        <div className="reconstruct-section" data-testid="reconstruct-section">
          <p
            className="reconstruct-lead"
            data-testid="reconstruct-lead"
            data-evidence="reconstruct-lead"
          >
            {t(language, reconstruct.leadLineKey)}
          </p>
          <button
            type="button"
            className={reconstructHighlighted ? 'reconstruct-button highlighted' : 'reconstruct-button'}
            data-testid="reconstruct-button"
            data-highlighted={reconstructHighlighted ? 'true' : undefined}
            disabled={reconstructPending}
            onClick={handleReconstructClick}
            onKeyDown={handleReconstructKeyDown}
            onKeyUp={handleReconstructKeyUp}
          >
            {t(language, UI_KEYS.boardReconstruct)}
          </button>
        </div>
      ) : null}
    </section>
  );
}
