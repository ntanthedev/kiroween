// Feature: case-02-rewind-and-notebook, Property 7: SpinClock monotonicity and reduceEffects rate bound
//
// For any `0 <= e1 <= e2 < 3600` and either `reduceEffects` boolean,
// `case02SpinClockLabel` returns valid `HH:MM` strings starting at `'20:45'` (`e = 0`),
// parsed minutes at `e2` never exceed parsed minutes at `e1`, parsed minutes stay in
// `[1152, 1245]`, at `e >= 3600` it returns `null`, and when `reduceEffects === true`
// the label changes at most `3` times within any `1000 ms` sliding window while
// `pendulumRad === 0`.
//
// **Validates: Requirements R3.2, R3.3, R3.6, R18.2**
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  CASE02_REWIND_END_MINUTES,
  CASE02_REWIND_START_MINUTES,
  CASE02_SPIN_END_MS,
  case02ClockAnglesAt,
  case02SpinClockLabel,
} from '../rewindClock';

const NUM_RUNS = 200;
const VALID_HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

function parseMinutes(label: string): number {
  if (!VALID_HHMM.test(label)) {
    throw new Error(`Invalid HH:MM clock label: ${label}`);
  }
  const [h, m] = label.split(':').map(Number);
  return h! * 60 + m!;
}

const inSpinRangeArb = fc.oneof(
  fc.integer({ min: 0, max: CASE02_SPIN_END_MS - 1 }),
  fc.double({ min: 0, max: CASE02_SPIN_END_MS, maxExcluded: true, noNaN: true }),
);

const atOrAfterEndArb = fc.oneof(
  fc.constant(CASE02_SPIN_END_MS),
  fc.integer({ min: CASE02_SPIN_END_MS, max: 1_000_000 }),
  fc.double({ min: CASE02_SPIN_END_MS, max: 1e8, noNaN: true }),
);

const invalidOrNegativeArb = fc.oneof(
  fc.integer({ min: -1_000_000, max: -1 }),
  fc.double({ min: -1e8, max: -Number.MIN_VALUE, noNaN: true }),
  fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY),
);

describe('Property 7: SpinClock (20:45 -> 19:12) monotonicity and <= 3 Hz reduceEffects rate bound', () => {
  it('pins 20:45 start, 19:12 end constant (1152 min), and 3600 ms spin duration', () => {
    expect(CASE02_SPIN_END_MS).toBe(3600);
    expect(CASE02_REWIND_START_MINUTES).toBe(1245);
    expect(CASE02_REWIND_END_MINUTES).toBe(1152);
    expect(case02SpinClockLabel(0, false)).toBe('20:45');
    expect(case02SpinClockLabel(0, true)).toBe('20:45');
    expect(case02SpinClockLabel(CASE02_SPIN_END_MS, false)).toBeNull();
    expect(case02SpinClockLabel(CASE02_SPIN_END_MS, true)).toBeNull();
  });

  test.prop([inSpinRangeArb, inSpinRangeArb, fc.boolean()], { numRuns: NUM_RUNS })(
    'stays within [1152, 1245] and monotonically non-increasing across [0, 3600)',
    (a, b, reduceEffects) => {
      const e1 = Math.min(a, b);
      const e2 = Math.max(a, b);
      const l1 = case02SpinClockLabel(e1, reduceEffects);
      const l2 = case02SpinClockLabel(e2, reduceEffects);
      expect(l1).not.toBeNull();
      expect(l2).not.toBeNull();
      const m1 = parseMinutes(l1!);
      const m2 = parseMinutes(l2!);
      expect(m1).toBeGreaterThanOrEqual(CASE02_REWIND_END_MINUTES);
      expect(m1).toBeLessThanOrEqual(CASE02_REWIND_START_MINUTES);
      expect(m2).toBeGreaterThanOrEqual(CASE02_REWIND_END_MINUTES);
      expect(m2).toBeLessThanOrEqual(m1);

      const angles1 = case02ClockAnglesAt(e1, reduceEffects);
      const angles2 = case02ClockAnglesAt(e2, reduceEffects);
      expect(angles2.minuteHandRad).toBeLessThanOrEqual(angles1.minuteHandRad);
      expect(angles2.hourHandRad).toBeLessThanOrEqual(angles1.hourHandRad);
      if (reduceEffects) {
        expect(angles1.pendulumRad).toBe(0);
        expect(angles2.pendulumRad).toBe(0);
      }
    },
  );

  test.prop([fc.integer({ min: 0, max: CASE02_SPIN_END_MS - 1 })], { numRuns: NUM_RUNS })(
    'under reduceEffects === true, changes label at most 3 times in every 1000 ms sliding window and keeps pendulumRad === 0',
    (windowStart) => {
      const windowEnd = Math.min(windowStart + 1000, CASE02_SPIN_END_MS);
      let changes = 0;
      let prev =
        windowStart > 0
          ? case02SpinClockLabel(windowStart - 1, true)
          : case02SpinClockLabel(0, true);
      for (let t = windowStart; t < windowEnd; t += 1) {
        const current = case02SpinClockLabel(t, true);
        if (current !== prev) changes += 1;
        prev = current;
      }
      expect(changes).toBeLessThanOrEqual(3);
      expect(case02ClockAnglesAt(windowStart, true).pendulumRad).toBe(0);
    },
  );

  test.prop([atOrAfterEndArb, fc.boolean()], { numRuns: NUM_RUNS })(
    'returns null at and after 3600 ms',
    (elapsedMs, reduceEffects) => {
      expect(case02SpinClockLabel(elapsedMs, reduceEffects)).toBeNull();
    },
  );

  test.prop([invalidOrNegativeArb, fc.boolean()], { numRuns: NUM_RUNS })(
    'returns null for negative or non-finite inputs and keeps pendulumRad === 0 under reduceEffects',
    (elapsedMs, reduceEffects) => {
      expect(case02SpinClockLabel(elapsedMs, reduceEffects)).toBeNull();
      if (reduceEffects) {
        expect(case02ClockAnglesAt(elapsedMs, true).pendulumRad).toBe(0);
      }
    },
  );
});
