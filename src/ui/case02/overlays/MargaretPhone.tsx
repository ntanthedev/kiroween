// OBJ_05 Margaret's unlocked Phone call log overlay for Case #02.
// Displays the 19:14 outgoing call to +1 (800) 555-0194 and dispatches checkOutgoingCall().
import { useEffect, useRef } from 'react';
import type { EngineStore } from '../../../engine';
import {
  CASE02_ROOM_PROP_KEYS,
  checkOutgoingCall,
  getCase02InspectionMarks,
  type Case02Store,
} from '../../../engine/case02';
import type { InteractionChannel } from '../../../interaction/channel';
import { t } from '../../../locales/ui';
import { activateProps } from '../../hooks';
import { closeOverlay } from '../../overlays/closeOverlay';
import '../../theme/devices.css';
import { UI_KEYS } from '../../uiKeys';
import '../case02-room.css';
import { useCase02Language, useCase02Selector } from '../hooks';

/** Unlocked phone call history showing the 19:14 outgoing call. */
export function MargaretPhone({
  case02Store,
  bridgeStore,
  channel,
}: {
  case02Store: Case02Store;
  bridgeStore: EngineStore;
  channel: InteractionChannel;
}) {
  const language = useCase02Language(case02Store);
  const callLogChecked =
    useCase02Selector(case02Store, getCase02InspectionMarks)?.callLogChecked === true;
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  return (
    <section
      className="object-screen phone case02-overlay case02-obj05-screen"
      data-testid="case02-obj05-screen"
      role="dialog"
      aria-label={t(language, CASE02_ROOM_PROP_KEYS.obj05Heading)}
      style={{ position: 'absolute', top: '7.5rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <header className="case02-phone-header">
        <h2>{t(language, CASE02_ROOM_PROP_KEYS.obj05Heading)}</h2>
        <button
          ref={closeButton}
          type="button"
          className="close"
          data-testid="case02-overlay-close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(bridgeStore, channel, 'PHONE', { byClick: true })}
        >
          X
        </button>
      </header>

      <div className="case02-phone-body">
        <div className="case02-call-entry">
          <div className="case02-call-meta">
            <span className="case02-call-time" data-evidence="obj05-call-time">
              {t(language, CASE02_ROOM_PROP_KEYS.obj05CallEntryTime)}
            </span>
            <span className="case02-call-dir" data-evidence="obj05-call-dir">
              {t(language, CASE02_ROOM_PROP_KEYS.obj05CallEntryDirection)}
            </span>
          </div>
          <p className="case02-call-number" data-evidence="obj05-call-number">
            {t(language, CASE02_ROOM_PROP_KEYS.obj05CallEntryNumber)}
          </p>
        </div>

        <button
          type="button"
          className="case02-device-action-btn"
          data-testid="case02-obj05-check"
          aria-pressed={callLogChecked}
          disabled={callLogChecked}
          {...activateProps(() => case02Store.dispatch(checkOutgoingCall()))}
        >
          {t(language, CASE02_ROOM_PROP_KEYS.obj05CheckAction)}
        </button>
      </div>
    </section>
  );
}
