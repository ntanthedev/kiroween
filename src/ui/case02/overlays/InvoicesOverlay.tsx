// OBJ_02 Invoices & Redacted Statements overlay for Case #02 (collects E5).
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../../engine';
import {
  CASE02_ROOM_PROP_KEYS,
  getCase02InspectionMarks,
  inspectInvoices,
  type Case02Store,
} from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { closeOverlay } from '../../overlays/closeOverlay';
import '../../theme/paper-overlays.css';
import { UI_KEYS } from '../../uiKeys';
import '../case02-room.css';
import { useCase02Language, useCase02Selector } from '../hooks';

/** Overlay showing Margaret's $48,500 invoices & redacted bank statements. */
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
  const inspected =
    useCase02Selector(case02Store, getCase02InspectionMarks)?.e5Inspected === true;
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  return (
    <section
      className="object-screen paper-overlay case02-overlay case02-obj02-screen"
      data-testid="case02-obj02-screen"
      role="dialog"
      aria-label={t(language, CASE02_ROOM_PROP_KEYS.obj02Heading)}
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
            <rect x="5" y="3.5" width="14" height="17" rx="1.5" stroke="#D4B47C" strokeWidth="1.6" />
            <path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5" stroke="#D4B47C" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <h2>{t(language, CASE02_ROOM_PROP_KEYS.obj02Heading)}</h2>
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

      <div className="case02-paper-sheet">
        <p className="case02-invoice-summary" data-evidence="obj02-summary">
          {t(language, CASE02_ROOM_PROP_KEYS.obj02Summary)}
        </p>
        <p className="case02-paper-note" data-evidence="obj02-note">
          {t(language, CASE02_ROOM_PROP_KEYS.obj02Note)}
        </p>

        <button
          type="button"
          className="paper-action-btn case02-action-btn"
          data-testid="case02-obj02-inspect"
          aria-pressed={inspected}
          disabled={inspected}
          {...activateProps(() => case02Store.dispatch(inspectInvoices()))}
        >
          {t(language, CASE02_ROOM_PROP_KEYS.obj02InspectAction)}
        </button>
      </div>
    </section>
  );
}
