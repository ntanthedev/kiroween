// OBJ_01 Spiral Teacher's Planner close-up for Case #02 (R11.1, R11.2).
// Displays Margaret's tutoring notes, bifocals context, and final-page entry
// "Daniel — Westbridge Support" (+1 (800) 555-0194, 19:14), plus live E3 pairing status.
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../../engine';
import {
  CASE02_OBJ01_KEYS,
  CASE02_OBJ05_KEYS,
  case02EvidenceSummaryKey,
  case02EvidenceTitleKey,
  case02StageObjectiveKey,
  checkNotebookEntry,
  getCase02CollectedEvidence,
  getCase02InspectionMarks,
  type Case02Store,
} from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { closeOverlay } from '../../overlays/closeOverlay';
import '../../theme/paper-overlays.css';
import { UI_KEYS } from '../../uiKeys';
import '../case02-room.css';
import { useCase02Language, useCase02Selector } from '../hooks';

/** Teacher's spiral planner overlay showing the "Daniel — Westbridge Support" entry and E3 pairing status. */
export function NotebookCloseup({
  case02Store,
  bridgeStore,
  channel,
}: {
  case02Store: Case02Store;
  bridgeStore: EngineStore;
  channel: InteractionChannel;
}) {
  const language = useCase02Language(case02Store);
  const marks = useCase02Selector(case02Store, getCase02InspectionMarks);
  const collected = useCase02Selector(case02Store, getCase02CollectedEvidence);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  const notebookChecked = marks?.notebookChecked === true;
  const callLogChecked = marks?.callLogChecked === true;
  const e3Matched = collected.includes('E3') || marks?.e3Collected === true;

  return (
    <section
      className="object-screen paper-overlay case02-overlay case02-obj01-screen"
      data-testid="case02-obj01-closeup"
      role="dialog"
      aria-label={t(language, CASE02_OBJ01_KEYS.heading)}
      style={{ position: 'absolute', top: '7.25rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <header>
        <div className="paper-overlay-heading">
          <svg
            className="paper-overlay-crest"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            focusable="false"
          >
            <rect x="4" y="3.5" width="16" height="17" rx="2" stroke="#D4B47C" strokeWidth="1.6" />
            <path d="M8.5 3.5v17" stroke="#A68B60" strokeWidth="1.4" />
            <path d="M11.5 9h5.5M11.5 13h5.5" stroke="#D4B47C" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <h2>{t(language, CASE02_OBJ01_KEYS.heading)}</h2>
        </div>
        <button
          ref={closeButton}
          type="button"
          className="close"
          data-testid="case02-overlay-close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(bridgeStore, channel, 'OBJ_01', { byClick: true })}
        >
          X
        </button>
      </header>

      <div className="case02-paper-sheet case02-planner-spread">
        <div className="case02-planner-coil" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((loop) => (
            <span key={loop} className="case02-planner-ring" />
          ))}
        </div>

        <p className="case02-paper-label" data-evidence="obj01-label">
          {`${t(language, CASE02_OBJ01_KEYS.entryLabel)} · ${t(language, CASE02_OBJ05_KEYS.callEntryTime)}`}
        </p>

        <p className="case02-notebook-entry" data-evidence="obj01-entry">
          {t(language, CASE02_OBJ01_KEYS.entryText)}
        </p>

        <p className="case02-paper-context" data-evidence="obj01-context">
          {t(language, CASE02_OBJ01_KEYS.context)}
        </p>

        <button
          type="button"
          className="paper-action-btn case02-action-btn"
          data-testid="case02-obj01-check"
          aria-pressed={notebookChecked}
          data-checked={notebookChecked ? 'true' : 'false'}
          {...activateProps(() => case02Store.dispatch(checkNotebookEntry()))}
        >
          {notebookChecked
            ? `✓ ${t(language, CASE02_OBJ01_KEYS.checkAction)}`
            : t(language, CASE02_OBJ01_KEYS.checkAction)}
        </button>

        {notebookChecked ? (
          <div
            className={`case02-match-banner${e3Matched ? ' is-matched' : ' is-pending'}`}
            data-testid="case02-obj01-match-status"
            data-status={e3Matched ? 'matched' : 'pending'}
            role="status"
          >
            {e3Matched ? (
              <>
                <strong data-evidence="obj01-match-title">
                  {t(language, case02EvidenceTitleKey('E3'))}
                </strong>
                <p data-evidence="obj01-match-summary">
                  {t(language, case02EvidenceSummaryKey('E3'))}
                </p>
              </>
            ) : (
              <p data-evidence="obj01-match-pending">
                {callLogChecked
                  ? t(language, case02EvidenceSummaryKey('E3'))
                  : `${t(language, case02StageObjectiveKey('matchCall'))} (${t(language, CASE02_OBJ05_KEYS.heading)} · ${t(language, CASE02_OBJ05_KEYS.callEntryTime)})`}
              </p>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
