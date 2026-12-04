// Case #02 ACT2 3-Verdict Catenary-Yarn Evidence & Hypotheses Corkboard (R1.1, R9.6, R10.8, R14.1-R14.8, C2A/3.2).
// Evaluates H1 (REFUTED), H2 (SUPPORTED + 19:14 -> 19:22 chronology), and
// H3 (INSUFFICIENT + non-punitive single-source callout + C2_SCARE_05 yarn snap),
// reveals the 5-step causal timeline once all three hypotheses are solved, and triggers Reconstruct into ACT3.
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
} from 'react';
import {
  CASE02_BOARD_KEYS,
  CASE02_BRIEFING_KEYS,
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
  getCase02PlayedScares,
  getCase02Preferences,
  getCase02RestartConfirmation,
  getCase02RunId,
  pressCase02Reconstruct,
  requestCase02Hint,
  submitHypothesis,
  type Case02EvidenceId,
  type Case02HypothesisId,
  type Case02Store,
  type Case02Verdict,
} from '../../engine/case02';
import type { InteractionChannel } from '../../interaction/channel';
import { inputGate } from '../../interaction/inputGate';
import { t } from '../../locales/ui';
import { activateProps } from '../hooks';
import { UI_KEYS } from '../uiKeys';
import { OhioHouseMapArt } from './art';
import './case02-board-debrief.css';
import { useCase02Language, useCase02Selector } from './hooks';

export type Case02BoardProps = {
  readonly case02Store: Case02Store;
  readonly channel?: InteractionChannel;
  readonly onClosedByClick?: () => void;
};

const HYPOTHESIS_X: Readonly<Record<Case02HypothesisId, number>> = {
  H1: 160,
  H2: 480,
  H3: 800,
};

const EVIDENCE_X: Readonly<Record<Case02EvidenceId, number>> = {
  E1: 88,
  E2: 244,
  E3: 400,
  E4: 556,
  E5: 712,
  E6: 868,
};

const YARN_COLOR: Readonly<Record<Case02HypothesisId, string>> = {
  H1: '#c84248',
  H2: '#d99b38',
  H3: '#3ba395',
};

const SOLVED_PAIRS: Readonly<Record<Case02HypothesisId, readonly [Case02EvidenceId, Case02EvidenceId]>> = {
  H1: ['E1', 'E2'],
  H2: ['E3', 'E4'],
  H3: ['E5', 'E6'],
};

function buildCatenaryPath(x1: number, y1: number, x2: number, y2: number, sag: number): string {
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 + sag;
  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

export function Case02Board({ case02Store, channel, onClosedByClick }: Case02BoardProps) {
  const language = useCase02Language(case02Store);
  const runId = useCase02Selector(case02Store, getCase02RunId);
  const board = useCase02Selector(case02Store, getCase02BoardView);
  const journal = useCase02Selector(case02Store, getCase02Journal);
  const hint = useCase02Selector(case02Store, getCase02CurrentHint);
  const playedScares = useCase02Selector(case02Store, getCase02PlayedScares);
  const reduceEffects = useCase02Selector(
    case02Store,
    (state) => getCase02Preferences(state).reduceEffects,
  );

  const [selectedHypothesis, setSelectedHypothesis] = useState<Case02HypothesisId>('H1');
  const [selectedEvidence, setSelectedEvidence] = useState<Case02EvidenceId[]>([]);
  const [selectedVerdict, setSelectedVerdict] = useState<Case02Verdict | null>(null);
  const [chronologyFirst, setChronologyFirst] = useState<Case02EvidenceId | ''>('');
  const [chronologySecond, setChronologySecond] = useState<Case02EvidenceId | ''>('');
  const [reconstructPending, setReconstructPending] = useState(false);
  const [scare05EventSeen, setScare05EventSeen] = useState(false);

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const reconstructDispatchedRef = useRef(false);
  const lastRunIdRef = useRef(runId);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const played = new Set<string>();
    const unsubscribe = case02Store.subscribeEvents((event) => {
      if (event.kind !== 'C2_SCARE' || event.scare !== 'C2_SCARE_05') return;
      const expectedRunId = event.id.runId;
      if (expectedRunId !== getCase02RunId(case02Store.getState())) return;
      const key = `${expectedRunId}:${event.id.seq}`;
      if (played.has(key)) return;
      played.add(key);
      setScare05EventSeen(true);
    });
    const unregisterReset = channel?.onRunReset(() => {
      played.clear();
      setScare05EventSeen(false);
    });
    return () => {
      unsubscribe();
      unregisterReset?.();
      played.clear();
    };
  }, [case02Store, channel]);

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
    setScare05EventSeen(false);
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
    if (
      hint !== null &&
      (hint.tier === 'HYPOTHESIS_PAIR_HIGHLIGHT' ||
        hint.tier === 'HYPOTHESIS_FULL_GUIDE' ||
        hint.tier === 'HYPOTHESIS_GUIDE')
    ) {
      return new Set(hint.evidenceIds);
    }
    return new Set();
  }, [hint]);

  const hintedHypothesisId: Case02HypothesisId | null =
    hint !== null &&
    (hint.tier === 'HYPOTHESIS_QUESTION' ||
      hint.tier === 'HYPOTHESIS_PAIR_HIGHLIGHT' ||
      hint.tier === 'HYPOTHESIS_FULL_GUIDE' ||
      hint.tier === 'HYPOTHESIS_GUIDE')
      ? hint.hypothesisId
      : null;

  if (board === null) return null;

  const activeSpec =
    board.hypotheses.find((h) => h.hypothesisId === selectedHypothesis) ?? board.hypotheses[0];
  const isSolved = activeSpec?.solved === true;
  const requiresChronology = activeSpec?.requiresChronology === true;
  const reconstructHighlighted = hint?.tier === 'RECONSTRUCT_POINTER';
  const yarnSnapped =
    scare05EventSeen ||
    playedScares.includes('C2_SCARE_05') ||
    board.h3SingleSourceCalloutVisible;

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
      <header className="case02-board-header">
        <div className="case02-board-header-main">
          <figure className="case02-board-map" data-testid="case02-board-map">
            <OhioHouseMapArt
              label={t(language, CASE02_BRIEFING_KEYS.houseMapAlt)}
              className="case02-board-map-svg"
              highlightZone="all"
            />
          </figure>
          <div className="case02-board-heading-copy">
            <h2>{t(language, CASE02_BOARD_KEYS.title)}</h2>
            <p className="case02-board-instructions" data-testid="case02-board-instructions">
              {t(language, CASE02_BOARD_KEYS.instructions)}
            </p>
          </div>
        </div>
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

      <div className="case02-board-hypotheses" role="group" aria-label={t(language, CASE02_BOARD_KEYS.title)}>
        {board.hypotheses.map((h) => {
          const isSelected = h.hypothesisId === selectedHypothesis;
          const isHinted = hintedHypothesisId === h.hypothesisId;
          const classes = [
            'case02-hypothesis-card',
            isSelected ? 'selected' : '',
            h.solved ? 'solved' : '',
            isHinted ? 'hinted' : '',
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
              data-highlighted={isHinted ? 'true' : undefined}
              {...activateProps(() => selectHypothesis(h.hypothesisId))}
            >
              <span data-evidence={`board-hypothesis-${h.hypothesisId}`}>
                {t(language, h.statementKey)}
              </span>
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
                  data-evidence={`board-hypothesis-summary-${h.hypothesisId}`}
                >
                  {t(language, h.summaryKey)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Dynamic Quadratic-Bézier SVG Catenary Yarn Bridge (pointer-events: none) */}
      <svg
        className="case02-board-yarn-svg"
        data-testid="case02-board-yarn-svg"
        viewBox="0 0 960 76"
        aria-hidden="true"
        focusable="false"
        style={{ pointerEvents: 'none' }}
      >
        {board.solvedHypotheses.flatMap((hId) => {
          const pair = SOLVED_PAIRS[hId];
          const hx = HYPOTHESIS_X[hId];
          const color = YARN_COLOR[hId];
          return pair
            .filter((evId) => collectedSet.has(evId))
            .map((evId) => (
              <path
                key={`solved-${hId}-${evId}`}
                d={buildCatenaryPath(hx, 8, EVIDENCE_X[evId], 68, 22)}
                fill="none"
                stroke={color}
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.88"
              />
            ));
        })}

        {effectiveSelected.map((evId) => (
          <path
            key={`active-${selectedHypothesis}-${evId}`}
            data-testid={`case02-yarn-${selectedHypothesis}-${evId}`}
            d={buildCatenaryPath(HYPOTHESIS_X[selectedHypothesis], 8, EVIDENCE_X[evId], 68, 26)}
            fill="none"
            stroke={YARN_COLOR[selectedHypothesis]}
            strokeWidth="3"
            strokeLinecap="round"
          />
        ))}

        {yarnSnapped ? (
          <g
            className="case02-yarn-snapped-group"
            data-testid="case02-yarn-h3-snapped"
            data-snapped="true"
            data-reduce-effects={reduceEffects ? 'true' : 'false'}
          >
            <path
              d="M 800 8 Q 814 48 824 68"
              fill="none"
              stroke="#f2c94c"
              strokeWidth="2.4"
              strokeDasharray="5 3"
              strokeLinecap="round"
            />
            <path
              d="M 868 68 Q 852 54 842 70"
              fill="none"
              stroke="#f2c94c"
              strokeWidth="2.4"
              strokeDasharray="5 3"
              strokeLinecap="round"
            />
          </g>
        ) : null}

        {(['H1', 'H2', 'H3'] as const).map((hId) => (
          <circle key={`pin-${hId}`} cx={HYPOTHESIS_X[hId]} cy="8" r="4.5" fill="#d4b47c" />
        ))}
        {journal.map((card) => (
          <circle
            key={`pin-${card.evidenceId}`}
            cx={EVIDENCE_X[card.evidenceId]}
            cy="68"
            r="4.5"
            fill="#d4b47c"
          />
        ))}
      </svg>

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
                    {...activateProps(() => toggleEvidence(card.evidenceId))}
                  >
                    <strong data-evidence={`board-evidence-title-${card.evidenceId}`}>
                      {t(language, card.titleKey)}
                    </strong>
                    <span data-evidence={`board-evidence-summary-${card.evidenceId}`}>
                      {t(language, card.summaryKey)}
                    </span>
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
            {...activateProps(() => setSelectedVerdict(verdict))}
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
          data-evidence="board-feedback"
        >
          {t(language, board.feedbackKey)}
        </p>
      ) : null}

      {hint !== null ? (
        <aside
          className="case02-board-hint"
          role="status"
          data-testid="case02-board-hint"
          data-hint-tier={hint.tier}
        >
          <strong>{t(language, UI_KEYS.hintHeading)}: </strong>
          <span data-evidence="board-hint-text">{t(language, hint.textKey)}</span>
        </aside>
      ) : null}

      {board.h3SingleSourceCalloutVisible && board.h3CalloutKey !== null ? (
        <aside className="case02-h3-callout" role="alert" data-testid="case02-h3-callout">
          <p data-testid="case02-h3-callout-text" data-evidence="board-h3-callout">
            {t(language, board.h3CalloutKey)}
          </p>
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
              {...activateProps(() => case02Store.dispatch(dismissH3Callout()))}
            >
              {t(language, CASE02_BOARD_KEYS.selectAnotherVerdict)}
            </button>
          </div>
        </aside>
      ) : null}

      {board.timelineVisible ? (
        <ol className="case02-timeline" data-testid="case02-board-timeline">
          {board.timelineKeys.map((key, index) => (
            <li
              key={key}
              data-testid={`case02-timeline-step-${index + 1}`}
              data-evidence={`board-timeline-${index + 1}`}
            >
              {t(language, key)}
            </li>
          ))}
        </ol>
      ) : null}

      {board.reconstructAvailable ? (
        <div className="case02-reconstruct-section" data-testid="case02-reconstruct-section">
          <p data-testid="case02-reconstruct-lead" data-evidence="board-reconstruct-lead">
            {t(language, board.reconstructLeadKey)}
          </p>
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
