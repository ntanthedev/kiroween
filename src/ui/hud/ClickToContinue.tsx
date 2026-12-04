// Click_To_Continue (script section 3, R9.1, R9.2, R9.6, R9.7): shown while the
// Game is in Room_Mode and the Pointer Lock is not held. A click asks the
// channel for the lock; a refused lock shows no error text (R9.6).
import '../theme/tokens.css';
import '../theme/hud-pause.css';
import { useSyncExternalStore } from 'react';
import { getPhase, getRestartConfirmation, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { inputGate, type InputMode } from '../../interaction/inputGate';
import { t, type UiLanguage } from '../../locales/ui';
import { useChannel, useLanguage, useSelector } from '../hooks';
import { UI_KEYS } from '../uiKeys';

/** What input is live (the one rule in `inputGate`), re-read when any of its inputs changes. */
export function useInputMode(store: EngineStore, channel: InteractionChannel): InputMode {
  const phase = useSelector(store, getPhase);
  const restartConfirmation = useSelector(store, getRestartConfirmation);
  const overlay = useChannel(channel.overlay);
  const transitionPlaying = useChannel(channel.transitionPlaying);
  const contract = channel.presentationContract;
  const pauseOpen = useSyncExternalStore(contract.subscribe, contract.getPauseOpen);
  return inputGate(phase, overlay, pauseOpen, restartConfirmation, transitionPlaying);
}

export function ClickToContinue({
  store,
  channel,
  objectiveText,
  questionText,
  language: languageOverride,
}: {
  store: EngineStore;
  channel: InteractionChannel;
  objectiveText?: string;
  questionText?: string;
  language?: UiLanguage;
}) {
  const storeLanguage = useLanguage(store);
  const language = languageOverride ?? storeLanguage;
  const mode = useInputMode(store, channel);
  const lock = useChannel(channel.pointerLock);
  if (mode !== 'room' || lock === 'locked') return null;
  return (
    <div className="room-guidance-card" data-testid="room-guidance-card">
      <div className="room-guidance-heading">{t(language, UI_KEYS.roomGuidanceHeading)}</div>
      {objectiveText === undefined ? null : (
        <div className="room-guidance-mission" data-testid="room-guidance-mission">
          <span className="room-guidance-mission-badge">{t(language, UI_KEYS.roomGuidanceMissionLabel)}</span>
          <div className="room-guidance-objective">{objectiveText}</div>
          {questionText === undefined ? null : <div className="room-guidance-question">{questionText}</div>}
        </div>
      )}
      <div className="room-guidance-controls" data-testid="room-guidance-controls">
        <span>
          <kbd>WASD</kbd> {t(language, UI_KEYS.hudControlsMove)}
        </span>
        <span>
          <kbd>{t(language, UI_KEYS.hudControlsMouseKey)}</kbd> {t(language, UI_KEYS.hudControlsLook)}
        </span>
        <span>
          <kbd>E</kbd> {t(language, UI_KEYS.hudControlsInspect)}
        </span>
        <span>
          <kbd>Tab</kbd> {t(language, UI_KEYS.roomGuidanceNotebook)}
        </span>
        <span>
          <kbd>Q</kbd> {t(language, UI_KEYS.roomGuidanceBoard)}
        </span>
        <span>
          <kbd>H</kbd> {t(language, UI_KEYS.roomGuidanceHints)}
        </span>
      </div>
      <button
        type="button"
        className="click-to-continue"
        data-testid="click-to-continue"
        onClick={() => channel.pointerLock.request()}
      >
        {t(language, UI_KEYS.clickToContinue)}
      </button>
    </div>
  );
}
