// Closing an Object_Screen (R9.5, R9.10, R11.1, R11.2). One function for both
// the key and the X button, so the two paths cannot drift apart.
import { closeObj01Closeup, getPhase, getRestartConfirmation, type EngineStore } from '../../engine';
import type { InteractionChannel, OverlayKind } from '../../interaction/channel';
import { inputGate } from '../../interaction/inputGate';

/**
 * Dispatches the kind's close Action, clears `overlay`, and only when
 * `byClick` is true and the Game is back in Room_Mode asks for the Pointer
 * Lock again, in the same call stack as the click (R9.5). A key close never
 * requests the lock (R9.10): the browser needs a click for that.
 */
export function closeOverlay(
  store: EngineStore,
  channel: InteractionChannel,
  kind: OverlayKind,
  { byClick }: { byClick: boolean },
): void {
  // Only the OBJ_01 close-up has a close Action; the other Object_Screens and the
  // Notebook keep no Engine state (the Notebook is channel-local, R13).
  if (kind === 'OBJ_01') store.dispatch(closeObj01Closeup());
  channel.overlay.set(null);
  if (!byClick) return;
  const state = store.getState();
  const mode = inputGate(
    getPhase(state),
    channel.overlay.get(),
    channel.presentationContract.getPauseOpen(),
    getRestartConfirmation(state),
    channel.transitionPlaying.get(),
  );
  if (mode === 'room') channel.pointerLock.request();
}
