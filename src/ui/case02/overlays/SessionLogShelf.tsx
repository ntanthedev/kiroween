// OBJ_03 Decorative Family Photo overlay for Case #02 (no progression gate).
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../../engine';
import { CASE02_ROOM_PROP_KEYS, type Case02Store } from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { closeOverlay } from '../../overlays/closeOverlay';
import '../../theme/paper-overlays.css';
import { UI_KEYS } from '../../uiKeys';
import '../case02-room.css';
import { useCase02Language } from '../hooks';

/** Decorative Margaret & Emily family photo overlay explaining there is no hidden gate here. */
export function SessionLogShelf({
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

  return (
    <section
      className="object-screen paper-overlay case02-overlay case02-obj03-screen"
      data-testid="case02-obj03-screen"
      role="dialog"
      aria-label={t(language, CASE02_ROOM_PROP_KEYS.obj03Heading)}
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
            <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" stroke="#D4B47C" strokeWidth="1.6" />
            <circle cx="9.5" cy="10.5" r="2" stroke="#D4B47C" strokeWidth="1.4" />
            <circle cx="14.8" cy="11" r="1.8" stroke="#D4B47C" strokeWidth="1.4" />
            <path d="M6.5 17c.8-2 2.2-3 3.8-3s2.8 1 3.8 3M13 17c.6-1.5 1.7-2.4 3-2.4s2.1.8 2.6 2.4" stroke="#A68B60" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <h2>{t(language, CASE02_ROOM_PROP_KEYS.obj03Heading)}</h2>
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

      <div className="case02-photo-card">
        <div className="case02-photo-frame" aria-hidden="true">
          <svg viewBox="0 0 240 150" className="case02-family-photo-svg">
            <rect width="240" height="150" rx="4" fill="#213136" />
            <rect x="10" y="10" width="220" height="130" rx="2" fill="#2c3f45" stroke="#a68b60" strokeWidth="1.5" />
            <circle cx="96" cy="60" r="17" fill="#d7c9a9" />
            <path d="M68 122c4-22 16-34 28-34s24 12 28 34Z" fill="#5e7a78" />
            <circle cx="146" cy="66" r="15" fill="#e6dcc4" />
            <path d="M121 122c3-19 14-30 25-30s22 11 25 30Z" fill="#8b5a4d" />
          </svg>
        </div>
        <p className="case02-paper-context" data-evidence="obj03-caption">
          {t(language, CASE02_ROOM_PROP_KEYS.obj03Caption)}
        </p>
      </div>
    </section>
  );
}
