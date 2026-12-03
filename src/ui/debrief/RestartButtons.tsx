// The two Restart_Action buttons of the Debrief_Screen (R16.1 to R16.3, DD-6).
// "Play Case #01 again" dispatches `restartPlayAgain()` and "Back to the case
// board" dispatches `restartToBoard()`. Each acts once per activation: a click,
// or Enter or Space while the button holds focus. A key event with `repeat` and
// a click with `detail > 1` (the second click of a double click) do nothing.
// The key handler cancels the browser's own click for the key, so a key press
// reaches the dispatch once and only as a key event.
import type { KeyboardEvent, MouseEvent } from 'react';
import { restartPlayAgain, restartToBoard, type Action, type EngineStore } from '../../engine';
import { t } from '../../locales/ui';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { useLanguage } from '../hooks';

function isActivationKey(event: KeyboardEvent<HTMLElement>): boolean {
  return event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar';
}

export function RestartButtons({ store }: { store: EngineStore }) {
  const language = useLanguage(store);
  const activation = (action: () => Action) => ({
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (event.detail > 1) return;
      store.dispatch(action());
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (!isActivationKey(event)) return;
      event.preventDefault();
      if (event.repeat) return;
      store.dispatch(action());
    },
    onKeyUp: (event: KeyboardEvent<HTMLElement>) => {
      if (isActivationKey(event)) event.preventDefault();
    },
  });
  return (
    <div className="debrief-restart" data-testid="debrief-restart">
      <button type="button" data-testid="restart-play-again" {...activation(restartPlayAgain)}>
        {t(language, FLASHBACK_UI_KEYS.debriefPlayAgain)}
      </button>
      <button type="button" data-testid="restart-to-board" {...activation(restartToBoard)}>
        {t(language, FLASHBACK_UI_KEYS.debriefBackToBoard)}
      </button>
    </div>
  );
}