import { describe, expect, test } from 'vitest';
import {
  CASE02_FRAMING_EASE_MS,
  CASE02_SEAT_FRAMING_IDS,
  CASE02_SEAT_FRAMINGS,
  case02PoseFromFraming,
  SEATED_EYE_HEIGHT,
  stepCase02CameraGlide,
} from './case02SeatFraming';

describe('case02SeatFraming (case-02-rewind-and-notebook/5.1)', () => {
  test('defines all 7 seated framings at SEATED_EYE_HEIGHT = 1.18 m', () => {
    expect(SEATED_EYE_HEIGHT).toBe(1.18);
    expect(CASE02_FRAMING_EASE_MS).toBe(800);
    expect(CASE02_SEAT_FRAMING_IDS).toHaveLength(7);

    for (const id of CASE02_SEAT_FRAMING_IDS) {
      const pose = case02PoseFromFraming(id);
      expect(pose).toBe(CASE02_SEAT_FRAMINGS[id]);
      expect(pose.y).toBe(1.18);
    }
  });

  test('stepCase02CameraGlide freezes completely while pauseOpen is true and converges smoothly when unpaused', () => {
    const start = case02PoseFromFraming('beat1');
    const goal = case02PoseFromFraming('outcomeEmily');

    expect(stepCase02CameraGlide(start, goal, 0.5, false, true)).toBe(start);
    expect(stepCase02CameraGlide(start, goal, 0.5, true, true)).toBe(start);

    let cur = start;
    for (let i = 0; i < 20; i += 1) {
      cur = stepCase02CameraGlide(cur, goal, 0.1, false, false);
    }
    expect(cur.x).toBeCloseTo(goal.x, 3);
    expect(cur.z).toBeCloseTo(goal.z, 3);
    expect(cur.yawDeg).toBeCloseTo(goal.yawDeg, 2);
    expect(cur.pitchDeg).toBeCloseTo(goal.pitchDeg, 2);

    // Reduced mode reaches exact target in 800 ms.
    expect(stepCase02CameraGlide(start, goal, 0.8, true, false)).toEqual(goal);
  });
});
