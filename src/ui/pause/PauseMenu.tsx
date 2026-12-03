// The Shared_Pause_Component (R1.8, R9.3, R9.5, R9.10, R11.4, R22.1-R22.7, R29.3).
// TopLayer mounts it while `pauseOpen` is true. It is opened and closed only
// through `channel.pause`: the HUD Pause button (9.7) and the rewind-and-debrief
// screens in ACT3 call `channel.pause.open()`. It does not touch the Overlay
// below it: opening it clears nothing, and closing it returns to that Overlay
// with the keyboard focus the Player had before (R11.4).
import { useEffect, useRef } from 'react';
import { getPhase, getRestartConfirmation, requestRestart, type EngineStore } from '../../engine';
import type { InteractionChannel } from '../../interaction/channel';
import { inputGate } from '../../interaction/inputGate';
import { t } from '../../locales/ui';
import { useLanguage } from '../hooks';
import { SettingsControls } from '../settings/SettingsControls';
import { UI_KEYS } from '../uiKeys';

export function PauseMenu({ store, channel }: { store: EngineStore; channel: InteractionChannel }) {
  const language = useLanguage(store);
  const resume = useRef<HTMLButtonElement>(null);

  // Remember the focused element at open, restore it on close (R11.4).
  useEffect(() => {
    const before = document.activeElement;
    resume.current?.focus();
    return () => {
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }, []);

  // Esc closes it while the Restart_Confirmation is not shown (R22.6). This
  // listener is its own, so it also works in ACT3, where the room key router is
  // unmounted. A key close requests no Pointer Lock (R9.10). The
  // Restart_Confirmation handles its own Esc and marks the event; a held key
  // repeats and must not close the menu under a dialog that just closed.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape' || event.repeat || event.defaultPrevented) return;
      if (getRestartConfirmation(store.getState())) return;
      event.preventDefault();
      channel.pause.close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store, channel]);

  // Resume and X (R9.5): close, then ask for the Pointer Lock in the same click
  // only when that returns the Game to Room_Mode (ACT1, no Overlay below). With
  // an Overlay below, or in ACT2 or ACT3, nothing is requested (R9.10).
  const closeByClick = () => {
    if (getRestartConfirmation(store.getState())) return;
    channel.pause.close();
    const state = store.getState();
    const mode = inputGate(
      getPhase(state),
      channel.overlay.get(),
      channel.presentationContract.getPauseOpen(),
      getRestartConfirmation(state),
      channel.transitionPlaying.get(),
    );
    if (mode === 'room') channel.pointerLock.request();
  };

  return (
    <div
      className="pause-backdrop"
      data-testid="pause-backdrop"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.6)',
        pointerEvents: 'auto',
      }}
    >
      <section
        className="object-screen pause-menu"
        data-testid="pause-menu"
        role="dialog"
        aria-modal="true"
        aria-label={t(language, UI_KEYS.pauseTitle)}
        style={{ width: 'min(26rem, calc(100% - 4rem))' }}
      >
        <header>
          <h2>{t(language, UI_KEYS.pauseTitle)}</h2>
          <button
            type="button"
            className="close"
            data-testid="pause-close"
            aria-label={t(language, UI_KEYS.close)}
            onClick={closeByClick}
          >
            X
          </button>
        </header>
        <SettingsControls store={store} />
        <div className="pause-actions" style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
          <button
            type="button"
            data-testid="pause-restart"
            onClick={() => store.dispatch(requestRestart())}
          >
            {t(language, UI_KEYS.pauseRestart)}
          </button>
          <button ref={resume} type="button" className="primary" data-testid="pause-resume" onClick={closeByClick}>
            {t(language, UI_KEYS.pauseResume)}
          </button>
        </div>
      </section>
    </div>
  );
}
