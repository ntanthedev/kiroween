// The one key router (design "Key routing", DD-11, R1.2, R10.4, R10.5, R11.1,
// R11.3, R11.5, R13, R20.1, R20.8, R21.1, D-4).
// One `window` keydown listener with cleanup. It reads `inputGate` at event
// time to decide whether a key is a room control (`'room'`), an Overlay-local
// key (`'overlay'`), a Deduction_Board key (`'board'`) or ignored (`'none'`,
// including Pause_Menu, Restart_Confirmation, transitions, Phase_Screens, ACT3
// and ACT4).
import { useEffect } from 'react';
import {
  closeDeductionBoard,
  examineObj03,
  getPhase,
  getRestartConfirmation,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  requestHint,
  type Action,
  type EngineStore,
} from '../engine';
import type { InteractionChannel, OverlayKind } from '../interaction/channel';
import { inputGate } from '../interaction/inputGate';
import type { PointId } from '../interaction/targetGeometry';
import { closeOverlay } from './overlays/closeOverlay';

/**
 * The E key dispatch table (R10.4, DD-11): each Target's opening Action (none
 * for the wastebasket and the laptop) and the Overlay it opens (`null` for
 * OBJ_06, where `openDeductionBoard()` transitions `getPhase` to ACT2 without
 * opening a local `OverlayKind`).
 */
const E_TABLE: Readonly<Record<PointId, { action: (() => Action) | null; overlay: OverlayKind | null }>> = {
  OBJ_01: { action: openObj01Closeup, overlay: 'OBJ_01' },
  OBJ_02: { action: null, overlay: 'WASTEBASKET' },
  OBJ_03: { action: examineObj03, overlay: 'CABINET' },
  OBJ_04: { action: null, overlay: 'LAPTOP' },
  OBJ_05: { action: openPhone, overlay: 'PHONE' },
  OBJ_06: { action: openDeductionBoard, overlay: null },
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const contentEditable = target.getAttribute('contenteditable');
  if (contentEditable === '' || contentEditable === 'true' || contentEditable === 'plaintext-only') {
    return true;
  }
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';
}

export function useRoomKeys(store: EngineStore, channel: InteractionChannel): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const state = store.getState();
      const mode = inputGate(
        getPhase(state),
        channel.overlay.get(),
        channel.presentationContract.getPauseOpen(),
        getRestartConfirmation(state),
        channel.transitionPlaying.get(),
      );
      if (mode === 'room') {
        if (isEditableTarget(event.target)) return;
        if (event.code === 'Tab') {
          // Tab opens the Notebook and keeps browser focus navigation off this
          // press (R13.1). Its auto-repeat events are part of the same press:
          // they stay away from the browser too and open nothing more (R13.5).
          event.preventDefault();
          if (!event.repeat) channel.overlay.set('NOTEBOOK');
          return;
        }
        if (event.repeat) return;
        if (event.code === 'KeyQ') {
          // Channel releases Pointer Lock automatically when Phase leaves ACT1 (R20.8).
          store.dispatch(openDeductionBoard());
          return;
        }
        if (event.code === 'KeyH') {
          store.dispatch(requestHint());
          return;
        }
        if (event.code !== 'KeyE') return;
        // E with no Target does nothing (R10.5).
        const target = channel.target.get();
        if (target === null) return;
        const row = E_TABLE[target];
        if (row.action !== null) store.dispatch(row.action());
        // The channel releases the Pointer Lock when an Overlay opens (R9.4) or
        // when Phase leaves ACT1 for OBJ_06 (R20.8).
        if (row.overlay !== null) channel.overlay.set(row.overlay);
        return;
      }
      if (mode === 'overlay') {
        // W, A, S, D, E, Tab, Q and H do nothing as room controls here (R11.5, D-4).
        const open = channel.overlay.get();
        if (open === null) return;
        if (event.code === 'Tab') {
          // Only the Notebook is closed by Tab (R13.4). On any other
          // Object_Screen Tab is left to the browser's focus order (R19.13).
          if (open !== 'NOTEBOOK' || isEditableTarget(event.target)) return;
          event.preventDefault();
          if (!event.repeat) closeOverlay(store, channel, open, { byClick: false });
          return;
        }
        if (event.code === 'Escape' && !event.repeat && !event.defaultPrevented) {
          closeOverlay(store, channel, open, { byClick: false });
        }
        return;
      }
      if (mode === 'board') {
        // On the Deduction_Board (ACT2): Esc closes without requesting Pointer
        // Lock (R11.3, R9.10, R20.8), H requests a hint (R21.1), and E, Tab and
        // WASD are ignored (R11.5).
        // Spec change: Q also closes the board, like Esc. This comes from
        // `.kiro/specs/investigation-board-q-toggle-fix` (bugfix.md 2.1, 2.3) and
        // overrides the "Q is ignored on the board" wording of R11.3/R11.5,
        // which the investigation-room spec owner has not updated yet.
        if (event.repeat) return;
        if (event.code === 'Escape') {
          if (!event.defaultPrevented) store.dispatch(closeDeductionBoard());
          return;
        }
        if (event.code === 'KeyQ' && !event.defaultPrevented && !isEditableTarget(event.target)) {
          store.dispatch(closeDeductionBoard());
          return;
        }
        if (event.code === 'KeyH' && !isEditableTarget(event.target)) {
          store.dispatch(requestHint());
        }
      }
      // `mode === 'none'` (Pause_Menu, Restart_Confirmation, transition,
      // Phase_Screens, ACT3 and ACT4): act on no key (R1.2).
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store, channel]);
}
