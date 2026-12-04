// Unit tests for Web Audio cues and AudioPort (rewind-and-debrief/10.1;
// R3.1, R6.3, R9.3, R9.12, R9.13, R18.5, R21.2).
import { afterEach, describe, expect, test, vi } from 'vitest';
import { createFakeClock } from '../presentation/__fixtures__/FakeClock';
import type { CueId } from '../presentation/ports';
import { CUE_IDS, CUE_RECIPES, scheduleCue } from './cues';
import { createWebAudioPort, type GestureEventTarget } from './webAudioPort';

type FakeParam = {
  value: number;
  setValueAtTime: ReturnType<typeof vi.fn>;
  linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
};

type FakeNode = {
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
};

type FakeSource = FakeNode & {
  kind: 'oscillator' | 'buffer';
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
  loop: boolean;
  type: string;
  buffer: AudioBuffer | null;
  frequency: FakeParam;
};

type FakeContextOptions = {
  state?: AudioContextState;
  resume?: () => Promise<void>;
  throwOnCreateOscillator?: boolean;
  throwOnNthOscillator?: number;
};

function createFakeAudioContext(opts: FakeContextOptions = {}) {
  const sources: FakeSource[] = [];
  const nodes: FakeNode[] = [];
  const params: FakeParam[] = [];
  let oscillatorCount = 0;

  const makeParam = (): FakeParam => {
    const p: FakeParam = {
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    };
    params.push(p);
    return p;
  };

  const makeNode = (): FakeNode => {
    const n: FakeNode = { connect: vi.fn(), disconnect: vi.fn() };
    nodes.push(n);
    return n;
  };

  const destination: FakeNode = { connect: vi.fn(), disconnect: vi.fn() };

  const ctx = {
    state: opts.state ?? ('running' as AudioContextState),
    currentTime: 0,
    sampleRate: 8000,
    destination,
    resume: vi.fn(opts.resume ?? (() => {
      ctx.state = 'running';
      return Promise.resolve();
    })),
    createOscillator: vi.fn(() => {
      oscillatorCount += 1;
      if (opts.throwOnCreateOscillator || opts.throwOnNthOscillator === oscillatorCount) {
        throw new Error('oscillator failure');
      }
      const n = makeNode();
      const s: FakeSource = {
        ...n,
        kind: 'oscillator',
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
        loop: false,
        type: 'sine',
        buffer: null,
        frequency: makeParam(),
      };
      sources.push(s);
      return s;
    }),
    createBufferSource: vi.fn(() => {
      const n = makeNode();
      const s: FakeSource = {
        ...n,
        kind: 'buffer',
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
        loop: false,
        type: '',
        buffer: null,
        frequency: makeParam(),
      };
      sources.push(s);
      return s;
    }),
    createGain: vi.fn(() => ({ ...makeNode(), gain: makeParam() })),
    createBiquadFilter: vi.fn(() => ({
      ...makeNode(),
      type: 'lowpass',
      frequency: makeParam(),
      Q: makeParam(),
    })),
    createBuffer: vi.fn((_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    })),
  };

  const factory = vi.fn(() => ctx as unknown as AudioContext);
  /** Calls to `stop()` with 0 arguments are immediate pause/stop calls; scheduled stops pass a time. */
  const immediateStops = (s: FakeSource) => s.stop.mock.calls.filter((call) => call.length === 0).length;

  return { ctx, factory, sources, nodes, params, destination, immediateStops };
}

function createFakeGestureTarget() {
  const listeners = new Map<string, Set<{ fn: () => void; capture: boolean }>>();
  const target: GestureEventTarget = {
    addEventListener: vi.fn((type: string, listener: () => void, options?: boolean | AddEventListenerOptions) => {
      const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
      let set = listeners.get(type);
      if (set === undefined) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add({ fn: listener, capture });
    }),
    removeEventListener: vi.fn((type: string, listener: () => void, options?: boolean | AddEventListenerOptions) => {
      const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
      const set = listeners.get(type);
      if (set === undefined) return;
      for (const entry of [...set]) {
        if (entry.fn === listener && entry.capture === capture) set.delete(entry);
      }
    }),
  };

  const fire = (type: string) => {
    const set = listeners.get(type);
    if (set === undefined) return;
    for (const entry of [...set]) entry.fn();
  };

  const countFor = (type: string) => listeners.get(type)?.size ?? 0;
  const totalCount = () => {
    let total = 0;
    for (const set of listeners.values()) total += set.size;
    return total;
  };
  const allCapture = () => {
    for (const set of listeners.values()) {
      for (const entry of set) if (!entry.capture) return false;
    }
    return true;
  };

  return { target, fire, countFor, totalCount, allCapture };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('cues.ts synthesis recipes', () => {
  test('defines all 7 CueIds and excludes heartbeat', () => {
    const expected: CueId[] = [
      'rewindCassette',
      'heavyBreathing',
      'ting',
      'messagePing',
      'phoneVibrate',
      'ringtone',
      'frozenThud',
    ];
    expect([...CUE_IDS].sort()).toEqual([...expected].sort());
    expect(Object.keys(CUE_RECIPES).sort()).toEqual([...expected].sort());
    expect('heartbeat' in CUE_RECIPES).toBe(false);
  });

  test.each(CUE_IDS)('cue %s synthesizes valid Web Audio ramps with zero network calls', (cue) => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const fake = createFakeAudioContext();
    const recipe = CUE_RECIPES[cue];
    expect(recipe.durationMs).toBeGreaterThan(0);
    expect(recipe.segments.length).toBeGreaterThan(0);

    const built = scheduleCue(fake.ctx as unknown as AudioContext, cue, 1.5, 0);
    expect(built.sources.length).toBe(recipe.segments.length);
    expect(fake.sources.length).toBe(recipe.segments.length);
    for (const src of fake.sources) {
      expect(src.start).toHaveBeenCalledTimes(1);
      expect(src.start.mock.calls[0][0]).toBeGreaterThanOrEqual(1.5);
      expect(src.stop).toHaveBeenCalledTimes(1);
      expect(src.stop.mock.calls[0][0]).toBeGreaterThan(src.start.mock.calls[0][0]);
    }
    for (const param of fake.params) {
      for (const [value] of param.exponentialRampToValueAtTime.mock.calls) {
        expect(value).toBeGreaterThan(0);
      }
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('scheduleCue skips elapsed segments and returns empty when offsetMs >= durationMs', () => {
    const fake = createFakeAudioContext();
    const fullCount = CUE_RECIPES.rewindCassette.segments.length;
    const mid = scheduleCue(fake.ctx as unknown as AudioContext, 'rewindCassette', 0, 500);
    expect(mid.sources.length).toBeGreaterThan(0);
    expect(mid.sources.length).toBeLessThan(fullCount);

    const after = scheduleCue(fake.ctx as unknown as AudioContext, 'rewindCassette', 0, CUE_RECIPES.rewindCassette.durationMs);
    expect(after.sources).toHaveLength(0);
    expect(after.nodes).toHaveLength(0);
  });

  test('scheduleCue cleans up partially created nodes if a later node throws', () => {
    const fake = createFakeAudioContext({ throwOnNthOscillator: 2 });
    expect(() => scheduleCue(fake.ctx as unknown as AudioContext, 'ting', 0, 0)).toThrow();
    expect(fake.sources.length).toBe(1);
    expect(fake.immediateStops(fake.sources[0])).toBe(1);
    for (const node of fake.nodes) expect(node.disconnect).toHaveBeenCalledTimes(1);
  });
});

describe('createWebAudioPort gesture unlock and autoplay lifecycle', () => {
  test('creates no AudioContext before first gesture and produces silent handles with accurate positionMs', () => {
    const clock = createFakeClock(1000);
    const fake = createFakeAudioContext();
    const gestures = createFakeGestureTarget();
    const port = createWebAudioPort({ clock, createContext: fake.factory, gestureTarget: gestures.target });

    expect(port.unlocked).toBe(false);
    expect(fake.factory).not.toHaveBeenCalled();
    expect(gestures.countFor('pointerdown')).toBe(1);
    expect(gestures.countFor('keydown')).toBe(1);
    expect(gestures.countFor('click')).toBe(1);
    expect(gestures.allCapture()).toBe(true);

    const handle = port.play('rewindCassette');
    const looping = port.play('ringtone', { loop: true });
    expect(fake.factory).not.toHaveBeenCalled();
    expect(fake.sources).toHaveLength(0);
    expect(clock.pendingCount).toBe(0);
    expect(handle.positionMs).toBe(0);

    clock.advance(300);
    expect(handle.positionMs).toBe(300);
    expect(looping.positionMs).toBe(300);

    handle.pause();
    clock.advance(500);
    expect(handle.positionMs).toBe(300);
    expect(looping.positionMs).toBe(800);

    handle.resume();
    clock.advance(200);
    expect(handle.positionMs).toBe(500);

    handle.stop();
    clock.advance(400);
    expect(handle.positionMs).toBe(500);
    handle.resume();
    clock.advance(400);
    expect(handle.positionMs).toBe(500);

    // Unlocking later does NOT retroactively start audio for pre-gesture handles.
    gestures.fire('pointerdown');
    expect(port.unlocked).toBe(true);
    expect(fake.factory).toHaveBeenCalledTimes(1);
    expect(gestures.totalCount()).toBe(0);
    looping.pause();
    looping.resume();
    expect(fake.sources).toHaveLength(0);

    port.dispose();
  });

  test.each(['pointerdown', 'keydown', 'click'] as const)(
    'first %s gesture unlocks once, resumes suspended AudioContext, and detaches all listeners',
    (eventType) => {
      const clock = createFakeClock();
      const fake = createFakeAudioContext({ state: 'suspended' });
      const gestures = createFakeGestureTarget();
      const port = createWebAudioPort({ clock, createContext: fake.factory, gestureTarget: gestures.target });

      gestures.fire(eventType);
      expect(port.unlocked).toBe(true);
      expect(fake.factory).toHaveBeenCalledTimes(1);
      expect(fake.ctx.resume).toHaveBeenCalledTimes(1);
      expect(gestures.totalCount()).toBe(0);

      // Additional gestures and unlock() calls are no-ops.
      gestures.fire('pointerdown');
      gestures.fire('keydown');
      gestures.fire('click');
      port.unlock();
      expect(fake.factory).toHaveBeenCalledTimes(1);
      expect(fake.ctx.resume).toHaveBeenCalledTimes(1);

      port.dispose();
    },
  );

  test('attaches capture listeners to globalThis by default when available and cleans up on dispose()', () => {
    const clock = createFakeClock();
    const fake = createFakeAudioContext();
    const gestures = createFakeGestureTarget();
    vi.stubGlobal('addEventListener', gestures.target.addEventListener);
    vi.stubGlobal('removeEventListener', gestures.target.removeEventListener);

    const port = createWebAudioPort({ clock, createContext: fake.factory });
    expect(gestures.totalCount()).toBe(3);
    expect(gestures.allCapture()).toBe(true);

    port.dispose();
    expect(gestures.totalCount()).toBe(0);
    // Firing after dispose does not unlock or create an AudioContext.
    gestures.fire('click');
    port.unlock();
    expect(fake.factory).not.toHaveBeenCalled();
  });
});

describe('createWebAudioPort playback, pause/resume, loop, and stop', () => {
  test.each(CUE_IDS)('plays %s after unlock and stops/disconnects immediately on stop()', (cue) => {
    const clock = createFakeClock();
    const fake = createFakeAudioContext();
    const port = createWebAudioPort({ clock, createContext: fake.factory, gestureTarget: null });
    port.unlock();

    const handle = port.play(cue);
    expect(fake.sources.length).toBeGreaterThan(0);
    for (const src of fake.sources) expect(src.start).toHaveBeenCalledTimes(1);

    clock.advance(100);
    expect(handle.positionMs).toBe(100);

    handle.stop();
    for (const src of fake.sources) expect(fake.immediateStops(src)).toBe(1);
    for (const node of fake.nodes) expect(node.disconnect).toHaveBeenCalledTimes(1);

    // Idempotent stop: does not stop or disconnect again.
    handle.stop();
    for (const src of fake.sources) expect(fake.immediateStops(src)).toBe(1);
    for (const node of fake.nodes) expect(node.disconnect).toHaveBeenCalledTimes(1);

    clock.advance(500);
    expect(handle.positionMs).toBe(100);
    port.dispose();
  });

  test('one-shot pause() stops/disconnects output & freezes positionMs; resume() schedules only remaining segments', () => {
    const clock = createFakeClock(50);
    const fake = createFakeAudioContext();
    const port = createWebAudioPort({ clock, createContext: fake.factory, gestureTarget: null });
    port.unlock();

    const handle = port.play('rewindCassette');
    const initialSources = [...fake.sources];
    const initialNodes = [...fake.nodes];
    expect(initialSources.length).toBe(CUE_RECIPES.rewindCassette.segments.length);

    clock.advance(500);
    expect(handle.positionMs).toBe(500);

    handle.pause();
    for (const src of initialSources) expect(fake.immediateStops(src)).toBe(1);
    for (const node of initialNodes) expect(node.disconnect).toHaveBeenCalledTimes(1);

    // Paused for 4 seconds: positionMs stays frozen and no audio is scheduled.
    clock.advance(4000);
    expect(handle.positionMs).toBe(500);
    expect(fake.sources.length).toBe(initialSources.length);

    // Calling pause() again is a no-op.
    handle.pause();
    expect(handle.positionMs).toBe(500);

    // Resume continues from 500ms, scheduling fewer segments than the full cue (elapsed click skipped).
    handle.resume();
    const resumedSources = fake.sources.slice(initialSources.length);
    expect(resumedSources.length).toBeGreaterThan(0);
    expect(resumedSources.length).toBeLessThan(initialSources.length);

    // Calling resume() while already playing is a no-op.
    handle.resume();
    expect(fake.sources.length).toBe(initialSources.length + resumedSources.length);

    clock.advance(700);
    expect(handle.positionMs).toBe(1200);

    // Once past the cue's duration (1100ms), pausing and resuming does not replay anything.
    handle.pause();
    const beforeLateResume = fake.sources.length;
    handle.resume();
    expect(fake.sources.length).toBe(beforeLateResume);

    handle.stop();
    port.dispose();
  });

  test('loop: true repeats ringtone on cycle boundaries, pauses/resumes cleanly, and stops loop on stop()', () => {
    const clock = createFakeClock();
    const fake = createFakeAudioContext();
    const port = createWebAudioPort({ clock, createContext: fake.factory, gestureTarget: null });
    port.unlock();

    const cycleMs = CUE_RECIPES.ringtone.durationMs;
    const perCycle = CUE_RECIPES.ringtone.segments.length;
    const handle = port.play('ringtone', { loop: true });
    expect(fake.sources.length).toBe(perCycle);

    // Advance one full cycle -> second ring cycle fires.
    clock.advance(cycleMs - 1);
    expect(fake.sources.length).toBe(perCycle);
    clock.advance(1);
    expect(fake.sources.length).toBe(perCycle * 2);
    expect(handle.positionMs).toBe(cycleMs);

    // Pause mid-burst (200ms into cycle 2): immediately stops audio & cancels loop timer.
    clock.advance(200);
    handle.pause();
    expect(handle.positionMs).toBe(cycleMs + 200);
    expect(clock.pendingCount).toBe(0);
    for (const src of fake.sources) expect(fake.immediateStops(src)).toBe(1);

    // Advance 10 seconds while paused: silent and frozen.
    const countAtPause = fake.sources.length;
    clock.advance(10_000);
    expect(handle.positionMs).toBe(cycleMs + 200);
    expect(fake.sources.length).toBe(countAtPause);

    // Resume mid-burst: immediately schedules remaining bursts of cycle 2, and schedules cycle 3 after (cycleMs - 200)ms.
    handle.resume();
    const afterResume = fake.sources.length;
    expect(afterResume).toBeGreaterThan(countAtPause);

    clock.advance(cycleMs - 201);
    expect(fake.sources.length).toBe(afterResume);
    clock.advance(1);
    expect(fake.sources.length).toBe(afterResume + perCycle);
    expect(handle.positionMs).toBe(cycleMs * 2);

    // Pause during the silent gap (1500ms into cycle 3), then resume -> next cycle fires after (cycleMs - 1500)ms.
    clock.advance(1500);
    handle.pause();
    const countAtGapPause = fake.sources.length;
    clock.advance(5000);
    expect(fake.sources.length).toBe(countAtGapPause);

    handle.resume();
    expect(fake.sources.length).toBe(countAtGapPause);
    clock.advance(cycleMs - 1500);
    expect(fake.sources.length).toBe(countAtGapPause + perCycle);

    // Stop ends active sources & cancels loop timer forever.
    const countBeforeStop = fake.sources.length;
    handle.stop();
    expect(clock.pendingCount).toBe(0);
    for (const src of fake.sources) expect(fake.immediateStops(src)).toBe(1);
    clock.advance(cycleMs * 5);
    expect(fake.sources.length).toBe(countBeforeStop);

    port.dispose();
  });

  test('natural completion (onended) disconnects nodes and avoids redundant stop calls', () => {
    const clock = createFakeClock();
    const fake = createFakeAudioContext();
    const port = createWebAudioPort({ clock, createContext: fake.factory, gestureTarget: null });
    port.unlock();

    const handle = port.play('messagePing');
    expect(fake.sources.length).toBe(CUE_RECIPES.messagePing.segments.length);
    for (const src of fake.sources) src.onended?.();
    for (const node of fake.nodes) expect(node.disconnect).toHaveBeenCalledTimes(1);

    handle.stop();
    for (const src of fake.sources) expect(fake.immediateStops(src)).toBe(0);
    for (const node of fake.nodes) expect(node.disconnect).toHaveBeenCalledTimes(1);
    port.dispose();
  });

  test('concurrent handles stop independently and dispose() stops all active handles', () => {
    const clock = createFakeClock();
    const fake = createFakeAudioContext();
    const port = createWebAudioPort({ clock, createContext: fake.factory, gestureTarget: null });
    port.unlock();

    const ping = port.play('messagePing');
    const pingCount = fake.sources.length;
    const vibe = port.play('phoneVibrate');
    const ring = port.play('ringtone', { loop: true });

    ping.stop();
    expect(fake.sources.slice(0, pingCount).every((s) => fake.immediateStops(s) === 1)).toBe(true);
    expect(fake.sources.slice(pingCount).every((s) => fake.immediateStops(s) === 0)).toBe(true);

    port.dispose();
    expect(fake.sources.every((s) => fake.immediateStops(s) === 1)).toBe(true);
    expect(clock.pendingCount).toBe(0);
    // Already stopped by dispose; later calls are safe no-ops.
    vibe.resume();
    ring.resume();
  });
});

describe('createWebAudioPort error resilience', () => {
  test('swallows errors when factory returns null or throws, keeping silent handles functional', () => {
    const clock = createFakeClock();
    const nullPort = createWebAudioPort({ clock, createContext: () => null, gestureTarget: null });
    nullPort.unlock();
    const h1 = nullPort.play('ting');
    clock.advance(150);
    expect(h1.positionMs).toBe(150);
    h1.pause();
    clock.advance(150);
    expect(h1.positionMs).toBe(150);
    h1.resume();
    clock.advance(50);
    expect(h1.positionMs).toBe(200);
    h1.stop();
    nullPort.dispose();

    const throwPort = createWebAudioPort({
      clock,
      createContext: () => {
        throw new Error('blocked');
      },
      gestureTarget: null,
    });
    expect(() => throwPort.unlock()).not.toThrow();
    const h2 = throwPort.play('frozenThud');
    clock.advance(100);
    expect(h2.positionMs).toBe(100);
    h2.stop();
    throwPort.dispose();
  });

  test('swallows synchronous throw and asynchronous rejection from ctx.resume()', async () => {
    const clock = createFakeClock();

    const syncThrow = createFakeAudioContext({
      state: 'suspended',
      resume: () => {
        throw new Error('resume sync throw');
      },
    });
    const p1 = createWebAudioPort({ clock, createContext: syncThrow.factory, gestureTarget: null });
    expect(() => p1.unlock()).not.toThrow();
    const h1 = p1.play('ting');
    expect(syncThrow.sources).toHaveLength(0);
    clock.advance(100);
    expect(h1.positionMs).toBe(100);
    p1.dispose();

    const asyncReject = createFakeAudioContext({
      state: 'suspended',
      resume: () => Promise.reject(new Error('autoplay denied')),
    });
    const p2 = createWebAudioPort({ clock, createContext: asyncReject.factory, gestureTarget: null });
    p2.unlock();
    const h2 = p2.play('ringtone', { loop: true });
    // Flush the rejected resume() promise; must not trigger unhandled rejection and must silence future output.
    await Promise.resolve();
    await Promise.resolve();
    expect(clock.pendingCount).toBe(0);
    const sourcesAfterRejection = asyncReject.sources.length;
    for (const s of asyncReject.sources) expect(asyncReject.immediateStops(s)).toBe(1);
    const h3 = p2.play('ting');
    expect(asyncReject.sources.length).toBe(sourcesAfterRejection);
    clock.advance(250);
    expect(h2.positionMs).toBe(250);
    expect(h3.positionMs).toBe(250);
    p2.dispose();
  });

  test('never throws out of play() or resume() if AudioContext node creation fails', () => {
    const clock = createFakeClock();
    const broken = createFakeAudioContext({ throwOnCreateOscillator: true });
    const port = createWebAudioPort({ clock, createContext: broken.factory, gestureTarget: null });
    port.unlock();

    let handle!: ReturnType<typeof port.play>;
    expect(() => {
      handle = port.play('ting');
    }).not.toThrow();
    clock.advance(120);
    expect(handle.positionMs).toBe(120);
    expect(() => handle.pause()).not.toThrow();
    clock.advance(300);
    expect(handle.positionMs).toBe(120);
    expect(() => handle.resume()).not.toThrow();
    clock.advance(80);
    expect(handle.positionMs).toBe(200);
    expect(() => handle.stop()).not.toThrow();
    port.dispose();
  });

  test('treats a closed AudioContext as silent without calling resume()', () => {
    const clock = createFakeClock();
    const closed = createFakeAudioContext({ state: 'closed' });
    const port = createWebAudioPort({ clock, createContext: closed.factory, gestureTarget: null });
    port.unlock();
    expect(closed.ctx.resume).not.toHaveBeenCalled();

    const handle = port.play('ting');
    expect(closed.sources).toHaveLength(0);
    clock.advance(200);
    expect(handle.positionMs).toBe(200);
    handle.stop();
    port.dispose();
  });
});
