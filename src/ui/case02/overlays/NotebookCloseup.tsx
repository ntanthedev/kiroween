// OBJ_01 Teacher's Notebook close-up for Case #02.
// Displays "Daniel — Westbridge Support" and records the notebook check toward E3.
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../../engine';
import {
  CASE02_ROOM_PROP_KEYS,
  checkNotebookEntry,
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

/** Teacher's notebook overlay showing the "Daniel — Westbridge Support" entry. */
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
  const checked =
    useCase02Selector(case02Store, getCase02InspectionMarks)?.notebookChecked === true;
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  return (
    <section
      className="object-screen paper-overlay case02-overlay case02-obj01-screen"
      data-testid="case02-obj01-screen"
      role="dialog"
      aria-label={t(language, CASE02_ROOM_PROP_KEYS.obj01Heading)}
      style={{ position: 'absolute', top: '7.5rem', left: '50%', transform: 'translateX(-50%)' }}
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
          >
            <rect x="4" y="3.5" width="16" height="17" rx="2" stroke="#D4B47C" strokeWidth="1.6" />
            <path d="M8.5 3.5v17" stroke="#A68B60" strokeWidth="1.4" />
            <path d="M11.5 9h5.5M11.5 13h5.5" stroke="#D4B47C" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <h2>{t(language, CASE02_ROOM_PROP_KEYS.obj01Heading)}</h2>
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

      <div className="case02-paper-sheet">
        <p className="case02-paper-label" data-evidence="obj01-label">
          {t(language, CASE02_ROOM_PROP_KEYS.obj01EntryLabel)}
        </p>
        <p className="case02-notebook-entry" data-evidence="obj01-entry">
          {t(language, CASE02_ROOM_PROP_KEYS.obj01EntryText)}
        </p>
        <p className="case02-paper-context" data-evidence="obj01-context">
          {t(language, CASE02_ROOM_PROP_KEYS.obj01Context)}
        </p>

        <button
          type="button"
          className="paper-action-btn case02-action-btn"
          data-testid="case02-obj01-check"
          aria-pressed={checked}
          disabled={checked}
          {...activateProps(() => case02Store.dispatch(checkNotebookEntry()))}
        >
          {t(language, CASE02_ROOM_PROP_KEYS.obj01CheckAction)}
        </button>
      </div>
    </section>
  );
}
