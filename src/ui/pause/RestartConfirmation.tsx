// The Restart_Confirmation dialog (R11.8, R22.4, R22.5). TopLayer mounts it while
// `getRestartConfirmation` is true. It says the run's progress will be erased.
// Confirm dispatches `confirmRestart()`. Cancel and Esc dispatch
// `cancelRestart()`. Focus starts on Cancel and goes back to where it was when
// the dialog closes.
import { useEffect, useRef } from 'react';
import { cancelRestart, confirmRestart, type EngineStore } from '../../engine';
import { t } from '../../locales/ui';
import { useLanguage } from '../hooks';
import { UI_KEYS } from '../uiKeys';

export function RestartConfirmation({ store }: { store: EngineStore }) {
  const language = useLanguage(store);
  const cancel = useRef<HTMLButtonElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const before = document.activeElement;
    cancel.current?.focus();
    return () => {
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }, []);

  // Esc is Cancel, not a generic close (R11.8). Tab stays between the two
  // buttons, so a key press cannot reach the Pause_Menu below. The event is
  // marked handled so the Pause_Menu's own Esc listener leaves it alone.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape') {
        if (event.repeat) return;
        event.preventDefault();
        store.dispatch(cancelRestart());
        return;
      }
      if (event.code !== 'Tab') return;
      const buttons = [cancel.current, confirm.current];
      const index = buttons.findIndex((button) => button === document.activeElement);
      const last = buttons.length - 1;
      const next = index === -1 ? 0 : event.shiftKey ? (index === 0 ? last : index - 1) : index === last ? 0 : index + 1;
      event.preventDefault();
      buttons[next]?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store]);

  return (
    <div
      className="restart-backdrop"
      data-testid="restart-backdrop"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.5)',
        pointerEvents: 'auto',
      }}
    >
      <section
        className="object-screen restart-confirmation"
        data-testid="restart-confirmation"
        role="alertdialog"
        aria-modal="true"
        aria-describedby="restart-confirmation-text"
        aria-label={t(language, UI_KEYS.pauseRestart)}
        style={{ width: 'min(26rem, calc(100% - 4rem))' }}
      >
        <p id="restart-confirmation-text">{t(language, UI_KEYS.restartText)}</p>
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
          <button
            ref={cancel}
            type="button"
            className="primary"
            data-testid="restart-cancel"
            onClick={() => store.dispatch(cancelRestart())}
          >
            {t(language, UI_KEYS.restartCancel)}
          </button>
          <button
            ref={confirm}
            type="button"
            data-testid="restart-confirm"
            onClick={() => store.dispatch(confirmRestart())}
          >
            {t(language, UI_KEYS.restartConfirm)}
          </button>
        </div>
      </section>
    </div>
  );
}
