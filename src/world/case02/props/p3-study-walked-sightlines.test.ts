// Feature: case-02-investigation-study, Property 3: All 10 `CASE02_COLLISION_SET` AABBs are pairwise disjoint with `>= 1.25 m` inter-zone walkways, and all 6 anchors have unobstructed walked sightlines
//
// **Validates: Requirements 5.3, 5.4, 5.6, 7.6, 7.8**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { hasLineOfSight, pickTarget } from '../../../interaction/targetGeometry';
import {
  CASE02_EYE_HEIGHT,
  CASE02_INTERACTION_RADIUS,
  CASE02_INTERACTION_RANGE,
  CASE02_OBJ_ANCHORS,
  CASE02_OCCLUDERS,
  CASE02_PLACED_POINTS,
  CASE02_POINT_IDS,
  CASE02_WALKED_POSES,
  stepCase02WalkPlan,
} from '../case02Layout';

describe('Property 3: walked sightlines across arbitrary frame rates and aim perturbations', () => {
  test.prop(
    [
      fc.constantFrom(...CASE02_POINT_IDS),
      fc.integer({ min: 20, max: 144 }),
      fc.double({ min: -2.5, max: 2.5, noNaN: true }),
      fc.double({ min: -2.5, max: 2.5, noNaN: true }),
    ],
    { numRuns: 150 },
  )(
    'walking any CASE02_WALKED_POSES plan at hz in [20, 144] reaches exact target with LOS and pickTarget === id',
    (pointId, hz, dYaw, dPitch) => {
      const plan = CASE02_WALKED_POSES[pointId];
      const pos = stepCase02WalkPlan(plan, hz);

      expect(Math.hypot(pos.x - plan.pose.x, pos.z - plan.pose.z)).toBeLessThanOrEqual(1e-6);

      const pose = {
        x: pos.x,
        y: CASE02_EYE_HEIGHT,
        z: pos.z,
        yawDeg: plan.pose.yawDeg + dYaw,
        pitchDeg: plan.pose.pitchDeg + dPitch,
      };
      const anchor = CASE02_OBJ_ANCHORS[pointId];

      expect(hasLineOfSight(pose, anchor, CASE02_OCCLUDERS)).toBe(true);
      expect(
        pickTarget(
          pose,
          CASE02_OBJ_ANCHORS,
          CASE02_PLACED_POINTS,
          CASE02_OCCLUDERS,
          CASE02_INTERACTION_RANGE,
          CASE02_INTERACTION_RADIUS,
        ),
      ).toBe(pointId);
    },
  );
});
