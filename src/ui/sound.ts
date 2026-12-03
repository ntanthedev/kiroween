// Port type for the sounds of src/ui (type-only). The Composition_Root builds
// the implementation (investigation-room/11.1); src/ui components receive it as
// a prop and never import Web Audio themselves.

/** The sounds src/ui plays: the briefing call, the entry transition and the laptop glitch. */
export type UiSoundCue = 'callRingWithRain' | 'doorLockClick' | 'rain' | 'staticBurst';

export interface UiSound {
  /** Starts the cue. */
  play(cue: UiSoundCue): void;
  /** Stops every sound this port started. */
  stopAll(): void;
}
