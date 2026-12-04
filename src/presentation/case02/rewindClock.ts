// Pure `20:45 -> 19:12` rewind clock label and GrandfatherClock3D hand angle math
// (case-02-rewind-and-notebook/1.4; design §2.4, Property 7, R3.2, R3.3, R3.6, R18.2).
//
// Zero clock globals: callers pass `elapsedMs` from `Case02PresentationClock`.

/** `case02SpinClockLabel` returns `HH:MM` on `[0, 3600)` and `null` at `>= 3600 ms`. */
export const CASE02_SPIN_END_MS = 3600;

/** `20:45` in minutes since midnight (`20 * 60 + 45 = 1245`). */
export const CASE02_REWIND_START_MINUTES = 1245;

/** `19:12` in minutes since midnight (`19 * 60 + 12 = 1152`). */
export const CASE02_REWIND_END_MINUTES = 1152;

/** Total minutes rewound across `C2_SCARE_06` (`1245 - 1152 = 93`). */
export const CASE02_REWIND_DELTA_MINUTES =
  CASE02_REWIND_START_MINUTES - CASE02_REWIND_END_MINUTES;

/** Reduced-effects step period (`400 ms` -> `2.5 Hz <= 3 Hz` in every 1 s window). */
export const CASE02_REDUCED_CLOCK_STEP_MS = 400;

/** Minutes stepped per `400 ms` quantum under `reduceEffects` (`design.md` §2.4). */
export const CASE02_REDUCED_CLOCK_STEP_MINUTES = 11;

export type Case02ClockAngles = {
  readonly minuteHandRad: number;
  readonly hourHandRad: number;
  readonly pendulumRad: number;
};

const TWO_PI = Math.PI * 2;
const NOON_MINUTES = 12 * 60;

const pad2 = (n: number): string => (n < 10 ? `0${n}` : `${n}`);

/**
 * Returns `HH:MM` while `0 <= elapsedMs < CASE02_SPIN_END_MS`, or `null` once
 * the spin finishes (or for negative / non-finite inputs) so the HUD renders
 * `t(language, getCase02ClockKey(state))`.
 */
export function case02SpinClockLabel(
  elapsedMs: number,
  reduceEffects: boolean,
): string | null {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs >= CASE02_SPIN_END_MS) {
    return null;
  }
  const minutes = reduceEffects
    ? CASE02_REWIND_START_MINUTES -
      Math.min(
        CASE02_REWIND_DELTA_MINUTES,
        Math.floor(elapsedMs / CASE02_REDUCED_CLOCK_STEP_MS) *
          CASE02_REDUCED_CLOCK_STEP_MINUTES,
      )
    : Math.max(
        CASE02_REWIND_END_MINUTES,
        CASE02_REWIND_START_MINUTES -
          Math.floor((elapsedMs / CASE02_SPIN_END_MS) * CASE02_REWIND_DELTA_MINUTES),
      );
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${pad2(hours)}:${pad2(mins)}`;
}

/**
 * Computes reverse-sweeping minute/hour hand angles and pendulum angle for
 * `GrandfatherClock3D` across `[0, CASE02_SPIN_END_MS]`, clamping cleanly outside
 * the interval and pinning `pendulumRad = 0` whenever `reduceEffects` is `true`.
 */
export function case02ClockAnglesAt(
  elapsedMs: number,
  reduceEffects: boolean,
): Case02ClockAngles {
  const clamped = !Number.isFinite(elapsedMs)
    ? 0
    : Math.min(CASE02_SPIN_END_MS, Math.max(0, elapsedMs));

  let exactMinutes: number;
  if (clamped >= CASE02_SPIN_END_MS) {
    exactMinutes = CASE02_REWIND_END_MINUTES;
  } else if (reduceEffects) {
    const stepIndex = Math.floor(clamped / CASE02_REDUCED_CLOCK_STEP_MS);
    exactMinutes =
      CASE02_REWIND_START_MINUTES -
      Math.min(
        CASE02_REWIND_DELTA_MINUTES,
        stepIndex * CASE02_REDUCED_CLOCK_STEP_MINUTES,
      );
  } else {
    exactMinutes =
      CASE02_REWIND_START_MINUTES -
      (clamped / CASE02_SPIN_END_MS) * CASE02_REWIND_DELTA_MINUTES;
  }

  const minutesSinceNoon = exactMinutes - NOON_MINUTES;
  const minuteHandRad = (minutesSinceNoon / 60) * TWO_PI;
  const hourHandRad = (minutesSinceNoon / 720) * TWO_PI;
  const pendulumRad =
    reduceEffects || clamped >= CASE02_SPIN_END_MS || !Number.isFinite(elapsedMs)
      ? 0
      : 0.12 * Math.sin((clamped / 1000) * TWO_PI);

  return { minuteHandRad, hourHandRad, pendulumRad };
}
