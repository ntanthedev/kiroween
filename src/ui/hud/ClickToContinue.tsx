// Click_To_Continue (script section 3, R9.1, R9.2, R9.6, R9.7): shown while the
// Game is in Room_Mode and the Pointer Lock is not held. A click asks the
// channel for the lock; a refused lock shows no error text (R9.6).
import '../theme/tokens.css';
import '../theme/hud-pause.css';
import { useSyncExternalStore } from 'react';
import { getPhase, getRestartConfirmation, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { inputGate, type InputMode } from '../../interaction/inputGate';
import { t } from '../../locales/ui';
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

export function ClickToContinue({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const mode = useInputMode(store, channel);
  const lock = useChannel(channel.pointerLock);
  if (mode !== 'room' || lock === 'locked') return null;
  return (
    <button
      type="button"
      className="click-to-continue"
      data-testid="click-to-continue"
      onClick={() => channel.pointerLock.request()}
    >
      {t(language, UI_KEYS.clickToContinue)}
    </button>
  );
}
