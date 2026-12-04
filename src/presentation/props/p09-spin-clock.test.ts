// Feature: rewind-and-debrief, Property 9: The spinning clock only counts down
//
// For any elapsed time in the spin interval, `spinClockLabel` returns a valid
// `HH:MM`, the value at time zero is `23:40`, later times never give a later
// clock value, with Reduce effects on the label changes at most three times in
// any one-second window, and at and after 3400 ms it returns `null`.
//
// **Validates: Requirements 3.7, 18.1, 18.2**
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { SPIN_END_MS, spinClockLabel } from '../rewindClock';

const NUM_RUNS = 300;
const VALID_HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const START_MINUTES = 23 * 60 + 40; // 23:40 = 1420

function parseMinutes(label: string): number {
  const match = VALID_HHMM.exec(label);
  if (match === null) throw new Error(`invalid HH:MM label: ${label}`);
  const [hours, minutes] = label.split(':').map(Number);
  return hours * 60 + minutes;
}

const inIntervalIntArb = fc.integer({ min: 0, max: SPIN_END_MS - 1 });
const inIntervalDoubleArb = fc.double({ min: 0, max: SPIN_END_MS, maxExcluded: true, noNaN: true });
const inIntervalArb = fc.oneof(inIntervalIntArb, inIntervalDoubleArb);

const atOrAfterEndArb = fc.oneof(
  fc.constant(SPIN_END_MS),
  fc.integer({ min: SPIN_END_MS, max: 1_000_000 }),
  fc.double({ min: SPIN_END_MS, max: 1e9, noNaN: true }),
);

const beforeStartOrNonFiniteArb = fc.oneof(
  fc.integer({ min: -1_000_000, max: -1 }),
  fc.double({ min: -1e9, max: -Number.MIN_VALUE, noNaN: true }),
  fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
);

describe('Property 9: The spinning clock only counts down', () => {
  it('pin literal boundary constants: SPIN_END_MS is 3400 and time zero is 23:40 in both variants', () => {
    expect(SPIN_END_MS).toBe(3400);
    expect(spinClockLabel(0, false)).toBe('23:40');
    expect(spinClockLabel(0, true)).toBe('23:40');
    expect(spinClockLabel(SPIN_END_MS, false)).toBeNull();
    expect(spinClockLabel(SPIN_END_MS, true)).toBeNull();
  });

  test.prop([inIntervalArb, fc.boolean()], { numRuns: NUM_RUNS })(
    'for any elapsed time in [0, 3400), returns a valid HH:MM at or before 23:40',
    (elapsedMs, reduce) => {
      const label = spinClockLabel(elapsedMs, reduce);
      expect(label).not.toBeNull();
      expect(label).toMatch(VALID_HHMM);
      const mins = parseMinutes(label!);
      expect(mins).toBeGreaterThanOrEqual(0);
      expect(mins).toBeLessThanOrEqual(START_MINUTES);
    },
  );

  test.prop([inIntervalArb, inIntervalArb, fc.boolean()], { numRuns: NUM_RUNS })(
    'later elapsed times never produce a later clock value (monotone non-increasing)',
    (a, b, reduce) => {
      const earlier = Math.min(a, b);
      const later = Math.max(a, b);
      const labelEarlier = spinClockLabel(earlier, reduce);
      const labelLater = spinClockLabel(later, reduce);
      expect(labelEarlier).not.toBeNull();
      expect(labelLater).not.toBeNull();
      expect(parseMinutes(labelLater!)).toBeLessThanOrEqual(parseMinutes(labelEarlier!));
    },
  );

  test.prop(
    [
      fc.double({ min: 0, max: SPIN_END_MS - 1, noNaN: true }),
      fc.array(fc.double({ min: 0, max: 1000, maxExcluded: true, noNaN: true }), { minLength: 2, maxLength: 60 }),
    ],
    { numRuns: NUM_RUNS },
  )(
    'with Reduce effects on, arbitrary samples within any 1000 ms half-open window change label at most 3 times',
    (windowStart, offsets) => {
      const times = offsets
        .map((offset) => windowStart + offset)
        .filter((t) => t < SPIN_END_MS)
        .sort((a, b) => a - b);

      let changes = 0;
      let prev: string | null = null;
      for (const t of times) {
        const current = spinClockLabel(t, true);
        if (prev !== null && current !== prev) changes += 1;
        prev = current;
      }
      expect(changes).toBeLessThanOrEqual(3);
    },
  );

  test.prop([fc.integer({ min: 0, max: SPIN_END_MS - 1 })], { numRuns: NUM_RUNS })(
    'with Reduce effects on, every 1 ms step across any [w, w + 1000) window has at most 3 transitions',
    (windowStart) => {
      const windowEnd = Math.min(windowStart + 1000, SPIN_END_MS);
      let changes = 0;
      let prev = windowStart > 0 ? spinClockLabel(windowStart - 1, true) : spinClockLabel(0, true);
      for (let t = windowStart; t < windowEnd; t += 1) {
        const current = spinClockLabel(t, true);
        if (current !== prev) changes += 1;
        prev = current;
      }
      expect(changes).toBeLessThanOrEqual(3);
    },
  );

  test.prop([atOrAfterEndArb, fc.boolean()], { numRuns: NUM_RUNS })(
    'at and after 3400 ms, returns null for both variants',
    (elapsedMs, reduce) => {
      expect(spinClockLabel(elapsedMs, reduce)).toBeNull();
    },
  );

  test.prop([beforeStartOrNonFiniteArb, fc.boolean()], { numRuns: NUM_RUNS })(
    'before 0 ms or for non-finite inputs, returns null for both variants',
    (elapsedMs, reduce) => {
      expect(spinClockLabel(elapsedMs, reduce)).toBeNull();
    },
  );
});
