// START_MENU (script section 2, R4.4). IR-M1 shows the Start button only; the
// Language and Reduce effects controls arrive in task 10.3.
import { useEffect, useRef } from 'react';
import { startGame, type EngineStore } from '../../engine';
import { t } from '../../locales/ui';
import { activateProps, useLanguage } from '../hooks';
import { UI_KEYS } from '../uiKeys';

export function StartMenu({ store }: { store: EngineStore }) {
  const language = useLanguage(store);
  const start = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    start.current?.focus();
  }, []);
  return (
    <main className="phase-screen start-menu" data-testid="start-menu">
      <button
        ref={start}
        type="button"
        className="primary"
        {...activateProps(() => store.dispatch(startGame()))}
      >
        {t(language, UI_KEYS.startButton)}
      </button>
    </main>
  );
}
