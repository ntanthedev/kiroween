// Feature: case-02-investigation-study, Property 2: Frame-rate-independent and normalized diagonal walking speed in Margaret's study
//
// **Validates: Requirements 6.3, 6.4**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { resolveMove } from '../../collision';
import { walkDisplacement } from '../../movement';
import { CASE02_COLLISION_SET, CASE02_PLAYER_RADIUS, CASE02_WALK_SPEED } from '../case02Layout';

const DIAGONALS: ReadonlyArray<readonly string[]> = [
  ['KeyW', 'KeyA'],
  ['KeyW', 'KeyD'],
  ['KeyS', 'KeyA'],
  ['KeyS', 'KeyD'],
];
const SINGLES: ReadonlyArray<readonly string[]> = [['KeyW'], ['KeyA'], ['KeyS'], ['KeyD']];

// Central parlor-foyer open plaza around (-0.8, 0.2) where any direction up to 0.75 m is completely unobstructed.
const OPEN_CENTER = { x: -0.8, z: 0.2 } as const;

describe('Property 2: normalized diagonal and frame-rate-independent speed in Margaret study', () => {
  test.prop(
    [
      fc.constantFrom(...DIAGONALS),
      fc.constantFrom(...SINGLES),
      fc.double({ min: 0, max: 360, noNaN: true }),
      fc.array(fc.double({ min: 0.004, max: 0.05, noNaN: true }), { minLength: 2, maxLength: 7 }),
    ],
    { numRuns: 150 },
  )(
    'unobstructed multi-frame subdivisions travel exact CASE02_WALK_SPEED * T for both straight and diagonal keys',
    (diagonal, single, yawDeg, deltas) => {
      const totalDuration = deltas.reduce((acc, dt) => acc + dt, 0);
      let posDiag: { x: number; z: number } = { x: OPEN_CENTER.x, z: OPEN_CENTER.z };
      let posSingle: { x: number; z: number } = { x: OPEN_CENTER.x, z: OPEN_CENTER.z };

      for (const dt of deltas) {
        posDiag = resolveMove(
          posDiag,
          walkDisplacement(diagonal, yawDeg, dt),
          CASE02_COLLISION_SET,
          CASE02_PLAYER_RADIUS,
        );
        posSingle = resolveMove(
          posSingle,
          walkDisplacement(single, yawDeg, dt),
          CASE02_COLLISION_SET,
          CASE02_PLAYER_RADIUS,
        );
      }

      const distDiag = Math.hypot(posDiag.x - OPEN_CENTER.x, posDiag.z - OPEN_CENTER.z);
      const distSingle = Math.hypot(posSingle.x - OPEN_CENTER.x, posSingle.z - OPEN_CENTER.z);
      const expectedDist = CASE02_WALK_SPEED * totalDuration;

      expect(distDiag).toBeCloseTo(expectedDist, 9);
      expect(distSingle).toBeCloseTo(expectedDist, 9);
      expect(distDiag).toBeLessThanOrEqual(distSingle + 1e-9);
    },
  );
});
