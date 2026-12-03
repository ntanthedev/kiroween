import { describe, expect, it } from 'vitest';
import {
  choose,
  createStore,
  getFinalChoice,
  getPreferences,
  setLanguage,
  type EngineStore,
} from '../../engine';
import { reachBeat4 } from '../../engine/__fixtures__/reach';
import { createSilentAudioPort } from '../ports';
import { createDroppingStore } from './DroppingStore';
import { createFakeAudio } from './FakeAudio';
import { createFakeClock } from './FakeClock';

describe('FakeClock', () => {
  it('starts at the given time and moves only through advance', () => {
    const clock = createFakeClock(100);
    expect(clock.now()).toBe(100);
    clock.advance(250);
    expect(clock.now()).toBe(350);
    clock.advance(0);
    expect(clock.now()).toBe(350);
  });

  it('fires timers in due-time order, whatever order they were set in', () => {
    const clock = createFakeClock();
    const fired: string[] = [];
    clock.setTimer(300, () => fired.push('c'));
    clock.setTimer(100, () => fired.push('a'));
    clock.setTimer(200, () => fired.push('b'));
    clock.advance(1000);
    expect(fired).toEqual(['a', 'b', 'c']);
  });

  it('fires timers with the same due time in insertion order', () => {
    const clock = createFakeClock();
    const fired: string[] = [];
    clock.setTimer(50, () => fired.push('first'));
    clock.setTimer(50, () => fired.push('second'));
    clock.setTimer(20, () => fired.push('early'));
    clock.setTimer(50, () => fired.push('third'));
    clock.advance(50);
    expect(fired).toEqual(['early', 'first', 'second', 'third']);
  });

  it('fires only the timers due inside the window', () => {
    const clock = createFakeClock();
    const fired: number[] = [];
    clock.setTimer(100, () => fired.push(100));
    clock.setTimer(101, () => fired.push(101));
    clock.advance(100);
    expect(fired).toEqual([100]);
    expect(clock.pendingCount).toBe(1);
    clock.advance(1);
    expect(fired).toEqual([100, 101]);
    expect(clock.pendingCount).toBe(0);
  });

  it('shows each callback the time it was due, then ends the window at the target', () => {
    const clock = createFakeClock();
    const seen: number[] = [];
    clock.setTimer(30, () => seen.push(clock.now()));
    clock.setTimer(70, () => seen.push(clock.now()));
    clock.advance(100);
    expect(seen).toEqual([30, 70]);
    expect(clock.now()).toBe(100);
  });

  it('fires a timer set by a callback in the same advance when it falls inside the window', () => {
    const clock = createFakeClock();
    const fired: string[] = [];
    clock.setTimer(100, () => {
      fired.push(`outer@${clock.now()}`);
      clock.setTimer(50, () => fired.push(`inner@${clock.now()}`));
      clock.setTimer(500, () => fired.push('beyond'));
    });
    clock.advance(200);
    expect(fired).toEqual(['outer@100', 'inner@150']);
    expect(clock.pendingCount).toBe(1);
  });

  it('does not fire a cancelled timer, including one cancelled by an earlier callback', () => {
    const clock = createFakeClock();
    const fired: string[] = [];
    const late = clock.setTimer(200, () => fired.push('late'));
    const cancelled = clock.setTimer(100, () => fired.push('cancelled'));
    clock.setTimer(50, () => {
      fired.push('canceller');
      late.cancel();
    });
    cancelled.cancel();
    clock.advance(500);
    expect(fired).toEqual(['canceller']);
    expect(clock.pendingCount).toBe(0);
  });

  it('ignores a second cancel and a cancel after the timer fired', () => {
    const clock = createFakeClock();
    let count = 0;
    const handle = clock.setTimer(10, () => count++);
    clock.advance(10);
    handle.cancel();
    handle.cancel();
    expect(count).toBe(1);
  });

  it('fires a zero or negative delay on the next advance, not inside setTimer', () => {
    const clock = createFakeClock();
    const fired: string[] = [];
    clock.setTimer(0, () => fired.push('zero'));
    clock.setTimer(-5, () => fired.push('negative'));
    expect(fired).toEqual([]);
    clock.advance(0);
    expect(fired).toEqual(['zero', 'negative']);
  });

  it('rejects a negative or non-numeric advance', () => {
    const clock = createFakeClock();
    expect(() => clock.advance(-1)).toThrow(RangeError);
    expect(() => clock.advance(Number.NaN)).toThrow(RangeError);
  });
});

describe('FakeAudio', () => {
  it('advances positionMs with the clock only while resumed', () => {
    const clock = createFakeClock();
    const audio = createFakeAudio(clock);
    const sound = audio.play('messagePing');
    expect(sound.positionMs).toBe(0);
    clock.advance(400);
    expect(sound.positionMs).toBe(400);
    sound.pause();
    clock.advance(1000);
    expect(sound.positionMs).toBe(400);
    sound.resume();
    expect(sound.positionMs).toBe(400);
    clock.advance(250);
    expect(sound.positionMs).toBe(650);
  });

  it('counts from the time play was called, not from time zero', () => {
    const clock = createFakeClock();
    const audio = createFakeAudio(clock);
    clock.advance(900);
    const sound = audio.play('ting');
    clock.advance(100);
    expect(sound.positionMs).toBe(100);
  });

  it('keeps the position where stop left it and ignores later calls', () => {
    const clock = createFakeClock();
    const audio = createFakeAudio(clock);
    const sound = audio.play('ringtone', { loop: true });
    clock.advance(300);
    sound.stop();
    clock.advance(500);
    expect(sound.positionMs).toBe(300);
    sound.resume();
    clock.advance(500);
    expect(sound.positionMs).toBe(300);
    expect(sound.state).toBe('stopped');
  });

  it('stops a paused handle at its held position', () => {
    const clock = createFakeClock();
    const audio = createFakeAudio(clock);
    const sound = audio.play('frozenThud');
    clock.advance(120);
    sound.pause();
    clock.advance(80);
    sound.stop();
    clock.advance(80);
    expect(sound.positionMs).toBe(120);
  });

  it('does not double count a repeated pause or a repeated resume', () => {
    const clock = createFakeClock();
    const audio = createFakeAudio(clock);
    const sound = audio.play('heavyBreathing');
    clock.advance(100);
    sound.pause();
    clock.advance(50);
    sound.pause();
    clock.advance(50);
    sound.resume();
    clock.advance(10);
    sound.resume();
    clock.advance(10);
    expect(sound.positionMs).toBe(120);
  });

  it('gives each handle its own position and its cue and loop flag', () => {
    const clock = createFakeClock();
    const audio = createFakeAudio(clock);
    const first = audio.play('ringtone', { loop: true });
    clock.advance(200);
    const second = audio.play('messagePing');
    first.pause();
    clock.advance(100);
    expect(first.positionMs).toBe(200);
    expect(second.positionMs).toBe(100);
    expect([first.cue, first.loop, first.id]).toEqual(['ringtone', true, 0]);
    expect([second.cue, second.loop, second.id]).toEqual(['messagePing', false, 1]);
    expect(audio.handles).toEqual([first, second]);
  });

  it('logs every play, pause, resume and stop in order with the clock time', () => {
    const clock = createFakeClock();
    const audio = createFakeAudio(clock);
    const sound = audio.play('ringtone', { loop: true });
    clock.advance(10);
    sound.pause();
    clock.advance(10);
    sound.resume();
    clock.advance(10);
    sound.stop();
    expect(audio.calls).toEqual([
      { op: 'play', cue: 'ringtone', handleId: 0, atMs: 0 },
      { op: 'pause', cue: 'ringtone', handleId: 0, atMs: 10 },
      { op: 'resume', cue: 'ringtone', handleId: 0, atMs: 20 },
      { op: 'stop', cue: 'ringtone', handleId: 0, atMs: 30 },
    ]);
  });
});

describe('createSilentAudioPort', () => {
  it('returns handles that do nothing and stay at position 0', () => {
    const port = createSilentAudioPort();
    const sound = port.play('ringtone', { loop: true });
    sound.pause();
    sound.resume();
    sound.stop();
    expect(sound.positionMs).toBe(0);
  });
});

describe('DroppingStore', () => {
  function atBeat4(): { inner: EngineStore; store: ReturnType<typeof createDroppingStore> } {
    const inner = createStore(reachBeat4(true));
    return { inner, store: createDroppingStore(inner) };
  }

  it('drops CHOOSE: the real store records nothing and the wrapper keeps the Action', () => {
    const { inner, store } = atBeat4();
    const before = store.getState();
    store.dispatch(choose('ANSWER'));
    expect(getFinalChoice(inner.getState())).toBeNull();
    expect(inner.getState()).toBe(before);
    expect(store.dropped).toEqual([{ type: 'CHOOSE', phoneAction: 'ANSWER' }]);
  });

  it('notifies no listener for a dropped CHOOSE', () => {
    const { store } = atBeat4();
    let stateCalls = 0;
    let eventCalls = 0;
    store.subscribe(() => stateCalls++);
    store.subscribeEvents(() => eventCalls++);
    store.dispatch(choose('DECLINE'));
    expect([stateCalls, eventCalls]).toEqual([0, 0]);
  });

  it('shows the same state would record the choice on the real store', () => {
    const inner = createStore(reachBeat4(true));
    inner.dispatch(choose('ANSWER'));
    expect(getFinalChoice(inner.getState())).toBe('CHOICE_C');
  });

  it('passes every other Action to the real store and notifies its listeners', () => {
    const { inner, store } = atBeat4();
    let stateCalls = 0;
    store.subscribe(() => stateCalls++);
    const other = getPreferences(store.getState()).language === 'EN' ? 'VI' : 'EN';
    store.dispatch(setLanguage(other));
    expect(getPreferences(inner.getState()).language).toBe(other);
    expect(stateCalls).toBe(1);
    expect(store.dropped).toEqual([]);
  });

  it('keeps dropping and counting each CHOOSE it receives', () => {
    const { store } = atBeat4();
    store.dispatch(choose('TRANSFER'));
    store.dispatch(choose('DECLINE'));
    expect(store.dropped.map((action) => action.phoneAction)).toEqual(['TRANSFER', 'DECLINE']);
    expect(getFinalChoice(store.getState())).toBeNull();
  });
});
