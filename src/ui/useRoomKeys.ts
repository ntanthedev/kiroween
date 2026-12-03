// The one key router (design "Key routing", DD-11, R10.4, R10.5, R11.1, R11.5).
// One `window` keydown listener with cleanup. It reads `inputGate` at event
// time to decide whether a key is a room control, an Overlay-local key or
// ignored. It handles E on OBJ_01..OBJ_05, Tab for the Notebook and Esc on the
// open Overlay; Q and H arrive in 15.3.
import { useEffect } from 'react';
import {
  examineObj03,
  getPhase,
  getRestartConfirmation,
  openObj01Closeup,
  openPhone,
  type Action,
  type EngineStore,
} from '../engine';
import type { InteractionChannel, OverlayKind } from '../interaction/channel';
import { inputGate } from '../interaction/inputGate';
import type { PointId } from '../interaction/targetGeometry';
import { closeOverlay } from './overlays/closeOverlay';
/**
 * The E key dispatch table (R10.4, DD-11): each Target's opening Action (none
 * for the wastebasket and the laptop) and the Overlay it opens. OBJ_06 has no
 * row here.
 */
const E_TABLE: Readonly<Partial<Record<PointId, { action: (() => Action) | null; overlay: OverlayKind }>>> = {
  OBJ_01: { action: openObj01Closeup, overlay: 'OBJ_01' },
  OBJ_02: { action: null, overlay: 'WASTEBASKET' },
  OBJ_03: { action: examineObj03, overlay: 'CABINET' },
  OBJ_04: { action: null, overlay: 'LAPTOP' },
  OBJ_05: { action: openPhone, overlay: 'PHONE' },
};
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
        if (event.code === 'Tab') {
          // Tab opens the Notebook and keeps browser focus navigation off this
          // press (R13.1). Its auto-repeat events are part of the same press:
          // they stay away from the browser too and open nothing more (R13.5).
          event.preventDefault();
          if (!event.repeat) channel.overlay.set('NOTEBOOK');
          return;
        }
        if (event.code !== 'KeyE' || event.repeat) return;
        // E with no Target does nothing (R10.5).
        const target = channel.target.get();
        const row = target === null ? undefined : E_TABLE[target];
        if (row !== undefined) {
          if (row.action !== null) store.dispatch(row.action());
          // The channel releases the Pointer Lock when the Overlay opens (R9.4).
          channel.overlay.set(row.overlay);
        }
        return;
      }
      if (mode === 'overlay') {
        // W, A, S, D, E, Tab, Q and H do nothing as room controls here (R11.5).
        const open = channel.overlay.get();
        if (open === null) return;
        if (event.code === 'Tab') {
          // Only the Notebook is closed by Tab (R13.4). On any other
          // Object_Screen Tab is left to the browser's focus order (R19.13).
          if (open !== 'NOTEBOOK') return;
          event.preventDefault();
          if (!event.repeat) closeOverlay(store, channel, open, { byClick: false });
          return;
        }
        if (event.code === 'Escape') closeOverlay(store, channel, open, { byClick: false });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store, channel]);
}
