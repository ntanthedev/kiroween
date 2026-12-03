// The one pure input gate (design "HUD, targeting and the Interaction_Channel
// shape"). The world key handling and the UI key router both read it, so
// "an Overlay blocks room controls" (R11.5) and "input is blocked during a
// transition" (R6.5, R8.7) are decided in one place.
import type { Phase } from '../engine';
import type { OverlayKind } from './channel';

/**
 * What input is live:
 * - `room`: room controls (WASD, mouse-look, E, Tab, Q, H).
 * - `overlay`: the open Overlay's own keys only.
 * - `board`: the Deduction_Board's keys (ACT2).
 * - `none`: nothing.
 */
export type InputMode = 'room' | 'overlay' | 'board' | 'none';

/**
 * `room` in ACT1 with no Overlay; `overlay` in ACT1 with an Overlay; `board` in
 * ACT2. The Pause_Menu, the Restart_Confirmation or a playing transition turn
 * every input off, and so does every other Phase.
 */
export function inputGate(
  phase: Phase,
  overlay: OverlayKind | null,
  pauseOpen: boolean,
  restartConfirmation: boolean,
  transitionPlaying: boolean,
): InputMode {
  if (pauseOpen || restartConfirmation || transitionPlaying) return 'none';
  if (phase === 'ACT1') return overlay === null ? 'room' : 'overlay';
  if (phase === 'ACT2') return 'board';
  return 'none';
}
