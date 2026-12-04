// Feature: case-02-rewind-and-notebook, Property 11: Pre-call study look consistency, $48,500 receipt disappearance, and monotonic alertMix ease-down
//
// For any ACT3/ACT4 state from `cut` onward, `receiptsVisible` is `false`; WebGL
// light count never exceeds `4` PointLights + `1` AmbientLight (`0` SpotLights);
// and once `chosenPov` is `'BOOKMARKED_SUPPORT'` or `'CALL_EMILY'` (or in `'ACT4'`),
// `stepCase02AlertMix` is monotonically non-increasing (`next <= prev`), frozen
// (`next === prev`) while `pauseOpen === true`, and reaches `0` within `1000 ms`
// with `monitorTexture === 'calmGuide1914'`.
//
// **Validates: Requirements R3.2, R3.4, R4.2, R4.4, R10.2, R10.3, R10.4**
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  advanceCase02Act3,
  CASE02_POV_CHOICES,
  dispatchCase02,
  type Case02State,
} from '../../../engine/case02';
import {
  reachCase02Act3Beat1,
  reachCase02Act3Decision,
  reachCase02Act3Outcome,
  reachCase02Act4,
} from '../../../engine/case02/__fixtures__/reach';
import {
  CASE02_SEQUENCE_ORDER,
  type Case02StepRef,
} from '../../../presentation/case02';
import {
  case02InterpolateLights,
  case02StudyLookFor,
  stepCase02AlertMix,
} from '../case02FlashbackLook';

const act3Or4StateArb: fc.Arbitrary<Case02State> = fc.oneof(
  fc.constant(reachCase02Act3Beat1()),
  fc.constant(dispatchCase02(reachCase02Act3Beat1(), advanceCase02Act3()).state),
  fc.constant(reachCase02Act3Decision(true)),
  fc.constantFrom(...CASE02_POV_CHOICES).map((c) => reachCase02Act3Outcome(c)),
  fc.constantFrom(...CASE02_POV_CHOICES).map((c) => reachCase02Act4({ choice: c })),
);

const stepRefArb: fc.Arbitrary<Case02StepRef | null> = fc.oneof(
  fc.constant(null),
  fc.record({
    kind: fc.constantFrom(...CASE02_SEQUENCE_ORDER),
    index: fc.integer({ min: 0, max: 5 }),
    status: fc.constantFrom('running' as const, 'held' as const, 'done' as const),
  }),
);

describe('Property 11: Pre-call study look consistency, receipt disappearance, and monotonic alertMix ease-down', () => {
  it('hides $48,500 receipts across every ACT3/ACT4 state and enforces 4 PointLights + 0 SpotLights', () => {
    fc.assert(
      fc.property(
        act3Or4StateArb,
        stepRefArb,
        fc.double({ min: 0, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 4200, noNaN: true }),
        fc.boolean(),
        (state, stepRef, mix, rewindMs, reduceEffects) => {
          const look = case02StudyLookFor(state, stepRef);
          expect(look.receiptsVisible).toBe(false);

          const lights = case02InterpolateLights(look, mix, rewindMs, reduceEffects);
          expect(lights.pointLightCount).toBe(4);
          expect(lights.spotLightCount).toBe(0);
        },
      ),
      { numRuns: 150 },
    );
  });

  it('eases alertMix monotonically to 0 within 1000 ms of unpaused time on BOOKMARKED_SUPPORT / CALL_EMILY with zero change while paused', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('BOOKMARKED_SUPPORT' as const, 'CALL_EMILY' as const),
        fc.boolean(),
        fc.array(
          fc.record({
            deltaS: fc.double({ min: 0.005, max: 0.25, noNaN: true }),
            paused: fc.boolean(),
          }),
          { minLength: 1, maxLength: 30 },
        ),
        (choice, reduceEffects, frames) => {
          const look = case02StudyLookFor(reachCase02Act3Outcome(choice), null);
          expect(look.targetAlertMix).toBe(0);
          expect(look.monitorTexture).toBe('calmGuide1914');

          let mix = 1;
          let unpausedTotalS = 0;

          for (const frame of frames) {
            const next = stepCase02AlertMix(
              mix,
              look.targetAlertMix,
              frame.deltaS,
              reduceEffects,
              frame.paused,
            );
            if (frame.paused) {
              expect(next).toBe(mix);
            } else {
              expect(next).toBeLessThanOrEqual(mix);
              unpausedTotalS += frame.deltaS;
            }
            expect(next).toBeGreaterThanOrEqual(0);
            expect(next).toBeLessThanOrEqual(1);
            mix = next;
          }

          if (unpausedTotalS >= 1.0001) {
            expect(mix).toBe(0);
          }
        },
      ),
      { numRuns: 150 },
    );
  });
});
