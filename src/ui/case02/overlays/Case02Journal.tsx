// Tab-opened Journal overlay for Case #02: lists collected E1–E6 cards from `getCase02Journal` (R10.6).
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../../engine';
import { getCase02Journal, type Case02Store } from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { closeOverlay } from '../../overlays/closeOverlay';
import '../../theme/paper-overlays.css';
import { UI_KEYS } from '../../uiKeys';
import '../case02-room.css';
import { useCase02Language, useCase02Selector } from '../hooks';

/** Journal overlay displaying collected Case #02 evidence cards E1–E6 in canonical order. */
export function Case02Journal({
  case02Store,
  bridgeStore,
  channel,
}: {
  case02Store: Case02Store;
  bridgeStore: EngineStore;
  channel: InteractionChannel;
}) {
  const language = useCase02Language(case02Store);
  const cards = useCase02Selector(case02Store, getCase02Journal);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  return (
    <section
      className="object-screen notebook-screen paper-overlay case02-overlay case02-journal"
      data-testid="case02-journal"
      role="dialog"
      aria-label={t(language, UI_KEYS.notebookTitle)}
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
            <path d="M5 3.5h12.5A2 2 0 0 1 19.5 5.5v13a2 2 0 0 1-2 2H5v-17Z" stroke="#D4B47C" strokeWidth="1.6" />
            <path d="M8.5 3.5v17" stroke="#A68B60" strokeWidth="1.4" />
            <path d="M11.5 8.5h5M11.5 12h5M11.5 15.5h3.5" stroke="#D4B47C" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <h2>{t(language, UI_KEYS.notebookTitle)}</h2>
        </div>
        <button
          ref={closeButton}
          type="button"
          className="close"
          data-testid="case02-overlay-close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(bridgeStore, channel, 'NOTEBOOK', { byClick: true })}
        >
          X
        </button>
      </header>

      {cards.length === 0 ? (
        <div className="casebook-empty-sheet">
          <p data-evidence="journal-empty">{t(language, UI_KEYS.notebookEmpty)}</p>
        </div>
      ) : (
        <ul className="notebook-cards">
          {cards.map((card, index) => (
            <li
              key={card.evidenceId}
              className="casebook-card"
              data-testid={`case02-journal-card-${card.evidenceId}`}
            >
              <span className="casebook-index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div
                className="casebook-card-body"
                data-evidence={`journal-card-${card.evidenceId}`}
              >
                <strong className="casebook-card-title">{t(language, card.titleKey)}</strong>{' '}
                <span className="casebook-card-summary">{t(language, card.summaryKey)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
