// The Continue_Control (design "Multi-click guard", R5.5, R12.2, R16.3). A
// button that dispatches the Action it is given once per activation: a click
// with `detail > 1` (the second click of a double click) and a key event with
// `repeat` do nothing. Enter and Space dispatch from keydown and cancel the
// browser's own click, so one key press reaches the Engine once. Nothing here
// reads elapsed time (R12.2): the Beat panel decides when to show it.
import type { KeyboardEvent, MouseEvent } from 'react';
import type { Action } from '../../engine';
import { t } from '../../locales/ui';
import { usePresentation, usePresentationLanguage } from './hooks';
import { FLASHBACK_UI_KEYS } from './uiKeys';
/** `action` is `advanceBeat()` or `proceedFromConsequence()`. */
export function ContinueControl({ action }: { action: Action }) {
  const { store } = usePresentation();
  const language = usePresentationLanguage();
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail > 1) return;
    store.dispatch(action);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    // Without this the browser also synthesizes a click from the key.
    event.preventDefault();
    if (event.repeat) return;
    store.dispatch(action);
  };
  const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === ' ') event.preventDefault();
  };
  return (
    <button
      type="button"
      className="continue-control"
      data-testid="continue"
      onClick={onClick}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
    >
      {t(language, FLASHBACK_UI_KEYS.continue)}
    </button>
  );
}
