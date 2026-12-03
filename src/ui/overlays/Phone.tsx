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
      {locked ? <LockScreen store={store} channel={channel} /> : <Messages store={store} pressureWriter={pressureWriter} />}
    </section>
  );
}
