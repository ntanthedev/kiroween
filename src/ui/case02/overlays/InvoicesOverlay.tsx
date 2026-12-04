// OBJ_02 Credenza Invoices & Redacted Bank Wires overlay for Case #02 (R11.3, R11.4).
// Hosts DocumentForensicsLighttable to verify the $48,500 split wires and collect E5.
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../../engine';
import { CASE02_OBJ02_KEYS, type Case02Store } from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { closeOverlay } from '../../overlays/closeOverlay';
import '../../theme/paper-overlays.css';
import { UI_KEYS } from '../../uiKeys';
import '../case02-room.css';
import { DocumentForensicsLighttable } from '../forensics/DocumentForensicsLighttable';
import { useCase02Language } from '../hooks';

/** Overlay hosting DocumentForensicsLighttable on the NW mahogany credenza (OBJ_02). */
export function InvoicesOverlay({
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
      className="object-screen paper-overlay case02-overlay case02-obj02-screen"
      data-testid="case02-obj02-screen"
      role="dialog"
      aria-label={t(language, CASE02_OBJ02_KEYS.heading)}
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
            <rect x="5" y="3.5" width="14" height="17" rx="1.5" stroke="#D4B47C" strokeWidth="1.6" />
            <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5" stroke="#D4B47C" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <h2>{t(language, CASE02_OBJ02_KEYS.heading)}</h2>
        </div>
        <button
          ref={closeButton}
          type="button"
          className="close"
          data-testid="case02-overlay-close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(bridgeStore, channel, 'WASTEBASKET', { byClick: true })}
        >
          X
        </button>
      </header>

      <DocumentForensicsLighttable case02Store={case02Store} />
    </section>
  );
}
