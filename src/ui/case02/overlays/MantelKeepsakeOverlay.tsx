// OBJ_03 East Fireplace Mantel Keepsakes overlay for Case #02 (R11.5, C2A/3.2 J-C2-6).
// Mounts MargaretEmilyPortraitArt (variant="mantel") and RetirementPlaqueArt.
// Pure lived-in warmth and character dignity: dispatches ZERO engine actions.
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../../engine';
import { CASE02_OBJ03_KEYS, case02ObjNameKey, type Case02Store } from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { closeOverlay } from '../../overlays/closeOverlay';
import '../../theme/paper-overlays.css';
import { UI_KEYS } from '../../uiKeys';
import { MargaretEmilyPortraitArt, RetirementPlaqueArt } from '../art';
import '../case02-room.css';
import { useCase02Language } from '../hooks';

/** Non-gating fireplace mantel keepsake overlay honoring Margaret's 34 years of teaching and family bond. */
export function MantelKeepsakeOverlay({
  case02Store,
  bridgeStore,
  channel,
}: {
  case02Store: Case02Store;
  bridgeStore: EngineStore;
  channel: InteractionChannel;
}) {
  const language = useCase02Language(case02Store);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  const heading = t(language, case02ObjNameKey('OBJ_03'));
  const plaqueHeadline = t(language, CASE02_OBJ03_KEYS.plaqueHeadline);
  const plaqueSchoolLine = t(language, CASE02_OBJ03_KEYS.plaqueSchoolLine);
  const plaqueHonoreeLine = t(language, CASE02_OBJ03_KEYS.plaqueHonoreeLine);

  return (
    <section
      className="object-screen paper-overlay case02-overlay case02-obj03-screen"
      data-testid="case02-obj03-mantel"
      role="dialog"
      aria-label={heading}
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
            <rect x="4" y="4" width="16" height="16" rx="2" stroke="#D4B47C" strokeWidth="1.6" />
            <circle cx="9.5" cy="10" r="2" stroke="#D4B47C" strokeWidth="1.4" />
            <path d="M6.5 17l4.2-3.8 2.8 2.3 3.5-3.2" stroke="#A68B60" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h2>{heading}</h2>
        </div>
        <button
          ref={closeButton}
          type="button"
          className="close"
          data-testid="case02-overlay-close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(bridgeStore, channel, 'CABINET', { byClick: true })}
        >
          X
        </button>
      </header>

      <div className="case02-mantel-grid">
        <figure className="case02-mantel-figure" data-testid="case02-mantel-portrait">
          <div className="case02-photo-frame">
            <MargaretEmilyPortraitArt
              variant="mantel"
              label={t(language, CASE02_OBJ03_KEYS.portraitAlt)}
              className="case02-family-photo-svg"
            />
          </div>
        </figure>

        <figure className="case02-mantel-figure" data-testid="case02-mantel-plaque">
          <div className="case02-plaque-frame">
            <RetirementPlaqueArt
              label={t(language, CASE02_OBJ03_KEYS.plaqueAlt)}
              headline={plaqueHeadline}
              schoolLine={plaqueSchoolLine}
              honoreeLine={plaqueHonoreeLine}
              className="case02-plaque-svg"
            />
          </div>
          <div className="case02-paper-sheet case02-plaque-transcript">
            <p className="case02-paper-label" data-evidence="obj03-plaque-headline">
              {plaqueHeadline}
            </p>
            <p data-evidence="obj03-plaque-school">
              {`${plaqueHonoreeLine} — ${plaqueSchoolLine}`}
            </p>
          </div>
        </figure>
      </div>

      <div className="case02-paper-sheet case02-mantel-note">
        <p data-evidence="obj03-mantel-note">
          {t(language, CASE02_OBJ03_KEYS.mantelClockNote)}
        </p>
      </div>
    </section>
  );
}
