// Feature: case-02-rewind-and-notebook, Property 6: History-independent Case02ScreenRouter
//
// For any reachable `Case02State` in `'ACT3'` and any `Case02StepRef | null`:
// `case02ScreenFor(state, ref)` returns `'rewind'` iff `ref` is a `'running'` or
// `'held'` `'rewind'` step of the current `runId`; `case02ScreenFor(state, null)`
// equals `case02ScreenFor(state, adoptedCase02StepFor(state))` and is never
// `'rewind'`; and remounting React or adopting a late controller in `'ACT3'` shows
// the exact current beat/outcome without replaying `C2_SCARE_06` or blocking
// `DECISION` behind a second delay.
//
// **Validates: Requirements R1.5, R3.6, R3.7, R9.2**
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  advanceCase02Act3,
  CASE02_POV_CHOICES,
  dispatchCase02,
  getCase02Act3View,
  type Case02State,
} from '../../../engine/case02';
import {
  reachCase02Act3Beat1,
  reachCase02Act3Decision,
  reachCase02Act3Outcome,
} from '../../../engine/case02/__fixtures__/reach';
import { createCase02PresentationHarness } from '../__fixtures__/harness';
import type { Case02StepRef } from '../contract';
import { adoptedCase02StepFor, case02ScreenFor } from '../router';
import { CASE02_SEQUENCE_ORDER } from '../sequences';

const act3StateArb: fc.Arbitrary<Case02State> = fc.oneof(
  fc.constant(reachCase02Act3Beat1()),
  fc.constant(dispatchCase02(reachCase02Act3Beat1(), advanceCase02Act3()).state),
  fc.boolean().map((presented) => reachCase02Act3Decision(presented)),
  fc.constantFrom(...CASE02_POV_CHOICES).map((c) => reachCase02Act3Outcome(c)),
);

const stepRefArb: fc.Arbitrary<Case02StepRef | null> = fc.oneof(
  fc.constant(null),
  fc.record({
    kind: fc.constantFrom(...CASE02_SEQUENCE_ORDER),
    index: fc.integer({ min: 0, max: 5 }),
    status: fc.constantFrom('running' as const, 'held' as const, 'done' as const),
  }),
);

describe('Property 6: History-independent Case02ScreenRouter and remount/adoption idempotency', () => {
  it('routes rewind iff ref is running/held rewind and matches adoptedCase02StepFor when null', () => {
    fc.assert(
      fc.property(act3StateArb, stepRefArb, (state, ref) => {
        const screen = case02ScreenFor(state, ref);
        expect(screen).not.toBeNull();

        const isActiveRewind =
          ref !== null && ref.kind === 'rewind' && ref.status !== 'done';
        expect(screen?.kind === 'rewind').toBe(isActiveRewind);

        const adopted = adoptedCase02StepFor(state);
        expect(adopted).not.toBeNull();
        expect(adopted?.kind).not.toBe('rewind');
        expect(case02ScreenFor(state, null)).toEqual(case02ScreenFor(state, adopted));
        expect(case02ScreenFor(state, null)?.kind).not.toBe('rewind');
      }),
      { numRuns: 150 },
    );
  });

  it('late controller adoption over any ACT3 state never replays C2_SCARE_06 and immediately unlocks DECISION', () => {
    fc.assert(
      fc.property(act3StateArb, fc.integer({ min: 0, max: 5000 }), (state, extraMs) => {
        const h = createCase02PresentationHarness({ initialState: state });
        const view = getCase02Act3View(h.store.getState())!;
        h.clock.advance(extraMs);
        expect(h.audio.calls).toHaveLength(0);

        if (view.step === 'DECISION') {
          expect(h.controller.choiceGate.getSnapshot().choicesReady).toBe(true);
        }
        h.dispose();
      }),
      { numRuns: 100 },
    );
  });
});
