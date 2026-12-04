// Feature: case-02-environment-art, Property 5: Motion Freeze Under pauseOpen || reduceEffects and Flash-Rate Ceiling
// Feature: case-02-environment-art, Property 6: 3D Catenary Yarn Sag and C2_SCARE_05 Recoil Continuity
//
// **Validates: Requirements 5.2, 5.3, 5.4, 5.7, 5.8, 6.4, 6.5, 7.3, 8.4**
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  bankersLampDipFactor,
  catenaryYarnPoints,
  clockHandAngles,
  curtainGustOffset,
  dustMoteOffset,
  pendulumTheta,
  snappedYarnHalves,
  webcamLedIntensity,
  type Vec3Tuple,
} from './case02ArtMath';

/** Counts distinct upward strobe pulses crossing `threshold` across uniformly sampled series. */
function countUpwardCrossings(samples: readonly number[], threshold: number): number {
  let count = 0;
  for (let i = 1; i < samples.length; i += 1) {
    if (samples[i - 1]! < threshold && samples[i]! >= threshold) {
      count += 1;
    }
  }
  return count;
}

const pinArb = fc.tuple(
  fc.double({ min: -3.75, max: -3.68, noNaN: true }),
  fc.double({ min: 1.1, max: 1.95, noNaN: true }),
  fc.double({ min: -1.1, max: 0.1, noNaN: true }),
);

describe('case02ArtMath — Property 5 & Property 6', () => {
  test.prop(
    [
      fc.double({ min: 0, max: 3600, noNaN: true }),
      fc.double({ min: 0.001, max: 10, noNaN: true }),
      fc.double({ min: -0.2, max: 0.2, noNaN: true }),
      fc.integer({ min: 0, max: 63 }),
      fc.boolean(),
    ],
    { numRuns: 200 },
  )(
    'Property 5a: pendulumTheta, curtainGustOffset, and dustMoteOffset exhibit zero motion delta whenever pauseOpen || reduceEffects is true',
    (t0, dt, heldAngle, moteIdx, rewindSpin) => {
      // Reduce effects = true -> motionless zero
      const pRed0 = pendulumTheta({ elapsedSec: t0, pauseOpen: false, reduceEffects: true, rewindSpinActive: rewindSpin }, heldAngle);
      const pRed1 = pendulumTheta({ elapsedSec: t0 + dt, pauseOpen: false, reduceEffects: true, rewindSpinActive: rewindSpin }, heldAngle);
      expect(pRed0).toBe(0);
      expect(pRed1).toBe(0);

      // Pause open = true -> holds exact heldAngleRad with zero velocity
      const pPause0 = pendulumTheta({ elapsedSec: t0, pauseOpen: true, reduceEffects: false, rewindSpinActive: rewindSpin }, heldAngle);
      const pPause1 = pendulumTheta({ elapsedSec: t0 + dt, pauseOpen: true, reduceEffects: false, rewindSpinActive: rewindSpin }, heldAngle);
      expect(pPause0).toBe(heldAngle);
      expect(pPause1).toBe(heldAngle);

      // Curtain & dust motes freeze completely
      expect(curtainGustOffset(t0, true)).toBe(0);
      expect(curtainGustOffset(t0 + dt, true)).toBe(0);
      expect(dustMoteOffset(moteIdx, t0, true)).toEqual([0, 0, 0]);
      expect(dustMoteOffset(moteIdx, t0 + dt, true)).toEqual([0, 0, 0]);
    },
  );

  test.prop([fc.double({ min: -200, max: 2500, noNaN: true })], { numRuns: 150 })(
    'Property 5b: bankersLampDipFactor and webcamLedIntensity never exceed 3 flashes per 1,000 ms window and emit 0 strobes under reduceEffects (R8.4)',
    (windowStartMs) => {
      const stepMs = 10;
      const normalLed: number[] = [];
      const reducedLed: number[] = [];
      const normalLamp: number[] = [];
      const reducedLamp: number[] = [];

      for (let t = windowStartMs; t <= windowStartMs + 1000; t += stepMs) {
        normalLed.push(webcamLedIntensity(t, false));
        reducedLed.push(webcamLedIntensity(t, true));
        normalLamp.push(bankersLampDipFactor(t, false));
        reducedLamp.push(bankersLampDipFactor(t, true));
      }

      expect(countUpwardCrossings(normalLed, 0.75)).toBeLessThanOrEqual(3);
      // Under reduceEffects, peak stays <= 0.60 so sharp >0.75 strobe flashes are strictly 0
      expect(countUpwardCrossings(reducedLed, 0.75)).toBe(0);
      expect(countUpwardCrossings(normalLamp, 0.75)).toBeLessThanOrEqual(3);

      // Under reduceEffects, frame-to-frame derivative is gentle (no instant step > 0.05 per 10 ms)
      for (let i = 1; i < reducedLed.length; i += 1) {
        expect(Math.abs(reducedLed[i]! - reducedLed[i - 1]!)).toBeLessThanOrEqual(0.05);
        expect(Math.abs(reducedLamp[i]! - reducedLamp[i - 1]!)).toBeLessThanOrEqual(0.05);
      }
    },
  );

  test('Property 5c: pendulum spins backward during C2_SCARE_06 dial_rewind and clockHandAngles maps 20:45 -> 19:12 cleanly', () => {
    const a1 = pendulumTheta({ elapsedSec: 0.2, pauseOpen: false, reduceEffects: false, rewindSpinActive: true });
    const a2 = pendulumTheta({ elapsedSec: 0.6, pauseOpen: false, reduceEffects: false, rewindSpinActive: true });
    expect(a2).toBeLessThan(a1);

    const [h2045, m2045] = clockHandAngles(20 * 60 + 45);
    const [h1912, m1912] = clockHandAngles(19 * 60 + 12);
    expect(Number.isFinite(h2045)).toBe(true);
    expect(Number.isFinite(m2045)).toBe(true);
    expect(h2045).not.toBe(h1912);
    expect(m2045).not.toBe(m1912);
  });

  test.prop(
    [
      pinArb,
      pinArb,
      fc.double({ min: 0.005, max: 0.12, noNaN: true }),
      fc.integer({ min: 4, max: 24 }),
    ],
    { numRuns: 200 },
  )(
    'Property 6a: catenaryYarnPoints anchors exactly at (from, to) and sags strictly below the chord at all interior nodes',
    (from, to, sagMeters, segments) => {
      const pts = catenaryYarnPoints(from, to, sagMeters, segments);
      expect(pts).toHaveLength(segments + 1);
      expect(pts[0]).toEqual(from);
      expect(pts[segments]).toEqual(to);

      for (let k = 1; k < segments; k += 1) {
        const chordY = from[1] + (to[1] - from[1]) * (k / segments);
        expect(pts[k]![1]).toBeLessThan(chordY);
      }
    },
  );

  test.prop(
    [
      pinArb,
      pinArb.filter((p) => p[2] > -0.4),
      fc.double({ min: 0.05, max: 0.48, noNaN: true }),
      fc.double({ min: 0.52, max: 1.0, noNaN: true }),
    ],
    { numRuns: 150 },
  )(
    'Property 6b: snappedYarnHalves stays pinned at (from, to), keeps free tips disjoint, and droops monotonically lower as snapProgress01 grows',
    (fromRaw, toRaw, pEarly, pLate) => {
      // Ensure non-zero separation between the two article pushpins
      const from: Vec3Tuple = [fromRaw[0], fromRaw[1], -0.68];
      const to: Vec3Tuple = [toRaw[0], toRaw[1], -0.18];

      const early = snappedYarnHalves(from, to, pEarly);
      const late = snappedYarnHalves(from, to, pLate);

      expect(early.leftStrand[0]).toEqual(from);
      expect(early.rightStrand[0]).toEqual(to);
      expect(late.leftStrand[0]).toEqual(from);
      expect(late.rightStrand[0]).toEqual(to);

      const earlyLeftTip = early.leftStrand.at(-1)!;
      const earlyRightTip = early.rightStrand.at(-1)!;
      const lateLeftTip = late.leftStrand.at(-1)!;
      const lateRightTip = late.rightStrand.at(-1)!;

      // Disjoint parted gap between the two snapped free tips
      const tipGap = Math.hypot(
        lateLeftTip[0] - lateRightTip[0],
        lateLeftTip[1] - lateRightTip[1],
        lateLeftTip[2] - lateRightTip[2],
      );
      expect(tipGap).toBeGreaterThan(0.05);

      // Monotonic gravity droop in Y as snapProgress01 increases from pEarly -> pLate
      expect(lateLeftTip[1]).toBeLessThan(earlyLeftTip[1]);
      expect(lateRightTip[1]).toBeLessThan(earlyRightTip[1]);
    },
  );
});
