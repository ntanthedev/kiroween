// The phone's Messages app (script section 6, R18.4, R19.1). It lists thread 1
// and thread 2. Opening one dispatches `openThread(n)` and keeps the shown thread
// as UI-local state: the Engine does not record which thread is on screen. The
// thread bodies are Thread1 (group messages, X-Ray) and Thread2 (the officer's
// messages, TRAP_01 and the flood pressure writer, which gets pressureWriter).
import { useCallback, useEffect, useRef, useState } from 'react';
import { openThread, type EngineStore } from '../../../engine';
import type { PressureWriter } from '../../../interaction/presentationContract';
import { t } from '../../../locales/ui';
import { activateProps, useLanguage } from '../../hooks';
import '../../theme/devices.css';
import { UI_KEYS, type UiKey } from '../../uiKeys';
import { Thread1 } from './Thread1';
import { Thread2 } from './Thread2';

export type ThreadNumber = 1 | 2;
const THREADS: ReadonlyArray<{ thread: ThreadNumber; name: UiKey }> = [
  { thread: 1, name: UI_KEYS.phoneThread1Name },
  { thread: 2, name: UI_KEYS.phoneThread2Name },
];

export function Messages({
  store,
  pressureWriter,
  onBackHome,
  onThreadChange,
}: {
  store: EngineStore;
  pressureWriter: PressureWriter;
  onBackHome?: () => void;
  onThreadChange?: (shown: ThreadNumber | null) => void;
}) {
  const language = useLanguage(store);
  const [shown, setShown] = useState<ThreadNumber | null>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const backHomeButton = useRef<HTMLButtonElement>(null);
  const threadButtons = useRef<Partial<Record<ThreadNumber, HTMLButtonElement | null>>>({});
  const lastShown = useRef<ThreadNumber | null>(null);

  useEffect(() => {
    onThreadChange?.(shown);
    return () => onThreadChange?.(null);
  }, [shown, onThreadChange]);

  // When entering Messages from HomeScreen, focus lands on `phone-back-home`.
  // When opening a thread, focus moves to Back; when leaving a thread, focus returns
  // to that thread's row.
  useEffect(() => {
    if (shown !== null) {
      lastShown.current = shown;
      backButton.current?.focus();
    } else if (lastShown.current !== null) {
      threadButtons.current[lastShown.current]?.focus();
    } else if (onBackHome !== undefined) {
      backHomeButton.current?.focus();
    }
  }, [shown, onBackHome]);

  const restFocus = useCallback(() => backButton.current?.focus(), []);
  const open = (thread: ThreadNumber) => {
    store.dispatch(openThread(thread));
    setShown(thread);
  };

  if (shown !== null) {
    const name = THREADS.find((entry) => entry.thread === shown)?.name ?? UI_KEYS.phoneThread1Name;
    return (
      <section className="phone-messages" data-testid="phone-messages" data-shown-thread={shown}>
        <header>
          <button ref={backButton} type="button" className="back" {...activateProps(() => setShown(null))}>
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="9,2.5 4.5,7 9,11.5" />
            </svg>
            {t(language, UI_KEYS.phoneBack)}
          </button>
          <h3 data-testid="phone-thread-name">{t(language, name)}</h3>
        </header>
        <div className="thread-body" data-testid="phone-thread-body" data-thread={shown}>
          {shown === 1 ? (
            <Thread1 store={store} />
          ) : (
            <Thread2 store={store} pressureWriter={pressureWriter} restFocus={restFocus} />
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="phone-messages" data-testid="phone-messages" data-shown-thread="none">
      <header className="phone-messages-list-header">
        {onBackHome === undefined ? null : (
          <button
            ref={backHomeButton}
            type="button"
            className="phone-back-home"
            data-testid="phone-back-home"
            {...activateProps(onBackHome)}
          >
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="9,2.5 4.5,7 9,11.5" />
            </svg>
            {t(language, UI_KEYS.phoneBackHome)}
          </button>
        )}
        <h3>{t(language, UI_KEYS.phoneMessagesHeading)}</h3>
      </header>
      <ul className="thread-list">
        {THREADS.map(({ thread, name }) => (
          <li key={thread}>
            <button
              ref={(element) => {
                threadButtons.current[thread] = element;
              }}
              type="button"
              className="thread-row"
              data-thread={thread}
              {...activateProps(() => open(thread))}
            >
              <span
                aria-hidden="true"
                className={`phone-thread-avatar ${thread === 1 ? 'avatar-group' : 'avatar-officer'}`}
              >
                {thread === 1 ? (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  >
                    <circle cx="6.8" cy="6.4" r="2.4" />
                    <path d="M2.5 14 C2.5 11.6 4.4 10.2 6.8 10.2 C9.2 10.2 11.1 11.6 11.1 14" />
                    <circle cx="12.2" cy="7" r="1.9" />
                    <path d="M11.6 10.4 C13.5 10.5 15.3 11.8 15.3 13.8" />
                  </svg>
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 2.2 L14.5 4.4 V8.4 C14.5 12 12.2 14.5 9 15.6 C5.8 14.5 3.5 12 3.5 8.4 V4.4 Z" />
                    <polygon points="9,5.8 9.9,7.7 12,8 10.5,9.4 10.9,11.5 9,10.5 7.1,11.5 7.5,9.4 6,8 8.1,7.7" fill="currentColor" stroke="none" />
                  </svg>
                )}
              </span>
              <span className="phone-thread-label">{t(language, name)}</span>
              <span className="phone-thread-chevron" aria-hidden="true">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="5,2.5 9.5,7 5,11.5" />
                </svg>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
