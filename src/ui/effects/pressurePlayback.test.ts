import { describe, expect, test } from 'vitest';
import { PRESSURE_OFF, type PressureState } from '../../interaction/presentationContract';
import { pressurePlayback } from './pressurePlayback';

const ON_ACT1: PressureState = { on: true, periodMs: 600 };
const ON_ACT3: PressureState = { on: true, periodMs: 450 };

describe('pressurePlayback', () => {
  test.each([
    { pressure: PRESSURE_OFF, pauseOpen: false, expected: 'off' },
    { pressure: PRESSURE_OFF, pauseOpen: true, expected: 'off' },
    { pressure: ON_ACT1, pauseOpen: false, expected: 'running' },
    { pressure: ON_ACT1, pauseOpen: true, expected: 'held' },
    { pressure: ON_ACT3, pauseOpen: false, expected: 'running' },
    { pressure: ON_ACT3, pauseOpen: true, expected: 'held' },
  ] as const)('pressure $pressure with pauseOpen $pauseOpen is $expected', ({ pressure, pauseOpen, expected }) => {
    expect(pressurePlayback(pressure, pauseOpen)).toBe(expected);
  });
});
