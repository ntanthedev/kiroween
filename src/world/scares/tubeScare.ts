// The one ceiling tube light, shared by the Present dressing (its ambient dips)
// and SCARE_01 (R23.1, R23.6). PresentProps draws the only tube; SceneScares
// publishes the SCARE_01 level here, and PresentProps shows that level instead
// of the ambient one from then on, so the ambient flicker never brings a dimmed
// tube back to full. Pure functions plus one tiny display-only signal: no React
// or Three import.
import { AMBIENT_CYCLE_S, FLICKER_EVENT } from '../room/roomBlocks';
import { sampleTrack, type Keyframe } from './playback';

/**
 * The ambient tube dips (two, ending 0.22 s into the event) and SCARE_01's two
 * flickers together must stay within three flashes in any one second. A
 * SCARE_01 that starts while the ambient event is still near waits until this
 * many seconds into the cycle, so its second flicker falls at least a second
 * after the ambient dips.
 */
export const AMBIENT_TUBE_QUIET_S = FLICKER_EVENT.startS + 0.6;

const cycleOf = (ambientS: number): number => ((ambientS % AMBIENT_CYCLE_S) + AMBIENT_CYCLE_S) % AMBIENT_CYCLE_S;

/** How long SCARE_01's tube track holds before it starts, given the ambient clock when the scare arrives. */
export function scareHoldMs(ambientS: number): number {
  const cycleS = cycleOf(ambientS);
  return cycleS >= FLICKER_EVENT.startS && cycleS < AMBIENT_TUBE_QUIET_S ? (AMBIENT_TUBE_QUIET_S - cycleS) * 1000 : 0;
}

/** The SCARE_01 level at `nowMs`, or `null` while the track has not started (the ambient level shows). */
export function scareTubeLevel(keys: readonly Keyframe[], startMs: number, nowMs: number): number | null {
  return nowMs < startMs ? null : sampleTrack(keys, nowMs - startMs);
}

/** What the tube shows: the SCARE_01 level once it has one, otherwise the ambient level. */
export function combinedTubeLevel(ambientTube: number, scareLevel: number | null): number {
  return scareLevel ?? ambientTube;
}

/** Display-only: `level` is written by SceneScares, `ambientS` by PresentProps (the clock the ambient cycle runs on). */
export const tubeScareSignal: { level: number | null; runId: number | null; ambientS: number } = {
  level: null,
  runId: null,
  ambientS: 0,
};
