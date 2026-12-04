// Case #02 ACT2 3-Verdict Evidence & Hypotheses Board.
// Evaluates H1 (REFUTED), H2 (SUPPORTED + 19:14 -> 19:22 chronology), and
// H3 (INSUFFICIENT + single-source callout), reveals the 5-step timeline once
// all three hypotheses are solved, and triggers Reconstruct into ACT3.
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
} from 'react';
import {
  CASE02_BOARD_KEYS,
  CASE02_H2_CHRONOLOGY_LABEL_KEY,
  CASE02_HUD_EVIDENCE_COUNTER_KEY,
  CASE02_VERDICTS,
  case02VerdictKey,
  closeCase02Board,
  dismissH3Callout,
  getCase02BoardView,
  getCase02CurrentHint,
  getCase02EnginePhase,
  getCase02Journal,
  getCase02Preferences,
  getCase02RestartConfirmation,
  getCase02RunId,
  pressCase02Reconstruct,
  requestCase02Hint,
  submitHypothesis,
  type Case02EvidenceId,
  type Case02HypothesisId,
  type Case02State,
  type Case02Store,
  type Case02Verdict,
} from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import { inputGate } from '../../interaction/inputGate';
import { t, type UiLanguage } from '../../locales/ui';
import { activateProps } from '../hooks';
import { UI_KEYS } from '../uiKeys';
import './case02-board-debrief.css';

export type Case02BoardProps = {
  readonly case02Store: Case02Store;
  readonly channel?: InteractionChannel;
  readonly onClosedByClick?: () => void;
};

function useLocalCase02Selector<T>(
  store: Case02Store,
  selector: (state: Case02State) => T,
): T {
  const cache = useRef<{ state: Case02State; selector: (state: Case02State) => T; value: T } | null>(null);
  const getSnapshot = (): T => {
    const state = store.getState();
    const hit = cache.current;
    if (hit !== null && hit.state === state && hit.selector === selector) return hit.value;
    const value = selector(state);
    cache.current = { state, selector, value };
    return value;
  };
  return useSyncExternalStore(store.subscribe, getSnapshot);
}

function useCase02Lang(store: Case02Store): UiLanguage {
  return useLocalCase02Selector(store, (state) => getCase02Preferences(state).language);
}

export function Case02Board({ case02Store, channel, onClosedByClick }: Case02BoardProps) {
  const language = useCase02Lang(case02Store);
  const runId = useLocalCase02Selector(case02Store, getCase02RunId);
  const board = useLocalCase02Selector(case02Store, getCase02BoardView);
  const journal = useLocalCase02Selector(case02Store, getCase02Journal);
  const hint = useLocalCase02Selector(case02Store, getCase02CurrentHint);
  const reduceEffects = useLocalCase02Selector(
    case02Store,
    (state) => getCase02Preferences(state).reduceEffects,
  );

  const [selectedHypothesis, setSelectedHypothesis] = useState<Case02HypothesisId>('H1');
  const [selectedEvidence, setSelectedEvidence] = useState<Case02EvidenceId[]>([]);
  const [selectedVerdict, setSelectedVerdict] = useState<Case02Verdict | null>(null);
  const [chronologyFirst, setChronologyFirst] = useState<Case02EvidenceId | ''>('');
  const [chronologySecond, setChronologySecond] = useState<Case02EvidenceId | ''>('');
  const [reconstructPending, setReconstructPending] = useState(false);

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const reconstructDispatchedRef = useRef(false);
  const lastRunIdRef = useRef(runId);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (lastRunIdRef.current === runId) return;
    lastRunIdRef.current = runId;
    reconstructDispatchedRef.current = false;
    setSelectedHypothesis('H1');
    setSelectedEvidence([]);
    setSelectedVerdict(null);
    setChronologyFirst('');
    setChronologySecond('');
    setReconstructPending(false);
  }, [runId]);

  const reconstructAvailable = board?.reconstructAvailable === true;
  useEffect(() => {
    if (!reconstructAvailable) {
      reconstructDispatchedRef.current = false;
      setReconstructPending(false);
    }
  }, [reconstructAvailable]);

  const collectedSet = useMemo(
    () => new Set(board?.collectedEvidence ?? []),
    [board?.collectedEvidence],
  );
  const effectiveSelected = useMemo(
    () => selectedEvidence.filter((id) => collectedSet.has(id)),
    [selectedEvidence, collectedSet],
  );

  const hintedEvidenceSet = useMemo<ReadonlySet<Case02EvidenceId>>(() => {
    if (hint !== null && hint.tier === 'HYPOTHESIS_GUIDE') {
      return new Set(hint.evidenceIds);
    }
    return new Set();
  }, [hint]);

  if (board === null) return null;

  const activeSpec =
    board.hypotheses.find((h) => h.hypothesisId === selectedHypothesis) ?? board.hypotheses[0];
  const isSolved = activeSpec?.solved === true;
  const requiresChronology = activeSpec?.requiresChronology === true;
  const reconstructHighlighted = hint?.tier === 'RECONSTRUCT_POINTER';

  const resetWorkbench = () => {
    setSelectedEvidence([]);
    setSelectedVerdict(null);
    setChronologyFirst('');
    setChronologySecond('');
  };

  const selectHypothesis = (id: Case02HypothesisId) => {
    if (id === selectedHypothesis) return;
    setSelectedHypothesis(id);
    resetWorkbench();
  };

  const toggleEvidence = (id: Case02EvidenceId) => {
    setSelectedEvidence((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = () => {
    if (selectedVerdict === null || isSolved) return;
    const beforeSolvedCount = getCase02BoardView(case02Store.getState())?.solvedHypotheses.length ?? 0;

    case02Store.dispatch(
      submitHypothesis({
        hypothesisId: selectedHypothesis,
        verdict: selectedVerdict,
        evidenceIds: effectiveSelected,
        ...(requiresChronology
          ? {
              chronology: [
                chronologyFirst === '' ? null : chronologyFirst,
                chronologySecond === '' ? null : chronologySecond,
              ] as const,
            }
          : {}),
      }),
    );

    const afterSolvedCount = getCase02BoardView(case02Store.getState())?.solvedHypotheses.length ?? 0;
    if (afterSolvedCount > beforeSolvedCount) {
      resetWorkbench();
    }
  };

  const handleClose = () => {
    case02Store.dispatch(closeCase02Board());
    if (channel !== undefined) {
      const state = case02Store.getState();
      const mode = inputGate(
        getCase02EnginePhase(state),
        channel.overlay.get(),
        channel.presentationContract.getPauseOpen(),
        getCase02RestartConfirmation(state),
        channel.transitionPlaying.get(),
      );
      if (mode === 'room') channel.pointerLock.request();
    }
    onClosedByClick?.();
  };

  const dispatchReconstructOnce = () => {
    if (reconstructDispatchedRef.current) return;
    reconstructDispatchedRef.current = true;
    setReconstructPending(true);
    case02Store.dispatch(pressCase02Reconstruct());
  };

  const handleReconstructClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail > 1) return;
    dispatchReconstructOnce();
  };

  const handleReconstructKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (event.repeat) return;
    dispatchReconstructOnce();
  };

  const handleReconstructKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === ' ') event.preventDefault();
  };

  const earlierLabel = language === 'VI' ? 'Trước (19:14)' : 'Earlier (19:14)';
  const laterLabel = language === 'VI' ? 'Sau (19:22)' : 'Later (19:22)';
  const emptyOptionLabel = '—';

  return (
    <section
      className="case02-board"
      data-testid="case02-board"
      data-reduce-effects={reduceEffects ? 'true' : 'false'}
      role="dialog"
      aria-label={t(language, CASE02_BOARD_KEYS.title)}
    >
      <header>
        <h2>{t(language, CASE02_BOARD_KEYS.title)}</h2>
        <button
          ref={closeButtonRef}
          type="button"
          className="case02-close-btn"
          data-testid="case02-board-close"
          aria-label={t(language, CASE02_BOARD_KEYS.close)}
          onClick={handleClose}
        >
          X
        </button>
      </header>

      <p className="case02-board-instructions" data-testid="case02-board-instructions">
        {t(language, CASE02_BOARD_KEYS.instructions)}
      </p>

      <div className="case02-board-hypotheses" role="group" aria-label={t(language, CASE02_BOARD_KEYS.title)}>
        {board.hypotheses.map((h) => {
          const isSelected = h.hypothesisId === selectedHypothesis;
          const classes = [
            'case02-hypothesis-card',
            isSelected ? 'selected' : '',
            h.solved ? 'solved' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={h.hypothesisId}
              type="button"
              className={classes}
              data-testid={`case02-hypothesis-${h.hypothesisId}`}
              aria-pressed={isSelected}
              data-solved={h.solved ? 'true' : undefined}
              onClick={() => selectHypothesis(h.hypothesisId)}
            >
              <span>{t(language, h.statementKey)}</span>
              {h.solved && h.verdictKey !== null ? (
                <span
                  className="case02-hypothesis-verdict-badge"
                  data-testid={`case02-hypothesis-verdict-${h.hypothesisId}`}
                >
                  {t(language, h.verdictKey)}
                </span>
              ) : null}
              {h.solved && h.summaryKey !== null ? (
                <span
                  className="case02-hypothesis-summary"
                  data-testid={`case02-hypothesis-summary-${h.hypothesisId}`}
                >
                  {t(language, h.summaryKey)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div>
        <p data-testid="case02-board-evidence-counter" style={{ marginBottom: '0.5rem' }}>
          {t(language, CASE02_HUD_EVIDENCE_COUNTER_KEY, {
            found: board.collectedEvidence.length,
            total: 6,
          })}
        </p>
        {journal.length === 0 ? (
          <p data-testid="case02-board-evidence-empty">{t(language, UI_KEYS.boardCluesEmpty)}</p>
        ) : (
          <ul className="case02-evidence-grid">
            {journal.map((card) => {
              const isSelected = effectiveSelected.includes(card.evidenceId);
              const isHighlighted = hintedEvidenceSet.has(card.evidenceId);
              const classes = [
                'case02-evidence-pill',
                isSelected ? 'selected' : '',
                isHighlighted ? 'highlighted' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <li key={card.evidenceId}>
                  <button
                    type="button"
                    className={classes}
                    data-testid={`case02-evidence-${card.evidenceId}`}
                    aria-pressed={isSelected}
                    data-highlighted={isHighlighted ? 'true' : undefined}
                    onClick={() => toggleEvidence(card.evidenceId)}
                  >
                    <strong>{t(language, card.titleKey)}</strong>
                    <span>{t(language, card.summaryKey)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="case02-verdict-group" role="group" aria-label={t(language, CASE02_BOARD_KEYS.submit)}>
        {CASE02_VERDICTS.map((verdict) => (
          <button
            key={verdict}
            type="button"
            className="case02-verdict-btn"
            data-testid={`case02-verdict-${verdict}`}
            aria-pressed={selectedVerdict === verdict}
            disabled={isSolved}
            onClick={() => setSelectedVerdict(verdict)}
          >
            {t(language, case02VerdictKey(verdict))}
          </button>
        ))}
      </div>

      {requiresChronology ? (
        <div className="case02-chronology" data-testid="case02-h2-chronology">
          <strong>{t(language, CASE02_H2_CHRONOLOGY_LABEL_KEY)}</strong>
          <div className="case02-chronology-slots">
            <label className="case02-chronology-slot">
              <span>{earlierLabel}</span>
              <select
                data-testid="case02-chronology-earlier"
                aria-label={earlierLabel}
                value={chronologyFirst}
                disabled={isSolved}
                onChange={(event) => setChronologyFirst(event.target.value as Case02EvidenceId | '')}
              >
                <option value="">{emptyOptionLabel}</option>
                {journal.map((card) => (
                  <option key={card.evidenceId} value={card.evidenceId}>
                    {t(language, card.titleKey)}
                  </option>
                ))}
              </select>
            </label>
            <label className="case02-chronology-slot">
              <span>{laterLabel}</span>
              <select
                data-testid="case02-chronology-later"
                aria-label={laterLabel}
                value={chronologySecond}
                disabled={isSolved}
                onChange={(event) => setChronologySecond(event.target.value as Case02EvidenceId | '')}
              >
                <option value="">{emptyOptionLabel}</option>
                {journal.map((card) => (
                  <option key={card.evidenceId} value={card.evidenceId}>
                    {t(language, card.titleKey)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      ) : null}

      <div className="case02-board-actions">
        <button
          type="button"
          className="case02-btn-primary"
          data-testid="case02-board-submit"
          disabled={selectedVerdict === null || isSolved}
          {...activateProps(handleSubmit)}
        >
          {t(language, CASE02_BOARD_KEYS.submit)}
        </button>
        <button
          type="button"
          className="case02-btn-secondary"
          data-testid="case02-board-assistant"
          {...activateProps(() => case02Store.dispatch(requestCase02Hint()))}
        >
          {`${t(language, UI_KEYS.boardAssistant)} (H)`}
        </button>
      </div>

      {board.feedbackKey !== null ? (
        <p
          className="case02-board-feedback"
          role="status"
          data-testid="case02-board-feedback"
          data-feedback={board.lastFeedback ?? undefined}
        >
          {t(language, board.feedbackKey)}
        </p>
      ) : null}

      {hint !== null ? (
        <aside className="case02-board-hint" role="status" data-testid="case02-board-hint">
          <strong>{t(language, UI_KEYS.hintHeading)}: </strong>
          <span>{t(language, hint.textKey)}</span>
        </aside>
      ) : null}

      {board.h3SingleSourceCalloutVisible && board.h3CalloutKey !== null ? (
        <aside className="case02-h3-callout" role="alert" data-testid="case02-h3-callout">
          <p data-testid="case02-h3-callout-text">{t(language, board.h3CalloutKey)}</p>
          <div className="case02-h3-callout-actions">
            <button
              type="button"
              className="case02-btn-primary"
              data-testid="case02-h3-return-dossier"
              onClick={handleClose}
            >
              {t(language, CASE02_BOARD_KEYS.returnToDossier)}
            </button>
            <button
              type="button"
              className="case02-btn-secondary"
              data-testid="case02-h3-dismiss"
              onClick={() => case02Store.dispatch(dismissH3Callout())}
            >
              {t(language, CASE02_BOARD_KEYS.close)}
            </button>
          </div>
        </aside>
      ) : null}

      {board.timelineVisible ? (
        <ol className="case02-timeline" data-testid="case02-board-timeline">
          {board.timelineKeys.map((key, index) => (
            <li key={key} data-testid={`case02-timeline-step-${index + 1}`}>
              {t(language, key)}
            </li>
          ))}
        </ol>
      ) : null}

      {board.reconstructAvailable ? (
        <div className="case02-reconstruct-section" data-testid="case02-reconstruct-section">
          <p data-testid="case02-reconstruct-lead">{t(language, board.reconstructLeadKey)}</p>
          <button
            type="button"
            className={
              reconstructHighlighted ? 'case02-reconstruct-btn highlighted' : 'case02-reconstruct-btn'
            }
            data-testid="case02-reconstruct"
            data-highlighted={reconstructHighlighted ? 'true' : undefined}
            disabled={reconstructPending}
            onClick={handleReconstructClick}
            onKeyDown={handleReconstructKeyDown}
            onKeyUp={handleReconstructKeyUp}
          >
            {t(language, board.reconstructLabelKey)}
          </button>
        </div>
      ) : null}
    </section>
  );
}
