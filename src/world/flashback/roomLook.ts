// What the Room looks like in each Phase, Beat and rewind step (design
// "src/world/flashback", `roomLook.ts`). Pure and total: no React, Three or DOM
// import, no text. `FlashbackDirector` reads the result; this file decides.
import type { Beat, Outcome, Phase } from '../../engine';

/** The step ids of the `rewind` sequence, in order (`sequences.ts`). */
export const REWIND_STEP_IDS = ['cut', 'noise', 'breath', 'switch', 'relight', 'done'] as const;
export type RewindStepId = (typeof REWIND_STEP_IDS)[number];

/** The step ids of the `beat3` sequence, in order (`sequences.ts`). */
export const BEAT3_STEP_IDS = ['intro', 'frozen', 'gone', 'explanation'] as const;
export type Beat3StepId = (typeof BEAT3_STEP_IDS)[number];

export type RoomLook = {
  variant: 'present' | 'flashback';
  lights: 'present' | 'dark' | 'warmDim' | 'coldRed';
  laptop: 'redText' | 'greenProfit' | 'redFrozen';
  phone: 'faceDownShelf' | 'onDeskIdle' | 'screenOff';
  rain: 'present' | 'heavy';
  framing: 'spawn' | 'beat1' | 'beat2' | 'beat3' | 'beat4' | 'consequence';
};

export type RoomLookInput = {
  phase: Phase;
  /** `getBeat(state)`: the Beat in ACT3 (1 during the rewind), `null` elsewhere. */
  beat: Beat | null;
  /** The recorded Consequence's outcome, or `null` while none is exposed. */
  outcome: Outcome | null;
  /**
   * The last reached step of the rewind, `null` before `cut` and outside ACT3.
   * Callers pass `'done'` once the rewind is over; a Beat of 2 or more, or an
   * exposed Consequence, counts as over without it.
   */
  rewindStep: RewindStepId | null;
  /** The last reached step of Beat 3, `null` before `intro`. */
  beat3Step: Beat3StepId | null;
};

const REWIND_INDEX = Object.fromEntries(REWIND_STEP_IDS.map((id, index) => [id, index])) as Readonly<
  Record<RewindStepId, number>
>;
const BEAT3_INDEX = Object.fromEntries(BEAT3_STEP_IDS.map((id, index) => [id, index])) as Readonly<
  Record<Beat3StepId, number>
>;

/** Index of the last reached rewind step, -1 before `cut`. */
const rewindIndex = (step: RewindStepId | null): number => (step === null ? -1 : REWIND_INDEX[step]);

const PRESENT_LOOK: RoomLook = {
  variant: 'present',
  lights: 'present',
  laptop: 'redText',
  phone: 'faceDownShelf',
  rain: 'present',
  framing: 'spawn',
};

const phoneFor = (outcome: Outcome | null): RoomLook['phone'] => (outcome === 'neutral' ? 'screenOff' : 'onDeskIdle');

export function roomLookFor(input: RoomLookInput): RoomLook {
  const { phase, beat, outcome, rewindStep, beat3Step } = input;
  if (phase === 'ACT4') {
    return {
      variant: 'flashback',
      lights: 'coldRed',
      laptop: 'redFrozen',
      phone: phoneFor(outcome),
      rain: 'heavy',
      framing: 'consequence',
    };
  }
  if (phase !== 'ACT3') return PRESENT_LOOK;

  const rewindOver = outcome !== null || (beat !== null && beat >= 2);
  const reached = rewindOver ? REWIND_INDEX.done : rewindIndex(rewindStep);
  if (reached < REWIND_INDEX.cut) return PRESENT_LOOK;
  if (reached < REWIND_INDEX.switch) return { ...PRESENT_LOOK, lights: 'dark' };

  const flashback = { variant: 'flashback', rain: 'heavy' } as const;
  if (outcome !== null) {
    return {
      ...flashback,
      lights: 'coldRed',
      laptop: 'redFrozen',
      phone: phoneFor(outcome),
      framing: 'consequence',
    };
  }
  const currentBeat = beat ?? 1;
  const frozen = currentBeat === 4 || (currentBeat === 3 && beat3Step !== null && BEAT3_INDEX[beat3Step] >= BEAT3_INDEX.frozen);
  const lit = reached >= REWIND_INDEX.relight;
  return {
    ...flashback,
    lights: frozen ? 'coldRed' : lit ? 'warmDim' : 'dark',
    laptop: frozen ? 'redFrozen' : 'greenProfit',
    phone: 'onDeskIdle',
    framing: `beat${currentBeat}`,
  };
}

/** What the scene slot mounts: investigation-room's `PresentProps`, `FlashbackProps`, or both off. */
export type ScenePlan = {
  present: { visible: boolean; lighting: 'present' | 'dark' } | null;
  flashback: boolean;
};

/**
 * The "Present props and the switch" table. The Present dressing is visible and
 * lit until `cut`, visible and dark from `cut` until `switch`, and gone from
 * `switch` on, while the Flashback props are mounted.
 */
export function scenePlanFor(look: RoomLook, rewindStep: RewindStepId | null): ScenePlan {
  const reached = rewindIndex(rewindStep);
  if (look.variant === 'flashback' || reached >= REWIND_INDEX.switch) {
    return { present: null, flashback: true };
  }
  const dark = look.lights === 'dark' || reached >= REWIND_INDEX.cut;
  return { present: { visible: true, lighting: dark ? 'dark' : 'present' }, flashback: false };
}
