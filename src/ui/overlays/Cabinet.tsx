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
import '../theme/paper-overlays.css';
import { UI_KEYS } from '../uiKeys';
import { closeOverlay } from './closeOverlay';
import { FamilyPhotoArt } from './photos/FamilyPhotoArt';

export function Cabinet({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeButton.current?.focus();
  }, []);
  return (
    <section
      className="object-screen cabinet paper-overlay"
      data-testid="cabinet"
      role="dialog"
      aria-label={t(language, UI_KEYS.cabinetHeading)}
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
            <rect x="4" y="3" width="16" height="18" rx="1.5" stroke="#D4B47C" strokeWidth="1.6" />
            <path d="M12 3v18" stroke="#A68B60" strokeWidth="1.3" />
            <circle cx="9.5" cy="12" r="1" fill="#D4B47C" />
            <circle cx="14.5" cy="12" r="1" fill="#D4B47C" />
          </svg>
          <h2>{t(language, UI_KEYS.cabinetHeading)}</h2>
        </div>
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
      <div className="cabinet-layout">
        <ul className="cabinet-items">
          <li className="cabinet-photo-card">
            <div className="cabinet-portrait-frame" aria-hidden="true">
              <FamilyPhotoArt />
            </div>
            <p className="cabinet-caption" data-evidence="cabinet-photo">
              {t(language, UI_KEYS.cabinetPhoto)}
            </p>
          </li>
          <li className="cabinet-paper-card cabinet-roof">
            <svg
              className="cabinet-doc-icon"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path d="M3.5 11L12 4l8.5 7" stroke="#934A40" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M6 10.5V19h12v-8.5" stroke="#593b25" strokeWidth="1.5" />
              <path d="M9.5 14h5" stroke="#934A40" strokeWidth="1.5" />
            </svg>
            <p className="cabinet-doc-text" data-evidence="cabinet-roof-notice">
              {t(language, UI_KEYS.cabinetRoofNotice)}
            </p>
          </li>
          <li className="cabinet-paper-card cabinet-bills">
            <svg
              className="cabinet-doc-icon"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect x="5" y="3.5" width="14" height="17" rx="1.5" stroke="#593b25" strokeWidth="1.5" />
              <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5" stroke="#6b5638" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <p className="cabinet-doc-text" data-evidence="cabinet-bills">
              {t(language, UI_KEYS.cabinetBills)}
            </p>
          </li>
        </ul>
        <aside className="sticky-note cabinet-secrecy-note">
          <p data-evidence="cabinet-note-label">{t(language, UI_KEYS.cabinetNoteLabel)}</p>
          <p data-evidence="cabinet-note">{t(language, UI_KEYS.cabinetNoteText)}</p>
        </aside>
      </div>
    </section>
  );
}
