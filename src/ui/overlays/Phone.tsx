// The OBJ_05 phone screen (script section 6, R18.1, R18.4, DD-17). It shows the
// lock screen exactly while `isPhoneLocked(state) === true`; `'UNAVAILABLE'` is
// truthy but is not a locked phone, so it shows Messages. X closes it by click
// and asks for the Pointer Lock back; Esc closes it through the key router.
// `pressureWriter` goes down through `Messages` to thread 2, whose flood writes the
// ACT1 `pressure` (the TRAP_01 red border and heartbeat).
import { useEffect, useRef } from 'react';
import { isPhoneLocked, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import type { PressureWriter } from '../../interaction/presentationContract';
import { t } from '../../locales/ui';
import { useLanguage, useSelector } from '../hooks';
import '../theme/devices.css';
import { UI_KEYS } from '../uiKeys';
import { closeOverlay } from './closeOverlay';
import { LockScreen } from './phone/LockScreen';
import { Messages } from './phone/Messages';

export function Phone({
  store,
  channel,
  pressureWriter,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  pressureWriter: PressureWriter;
}) {
  const language = useLanguage(store);
  const locked = useSelector(store, isPhoneLocked) === true;
  const closeButton = useRef<HTMLButtonElement>(null);

  // On open, and again when the unlock replaces the lock screen (the digit key
  // that was focused is gone), focus rests on the X button: it ends no trap,
  // transfers no money and records no choice (R11.6).
  useEffect(() => {
    closeButton.current?.focus();
  }, [locked]);

  return (
    <section
      className="object-screen phone"
      data-testid="phone"
      data-locked={locked ? 'true' : 'false'}
      role="dialog"
      aria-label={t(language, UI_KEYS.phoneHeading)}
      style={{ position: 'absolute', top: '7.5rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <div className="phone-notch-bar" aria-hidden="true">
        <span className="phone-status-icons">
          <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
            <rect x="1" y="8" width="2.4" height="3" rx="0.6" />
            <rect x="5" y="5.5" width="2.4" height="5.5" rx="0.6" />
            <rect x="9" y="3" width="2.4" height="8" rx="0.6" />
            <rect x="13" y="1" width="2.4" height="10" rx="0.6" opacity="0.35" />
          </svg>
        </span>
        <span className="phone-speaker-notch">
          <span className="phone-speaker-slot" />
          <span className="phone-front-cam" />
        </span>
        <span className="phone-status-icons">
          <svg width="20" height="11" viewBox="0 0 20 11" fill="none" stroke="currentColor" strokeWidth="1.2">
            <rect x="1" y="1.5" width="15" height="8" rx="1.8" />
            <rect x="3" y="3.3" width="6" height="4.4" rx="0.8" fill="#d96b63" stroke="none" />
            <path d="M17.8 3.8 V7.2" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </span>
      </div>
      <header>
        <h2>{t(language, UI_KEYS.phoneHeading)}</h2>
        <button
          ref={closeButton}
          type="button"
          className="close"
          aria-label={t(language, UI_KEYS.close)}
          onClick={() => closeOverlay(store, channel, 'PHONE', { byClick: true })}
        >
          X
        </button>
      </header>
      <div className="phone-screen-body">
        {locked ? (
          <LockScreen store={store} channel={channel} />
        ) : (
          <Messages store={store} pressureWriter={pressureWriter} />
        )}
      </div>
    </section>
  );
}
