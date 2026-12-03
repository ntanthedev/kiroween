import { describe, expect, test } from 'vitest';
import { PHASES } from '../engine';
import { cameraOwner } from './cameraOwner';

describe('cameraOwner', () => {
  const expected = {
    START_MENU: 'none',
    CASE_SELECT: 'none',
    CASE_BRIEFING: 'none',
    ACT1: 'player',
    ACT2: 'player',
    ACT3: 'rewind',
    ACT4: 'none',
  } as const;

  test.each(PHASES.map((p) => [p] as const))('%s has one owner', (phase) => {
    expect(cameraOwner(phase)).toBe(expected[phase as keyof typeof expected]);
  });

  test('every Phase is mapped', () => {
    expect(Object.keys(expected).sort()).toEqual([...PHASES].sort());
  });

  test('ACT1 and ACT2 share the player owner so the pose is kept across the board', () => {
    expect(cameraOwner('ACT1')).toBe(cameraOwner('ACT2'));
  });
});
