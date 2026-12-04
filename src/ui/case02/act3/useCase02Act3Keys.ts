// Capture/bubble `Escape` pause router for Case #02 ACT3
// (case-02-rewind-and-notebook/6.1; design §4, R1.3, R5.2).
//
// Records `pauseOpen` in capture phase so the `Escape` press that closes `PauseMenu`
// does not immediately reopen it in bubble phase. Never requests Pointer Lock.
import { useEffect } from 'react';
import { getCase02RestartConfirmation } from '../../../engine/case02';
import { useCase02Presentation } from './context';

export function useCase02Act3Keys(): void {
  const { store, contract, controller } = useCase02Presentation();

  useEffect(() => {
    let pausedAtStart = false;

    const onCapture = (event: KeyboardEvent): void => {
      if (event.code === 'Escape' || event.key === 'Escape') {
        pausedAtStart = contract.getPauseOpen();
      }
    };

    const onBubble = (event: KeyboardEvent): void => {
      const isEsc = event.code === 'Escape' || event.key === 'Escape';
      if (!isEsc || event.repeat) return;
      if (pausedAtStart || contract.getPauseOpen()) return;
      if (getCase02RestartConfirmation(store.getState())) return;
      event.preventDefault();
      controller.pause.open();
    };

    window.addEventListener('keydown', onCapture, true);
    window.addEventListener('keydown', onBubble);
    return () => {
      window.removeEventListener('keydown', onCapture, true);
      window.removeEventListener('keydown', onBubble);
    };
  }, [store, contract, controller]);
}
