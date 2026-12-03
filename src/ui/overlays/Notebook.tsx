// The Notebook (R13.2, R13.3): the collected Clue_Cards of `getNotebook` in the
// order the Selector returns them, each with its title and summary, or the
// empty-notebook message. Tab, Esc and the X button close it; Tab and Esc go
// through the key router, X through here.
import { useEffect, useRef } from 'react';
import { getNotebook, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { t } from '../../locales/ui';
import { useLanguage, useSelector } from '../hooks';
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
      className="object-screen notebook-screen"
      data-testid="notebook"
      role="dialog"
      aria-label={t(language, UI_KEYS.notebookTitle)}
      style={{ position: 'absolute', top: '7.5rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <header>
        <h2>{t(language, UI_KEYS.notebookTitle)}</h2>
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
        <p data-evidence="notebook-empty">{t(language, UI_KEYS.notebookEmpty)}</p>
      ) : (
        <ul className="notebook-cards">
          {cards.map((card) => (
            <li key={card.clueId} data-evidence={`notebook-card-${card.clueId}`}>
              <strong>{t(language, card.titleKey)}</strong> {t(language, card.summaryKey)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
