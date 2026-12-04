import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createStore, getClockLabel, pressReconstruct, setLanguage, setReduceEffects, type EngineState } from '../../engine';
import { reachAct3, reachAllSolved } from '../../engine/__fixtures__/reach';
import { createInteractionChannel } from '../../interaction/channel';
import { en } from '../../locales/en';
import { vi as viText } from '../../locales/vi';
import { createFakeAudio } from '../../presentation/__fixtures__/FakeAudio';
import { createFakeClock } from '../../presentation/__fixtures__/FakeClock';
import { createPresentationController } from '../../presentation/controller';
import { SPIN_END_MS } from '../../presentation/rewindClock';
import { PresentationProvider } from './hooks';
import { SpinClock } from './SpinClock';

type RafStub = {
  flush: () => void;
  pendingCount: () => number;
  cancelSpy: ReturnType<typeof vi.fn<(id: number) => void>>;
  restore: () => void;
};

function stubRaf(): RafStub {
  let nextId = 1;
  const callbacks = new Map<number, FrameRequestCallback>();
  const origRaf = window.requestAnimationFrame;
  const origCaf = window.cancelAnimationFrame;
  const cancelSpy = vi.fn<(id: number) => void>((id) => {
    callbacks.delete(id);
  });
  window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
    const id = nextId++;
    callbacks.set(id, cb);
    return id;
  }) as typeof window.requestAnimationFrame;
  window.cancelAnimationFrame = cancelSpy as typeof window.cancelAnimationFrame;
  return {
    flush() {
      const batch = [...callbacks.entries()];
      callbacks.clear();
      for (const [, cb] of batch) cb(0);
    },
    pendingCount: () => callbacks.size,
    cancelSpy,
    restore() {
      callbacks.clear();
      window.requestAnimationFrame = origRaf;
      window.cancelAnimationFrame = origCaf;
    },
  };
}

function setUp(from: EngineState = reachAllSolved(), language: 'VI' | 'EN' = 'EN') {
  const store = createStore(from);
  const { channel, writers } = createInteractionChannel(store);
  const clock = createFakeClock();
  const controller = createPresentationController({
    store,
    contract: channel.presentationContract,
    pause: channel.pause,
    pressure: writers.pressure,
    step: writers.step,
    clock,
    audio: createFakeAudio(clock),
  });
  store.dispatch(setLanguage(language));
  return { store, channel, controller, clock };
}

type Setup = ReturnType<typeof setUp>;

function mount(setup: Setup) {
  return render(
    <PresentationProvider controller={setup.controller} store={setup.store} contract={setup.channel.presentationContract}>
      <SpinClock />
    </PresentationProvider>,
  );
}

function parseMinutes(hhmm: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (match === null) throw new Error(`Expected HH:MM, got "${hhmm}"`);
  return Number(match[1]) * 60 + Number(match[2]);
}

describe('SpinClock', () => {
  let raf: RafStub;

  beforeEach(() => {
    raf = stubRaf();
  });

  afterEach(() => {
    raf.restore();
  });

  test('starts at 23:40, counts down monotonically across rAF frames, and ends on getClockLabel', () => {
    const setup = setUp();
    mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));

    const node = screen.getByTestId('spin-clock');
    expect(node.getAttribute('data-variant')).toBe('full');
    expect(node.textContent).toBe('23:40');

    let previous = parseMinutes(node.textContent ?? '');
    const seen = new Set<string>([node.textContent ?? '']);
    for (let t = 20; t < SPIN_END_MS; t += 20) {
      act(() => {
        setup.clock.advance(20);
        raf.flush();
      });
      const label = node.textContent ?? '';
      const minutes = parseMinutes(label);
      expect(minutes).toBeLessThanOrEqual(previous);
      previous = minutes;
      seen.add(label);
    }
    expect(seen.size).toBeGreaterThan(100);
    expect(previous).toBeLessThan(parseMinutes('23:40'));

    // At SPIN_END_MS (3400 ms), rewind is still running until 4000 ms, and SpinClock falls back to getClockLabel.
    act(() => {
      setup.clock.advance(20);
      raf.flush();
    });
    const clockKey = getClockLabel(setup.store.getState())!;
    expect(node.textContent).toBe(en[clockKey as keyof typeof en]);
    expect(node.textContent).toBe('Oct 10');
    expect(raf.pendingCount()).toBe(0);

    // Language switch while on fallback updates immediately.
    act(() => setup.store.dispatch(setLanguage('VI')));
    expect(node.textContent).toBe(viText[clockKey as keyof typeof viText]);
  });

  test('under Reduce effects, starts at 23:40, never increases, and changes at most 3 times in any 1 s window', () => {
    const setup = setUp();
    setup.store.dispatch(setReduceEffects(true));
    mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));

    const node = screen.getByTestId('spin-clock');
    expect(node.getAttribute('data-variant')).toBe('reduced');
    expect(node.textContent).toBe('23:40');

    let previous = parseMinutes(node.textContent ?? '');
    let lastLabel = node.textContent ?? '';
    const changeTimes: number[] = [];

    for (let t = 10; t < SPIN_END_MS; t += 10) {
      act(() => {
        setup.clock.advance(10);
        raf.flush();
      });
      const label = node.textContent ?? '';
      const minutes = parseMinutes(label);
      expect(minutes).toBeLessThanOrEqual(previous);
      previous = minutes;
      if (label !== lastLabel) {
        changeTimes.push(t);
        lastLabel = label;
      }
    }

    expect(changeTimes.length).toBeGreaterThan(0);
    for (let start = 0; start < changeTimes.length; start += 1) {
      let count = 0;
      for (let end = start; end < changeTimes.length; end += 1) {
        if (changeTimes[end]! - changeTimes[start]! < 1000) count += 1;
      }
      expect(count).toBeLessThanOrEqual(3);
    }

    // Falls back to getClockLabel at SPIN_END_MS.
    act(() => {
      setup.clock.advance(10);
      raf.flush();
    });
    expect(node.textContent).toBe('Oct 10');
  });

  test('freezes while paused and resumes from the frozen time', () => {
    const setup = setUp();
    mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));

    act(() => {
      setup.clock.advance(400);
      raf.flush();
    });
    const node = screen.getByTestId('spin-clock');
    const atPause = node.textContent;
    expect(atPause).toBe('23:20');

    act(() => setup.controller.pause.open());
    // Advancing clock while paused must not change the displayed clock.
    act(() => {
      setup.clock.advance(10_000);
      raf.flush();
    });
    expect(node.textContent).toBe(atPause);

    // Resuming continues counting down from 400 ms presentation time.
    act(() => setup.controller.pause.close());
    act(() => {
      setup.clock.advance(200);
      raf.flush();
    });
    expect(node.textContent).toBe('23:10');
  });

  test('cancels requestAnimationFrame on unmount and does not schedule rAF outside rewind', () => {
    const adopted = setUp(reachAct3());
    const adoptedView = mount(adopted);
    expect(screen.getByTestId('spin-clock').textContent).toBe('Oct 10');
    expect(raf.pendingCount()).toBe(0);
    adoptedView.unmount();

    const setup = setUp();
    const view = mount(setup);
    act(() => setup.store.dispatch(pressReconstruct()));
    expect(raf.pendingCount()).toBe(1);
    view.unmount();
    expect(raf.cancelSpy).toHaveBeenCalled();
    expect(raf.pendingCount()).toBe(0);
  });
});
