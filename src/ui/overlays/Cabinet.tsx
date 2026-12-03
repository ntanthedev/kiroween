// The OBJ_03 cabinet screen (script section 6, R16.1): the photo of Ms. Lan with
// Minh, the roof repair notice, the household bills and the note she copied
// from the "expert", as readable DOM text. The clue itself is collected by the
// `examineObj03()` Action the key router dispatches on E, so this screen only
// shows. X closes it by click (and asks for the Pointer Lock back); Esc closes
// it by key through the key router.
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { t } from '../../locales/ui';
import { useLanguage } from '../hooks';
import { UI_KEYS } from '../uiKeys';
import { closeOverlay } from './closeOverlay';
export function Cabinet({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeButton.current?.focus();
  }, []);
  return (
    <section
      className="object-screen cabinet"
      data-testid="cabinet"
      role="dialog"
      aria-label={t(language, UI_KEYS.cabinetHeading)}
      style={{ position: 'absolute', top: '7.5rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <header>
        <h2>{t(language, UI_KEYS.cabinetHeading)}</h2>
        <button
          ref={closeButton}
          type="button"
          className="close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(store, channel, 'CABINET', { byClick: true })}
        >
          X
        </button>
      </header>
      <ul className="cabinet-items">
        <li data-evidence="cabinet-photo">{t(language, UI_KEYS.cabinetPhoto)}</li>
        <li data-evidence="cabinet-roof-notice">{t(language, UI_KEYS.cabinetRoofNotice)}</li>
        <li data-evidence="cabinet-bills">{t(language, UI_KEYS.cabinetBills)}</li>
      </ul>
      <aside className="sticky-note">
        <p data-evidence="cabinet-note-label">{t(language, UI_KEYS.cabinetNoteLabel)}</p>
        <p data-evidence="cabinet-note">{t(language, UI_KEYS.cabinetNoteText)}</p>
      </aside>
    </section>
  );
}
