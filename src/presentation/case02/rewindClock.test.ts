import { describe, expect, test } from 'vitest';
import {
  CASE02_SPIN_END_MS,
  case02ClockAnglesAt,
  case02SpinClockLabel,
} from './rewindClock';

describe('Case #02 rewindClock (case-02-rewind-and-notebook/1.4)', () => {
  test('starts at 20:45, counts backwards toward 19:12, and returns null at >= 3600 ms', () => {
    expect(CASE02_SPIN_END_MS).toBe(3600);
    expect(case02SpinClockLabel(0, false)).toBe('20:45');
    expect(case02SpinClockLabel(0, true)).toBe('20:45');
    expect(case02SpinClockLabel(1800, false)).toBe('19:59');
    expect(case02SpinClockLabel(3599, false)).toBe('19:13');
    expect(case02SpinClockLabel(3599, true)).toBe('19:17');
    expect(case02SpinClockLabel(3600, false)).toBeNull();
    expect(case02SpinClockLabel(3600, true)).toBeNull();
    expect(case02SpinClockLabel(-5, false)).toBeNull();
    expect(case02SpinClockLabel(Number.NaN, true)).toBeNull();
  });

  test('case02ClockAnglesAt sweeps hands backwards from 20:45 to 19:12 and zeroes pendulum under reduceEffects', () => {
    const startFull = case02ClockAnglesAt(0, false);
    const midFull = case02ClockAnglesAt(1800, false);
    const endFull = case02ClockAnglesAt(3600, false);

    expect(midFull.minuteHandRad).toBeLessThan(startFull.minuteHandRad);
    expect(endFull.minuteHandRad).toBeLessThan(midFull.minuteHandRad);
    expect(endFull.hourHandRad).toBeLessThan(startFull.hourHandRad);
    expect(endFull.pendulumRad).toBe(0);

    for (const t of [0, 250, 750, 1800, 3599, 3600]) {
      expect(case02ClockAnglesAt(t, true).pendulumRad).toBe(0);
    }
  });
});
