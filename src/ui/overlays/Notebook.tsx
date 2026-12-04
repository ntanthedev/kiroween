// The Notebook (R13.2, R13.3): the collected Clue_Cards of `getNotebook` in the
// order the Selector returns them, each with its title and summary, or the
// empty-notebook message. Tab, Esc and the X button close it; Tab and Esc go
// through the key router, X through here.
import { useEffect, useRef } from 'react';
import { getNotebook, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { t } from '../../locales/ui';
import { useLanguage, useSelector } from '../hooks';
import '../theme/paper-overlays.css';
import { UI_KEYS } from '../uiKeys';
import { closeOverlay } from './closeOverlay';

export function Notebook({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const cards = useSelector(store, getNotebook);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeButton.current?.focus();
  }, []);
  return (
    <section
      className="object-screen notebook-screen paper-overlay"
      data-testid="notebook"
      role="dialog"
      aria-label={t(language, UI_KEYS.notebookTitle)}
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
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(store, channel, 'NOTEBOOK', { byClick: true })}
        >
          X
        </button>
      </header>
      {cards.length === 0 ? (
        <div className="casebook-empty-sheet">
          <p data-evidence="notebook-empty">{t(language, UI_KEYS.notebookEmpty)}</p>
        </div>
      ) : (
        <ul className="notebook-cards">
          {cards.map((card, index) => (
            <li key={card.clueId} className="casebook-card">
              <span className="casebook-index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="casebook-card-body" data-evidence={`notebook-card-${card.clueId}`}>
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
