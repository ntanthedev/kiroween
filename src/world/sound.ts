// Port type for the sounds of src/world (type-only). The Composition_Root builds
// the implementation (investigation-room/11.1); src/world components receive it
// as a prop and never import Web Audio themselves.

/** The sounds src/world plays for the light scares; `doorKnocks` is the three knocks as one cue. */
export type WorldSoundCue =
  | 'fluorescentBuzz'
  | 'louderClockTick'
  | 'lowThunder'
  | 'windowRattle'
  | 'doorKnocks';

export interface WorldSound {
  /** Starts the cue. */
  play(cue: WorldSoundCue): void;
  /** Stops every sound this port started. */
  stopAll(): void;
}
