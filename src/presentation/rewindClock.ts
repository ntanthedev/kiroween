// The spinning HUD clock of the rewind (design "Pure helpers", DD-10, R3.7, R18.2).
// Pure: the caller passes the elapsed presentation time in ms.

/** The spin ends here: from this elapsed time on the HUD shows `getClockLabel`. */
export const SPIN_END_MS = 3400;

/** 23:40 as minutes since midnight. */
const START_MINUTES = 1420;
/** Full variant: the clock loses one minute every 20 ms. */
const FULL_STEP_MS = 20;
/** Reduced variant: the clock loses 17 minutes every 334 ms (at most 3 changes per second). */
const REDUCED_STEP_MS = 334;
const REDUCED_STEP_MINUTES = 17;

const pad2 = (n: number): string => (n < 10 ? `0${n}` : `${n}`);

/**
 * `HH:MM` text for `0 <= elapsedMs < SPIN_END_MS`, else `null` (the UI then shows
 * `getClockLabel`). This is the only literal clock text in the game (R20.1 exception).
 */
export function spinClockLabel(elapsedMs: number, reduce: boolean): string | null {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs >= SPIN_END_MS) return null;
  const minutes = reduce
    ? START_MINUTES - Math.floor(elapsedMs / REDUCED_STEP_MS) * REDUCED_STEP_MINUTES
    : START_MINUTES - Math.floor(elapsedMs / FULL_STEP_MS);
  return `${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}`;
}
