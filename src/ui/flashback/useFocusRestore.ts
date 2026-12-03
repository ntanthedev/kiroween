// Focus after the Pause_Menu (design "Focus", R5.4). The element that holds
// focus when `pauseOpen` turns true is stored in the contract's own
// notification, before React mounts the Pause_Menu and moves focus into it, and
// is focused again after `pauseOpen` turns false and the Pause_Menu has
// unmounted. The Pause_Menu restores its own element the same way, so a second
// restore to the same element changes nothing.
import { useEffect, useRef } from 'react';
import { usePauseOpen, usePresentation } from './hooks';
export function useFocusRestore(): void {
  const { contract } = usePresentation();
  const pauseOpen = usePauseOpen();
  const held = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    let open = contract.getPauseOpen();
    return contract.subscribe(() => {
      const now = contract.getPauseOpen();
      if (now === open) return;
      open = now;
      if (now) {
        const active = document.activeElement;
        held.current = active instanceof HTMLElement && active !== document.body ? active : null;
      }
    });
  }, [contract]);
  useEffect(() => {
    if (wasOpen.current && !pauseOpen) {
      const element = held.current;
      held.current = null;
      if (element !== null && element.isConnected) element.focus();
    }
    wasOpen.current = pauseOpen;
  }, [pauseOpen]);
}
