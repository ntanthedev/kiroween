// Port type for Case #02 world sound cues shared 1-to-1 with src/app/case02Sound.ts
// (design §3, R8.2, R9.1-R9.6). Provides NOOP_CASE02_WORLD_SOUND fallback until
// case-02-rewind-and-notebook/9.1 wires createCase02WorldSound.

export type Case02WorldSoundCue =
  | 'penlightClick'
  | 'webcamRelayClick'
  | 'privacyCurtainSeek'
  | 'deadAirDisconnect'
  | 'windowSashRattle'
  | 'transformerArcChime'
  | 'yarnSnap';

export interface Case02WorldSound {
  play(cue: Case02WorldSoundCue): void;
  stopAll(): void;
}

export const NOOP_CASE02_WORLD_SOUND: Case02WorldSound = {
  play: () => undefined,
  stopAll: () => undefined,
};
