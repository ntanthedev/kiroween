import { describe, expect, it } from 'vitest';
import { SPIN_END_MS, spinClockLabel } from './rewindClock';

const VALID_LABEL = /^([01]\d|2[0-3]):[0-5]\d$/;

function toMinutes(label: string | null): number {
  if (label === null) throw new Error('expected a label');
  const [h, m] = label.split(':').map(Number);
  return h * 60 + m;
}

describe('spinClockLabel', () => {
  it('shows 23:40 at time zero, in both variants', () => {
    expect(spinClockLabel(0, false)).toBe('23:40');
    expect(spinClockLabel(0, true)).toBe('23:40');
  });

  it('ends at 3400 ms', () => {
    expect(SPIN_END_MS).toBe(3400);
    expect(spinClockLabel(3399, false)).not.toBeNull();
    expect(spinClockLabel(3399, true)).not.toBeNull();
    expect(spinClockLabel(3400, false)).toBeNull();
    expect(spinClockLabel(3400, true)).toBeNull();
    expect(spinClockLabel(100000, false)).toBeNull();
    expect(spinClockLabel(100000, true)).toBeNull();
  });

  it('returns null outside 0 <= elapsed', () => {
    expect(spinClockLabel(-1, false)).toBeNull();
    expect(spinClockLabel(-1, true)).toBeNull();
    expect(spinClockLabel(Number.NaN, false)).toBeNull();
    expect(spinClockLabel(Number.POSITIVE_INFINITY, true)).toBeNull();
  });

  it('full: loses one minute every 20 ms', () => {
    expect(spinClockLabel(19, false)).toBe('23:40');
    expect(spinClockLabel(20, false)).toBe('23:39');
    expect(spinClockLabel(1000, false)).toBe('22:50');
    expect(spinClockLabel(1200, false)).toBe('22:40');
    expect(spinClockLabel(3399, false)).toBe('20:51');
  });

  it('reduced: loses 17 minutes every 334 ms', () => {
    expect(spinClockLabel(333, true)).toBe('23:40');
    expect(spinClockLabel(334, true)).toBe('23:23');
    expect(spinClockLabel(668, true)).toBe('23:06');
    expect(spinClockLabel(3339, true)).toBe('21:07');
    expect(spinClockLabel(3340, true)).toBe('20:50');
    expect(spinClockLabel(3399, true)).toBe('20:50');
  });

  it.each([false, true])('every label in the interval is a valid HH:MM (reduce %s)', (reduce) => {
    for (let e = 0; e < SPIN_END_MS; e += 1) {
      expect(spinClockLabel(e, reduce)).toMatch(VALID_LABEL);
    }
  });

  it.each([false, true])('never goes back up (reduce %s)', (reduce) => {
    let previous = toMinutes(spinClockLabel(0, reduce));
    for (let e = 1; e < SPIN_END_MS; e += 1) {
      const current = toMinutes(spinClockLabel(e, reduce));
      expect(current).toBeLessThanOrEqual(previous);
      previous = current;
    }
  });

  it('reduced: changes at most three times in any one-second window', () => {
    const changeTimes: number[] = [];
    let previous = spinClockLabel(0, true);
    for (let e = 1; e < SPIN_END_MS; e += 1) {
      const current = spinClockLabel(e, true);
      if (current !== previous) changeTimes.push(e);
      previous = current;
    }
    expect(changeTimes.length).toBe(10);
    for (const t of changeTimes) {
      const inWindow = changeTimes.filter((c) => c >= t && c < t + 1000).length;
      expect(inWindow).toBeLessThanOrEqual(3);
    }
  });
});
