// Deterministic manual Clock for Case #02 presentation tests
// (case-02-rewind-and-notebook/1.1).
//
// Fires timers in ascending due-time order with FIFO tie-breaking. During a timer
// callback, `now()` equals that timer's due time so chained timers observe exact
// logical timestamps.
import type { Clock, TimerHandle } from '../ports';

export interface FakeClock extends Clock {
  /** Advances logical time by `ms >= 0`, firing all due timers in order. */
  advance(ms: number): void;
  /** Number of scheduled timers that have neither fired nor been cancelled. */
  readonly pendingCount: number;
}

type PendingTimer = {
  readonly due: number;
  readonly seq: number;
  readonly cb: () => void;
};

export function createFakeClock(startMs = 0): FakeClock {
  let current = startMs;
  let nextSeq = 0;
  let pending: PendingTimer[] = [];

  function earliestDueBy(limit: number): PendingTimer | undefined {
    let best: PendingTimer | undefined;
    for (const timer of pending) {
      if (timer.due > limit) continue;
      if (
        best === undefined ||
        timer.due < best.due ||
        (timer.due === best.due && timer.seq < best.seq)
      ) {
        best = timer;
      }
    }
    return best;
  }

  return {
    now: () => current,
    setTimer(delayMs, cb): TimerHandle {
      const timer: PendingTimer = {
        due: current + Math.max(0, delayMs),
        seq: nextSeq++,
        cb,
      };
      pending.push(timer);
      return {
        cancel() {
          pending = pending.filter((candidate) => candidate !== timer);
        },
      };
    },
    advance(ms) {
      if (!(ms >= 0)) {
        throw new RangeError(`FakeClock.advance needs ms >= 0, got ${ms}`);
      }
      const target = current + ms;
      for (
        let timer = earliestDueBy(target);
        timer !== undefined;
        timer = earliestDueBy(target)
      ) {
        pending = pending.filter((candidate) => candidate !== timer);
        current = Math.max(current, timer.due);
        timer.cb();
      }
      current = target;
    },
    get pendingCount() {
      return pending.length;
    },
  };
}
