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
      className="object-screen wastebasket"
      data-testid="wastebasket"
      role="dialog"
      aria-label={t(language, UI_KEYS.wastebasketHeading)}
      style={{ position: 'absolute', top: '7.5rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <header>
        <h2>{t(language, UI_KEYS.wastebasketHeading)}</h2>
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
      <article className="leaflet" data-testid="leaflet" data-unfolded={leafletOpen}>
        <h3 data-evidence="leaflet-title">{t(language, UI_KEYS.leafletTitle)}</h3>
        {leafletOpen ? (
          <p data-evidence="leaflet-text">{t(language, UI_KEYS.leafletText)}</p>
        ) : (
          <>
            <p data-evidence="leaflet-crumpled">{t(language, UI_KEYS.leafletCrumpled)}</p>
            <button
              type="button"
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
        <h3 data-evidence="loan-note-title">{t(language, UI_KEYS.loanNoteTitle)}</h3>
        {noteShown ? (
          <p data-evidence="loan-note-text">{t(language, UI_KEYS.loanNoteText)}</p>
        ) : (
          <button
            type="button"
            onClick={() => {
              setNoteShown(true);
              store.dispatch(pickUpLoanNote());
            }}
          >
            {t(language, UI_KEYS.loanNotePickUp)}
          </button>
        )}
      </article>
    </section>
  );
}
