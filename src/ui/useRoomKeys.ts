// The one key router (design "Key routing", DD-11, R10.4, R10.5, R11.1, R11.5).
// One `window` keydown listener with cleanup. It reads `inputGate` at event
// time to decide whether a key is a room control, an Overlay-local key or
// ignored. IR-M1 handles E on OBJ_01 and Esc on the open Overlay; Tab, Q and H
// arrive in 9.12 and 15.3.
import { useEffect } from 'react';
import { getPhase, getRestartConfirmation, openObj01Closeup, type EngineStore } from '../engine';
import type { InteractionChannel } from '../interaction/channel';
import { inputGate } from '../interaction/inputGate';
import { closeOverlay } from './overlays/closeOverlay';

export function useRoomKeys(store: EngineStore, channel: InteractionChannel): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const state = store.getState();
      const mode = inputGate(
        getPhase(state),
        channel.overlay.get(),
        channel.presentationContract.getPauseOpen(),
        getRestartConfirmation(state),
        channel.transitionPlaying.get(),
      );

      if (mode === 'room') {
        if (event.code !== 'KeyE' || event.repeat) return;
        // E with no Target does nothing (R10.5).
        const target = channel.target.get();
        if (target === 'OBJ_01') {
          store.dispatch(openObj01Closeup());
          // The channel releases the Pointer Lock when the Overlay opens (R9.4).
          channel.overlay.set('OBJ_01');
        }
        return;
      }

      if (mode === 'overlay') {
        // W, A, S, D, E, Tab, Q and H do nothing as room controls here (R11.5).
        if (event.code !== 'Escape') return;
        const open = channel.overlay.get();
        if (open !== null) closeOverlay(store, channel, open, { byClick: false });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store, channel]);
}
