// Feature: case-02-rewind-and-notebook, Property 10: CASE02_SEAT_FRAMINGS room-bounds, seated eye-height, and 16:9 frustum visibility
//
// For every framing in `CASE02_SEAT_FRAMINGS`, `eye` lies strictly inside Margaret's
// walkable study bounds (`x in [-3.50, 3.50]`, `z in [-3.90, 3.90]`, `y === 1.18`),
// clear of every `CASE02_COLLISION_SET` desk/credenza AABB, and in `beat1`, `beat2`,
// and `decision` both `OBJ_04` `(-0.15, 1.05, -2.10)` and `OBJ_01` `(-1.10, 0.80, -2.05)`
// plus `PHONE` `(0.26, 0.79, -1.90)` and `CLOCK` `(-0.64, 0.82, -2.12)` project inside
// normalized device coordinates `ndcX in [-0.85, 0.85]`, `ndcY in [-0.85, 0.85]`
// with positive depth `cz > 0.7 m`.
//
// **Validates: Requirements R4.2, R4.3, R4.5**
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { CASE02_COLLISION_SET } from '../case02Layout';
import {
  CASE02_SEAT_DESK_ANCHORS,
  CASE02_SEAT_FRAMING_IDS,
  case02PoseFromFraming,
  projectCase02Ndc,
  SEATED_EYE_HEIGHT,
  stepCase02CameraGlide,
} from '../case02SeatFraming';

describe('Property 10: CASE02_SEAT_FRAMINGS room-bounds, seated eye-height, and 16:9 frustum visibility', () => {
  it('places all 7 seated framings inside walkable bounds at y = 1.18 m outside every furniture AABB', () => {
    for (const id of CASE02_SEAT_FRAMING_IDS) {
      const pose = case02PoseFromFraming(id);
      expect(pose.y).toBe(SEATED_EYE_HEIGHT);
      expect(pose.x).toBeGreaterThanOrEqual(-3.5);
      expect(pose.x).toBeLessThanOrEqual(3.5);
      expect(pose.z).toBeGreaterThanOrEqual(-3.9);
      expect(pose.z).toBeLessThanOrEqual(3.9);

      for (const box of CASE02_COLLISION_SET.boxes) {
        const insideBox =
          pose.x >= box.minX &&
          pose.x <= box.maxX &&
          pose.z >= box.minZ &&
          pose.z <= box.maxZ;
        expect(insideBox).toBe(false);
      }
    }
  });

  it('projects OBJ_04, OBJ_01, PHONE, and CLOCK comfortably inside [-0.85, +0.85] NDC with depth > 0.7 m in beat1, beat2, and decision', () => {
    for (const id of ['beat1', 'beat2', 'decision'] as const) {
      const pose = case02PoseFromFraming(id);
      for (const anchor of Object.values(CASE02_SEAT_DESK_ANCHORS)) {
        const { ndcX, ndcY, depth } = projectCase02Ndc(pose, anchor);
        expect(depth).toBeGreaterThan(0.7);
        expect(ndcX).toBeGreaterThanOrEqual(-0.85);
        expect(ndcX).toBeLessThanOrEqual(0.85);
        expect(ndcY).toBeGreaterThanOrEqual(-0.85);
        expect(ndcY).toBeLessThanOrEqual(0.85);
      }
    }
  });

  it('keeps interpolated glide poses between any pair of framings at y = 1.18 m and clear of every furniture collider', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...CASE02_SEAT_FRAMING_IDS),
        fc.constantFrom(...CASE02_SEAT_FRAMING_IDS),
        fc.double({ min: 0, max: 1.2, noNaN: true }),
        fc.boolean(),
        fc.boolean(),
        (fromId, toId, dt, reduceEffects, pauseOpen) => {
          const from = case02PoseFromFraming(fromId);
          const to = case02PoseFromFraming(toId);
          const mid = stepCase02CameraGlide(from, to, dt, reduceEffects, pauseOpen);

          if (pauseOpen || dt <= 0) {
            expect(mid).toBe(from);
          }
          expect(mid.y).toBeCloseTo(SEATED_EYE_HEIGHT, 8);
          expect(mid.x).toBeGreaterThanOrEqual(-3.5);
          expect(mid.x).toBeLessThanOrEqual(3.5);
          expect(mid.z).toBeGreaterThanOrEqual(-3.9);
          expect(mid.z).toBeLessThanOrEqual(3.9);

          for (const box of CASE02_COLLISION_SET.boxes) {
            const insideBox =
              mid.x >= box.minX &&
              mid.x <= box.maxX &&
              mid.z >= box.minZ &&
              mid.z <= box.maxZ;
            expect(insideBox).toBe(false);
          }
        },
      ),
      { numRuns: 150 },
    );
  });
});
