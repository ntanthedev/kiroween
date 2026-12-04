import { describe, expect, test } from 'vitest';
import { createFakeCase02Audio } from './FakeCase02Audio';
import { createFakeClock } from './FakeClock';

describe('Case #02 presentation test fakes', () => {
  test('FakeClock fires timers in due-time and FIFO order and supports cancellation', () => {
    const clock = createFakeClock(100);
    const events: string[] = [];

    const cancelled = clock.setTimer(50, () => events.push('cancelled'));
    clock.setTimer(50, () => {
      events.push(`first@${clock.now()}`);
      clock.setTimer(25, () => events.push(`chained@${clock.now()}`));
    });
    clock.setTimer(50, () => events.push(`second@${clock.now()}`));
    clock.setTimer(20, () => events.push(`early@${clock.now()}`));

    cancelled.cancel();
    expect(clock.pendingCount).toBe(3);

    clock.advance(80);
    expect(events).toEqual(['early@120', 'first@150', 'second@150', 'chained@175']);
    expect(clock.now()).toBe(180);
    expect(clock.pendingCount).toBe(0);
    expect(() => clock.advance(-1)).toThrow(RangeError);
  });

  test('FakeCase02Audio advances positionMs strictly while playing and logs options', () => {
    const clock = createFakeClock();
    const audio = createFakeCase02Audio(clock);

    const handle = audio.play('popupSiren', { loop: false, reduceEffects: true });
    expect(handle.reduceEffects).toBe(true);
    expect(handle.loop).toBe(false);
    expect(handle.state).toBe('playing');

    clock.advance(250);
    expect(handle.positionMs).toBe(250);

    handle.pause();
    clock.advance(1000);
    expect(handle.positionMs).toBe(250);
    expect(handle.state).toBe('paused');

    handle.resume();
    clock.advance(150);
    expect(handle.positionMs).toBe(400);

    handle.stop();
    clock.advance(500);
    expect(handle.positionMs).toBe(400);
    expect(handle.state).toBe('stopped');

    handle.resume();
    clock.advance(200);
    expect(handle.positionMs).toBe(400);
    expect(audio.calls.map((c) => c.op)).toEqual(['play', 'pause', 'resume', 'stop', 'resume']);
  });
});
