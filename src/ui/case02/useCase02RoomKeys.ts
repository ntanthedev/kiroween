// Key router for Case #02 ACT1 room exploration, overlays, and ACT2 Evidence Board.
// Uses `inputGate` at event time so overlays, pause, restart confirmation, and
// transitions block room keys cleanly.
import { useEffect } from 'react';
import type { EngineStore, Phase } from '../../engine';
import {
  closeCase02Board,
  getCase02EnginePhase,
  getCase02RestartConfirmation,
  openCase02Board,
  requestCase02Hint,
  type Case02Store,
} from '../../engine/case02';
import type { InteractionChannel, OverlayKind } from '../../interaction/channel';
import { inputGate } from '../../interaction/inputGate';
import type { PointId } from '../../interaction/targetGeometry';
import { closeOverlay } from '../overlays/closeOverlay';

const TARGET_TO_OVERLAY: Readonly<Record<PointId, OverlayKind | null>> = {
  OBJ_01: 'OBJ_01',
  OBJ_02: 'WASTEBASKET',
  OBJ_03: 'CABINET',
  OBJ_04: 'LAPTOP',
  OBJ_05: 'PHONE',
  OBJ_06: null,
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const contentEditable = target.getAttribute('contenteditable');
  if (
    contentEditable === '' ||
    contentEditable === 'true' ||
    contentEditable === 'plaintext-only'
  ) {
    return true;
  }
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  );
}

/** Attaches Case #02 room, overlay, and ACT2 board keyboard shortcuts on `window`. */
export function useCase02RoomKeys(
  case02Store: Case02Store,
  bridgeStore: EngineStore,
  channel: InteractionChannel,
): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const state = case02Store.getState();
      const mode = inputGate(
        getCase02EnginePhase(state) as Phase,
        channel.overlay.get(),
        channel.presentationContract.getPauseOpen(),
        getCase02RestartConfirmation(state),
        channel.transitionPlaying.get(),
      );

      if (mode === 'room') {
        if (isEditableTarget(event.target)) return;
        if (event.code === 'Tab') {
          event.preventDefault();
          if (!event.repeat) channel.overlay.set('NOTEBOOK');
          return;
        }
        if (event.repeat) return;
        if (event.code === 'KeyQ') {
          case02Store.dispatch(openCase02Board());
          return;
        }
        if (event.code === 'KeyH') {
          case02Store.dispatch(requestCase02Hint());
          return;
        }
        if (event.code !== 'KeyE') return;
        const target = channel.target.get();
        if (target === null) return;
        if (target === 'OBJ_06') {
          case02Store.dispatch(openCase02Board());
          return;
        }
        const overlay = TARGET_TO_OVERLAY[target];
        if (overlay !== null) channel.overlay.set(overlay);
        return;
      }

      if (mode === 'overlay') {
        const open = channel.overlay.get();
        if (open === null) return;
        if (event.code === 'Tab') {
          if (open !== 'NOTEBOOK' || isEditableTarget(event.target)) return;
          event.preventDefault();
          if (!event.repeat) closeOverlay(bridgeStore, channel, open, { byClick: false });
          return;
        }
        if (event.code === 'Escape' && !event.repeat && !event.defaultPrevented) {
          closeOverlay(bridgeStore, channel, open, { byClick: false });
        }
        return;
      }

      if (mode === 'board') {
        // Esc closes the board, H requests a hint, E, Tab and WASD are ignored.
        // Spec change: Q also closes the board, like Esc. This comes from
        // `.kiro/specs/investigation-board-q-toggle-fix` (bugfix.md 2.2, 2.3) and
        // overrides the investigation-room R11.3/R11.5 wording that Q is ignored
        // on the board; that spec has not been updated yet.
        if (event.repeat) return;
        if (event.code === 'Escape') {
          if (!event.defaultPrevented) case02Store.dispatch(closeCase02Board());
          return;
        }
        if (event.code === 'KeyQ' && !event.defaultPrevented && !isEditableTarget(event.target)) {
          case02Store.dispatch(closeCase02Board());
          return;
        }
        if (event.code === 'KeyH' && !isEditableTarget(event.target)) {
          case02Store.dispatch(requestCase02Hint());
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [case02Store, bridgeStore, channel]);
}
