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
              <svg viewBox="0 0 220 175" fill="none">
                <defs>
                  <linearGradient id="cabinet-portrait-bg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#efe0be" />
                    <stop offset="100%" stopColor="#d4b88a" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="220" height="175" fill="url(#cabinet-portrait-bg)" />
                <ellipse cx="110" cy="68" rx="86" ry="62" fill="#f7ebd0" opacity="0.55" />
                {/* Minh (son, right-back, taller) */}
                <path
                  d="M118 175 C119 138 130 120 151 120 C172 120 184 138 186 175 Z"
                  fill="#435259"
                />
                <path d="M142 121 L151 136 L160 121" fill="#e9dfc7" />
                <rect x="145" y="106" width="12" height="17" rx="5" fill="#d9ad86" />
                <ellipse cx="151" cy="86" rx="19" ry="23" fill="#e4bc96" />
                <path
                  d="M132 82 C132 62 145 55 155 57 C167 59 172 69 170 83 C165 73 158 68 148 69 C140 70 136 76 132 82 Z"
                  fill="#2c241e"
                />
                <circle cx="144" cy="86" r="1.8" fill="#2c241e" />
                <circle cx="158" cy="86" r="1.8" fill="#2c241e" />
                <path d="M145 96 Q151 101 157 96" stroke="#7d4a36" strokeWidth="1.6" strokeLinecap="round" />
                {/* Ms. Lan (mother, left-front, warm burgundy blouse) */}
                <path
                  d="M36 175 C39 140 53 125 77 125 C101 125 115 140 119 175 Z"
                  fill="#7c3639"
                />
                <path d="M68 126 Q77 137 86 126" stroke="#e9dfc7" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="71" y="111" width="12" height="16" rx="5" fill="#d9ad86" />
                <circle cx="62" cy="80" r="11" fill="#322823" />
                <ellipse cx="77" cy="92" rx="18" ry="21" fill="#e6bf9a" />
                <path
                  d="M58 92 C58 72 67 66 78 66 C89 66 96 74 96 90 C91 80 84 76 76 76 C68 76 63 82 58 92 Z"
                  fill="#322823"
                />
                <circle cx="71" cy="92" r="1.7" fill="#2c241e" />
                <circle cx="84" cy="92" r="1.7" fill="#2c241e" />
                <path d="M72 101 Q78 106 84 101" stroke="#7d4a36" strokeWidth="1.6" strokeLinecap="round" />
                {/* Warm mat border */}
                <rect x="6" y="6" width="208" height="163" stroke="#9d835a" strokeWidth="1.5" opacity="0.7" />
              </svg>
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
