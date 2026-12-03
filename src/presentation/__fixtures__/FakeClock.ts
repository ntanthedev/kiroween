// A manual Clock for tests (design "Fakes"). Time moves only through `advance`.
// Timers fire in due-time order and ties fire in insertion order. While a timer
// fires, `now()` equals its due time, so a callback that schedules another timer
// sees a consistent clock, and a timer it schedules inside the window fires in
// the same `advance` call.
import type { Clock, TimerHandle } from '../ports';

export interface FakeClock extends Clock {
  /** Moves time forward by `ms` (0 or more), firing every timer due in the window. */
  advance(ms: number): void;
  /** Timers that have neither fired nor been cancelled. */
  readonly pendingCount: number;
}

type PendingTimer = { readonly due: number; readonly seq: number; readonly cb: () => void };

export function createFakeClock(startMs = 0): FakeClock {
  let current = startMs;
  let nextSeq = 0;
  let pending: PendingTimer[] = [];

  function earliestDueBy(limit: number): PendingTimer | undefined {
    let best: PendingTimer | undefined;
    for (const timer of pending) {
      if (timer.due > limit) continue;
      if (best === undefined || timer.due < best.due || (timer.due === best.due && timer.seq < best.seq)) {
        best = timer;
      }
    }
    return best;
  }

  return {
    now: () => current,
    setTimer(delayMs, cb): TimerHandle {
      const timer: PendingTimer = { due: current + Math.max(0, delayMs), seq: nextSeq++, cb };
      pending.push(timer);
      return {
        cancel() {
          pending = pending.filter((candidate) => candidate !== timer);
        },
      };
    },
    advance(ms) {
      if (!(ms >= 0)) throw new RangeError(`FakeClock.advance needs ms >= 0, got ${ms}`);
      const target = current + ms;
      for (let timer = earliestDueBy(target); timer !== undefined; timer = earliestDueBy(target)) {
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
