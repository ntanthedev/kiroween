// Pure desk phone vibration math (design "src/world/flashback",
// `PhoneVibration.tsx`, R4.9, R7.2, R9.3, R18.4, C-9). No React or Three import.
// Reads text-message arrival steps directly from `SEQUENCES` (`beat2`: g1..g4;
// `beat4`: officer, follow1, follow2) — never Minh's incoming `call` — and
// returns zero whenever Reduce effects is on.
import type { SequenceKind } from '../../interaction/presentationContract';
import { variantOf } from '../../presentation/effects';
import { SEQUENCES } from '../../presentation/sequences';

/** Fixed duration of one phone vibration burst at each text-message arrival, ms. */
export const PHONE_VIBRATION_WINDOW_MS = 350;

export type PhoneOffset = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly active: boolean;
};

export const ZERO_PHONE_OFFSET: PhoneOffset = Object.freeze({
  x: 0,
  y: 0,
  z: 0,
  active: false,
});

function vibrateStarts(kind: SequenceKind): readonly number[] {
  return SEQUENCES[kind].steps
    .filter((step) => step.cues?.some((entry) => entry.cue === 'phoneVibrate') === true)
    .map((step) => step.atMs);
}

/** Arrival timestamps (ms) that vibrate the phone prop, read directly from `SEQUENCES`. */
export const PHONE_VIBRATION_STARTS: Readonly<Record<SequenceKind, readonly number[]>> = {
  rewind: vibrateStarts('rewind'),
  beat1Result: vibrateStarts('beat1Result'),
  beat2: vibrateStarts('beat2'),
  beat3: vibrateStarts('beat3'),
  beat4: vibrateStarts('beat4'),
  consequence: vibrateStarts('consequence'),
};

/** Vibration start timestamps (ms) for a sequence kind, or empty when none runs. */
export function phoneVibrationStartsFor(kind: SequenceKind | null): readonly number[] {
  return kind === null ? [] : PHONE_VIBRATION_STARTS[kind];
}

/**
 * Deterministic desk-surface buzz offset `(x, y, z)` in meters for the phone prop
 * at presentation time `elapsedMs` of sequence `kind`.
 * Active strictly inside `[atMs, atMs + PHONE_VIBRATION_WINDOW_MS)` for each
 * text-message step (`beat2`: g1..g4; `beat4`: officer, follow1, follow2),
 * never for `beat4.call`, and strictly zero when `reduce` is true.
 */
export function phoneOffsetAt(elapsedMs: number, kind: SequenceKind | null, reduce: boolean): PhoneOffset {
  if (kind === null || !Number.isFinite(elapsedMs)) return ZERO_PHONE_OFFSET;
  if (variantOf('phoneVibration', reduce).look !== 'phoneShake') return ZERO_PHONE_OFFSET;

  const starts = PHONE_VIBRATION_STARTS[kind];
  for (const start of starts) {
    if (elapsedMs >= start && elapsedMs < start + PHONE_VIBRATION_WINDOW_MS) {
      const localMs = elapsedMs - start;
      const env = 1 - localMs / PHONE_VIBRATION_WINDOW_MS;
      const tau = (localMs / 1000) * 2 * Math.PI;
      return {
        x: 0.007 * env * Math.cos(tau * 28),
        y: 0,
        z: 0.004 * env * Math.sin(tau * 37 + 0.5),
        active: true,
      };
    }
  }
  return ZERO_PHONE_OFFSET;
}
