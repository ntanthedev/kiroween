// Feature: case-02-rewind-and-notebook, Property 14: Inline 19:14 simulator immutability over primaryPovChoice and $48,500 dossier
//
// For any `'ACT4'` state and any sequence of `previewCase02DebriefChoice` toggles
// (`'CALL_POPUP'`, `'BOOKMARKED_SUPPORT'`, `'CALL_EMILY'`, `null`),
// `debrief.primaryChoice`, `debrief.summaryKeys`, `debrief.pillarReviews`,
// `debrief.historicalDisclaimerKey`, and `getCase02RunId(state)` remain bit-for-bit
// identical while `debrief.previewView` reflects only the active preview choice
// (and never lists `primaryChoice` among `alternativeChoices`).
//
// **Validates: Requirements R14.1, R14.2, R14.3**
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  CASE02_POV_CHOICES,
  createCase02Store,
  getCase02DebriefView,
  getCase02RunId,
  previewCase02DebriefChoice,
  type Case02PovChoice,
} from '../../../../engine/case02';
import { reachCase02Act4 } from '../../../../engine/case02/__fixtures__/reach';

const previewTargetArb: fc.Arbitrary<Case02PovChoice | null | 'BOGUS_CHOICE'> = fc.constantFrom(
  'CALL_POPUP',
  'BOOKMARKED_SUPPORT',
  'CALL_EMILY',
  null,
  'BOGUS_CHOICE',
);

describe('Property 14: Inline 19:14 simulator immutability over primaryPovChoice and $48,500 dossier', () => {
  it('preserves primaryChoice, summaryKeys, pillarReviews, historicalDisclaimerKey, and runId across arbitrary preview toggles', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...CASE02_POV_CHOICES),
        fc.boolean(),
        fc.boolean(),
        fc.array(previewTargetArb, { minLength: 1, maxLength: 20 }),
        (primaryChoice, h2Reversed, h3SupportedTrap, toggles) => {
          const store = createCase02Store(
            reachCase02Act4({ choice: primaryChoice, h2Reversed, h3SupportedTrap }),
          );

          const initialRunId = getCase02RunId(store.getState());
          const initialDebrief = getCase02DebriefView(store.getState())!;

          expect(initialDebrief.primaryChoice).toBe(primaryChoice);
          expect(
            initialDebrief.alternativeChoices.some((a) => a.choice === primaryChoice),
          ).toBe(false);
          expect(initialDebrief.alternativeChoices).toHaveLength(2);

          let expectedPreview: Case02PovChoice | null = null;

          for (const target of toggles) {
            store.dispatch(previewCase02DebriefChoice(target));
            if (target === null) {
              expectedPreview = null;
            } else if (
              (CASE02_POV_CHOICES as readonly string[]).includes(target) &&
              target !== primaryChoice
            ) {
              expectedPreview = target as Case02PovChoice;
            }

            const nowRunId = getCase02RunId(store.getState());
            const nowDebrief = getCase02DebriefView(store.getState())!;

            expect(nowRunId).toBe(initialRunId);
            expect(nowDebrief.primaryChoice).toBe(initialDebrief.primaryChoice);
            expect(nowDebrief.primaryLabelKey).toBe(initialDebrief.primaryLabelKey);
            expect(nowDebrief.primaryReactionKey).toBe(initialDebrief.primaryReactionKey);
            expect(nowDebrief.primaryExplanationKey).toBe(initialDebrief.primaryExplanationKey);
            expect(nowDebrief.summaryKeys).toEqual(initialDebrief.summaryKeys);
            expect(nowDebrief.pillarReviews).toEqual(initialDebrief.pillarReviews);
            expect(nowDebrief.historicalDisclaimerKey).toBe(
              initialDebrief.historicalDisclaimerKey,
            );
            expect(nowDebrief.previewChoice).toBe(expectedPreview);
            expect(nowDebrief.previewView?.choice ?? null).toBe(expectedPreview);
            expect(
              nowDebrief.alternativeChoices.some((a) => a.choice === primaryChoice),
            ).toBe(false);
          }
        },
      ),
      { numRuns: 150 },
    );
  });
});
