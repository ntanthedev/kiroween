// Feature: case-02-investigation-study, Property 4: Investigator Penlight channel isolation from Case #01 `flashlightState`
//
// **Validates: Requirements 1.6, 8.1, 8.2**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  getCase02PenlightOn,
  resetCase02Penlight,
  setCase02PenlightOn,
  subscribeCase02Penlight,
  toggleCase02Penlight,
} from '../../../interaction/case02PenlightState';
import {
  getFlashlightOn,
  resetFlashlight,
  setFlashlightOn,
  subscribeFlashlight,
  toggleFlashlight,
} from '../../../interaction/flashlightState';

type LightOp =
  | { readonly channel: 'case01'; readonly kind: 'toggle' }
  | { readonly channel: 'case01'; readonly kind: 'set'; readonly value: boolean }
  | { readonly channel: 'case01'; readonly kind: 'reset' }
  | { readonly channel: 'case02'; readonly kind: 'toggle' }
  | { readonly channel: 'case02'; readonly kind: 'set'; readonly value: boolean }
  | { readonly channel: 'case02'; readonly kind: 'reset' };

const opArb: fc.Arbitrary<LightOp> = fc.oneof(
  fc.constant({ channel: 'case01', kind: 'toggle' } as const),
  fc.boolean().map((value) => ({ channel: 'case01', kind: 'set', value }) as const),
  fc.constant({ channel: 'case01', kind: 'reset' } as const),
  fc.constant({ channel: 'case02', kind: 'toggle' } as const),
  fc.boolean().map((value) => ({ channel: 'case02', kind: 'set', value }) as const),
  fc.constant({ channel: 'case02', kind: 'reset' } as const),
);

describe('Property 4: Case #02 penlight store isolation from Case #01 flashlightState', () => {
  test.prop([fc.array(opArb, { minLength: 1, maxLength: 80 })], { numRuns: 150 })(
    'interleaved Case #01 and Case #02 operations never cross-mutate state or cross-notify listeners',
    (ops) => {
      resetFlashlight();
      resetCase02Penlight();

      let expectedC1: boolean = true;
      let expectedC2: boolean = true;
      let expectedC1Calls = 0;
      let expectedC2Calls = 0;
      let actualC1Calls = 0;
      let actualC2Calls = 0;

      const unsub1 = subscribeFlashlight(() => {
        actualC1Calls += 1;
      });
      const unsub2 = subscribeCase02Penlight(() => {
        actualC2Calls += 1;
      });

      try {
        for (const op of ops) {
          if (op.channel === 'case01') {
            const next: boolean =
              op.kind === 'toggle' ? !expectedC1 : op.kind === 'reset' ? true : op.value;
            if (!Object.is(next, expectedC1)) expectedC1Calls += 1;
            expectedC1 = next;

            if (op.kind === 'toggle') toggleFlashlight();
            else if (op.kind === 'reset') resetFlashlight();
            else setFlashlightOn(op.value);
          } else {
            const next: boolean =
              op.kind === 'toggle' ? !expectedC2 : op.kind === 'reset' ? true : op.value;
            if (!Object.is(next, expectedC2)) expectedC2Calls += 1;
            expectedC2 = next;

            if (op.kind === 'toggle') toggleCase02Penlight();
            else if (op.kind === 'reset') resetCase02Penlight();
            else setCase02PenlightOn(op.value);
          }

          expect(getFlashlightOn()).toBe(expectedC1);
          expect(getCase02PenlightOn()).toBe(expectedC2);
          expect(actualC1Calls).toBe(expectedC1Calls);
          expect(actualC2Calls).toBe(expectedC2Calls);
        }
      } finally {
        unsub1();
        unsub2();
      }
    },
  );
});
