// The OBJ_05 phone screen (script section 6, R18.1, R18.4, DD-17). It shows the
// lock screen exactly while `isPhoneLocked(state) === true`; `'UNAVAILABLE'` is
// truthy but is not a locked phone, so it lands on the unlocked HomeScreen. From
// HomeScreen the player can tap the urgent notification or app icons (Messages,
// Calls, SmartBank, Photos, Notes, Settings). X closes the overlay by click and
// asks for the Pointer Lock back; Esc closes it through the key router.
// `pressureWriter` goes down through `Messages` to thread 2, whose flood writes
// the ACT1 `pressure` (the TRAP_01 red border and heartbeat).
import { useCallback, useEffect, useRef, useState } from 'react';
import { isPhoneLocked, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import type { PressureWriter } from '../../interaction/presentationContract';
import { t } from '../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../hooks';
import '../theme/devices.css';
import { UI_KEYS } from '../uiKeys';
import { closeOverlay } from './closeOverlay';
import { HomeScreen, PhoneSecondaryApp, type PhoneAppId } from './phone/HomeScreen';
import { LockScreen } from './phone/LockScreen';
import { Messages, type ThreadNumber } from './phone/Messages';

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
  const [activeApp, setActiveApp] = useState<'home' | PhoneAppId>('home');
  const [inMessagesThread, setInMessagesThread] = useState(false);
  const [returnFocusApp, setReturnFocusApp] = useState<PhoneAppId | null>(null);
  const activeAppRef = useRef<'home' | PhoneAppId>('home');
  const closeButton = useRef<HTMLButtonElement>(null);

  // On open, and again when the unlock replaces the lock screen (the digit key
  // that was focused is gone), reset to HomeScreen and rest focus on the X button:
  // it ends no trap, transfers no money and records no choice (R11.6).
  useEffect(() => {
    activeAppRef.current = 'home';
    setActiveApp('home');
    setInMessagesThread(false);
    setReturnFocusApp(null);
    closeButton.current?.focus();
  }, [locked]);

  const openApp = useCallback((app: PhoneAppId) => {
    activeAppRef.current = app;
    setReturnFocusApp(null);
    setInMessagesThread(false);
    setActiveApp(app);
  }, []);

  const returnHome = useCallback(() => {
    const previous = activeAppRef.current;
    activeAppRef.current = 'home';
    setReturnFocusApp(previous === 'home' ? null : previous);
    setActiveApp('home');
    setInMessagesThread(false);
  }, []);

  const handleThreadChange = useCallback((shown: ThreadNumber | null) => {
    setInMessagesThread(shown !== null);
  }, []);

  const effectiveApp = locked ? 'home' : activeApp;
  // Keep `HH:MM` out of DOM text while inside Messages so TRAP_01 (R19.4) has no
  // clock/countdown digits anywhere inside `[data-testid="phone"]`.
  const showStatusClock = locked || effectiveApp !== 'messages';
  // Inside an active Messages thread, keep the bottom gesture bar decorative so
  // Thread 2 focus order stays strictly `Close -> back -> ...` (R19.13).
  const showHomeBarButton = !locked && effectiveApp !== 'home' && !(effectiveApp === 'messages' && inMessagesThread);

  return (
    <section
      className="object-screen phone"
      data-testid="phone"
      data-locked={locked ? 'true' : 'false'}
      data-app={locked ? 'lock' : effectiveApp}
      role="dialog"
      tabIndex={0}
      aria-label={t(language, UI_KEYS.phoneHeading)}
      style={{ position: 'absolute', top: '7.5rem', left: '50%', transform: 'translateX(-50%)' }}
    >
      <div className="phone-notch-bar" aria-hidden="true">
        <span className="phone-status-left">
          {showStatusClock ? (
            <span className="phone-status-time">{t(language, UI_KEYS.phoneStatusTime)}</span>
          ) : null}
          <span className="phone-status-carrier">{t(language, UI_KEYS.phoneStatusCarrier)}</span>
        </span>
        <span className="phone-speaker-notch">
          <span className="phone-speaker-slot" />
          <span className="phone-front-cam" />
        </span>
        <span className="phone-status-icons">
          <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
            <rect x="1" y="8" width="2.4" height="3" rx="0.6" />
            <rect x="5" y="5.5" width="2.4" height="5.5" rx="0.6" />
            <rect x="9" y="3" width="2.4" height="8" rx="0.6" />
            <rect x="13" y="1" width="2.4" height="10" rx="0.6" opacity="0.35" />
          </svg>
          <span className="phone-status-battery">{t(language, UI_KEYS.phoneStatusBattery)}</span>
          <svg width="20" height="11" viewBox="0 0 20 11" fill="none" stroke="currentColor" strokeWidth="1.2">
            <rect x="1" y="1.5" width="15" height="8" rx="1.8" />
            <rect x="3" y="3.3" width="4" height="4.4" rx="0.8" fill="#d96b63" stroke="none" />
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
        ) : effectiveApp === 'home' ? (
          <HomeScreen store={store} onOpenApp={openApp} focusApp={returnFocusApp} />
        ) : effectiveApp === 'messages' ? (
          <Messages
            store={store}
            pressureWriter={pressureWriter}
            onBackHome={returnHome}
            onThreadChange={handleThreadChange}
          />
        ) : (
          <PhoneSecondaryApp
            store={store}
            app={effectiveApp}
            onBackHome={returnHome}
            onOpenMessages={() => openApp('messages')}
          />
        )}
      </div>
      {showHomeBarButton ? (
        <button
          type="button"
          className="phone-home-bar"
          data-testid="phone-home-bar"
          aria-label={t(language, UI_KEYS.phoneHomeBarLabel)}
          {...activateProps(returnHome)}
        >
          <span className="phone-home-pill" aria-hidden="true" />
        </button>
      ) : (
        <div className="phone-home-indicator" aria-hidden="true">
          <span className="phone-home-pill" />
        </div>
      )}
    </section>
  );
}
