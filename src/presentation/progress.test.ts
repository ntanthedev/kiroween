import { describe, expect, it } from 'vitest';
import type { SequenceKind, StepRef } from '../interaction/presentationContract';
import { progressOf } from './progress';

// Literal oracle: the kinds in ACT3 order and the index of each one's last step
// in the step table of design "Sequence data".
const KINDS: readonly SequenceKind[] = ['rewind', 'beat1Result', 'beat2', 'beat3', 'beat4', 'consequence'];
const LAST_INDEX: Readonly<Record<SequenceKind, number>> = {
  rewind: 5,
  beat1Result: 1,
  beat2: 4,
  beat3: 3,
  beat4: 5,
  consequence: 1,
};

describe('progressOf', () => {
  it('uses the ref for the same kind', () => {
    expect(progressOf('beat2', { kind: 'beat2', index: -1, status: 'running' })).toEqual({
      reached: -1,
      done: false,
    });
    expect(progressOf('beat2', { kind: 'beat2', index: 2, status: 'running' })).toEqual({
      reached: 2,
      done: false,
    });
    expect(progressOf('beat2', { kind: 'beat2', index: 2, status: 'held' })).toEqual({
      reached: 2,
      done: false,
    });
    expect(progressOf('beat2', { kind: 'beat2', index: 4, status: 'done' })).toEqual({
      reached: 4,
      done: true,
    });
  });

  it('reports a done ref of a kind as done for that kind', () => {
    for (const kind of KINDS) {
      const ref: StepRef = { kind, index: LAST_INDEX[kind], status: 'done' };
      expect(progressOf(kind, ref)).toEqual({ reached: LAST_INDEX[kind], done: true });
    }
  });

  it('treats every kind earlier than the ref kind as complete', () => {
    for (let r = 0; r < KINDS.length; r += 1) {
      const ref: StepRef = { kind: KINDS[r], index: 0, status: 'running' };
      for (let k = 0; k < r; k += 1) {
        expect(progressOf(KINDS[k], ref)).toEqual({ reached: LAST_INDEX[KINDS[k]], done: true });
      }
    }
  });

  it('treats every kind later than the ref kind as not started', () => {
    for (let r = 0; r < KINDS.length; r += 1) {
      const ref: StepRef = { kind: KINDS[r], index: 0, status: 'running' };
      for (let k = r + 1; k < KINDS.length; k += 1) {
        expect(progressOf(KINDS[k], ref)).toEqual({ reached: -1, done: false });
      }
    }
  });

  it('gives literal values across kinds for one ref', () => {
    const ref: StepRef = { kind: 'beat3', index: 1, status: 'running' };
    expect(progressOf('rewind', ref)).toEqual({ reached: 5, done: true });
    expect(progressOf('beat1Result', ref)).toEqual({ reached: 1, done: true });
    expect(progressOf('beat2', ref)).toEqual({ reached: 4, done: true });
    expect(progressOf('beat3', ref)).toEqual({ reached: 1, done: false });
    expect(progressOf('beat4', ref)).toEqual({ reached: -1, done: false });
    expect(progressOf('consequence', ref)).toEqual({ reached: -1, done: false });
  });
});
