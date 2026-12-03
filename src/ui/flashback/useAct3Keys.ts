// The ACT3 key router (design "Pause", R1.3, R5.2). Esc opens the Pause_Menu
// through `controller.pause.open()`. The Pause_Menu closes itself on Esc with a
// window listener of its own, so this hook records in the capture phase whether
// the pause was open when the event started and opens it in the bubble phase
// only if it was not: the Esc that closes the Pause_Menu does not reopen it.
// Tab, Q, H and E have no handler here. Nothing in this hook requests the
// Pointer Lock (R1.3).
import { useEffect } from 'react';
import { usePresentation } from './hooks';
export function useAct3Keys(): void {
  const { controller, contract } = usePresentation();
  useEffect(() => {
    let pausedAtStart = false;
    const onCapture = (event: KeyboardEvent) => {
      if (event.code === 'Escape') pausedAtStart = contract.getPauseOpen();
    };
    const onBubble = (event: KeyboardEvent) => {
      if (event.code !== 'Escape' || event.repeat) return;
      if (pausedAtStart || contract.getPauseOpen()) return;
      event.preventDefault();
      controller.pause.open();
    };
    window.addEventListener('keydown', onCapture, true);
    window.addEventListener('keydown', onBubble);
    return () => {
      window.removeEventListener('keydown', onCapture, true);
      window.removeEventListener('keydown', onBubble);
    };
  }, [controller, contract]);
}
