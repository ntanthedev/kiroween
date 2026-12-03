// The OBJ_01 close-up (script section 6, R14.1-R14.4): the torn passbook, Ms.
// Lan's notebook and the sticky note with the PIN, as readable DOM text. X
// closes it by click (and asks for the Pointer Lock back); Esc closes it by key
// through the key router. It is laid out below the HUD's top-left band (R11.9).
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { t } from '../../locales/ui';
import { useLanguage } from '../hooks';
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
      className="object-screen obj01-closeup"
      data-testid="obj01-closeup"
      role="dialog"
      aria-label={t(language, UI_KEYS.obj01Heading)}
      style={{ position: 'absolute', top: '7.5rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <header>
        <h2>{t(language, UI_KEYS.obj01Heading)}</h2>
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

      <article className="passbook">
        <h3>{t(language, UI_KEYS.obj01PassbookTitle)}</h3>
        <p data-evidence="passbook-settlement">{t(language, UI_KEYS.obj01PassbookSettlement)}</p>
      </article>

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
    </section>
  );
}
