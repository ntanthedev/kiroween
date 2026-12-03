import { describe, expect, it } from 'vitest';
import { LIGHT_MODES, lightModeFor, type LightMode } from './lightModes';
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
