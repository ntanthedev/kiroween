// Feature: investigation-room, Property 2: Diagonal movement is not faster than straight movement
//
// **Validates: Requirements 8.2**
//
// For every two-key diagonal against each single key, for generated yaws and
// frame deltas, with no collision contact: the diagonal displacement is no
// longer than the straight one, and in fact equal to WALK_SPEED * delta.
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { walkDisplacement } from '../movement';
import { WALK_SPEED } from '../room/layout';

const DIAGONALS: ReadonlyArray<readonly string[]> = [
  ['KeyW', 'KeyA'],
  ['KeyW', 'KeyD'],
  ['KeyS', 'KeyA'],
  ['KeyS', 'KeyD'],
];
const SINGLES = ['KeyW', 'KeyA', 'KeyS', 'KeyD'] as const;

const length = (v: { x: number; z: number }) => Math.hypot(v.x, v.z);

describe('Property 2: diagonal speed', () => {
  test.prop(
    [
      fc.constantFrom(...DIAGONALS),
      fc.constantFrom(...SINGLES),
      fc.double({ min: 0, max: 360, noNaN: true }),
      fc.double({ min: 0.001, max: 0.1, noNaN: true }),
    ],
    { numRuns: 300 },
  )('a diagonal is not faster than a single key', (diagonal, single, yawDeg, deltaSec) => {
    const diagonalLength = length(walkDisplacement(diagonal, yawDeg, deltaSec));
    const singleLength = length(walkDisplacement([single], yawDeg, deltaSec));
    expect(diagonalLength).toBeLessThanOrEqual(singleLength + 1e-12);
    expect(diagonalLength).toBeCloseTo(WALK_SPEED * deltaSec, 9);
  });

  test.prop(
    [fc.subarray([...SINGLES]), fc.double({ min: 0, max: 360, noNaN: true }), fc.double({ min: 0.001, max: 0.1, noNaN: true })],
    { numRuns: 200 },
  )('no key set is faster than WALK_SPEED, and opposite keys cancel', (keys, yawDeg, deltaSec) => {
    const len = length(walkDisplacement(keys, yawDeg, deltaSec));
    expect(len).toBeLessThanOrEqual(WALK_SPEED * deltaSec + 1e-12);
    const opposed = keys.includes('KeyW') && keys.includes('KeyS') && keys.length === 2;
    if (opposed || keys.length === 0) expect(len).toBe(0);
  });
});
