// Restores keyboard focus to the active ACT3 control after `PauseMenu` closes,
// without ever requesting Pointer Lock (case-02-rewind-and-notebook/6.1; R1.3, R5.4).
import { useEffect, useRef } from 'react';
import { useCase02PauseOpen, useCase02Presentation } from './context';

export function useCase02FocusRestore(): void {
  const { contract } = useCase02Presentation();
  const pauseOpen = useCase02PauseOpen();
  const heldElement = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    let open = contract.getPauseOpen();
    return contract.subscribe(() => {
      const next = contract.getPauseOpen();
      if (next === open) return;
      open = next;
      if (next) {
        const active = document.activeElement;
        heldElement.current =
          active instanceof HTMLElement && active !== document.body ? active : null;
      }
    });
  }, [contract]);

  useEffect(() => {
    if (wasOpen.current && !pauseOpen) {
      const target = heldElement.current;
      heldElement.current = null;
      if (target !== null && target.isConnected) {
        target.focus();
      }
    }
    wasOpen.current = pauseOpen;
  }, [pauseOpen]);
}
