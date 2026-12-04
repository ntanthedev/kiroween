import { describe, expect, it } from 'vitest';
import { advanceBeat, confirmTestDeposit } from '../../engine';
import { createHarness } from '../../presentation/__fixtures__/harness';
import { variantOf } from '../../presentation/effects';
import { SEQUENCES } from '../../presentation/sequences';
import {
  AUX_LIGHT_MODES,
  FROZEN_AT_MS,
  LIGHT_MODES,
  MIN_REDUCED_LIGHT_FADE_MS,
  RELIGHT_AT_MS,
  flashbackLightStateFor,
  lightFadeDurationMs,
  lightLevelAt,
  lightModeFor,
  type LightMode,
} from './lightModes';
import { roomLookFor, type Beat3StepId, type RewindStepId, type RoomLook } from './roomLook';

const channel = (hex: string, index: 0 | 1 | 2): number => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
const RANK: Record<LightMode, number> = { dark: 0, warmDim: 1, coldRed: 2 };

describe('lightModeFor', () => {
  it('gives one mode per light value, and none for the Present lights', () => {
    expect(lightModeFor('dark')).toBe('dark');
    expect(lightModeFor('warmDim')).toBe('warmDim');
    expect(lightModeFor('coldRed')).toBe('coldRed');
    expect(lightModeFor('present')).toBeNull();
  });
});

describe('LIGHT_MODES', () => {
  it('has exactly the three modes', () => {
    expect(Object.keys(LIGHT_MODES).sort()).toEqual(['coldRed', 'dark', 'warmDim']);
  });

  it('is dark in dark and lit enough to read the Desk in the other two', () => {
    expect(LIGHT_MODES.dark.point.intensity).toBe(0);
    expect(LIGHT_MODES.dark.ambient.intensity).toBeLessThan(0.1);
    for (const mode of ['warmDim', 'coldRed'] as const) {
      expect(LIGHT_MODES[mode].ambient.intensity, mode).toBeGreaterThanOrEqual(0.5);
      expect(LIGHT_MODES[mode].point.intensity, mode).toBeGreaterThanOrEqual(20);
    }
  });

  it('is warm yellow in warmDim and cold red in coldRed', () => {
    for (const hex of [LIGHT_MODES.warmDim.ambient.color, LIGHT_MODES.warmDim.point.color]) {
      expect(channel(hex, 0), hex).toBeGreaterThan(channel(hex, 2) + 60);
      expect(channel(hex, 1), hex).toBeGreaterThan(channel(hex, 2) + 40);
    }
    for (const hex of [LIGHT_MODES.coldRed.ambient.color, LIGHT_MODES.coldRed.point.color]) {
      expect(channel(hex, 0), hex).toBeGreaterThan(channel(hex, 1) * 3);
      expect(channel(hex, 0), hex).toBeGreaterThan(channel(hex, 2) * 2);
    }
  });
});

describe('lights along the Flashback', () => {
  it('is coldRed only from Beat 3 frozen onward, over every input', () => {
    let coldReds = 0;
    for (const phase of ['ACT3', 'ACT4'] as const) {
      for (const beat of [1, 2, 3, 4] as const) {
        for (const outcome of [null, 'bad', 'neutral', 'best'] as const) {
          for (const rewindStep of [null, 'cut', 'switch', 'relight', 'done'] as const) {
            for (const beat3Step of [null, 'intro', 'frozen', 'gone', 'explanation'] as const) {
              const look = roomLookFor({ phase, beat, outcome, rewindStep, beat3Step });
              if (lightModeFor(look.lights) !== 'coldRed') continue;
              coldReds += 1;
              const label = JSON.stringify({ phase, beat, outcome, rewindStep, beat3Step });
              const frozen = beat3Step === 'frozen' || beat3Step === 'gone' || beat3Step === 'explanation';
              const allowed = phase === 'ACT4' || outcome !== null || beat === 4 || (beat === 3 && frozen);
              expect(allowed, label).toBe(true);
            }
          }
        }
      }
    }
    expect(coldReds).toBeGreaterThan(0);
  });

  it('is never coldRed in Beats 1 and 2 or in Beat 3 before frozen', () => {
    for (const beat of [1, 2] as const) {
      for (const beat3Step of [null, 'intro', 'frozen'] as const) {
        const look = roomLookFor({ phase: 'ACT3', beat, outcome: null, rewindStep: 'done', beat3Step });
        expect(lightModeFor(look.lights), `beat ${beat} ${String(beat3Step)}`).toBe('warmDim');
      }
    }
    for (const beat3Step of [null, 'intro'] as const) {
      const look = roomLookFor({ phase: 'ACT3', beat: 3, outcome: null, rewindStep: 'done', beat3Step });
      expect(lightModeFor(look.lights)).toBe('warmDim');
    }
    for (const beat3Step of ['frozen', 'gone', 'explanation'] as const) {
      const look = roomLookFor({ phase: 'ACT3', beat: 3, outcome: null, rewindStep: 'done', beat3Step });
      expect(lightModeFor(look.lights)).toBe('coldRed');
    }
  });

  it('applies each mode at the step that sets it: cut dark, relight warmDim, Beat 3 frozen coldRed', () => {
    const at = (rewindStep: RewindStepId | null, beat: 1 | 2 | 3 | 4 = 1, beat3Step: Beat3StepId | null = null) =>
      lightModeFor(roomLookFor({ phase: 'ACT3', beat, outcome: null, rewindStep, beat3Step }).lights);
    expect(at(null)).toBeNull();
    expect(at('cut')).toBe('dark');
    expect(at('noise')).toBe('dark');
    expect(at('breath')).toBe('dark');
    expect(at('switch')).toBe('dark');
    expect(at('relight')).toBe('warmDim');
    expect(at('done', 2)).toBe('warmDim');
    expect(at('done', 3, 'intro')).toBe('warmDim');
    expect(at('done', 3, 'frozen')).toBe('coldRed');
    expect(at('done', 4)).toBe('coldRed');
  });

  it('never goes back from coldRed to warmDim along Beat 1 to the Consequence', () => {
    const progression: Parameters<typeof roomLookFor>[0][] = [
      ...(['cut', 'noise', 'breath', 'switch', 'relight', 'done'] as const).map((rewindStep) => ({
        phase: 'ACT3' as const,
        beat: 1 as const,
        outcome: null,
        rewindStep,
        beat3Step: null,
      })),
      { phase: 'ACT3', beat: 2, outcome: null, rewindStep: 'done', beat3Step: null },
      ...(['intro', 'frozen', 'gone', 'explanation'] as const).map((beat3Step) => ({
        phase: 'ACT3' as const,
        beat: 3 as const,
        outcome: null,
        rewindStep: 'done' as const,
        beat3Step,
      })),
      { phase: 'ACT3', beat: 4, outcome: null, rewindStep: 'done', beat3Step: null },
      { phase: 'ACT3', beat: 4, outcome: 'best', rewindStep: 'done', beat3Step: null },
      { phase: 'ACT4', beat: null, outcome: 'best', rewindStep: null, beat3Step: null },
    ];
    let previous = -1;
    for (const step of progression) {
      const look: RoomLook = roomLookFor(step);
      const mode = lightModeFor(look.lights);
      if (mode === null) throw new Error(`no mode at ${JSON.stringify(step)}`);
      expect(RANK[mode], JSON.stringify(step)).toBeGreaterThanOrEqual(previous);
      previous = RANK[mode];
    }
    expect(previous).toBe(RANK.coldRed);
  });
});

describe('lightFadeDurationMs', () => {
  it('takes its durations from the effect catalogue and keeps the reduced fade at least 500 ms', () => {
    expect(lightFadeDurationMs(false)).toBe(variantOf('rewindLightCut', false).fadeMs);
    expect(lightFadeDurationMs(false)).toBe(0);
    expect(lightFadeDurationMs(true)).toBe(variantOf('rewindLightCut', true).fadeMs);
    expect(lightFadeDurationMs(true)).toBeGreaterThanOrEqual(MIN_REDUCED_LIGHT_FADE_MS);
  });
});

describe('lightLevelAt', () => {
  const expectMonotone = (values: number[], label: string): void => {
    const direction = values[values.length - 1] - values[0];
    for (let i = 1; i < values.length; i += 1) {
      if (direction >= 0) {
        expect(values[i], `${label} step ${i}`).toBeGreaterThanOrEqual(values[i - 1]);
      } else {
        expect(values[i], `${label} step ${i}`).toBeLessThanOrEqual(values[i - 1]);
      }
    }
  };

  it.each([
    ['dark', 'warmDim'],
    ['warmDim', 'coldRed'],
    ['dark', 'coldRed'],
  ] as const)('interpolates %s -> %s monotonically across primary and auxiliary lights', (from, to) => {
    const duration = 600;
    const samples = [0, 75, 150, 300, 450, 525, 600].map((ms) => lightLevelAt(from, to, ms, duration));

    // Endpoints match the mode tables verbatim.
    expect(samples[0].progress).toBe(0);
    expect(samples[0].ambient).toEqual(LIGHT_MODES[from].ambient);
    expect(samples[0].point).toEqual(LIGHT_MODES[from].point);
    expect(samples[0].aux).toEqual(AUX_LIGHT_MODES[from]);

    const last = samples[samples.length - 1];
    expect(last.progress).toBe(1);
    expect(last.ambient).toEqual(LIGHT_MODES[to].ambient);
    expect(last.point).toEqual(LIGHT_MODES[to].point);
    expect(last.aux).toEqual(AUX_LIGHT_MODES[to]);

    // Every primary and auxiliary scalar and color channel moves monotonically.
    expectMonotone(samples.map((s) => s.progress), `${from}->${to} progress`);
    expectMonotone(samples.map((s) => s.ambient.intensity), `${from}->${to} ambient.intensity`);
    expectMonotone(samples.map((s) => s.point.intensity), `${from}->${to} point.intensity`);
    expectMonotone(samples.map((s) => s.aux.tungstenFillIntensity), `${from}->${to} aux.tungstenFillIntensity`);
    expectMonotone(samples.map((s) => s.aux.coldRedKeyIntensity), `${from}->${to} aux.coldRedKeyIntensity`);
    expectMonotone(samples.map((s) => s.aux.laptopSpillIntensity), `${from}->${to} aux.laptopSpillIntensity`);

    for (const c of [0, 1, 2] as const) {
      expectMonotone(samples.map((s) => channel(s.ambient.color, c)), `${from}->${to} ambient.color[${c}]`);
      expectMonotone(samples.map((s) => channel(s.point.color, c)), `${from}->${to} point.color[${c}]`);
      expectMonotone(samples.map((s) => channel(s.aux.laptopSpillColor, c)), `${from}->${to} aux.laptopSpillColor[${c}]`);
      expectMonotone(samples.map((s) => channel(s.aux.fogColor, c)), `${from}->${to} aux.fogColor[${c}]`);
    }
  });

  it('reaches the exact midpoint at half the duration for primary and auxiliary lights', () => {
    const relightMid = lightLevelAt('dark', 'warmDim', 300, 600);
    expect(relightMid.progress).toBeCloseTo(0.5, 10);
    expect(relightMid.ambient.intensity).toBeCloseTo((0.05 + 0.7) / 2, 10);
    expect(relightMid.point.intensity).toBeCloseTo(11, 10);
    expect(relightMid.aux.tungstenFillIntensity).toBeCloseTo(1.6, 10);
    expect(relightMid.aux.coldRedKeyIntensity).toBe(0);
    expect(relightMid.aux.laptopSpillIntensity).toBeCloseTo(0.19, 10);

    const frozenMid = lightLevelAt('warmDim', 'coldRed', 300, 600);
    expect(frozenMid.progress).toBeCloseTo(0.5, 10);
    expect(frozenMid.ambient.intensity).toBeCloseTo((0.7 + 0.6) / 2, 10);
    expect(frozenMid.point.intensity).toBeCloseTo((22 + 24) / 2, 10);
    expect(frozenMid.aux.tungstenFillIntensity).toBeCloseTo(1.6, 10);
    expect(frozenMid.aux.coldRedKeyIntensity).toBeCloseTo(1.8, 10);
    expect(frozenMid.aux.laptopSpillIntensity).toBeCloseTo((0.38 + 0.65) / 2, 10);
  });

  it('switches immediately when duration is zero or from equals to, and clamps out-of-range elapsed values', () => {
    const instant = lightLevelAt('dark', 'warmDim', 0, 0);
    expect(instant.progress).toBe(1);
    expect(instant.ambient).toEqual(LIGHT_MODES.warmDim.ambient);
    expect(instant.aux).toEqual(AUX_LIGHT_MODES.warmDim);

    const same = lightLevelAt('coldRed', 'coldRed', 100, 600);
    expect(same.progress).toBe(1);
    expect(same.ambient).toEqual(LIGHT_MODES.coldRed.ambient);

    expect(lightLevelAt('dark', 'warmDim', -50, 600).progress).toBe(0);
    expect(lightLevelAt('dark', 'warmDim', Number.NaN, 600).progress).toBe(0);
    expect(lightLevelAt('dark', 'warmDim', 1200, 600).progress).toBe(1);
    expect(lightLevelAt('dark', 'warmDim', 100, Number.NaN).progress).toBe(1);
  });
});

describe('flashbackLightStateFor', () => {
  it('starts both full and reduced transitions at the exact SEQUENCES trigger steps', () => {
    const relightStep = SEQUENCES.rewind.steps.find((s) => s.id === 'relight');
    const frozenStep = SEQUENCES.beat3.steps.find((s) => s.id === 'frozen');
    expect(RELIGHT_AT_MS).toBe(relightStep?.atMs);
    expect(FROZEN_AT_MS).toBe(frozenStep?.atMs);

    // At relight (2800 ms): full jumps to warmDim; reduced begins at dark and reaches warmDim at 2800 + 600.
    expect(flashbackLightStateFor('warmDim', 'rewind', RELIGHT_AT_MS, false).progress).toBe(1);
    expect(flashbackLightStateFor('warmDim', 'rewind', RELIGHT_AT_MS, true).progress).toBe(0);
    expect(flashbackLightStateFor('warmDim', 'rewind', RELIGHT_AT_MS + 300, true).progress).toBeCloseTo(0.5, 10);
    expect(flashbackLightStateFor('warmDim', 'rewind', RELIGHT_AT_MS + 600, true).progress).toBe(1);

    // At Beat 3 frozen (2200 ms): full jumps to coldRed; reduced begins at warmDim and reaches coldRed at 2200 + 600.
    expect(flashbackLightStateFor('coldRed', 'beat3', FROZEN_AT_MS, false).progress).toBe(1);
    expect(flashbackLightStateFor('coldRed', 'beat3', FROZEN_AT_MS, true).progress).toBe(0);
    expect(flashbackLightStateFor('coldRed', 'beat3', FROZEN_AT_MS + 300, true).progress).toBeCloseTo(0.5, 10);
    expect(flashbackLightStateFor('coldRed', 'beat3', FROZEN_AT_MS + 600, true).progress).toBe(1);

    // Outside those trigger sequences (or on adoption where kind is null), the mode is steady immediately.
    expect(flashbackLightStateFor('warmDim', null, 0, true).progress).toBe(1);
    expect(flashbackLightStateFor('coldRed', 'beat4', 0, true).progress).toBe(1);
    expect(flashbackLightStateFor('dark', 'rewind', 1600, true).progress).toBe(1);
  });

  it('freezes the reduced relight and Beat 3 frozen fades while presentationClock is held on pause', () => {
    const h = createHarness({ start: 'ACT2' });
    const clock = h.controller.presentationClock;
    const readLight = (mode: LightMode) =>
      flashbackLightStateFor(mode, clock.current()?.kind ?? null, clock.elapsedMs(), true);

    // Rewind -> relight at 2800 ms, advance 240 ms into the 600 ms fade.
    h.reconstruct();
    h.advance(RELIGHT_AT_MS + 240);
    const heldRelight = readLight('warmDim');
    expect(heldRelight.progress).toBeCloseTo(240 / 600, 10);

    // Pause holds the fade level however far real time advances.
    h.openPause();
    h.advance(5000);
    expect(readLight('warmDim')).toEqual(heldRelight);

    // Resume completes the remaining 360 ms cleanly.
    h.closePause();
    h.advance(360);
    expect(readLight('warmDim').progress).toBe(1);
    expect(readLight('warmDim').aux).toEqual(AUX_LIGHT_MODES.warmDim);

    // Move forward to Beat 3 and repeat the pause check across Beat 3 frozen.
    h.advance(2000);
    h.store.dispatch(confirmTestDeposit());
    h.advance(1000);
    h.store.dispatch(advanceBeat()); // Beat 2
    h.advance(5000);
    h.store.dispatch(advanceBeat()); // Beat 3
    h.advance(FROZEN_AT_MS + 180);

    const heldFrozen = readLight('coldRed');
    expect(heldFrozen.progress).toBeCloseTo(180 / 600, 10);
    expect(heldFrozen.aux.tungstenFillIntensity).toBeCloseTo(3.2 * 0.7, 10);
    expect(heldFrozen.aux.coldRedKeyIntensity).toBeCloseTo(3.6 * 0.3, 10);

    h.openPause();
    h.advance(10_000);
    expect(readLight('coldRed')).toEqual(heldFrozen);

    h.closePause();
    h.advance(420);
    expect(readLight('coldRed').progress).toBe(1);
    expect(readLight('coldRed').aux).toEqual(AUX_LIGHT_MODES.coldRed);

    h.dispose();
  });
});
