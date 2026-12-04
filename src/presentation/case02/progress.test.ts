import { describe, expect, test } from 'vitest';
import { case02ProgressOf, hasReachedCase02Step } from './progress';

describe('case02ProgressOf & hasReachedCase02Step (case-02-rewind-and-notebook/1.5)', () => {
  test('orders sequence progress across CASE02_SEQUENCE_ORDER', () => {
    expect(case02ProgressOf('rewind', null)).toEqual({
      reached: -1,
      done: false,
      stepId: null,
    });

    const midRewind = { kind: 'rewind' as const, index: 3, status: 'running' as const };
    expect(case02ProgressOf('rewind', midRewind)).toEqual({
      reached: 3,
      done: false,
      stepId: 'receipt_vanish',
    });
    expect(hasReachedCase02Step('rewind', 'receipt_vanish', midRewind)).toBe(true);
    expect(hasReachedCase02Step('rewind', 'flashback_seat', midRewind)).toBe(false);
    expect(case02ProgressOf('beat1', midRewind)).toEqual({
      reached: -1,
      done: false,
      stepId: null,
    });

    const inDecision = { kind: 'decision' as const, index: 1, status: 'done' as const };
    expect(case02ProgressOf('rewind', inDecision)).toEqual({
      reached: 5,
      done: true,
      stepId: 'done',
    });
    expect(case02ProgressOf('beat1', inDecision)).toEqual({
      reached: 2,
      done: true,
      stepId: 'ready',
    });
    expect(hasReachedCase02Step('decision', 'choices_ready', inDecision)).toBe(true);
    expect(hasReachedCase02Step('decision', 'nonexistent', inDecision)).toBe(false);
  });
});
