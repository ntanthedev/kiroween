// The OBJ_02 wastebasket screen (script section 6, R15.*): the crumpled ward
// police leaflet and the handwritten loan note. Picking up the note shows its
// text and dispatches `pickUpLoanNote()`; unfolding the leaflet shows its text
// and dispatches `readLeaflet()`. The screen closes without unfolding the
// leaflet. Whether the leaflet was read in this Run comes only from
// `getEvidenceMarks` (R3.11), so a close and reopen shows it unfolded. X closes
// it by click (and asks for the Pointer Lock back); Esc closes it by key
// through the key router.
import { useEffect, useRef, useState } from 'react';
import { getEvidenceMarks, pickUpLoanNote, readLeaflet, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { t } from '../../locales/ui';
import { useLanguage, useSelector } from '../hooks';
import '../theme/paper-overlays.css';
import { UI_KEYS } from '../uiKeys';
import { closeOverlay } from './closeOverlay';

export function Wastebasket({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const leafletRead = useSelector(store, getEvidenceMarks)?.leafletRead === true;
  const [unfolded, setUnfolded] = useState(false);
  const [noteShown, setNoteShown] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeButton.current?.focus();
  }, []);
  const leafletOpen = unfolded || leafletRead;
  return (
    <section
      className="object-screen wastebasket paper-overlay"
      data-testid="wastebasket"
      role="dialog"
      aria-label={t(language, UI_KEYS.wastebasketHeading)}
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
            <path d="M5 7h14l-1.5 13h-11L5 7Z" stroke="#D4B47C" strokeWidth="1.6" />
            <path d="M3.5 7h17M9.5 10.5v6M14.5 10.5v6" stroke="#A68B60" strokeWidth="1.4" />
          </svg>
          <h2>{t(language, UI_KEYS.wastebasketHeading)}</h2>
        </div>
        <button
          ref={closeButton}
          type="button"
          className="close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(store, channel, 'WASTEBASKET', { byClick: true })}
        >
          X
        </button>
      </header>
      <div className="wastebasket-items">
        <article className="leaflet" data-testid="leaflet" data-unfolded={leafletOpen}>
          <div className="leaflet-heading-row">
            <svg
              className="leaflet-emblem"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 2.5L4.5 5.8v5.6c0 4.8 3.2 8.9 7.5 10.1 4.3-1.2 7.5-5.3 7.5-10.1V5.8L12 2.5Z"
                fill="#934A40"
                stroke="#6E2018"
                strokeWidth="1.3"
              />
              <path d="M12 7.2v5.2M12 15.2v1.3" stroke="#F0E8D7" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <h3 data-evidence="leaflet-title">{t(language, UI_KEYS.leafletTitle)}</h3>
          </div>
          {leafletOpen ? (
            <p data-evidence="leaflet-text">{t(language, UI_KEYS.leafletText)}</p>
          ) : (
            <>
              <div className="leaflet-crease-bar" aria-hidden="true">
                <svg viewBox="0 0 400 10" preserveAspectRatio="none">
                  <path
                    d="M0 5 L65 2 L140 8 L220 3 L310 7 L400 4"
                    fill="none"
                    stroke="#b5ad98"
                    strokeWidth="1.5"
                    strokeDasharray="6 4"
                  />
                </svg>
              </div>
              <p data-evidence="leaflet-crumpled">{t(language, UI_KEYS.leafletCrumpled)}</p>
              <button
                type="button"
                className="paper-action-btn"
                onClick={() => {
                  setUnfolded(true);
                  store.dispatch(readLeaflet());
                }}
              >
                {t(language, UI_KEYS.leafletUnfold)}
              </button>
            </>
          )}
        </article>
        <article className="loan-note" data-testid="loan-note">
          <div className="loan-note-tear" aria-hidden="true">
            <svg viewBox="0 0 600 12" preserveAspectRatio="none">
              <path
                d="M0 0 L600 0 L600 5 L565 10 L525 3 L488 9 L442 4 L398 11 L354 3 L310 9 L264 4 L218 10 L172 3 L128 9 L82 4 L40 10 L0 5 Z"
                fill="#17211f"
              />
            </svg>
          </div>
          <h3 data-evidence="loan-note-title">{t(language, UI_KEYS.loanNoteTitle)}</h3>
          {noteShown ? (
            <p data-evidence="loan-note-text">{t(language, UI_KEYS.loanNoteText)}</p>
          ) : (
            <button
              type="button"
              className="paper-action-btn"
              onClick={() => {
                setNoteShown(true);
                store.dispatch(pickUpLoanNote());
              }}
            >
              {t(language, UI_KEYS.loanNotePickUp)}
            </button>
          )}
        </article>
      </div>
    </section>
  );
}
