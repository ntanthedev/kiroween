// The phone lock screen (script section 6, R18.1-R18.5, R23.5, R23.14). It shows
// "12 missed calls from Minh (Son)", a four-digit entry used by the digit keys
// (Digit0-Digit9, Numpad0-Numpad9) or by clicks, and the Find_Passcode_Message
// while the Engine returns one. A complete entry dispatches `submitPin` and
// clears. After every submission that leaves the phone locked the lock screen
// shakes (or shows a motionless highlight with Reduce effects on) and the
// Wrong_Passcode_Message shows. There is no attempt limit and no waiting.
//
// The Engine records only that a wrong PIN was submitted, so a second wrong PIN
// changes no state. The shake therefore follows the submission itself: right
// after the dispatch the lock state is read again, and a phone that is still
// locked counts one more wrong attempt.
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getFindPasscodeMessage,
  getPhase,
  getPreferences,
  getRestartConfirmation,
  getWrongPasscodeMessage,
  isPhoneLocked,
  submitPin,
  type EngineStore,
} from '../../../engine';
import type { InteractionChannel } from '../../../interaction/channel';
import { inputGate } from '../../../interaction/inputGate';
import { t } from '../../../locales/ui';
import { activateProps, useLanguage, useSelector } from '../../hooks';
import '../../theme/devices.css';
import { UI_KEYS } from '../../uiKeys';

export const PIN_LENGTH = 4;
const DIGIT_CODE = /^(?:Digit|Numpad)([0-9])$/;
const SHAKE_ANIMATIONS = ['ir-phone-lock-shake-a', 'ir-phone-lock-shake-b'] as const;
const SHAKE_FRAMES =
  '0%, 100% { transform: translateX(0); } 20% { transform: translateX(-10px); } 40% { transform: translateX(9px); } 60% { transform: translateX(-6px); } 80% { transform: translateX(4px); }';
// Two names with the same frames: switching between them restarts the shake on the
// next wrong PIN without remounting the keys (which would drop keyboard focus).
const KEYFRAMES = SHAKE_ANIMATIONS.map((name) => `@keyframes ${name} { ${SHAKE_FRAMES} }`).join(' ');
const PAD_ROWS: ReadonlyArray<readonly string[]> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function LockScreen({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  const findKey = useSelector(store, getFindPasscodeMessage);
  const wrongKey = useSelector(store, getWrongPasscodeMessage);
  const [digits, setDigits] = useState('');
  const [wrongCount, setWrongCount] = useState(0);
  // The entry is also kept in a ref so two key presses before a re-render still add up.
  const entry = useRef('');

  const pressDigit = useCallback(
    (digit: string) => {
      const next = entry.current + digit;
      if (next.length < PIN_LENGTH) {
        entry.current = next;
        setDigits(next);
        return;
      }
      entry.current = '';
      setDigits('');
      store.dispatch(submitPin(next));
      if (isPhoneLocked(store.getState()) === true) setWrongCount((count) => count + 1);
    },
    [store],
  );

  const erase = useCallback(() => {
    entry.current = entry.current.slice(0, -1);
    setDigits(entry.current);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      // The Pause_Menu and the Restart_Confirmation turn every input off, this
      // Overlay's own keys included (the same gate the key router reads).
      const state = store.getState();
      const mode = inputGate(
        getPhase(state),
        channel.overlay.get(),
        channel.presentationContract.getPauseOpen(),
        getRestartConfirmation(state),
        channel.transitionPlaying.get(),
      );
      if (mode !== 'overlay') return;
      if (event.code === 'Backspace') {
        erase();
        return;
      }
      const match = DIGIT_CODE.exec(event.code);
      if (match?.[1] !== undefined) pressDigit(match[1]);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store, channel, pressDigit, erase]);

  const effect = wrongCount === 0 ? 'none' : reduceEffects ? (digits === '' ? 'highlight' : 'none') : 'shake';
  const shakeName = SHAKE_ANIMATIONS[wrongCount % 2];
  const digitButton = (digit: string) => (
    <button key={digit} type="button" className="pin-key" data-digit={digit} {...activateProps(() => pressDigit(digit))}>
      {digit}
    </button>
  );

  return (
    <div
      className="phone-lock"
      data-testid="phone-lock"
      data-effect={effect}
      data-wrong-count={wrongCount}
      style={{
        animationName: effect === 'shake' ? shakeName : 'none',
        animationDuration: '400ms',
        animationIterationCount: 1,
        outline: effect === 'highlight' ? '3px solid #ffd54a' : 'none',
        outlineOffset: '4px',
      }}
    >
      <div className="phone-lock-clock-block">
        <span className="phone-lock-padlock" aria-hidden="true">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3.2" y="7.2" width="9.6" height="6.8" rx="1.6" />
            <path d="M5.4 7.2 V5.2 C5.4 3.7 6.5 2.5 8 2.5 C9.5 2.5 10.6 3.7 10.6 5.2 V7.2" />
          </svg>
        </span>
        <p className="phone-lock-clock" data-testid="phone-lock-clock">
          {t(language, UI_KEYS.phoneStatusTime)}
        </p>
        <p className="phone-lock-date">{t(language, UI_KEYS.phoneStatusDate)}</p>
      </div>
      <div className="phone-missed-banner">
        <span className="phone-missed-icon" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 13.5 C6.2 10.5 11.8 10.5 15 13.5" />
            <path d="M5.5 5 L9 8.5 L14 3.5" />
            <polyline points="10.5,3.5 14,3.5 14,7" />
          </svg>
        </span>
        <p className="missed-calls" data-testid="phone-missed-calls">
          {t(language, UI_KEYS.phoneMissedCalls)}
        </p>
      </div>
      {findKey === null ? null : (
        <p className="find-passcode" data-testid="phone-find-passcode">
          {t(language, findKey)}
        </p>
      )}
      <div
        className="pin-entry"
        data-testid="pin-entry"
        data-filled={digits.length}
        role="img"
        aria-label={`${t(language, UI_KEYS.phonePinLabel)}: ${digits.length}/${PIN_LENGTH}`}
      >
        {Array.from({ length: PIN_LENGTH }, (_unused, index) => (
          <span key={index} className="pin-dot" data-active={index < digits.length ? 'true' : 'false'}>
            {index < digits.length ? '\u25CF' : '\u25CB'}
          </span>
        ))}
      </div>
      {wrongKey === null ? null : (
        <p className="wrong-passcode" data-testid="phone-wrong-passcode" role="alert">
          {t(language, wrongKey)}
        </p>
      )}
      <div className="pin-pad" role="group" aria-label={t(language, UI_KEYS.phoneLockSubtitle)}>
        {PAD_ROWS.map((row, index) => (
          <div key={index} className="pin-row">
            {row.map(digitButton)}
          </div>
        ))}
        <div className="pin-row">
          <button type="button" className="pin-erase" {...activateProps(erase)}>
            {t(language, UI_KEYS.phonePinErase)}
          </button>
          {digitButton('0')}
        </div>
      </div>
      <style>{KEYFRAMES}</style>
    </div>
  );
}
