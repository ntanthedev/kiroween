// The OBJ_01 close-up (script section 6, R14.1-R14.4): the torn passbook, Ms.
// Lan's notebook and the sticky note with the PIN, as readable DOM text. X
// closes it by click (and asks for the Pointer Lock back); Esc closes it by key
// through the key router. It is laid out below the HUD's top-left band (R11.9).
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { t } from '../../locales/ui';
import { useLanguage } from '../hooks';
import '../theme/paper-overlays.css';
import { UI_KEYS, type UiKey } from '../uiKeys';
import { closeOverlay } from './closeOverlay';

const ENTRIES: ReadonlyArray<{ date: UiKey; text: UiKey }> = [
  { date: UI_KEYS.obj01Entry1Date, text: UI_KEYS.obj01Entry1Text },
  { date: UI_KEYS.obj01Entry2Date, text: UI_KEYS.obj01Entry2Text },
  { date: UI_KEYS.obj01Entry3Date, text: UI_KEYS.obj01Entry3Text },
];

export function Obj01Closeup({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeButton.current?.focus();
  }, []);
  return (
    <section
      className="object-screen obj01-closeup paper-overlay"
      data-testid="obj01-closeup"
      role="dialog"
      aria-label={t(language, UI_KEYS.obj01Heading)}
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
            <rect x="3" y="4" width="18" height="16" rx="2" stroke="#D4B47C" strokeWidth="1.6" />
            <path d="M12 4v16" stroke="#A68B60" strokeWidth="1.4" strokeDasharray="2 2" />
            <path d="M6.5 9h3.5M6.5 13h3.5M14 9h3.5M14 13h3.5" stroke="#D4B47C" strokeWidth="1.4" />
          </svg>
          <h2>{t(language, UI_KEYS.obj01Heading)}</h2>
        </div>
        <button
          ref={closeButton}
          type="button"
          className="close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(store, channel, 'OBJ_01', { byClick: true })}
        >
          X
        </button>
      </header>

      <div className="obj01-spread">
        <article className="passbook">
          <div className="passbook-cover-header">
            <h3>{t(language, UI_KEYS.obj01PassbookTitle)}</h3>
            <svg
              className="passbook-seal"
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="14" cy="14" r="11" stroke="#D4B47C" strokeWidth="1.5" />
              <circle cx="14" cy="14" r="7.5" stroke="#A68B60" strokeWidth="1" strokeDasharray="2 2" />
              <path d="M9.5 14h9M14 9.5v9" stroke="#D4B47C" strokeWidth="1.4" />
            </svg>
          </div>
          <div className="passbook-tear-edge" aria-hidden="true">
            <svg viewBox="0 0 600 16" preserveAspectRatio="none">
              <path
                d="M0 16 L0 9 L22 4 L44 12 L71 3 L98 11 L126 5 L154 13 L185 2 L214 10 L246 4 L274 13 L298 1 L322 14 L352 4 L384 11 L416 3 L448 12 L478 5 L510 13 L542 4 L572 11 L600 6 L600 16 Z"
                fill="#e6dcc4"
              />
              <path
                d="M0 9 L22 4 L44 12 L71 3 L98 11 L126 5 L154 13 L185 2 L214 10 L246 4 L274 13 L298 1 L322 14 L352 4 L384 11 L416 3 L448 12 L478 5 L510 13 L542 4 L572 11 L600 6"
                fill="none"
                stroke="#f5eedd"
                strokeWidth="1.5"
              />
            </svg>
          </div>
          <div className="passbook-sheet">
            <p data-evidence="passbook-settlement">{t(language, UI_KEYS.obj01PassbookSettlement)}</p>
          </div>
        </article>

        <div className="obj01-desk-row">
          <article className="notebook">
            <h3>{t(language, UI_KEYS.obj01NotebookTitle)}</h3>
            <ul>
              {ENTRIES.map((entry, index) => (
                <li key={index} data-evidence={`notebook-entry-${index + 1}`}>
                  <strong>{t(language, entry.date)}</strong> {t(language, entry.text)}
                </li>
              ))}
            </ul>
          </article>

          <aside className="sticky-note">
            <p data-evidence="sticky-pin">{t(language, UI_KEYS.obj01StickyPin)}</p>
            <p data-evidence="sticky-note">{t(language, UI_KEYS.obj01StickyNote)}</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
