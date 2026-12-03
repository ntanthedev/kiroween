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
import { UI_KEYS, type UiKey } from '../../uiKeys';
import { Thread1 } from './Thread1';
import { Thread2 } from './Thread2';
export type ThreadNumber = 1 | 2;
const THREADS: ReadonlyArray<{ thread: ThreadNumber; name: UiKey }> = [
  { thread: 1, name: UI_KEYS.phoneThread1Name },
  { thread: 2, name: UI_KEYS.phoneThread2Name },
];
export function Messages({ store, pressureWriter }: { store: EngineStore; pressureWriter: PressureWriter }) {
  const language = useLanguage(store);
  const [shown, setShown] = useState<ThreadNumber | null>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const threadButtons = useRef<Partial<Record<ThreadNumber, HTMLButtonElement | null>>>({});
  const lastShown = useRef<ThreadNumber | null>(null);
  // The button that was pressed leaves the screen with the list, so focus moves on
  // to the Back button, and back to the thread's row when the list returns.
  useEffect(() => {
    if (shown !== null) {
      lastShown.current = shown;
      backButton.current?.focus();
    } else if (lastShown.current !== null) {
      threadButtons.current[lastShown.current]?.focus();
    }
  }, [shown]);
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
      <h3>{t(language, UI_KEYS.phoneMessagesHeading)}</h3>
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
              {t(language, name)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
