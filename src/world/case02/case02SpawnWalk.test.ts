// Node spawn-walk and targeting sightline tests for all 6 Case #02 Interaction_Points
// at 60 Hz and 30 Hz, plus the straight KeyW approach window for OBJ_01 (R5.6, R6.3, R6.4, R7.6, R7.8).

import { describe, expect, test } from 'vitest';
import {
  distanceTo,
  forwardVector,
  hasLineOfSight,
  pickTarget,
} from '../../interaction/targetGeometry';
import { resolveMove } from '../collision';
import { walkDisplacement } from '../movement';
import {
  CASE02_COLLISION_SET,
  CASE02_EYE_HEIGHT,
  CASE02_INTERACTION_RADIUS,
  CASE02_INTERACTION_RANGE,
  CASE02_OBJ_ANCHORS,
  CASE02_OCCLUDERS,
  CASE02_PLACED_POINTS,
  CASE02_PLAYER_RADIUS,
  CASE02_POINT_IDS,
  CASE02_SPAWN_POINT,
  CASE02_WALKED_POSES,
  stepCase02WalkPlan,
} from './case02Layout';

describe('case02SpawnWalk walked poses and OBJ_01 straight-walk targeting', () => {
  test.each(CASE02_POINT_IDS)(
    '%s walked pose reaches exact stop at 60 Hz and 30 Hz with clear LOS and pickTarget === %s (R5.6, R7.6)',
    (id) => {
      const plan = CASE02_WALKED_POSES[id];
      const pos60 = stepCase02WalkPlan(plan, 60);
      const pos30 = stepCase02WalkPlan(plan, 30);

      expect(Math.hypot(pos60.x - plan.pose.x, pos60.z - plan.pose.z)).toBeLessThanOrEqual(1e-6);
      expect(Math.hypot(pos30.x - plan.pose.x, pos30.z - plan.pose.z)).toBeLessThanOrEqual(1e-6);
      expect(Math.hypot(pos60.x - pos30.x, pos60.z - pos30.z)).toBeLessThanOrEqual(1e-6);

      const walkedPose = {
        x: pos60.x,
        y: CASE02_EYE_HEIGHT,
        z: pos60.z,
        yawDeg: plan.pose.yawDeg,
        pitchDeg: plan.pose.pitchDeg,
      };
      const anchor = CASE02_OBJ_ANCHORS[id];
      const fwd = forwardVector(walkedPose.yawDeg, walkedPose.pitchDeg);
      const toX = anchor.x - walkedPose.x;
      const toY = anchor.y - walkedPose.y;
      const toZ = anchor.z - walkedPose.z;
      const along = toX * fwd.x + toY * fwd.y + toZ * fwd.z;
      const perp = Math.hypot(toX - along * fwd.x, toY - along * fwd.y, toZ - along * fwd.z);
      const sphereDist = distanceTo(walkedPose, anchor, CASE02_INTERACTION_RADIUS);

      expect(along).toBeGreaterThan(0);
      expect(perp).toBeLessThanOrEqual(CASE02_INTERACTION_RADIUS);
      expect(sphereDist).toBeLessThanOrEqual(CASE02_INTERACTION_RANGE);
      expect(hasLineOfSight(walkedPose, anchor, CASE02_OCCLUDERS)).toBe(true);
      expect(
        pickTarget(
          walkedPose,
          CASE02_OBJ_ANCHORS,
          CASE02_PLACED_POINTS,
          CASE02_OCCLUDERS,
          CASE02_INTERACTION_RANGE,
          CASE02_INTERACTION_RADIUS,
        ),
      ).toBe(id);
    },
  );

  test('straight KeyW walk from CASE02_SPAWN_POINT at spawn pitch -22° hits OBJ_01 across z in [0.18, -1.12] and stops at (-1.10, -1.35) (R7.8)', () => {
    let pos = { x: CASE02_SPAWN_POINT.x, z: CASE02_SPAWN_POINT.z };
    const hitZs: number[] = [];
    const hitTargets = new Set<string>();

    for (let frame = 0; frame < 400; frame++) {
      const pose = {
        x: pos.x,
        y: CASE02_EYE_HEIGHT,
        z: pos.z,
        yawDeg: CASE02_SPAWN_POINT.yawDeg,
        pitchDeg: CASE02_SPAWN_POINT.pitchDeg,
      };
      const target = pickTarget(
        pose,
        CASE02_OBJ_ANCHORS,
        CASE02_PLACED_POINTS,
        CASE02_OCCLUDERS,
        CASE02_INTERACTION_RANGE,
        CASE02_INTERACTION_RADIUS,
      );
      if (target !== null) {
        hitZs.push(pos.z);
        hitTargets.add(target);
      }

      const next = resolveMove(
        pos,
        walkDisplacement(['KeyW'], 180, 1 / 60),
        CASE02_COLLISION_SET,
        CASE02_PLAYER_RADIUS,
      );
      if (Math.hypot(next.x - pos.x, next.z - pos.z) < 1e-12) break;
      pos = next;
    }

    expect(pos.x).toBeCloseTo(-1.1, 9);
    expect(pos.z).toBeCloseTo(-1.35, 9);
    expect([...hitTargets]).toEqual(['OBJ_01']);
    expect(hitZs.length).toBe(40);
    expect(hitZs[0]!).toBeCloseTo(0.183333, 4);
    expect(hitZs[hitZs.length - 1]!).toBeCloseTo(-1.116667, 4);

    // At the (-1.10, -1.35) desk stop, tilting down across [-70°, -27°] targets OBJ_01 cleanly
    for (const pitchDeg of [-28, -38, -48, -60, -70]) {
      expect(
        pickTarget(
          { x: pos.x, y: CASE02_EYE_HEIGHT, z: pos.z, yawDeg: 180, pitchDeg },
          CASE02_OBJ_ANCHORS,
          CASE02_PLACED_POINTS,
          CASE02_OCCLUDERS,
          CASE02_INTERACTION_RANGE,
          CASE02_INTERACTION_RADIUS,
        ),
      ).toBe('OBJ_01');
    }
  });
});
