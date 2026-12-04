// Feature: case-02-the-other-end, Property 16: 4-Pillar Epistemic Review determinism, hintCount independence, and all 12 pairs reachable
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case02PovChoiceArb } from '../__fixtures__/arbitraries';
import { reachCase02Act4, type ReachCase02Act4Options } from '../__fixtures__/reach';
import {
  CASE02_PILLAR_GRADES,
  CASE02_PILLAR_IDS,
  deriveCase02EpistemicFacts,
  getCase02DebriefView,
  getCase02PillarReview,
  type Case02PillarGrade,
  type Case02PillarId,
} from '../index';

describe('Property 16: 4-Pillar Epistemic Review determinism, hintCount independence, and all 12 pairs reachable', () => {
  test.prop(
    [
      case02PovChoiceArb,
      fc.integer({ min: 0, max: 3 }),
      fc.boolean(),
      fc.integer({ min: 0, max: 3 }),
      fc.boolean(),
      fc.integer({ min: 0, max: 3 }),
      fc.integer({ min: 0, max: 5 }),
      fc.integer({ min: 0, max: 5 }),
    ],
    { numRuns: 100 },
  )(
    'two runs with equal Case02EpistemicFacts yield identical pillarReviews regardless of hintCount',
    (choice, h1Wrong, h2Reversed, h2Wrong, h3SupportedTrap, h3Wrong, hintsA, hintsB) => {
      const base: ReachCase02Act4Options = {
        choice,
        h1Wrong,
        h2Reversed,
        h2Wrong,
        h3SupportedTrap,
        h3Wrong,
      };
      const runA = reachCase02Act4({ ...base, hintsInAct1: 0, hintsInAct2: 0 });
      const runB = reachCase02Act4({ ...base, hintsInAct1: hintsA, hintsInAct2: hintsB });

      expect(deriveCase02EpistemicFacts(runA.active)).toEqual(
        deriveCase02EpistemicFacts(runB.active),
      );
      const pillarsA = getCase02PillarReview(runA);
      const pillarsB = getCase02PillarReview(runB);
      expect(pillarsA).toHaveLength(4);
      expect(pillarsA).toEqual(pillarsB);
      expect(getCase02DebriefView(runA)?.pillarReviews).toEqual(pillarsA);
    },
  );

  it('proves all 12 (pillarId, tier) pairs are reachable via valid Case #02 action sequences and pillars.ts has zero scoreDelta', () => {
    const scenarios: readonly ReachCase02Act4Options[] = [
      // EXEMPLARY across all 4 pillars
      { choice: 'BOOKMARKED_SUPPORT', h1Wrong: 0, h2Reversed: false, h2Wrong: 0, h3SupportedTrap: false, h3Wrong: 0 },
      // VERIFIED on originVerification, sequenceReconstruction, sourceIndependence
      { choice: 'CALL_EMILY', h1Wrong: 1, h2Reversed: false, h2Wrong: 2, h3SupportedTrap: false, h3Wrong: 1 },
      // NEEDS_ATTENTION on sourceIndependence + VERIFIED on epistemicRestraint
      { choice: 'BOOKMARKED_SUPPORT', h3SupportedTrap: true },
      // NEEDS_ATTENTION on originVerification, sequenceReconstruction, epistemicRestraint
      { choice: 'CALL_POPUP', h2Reversed: true },
    ];

    const seen = new Set<`${Case02PillarId}:${Case02PillarGrade}`>();
    for (const opts of scenarios) {
      const state = reachCase02Act4(opts);
      for (const review of getCase02PillarReview(state)) {
        seen.add(`${review.pillarId}:${review.tier}`);
      }
    }

    for (const pillarId of CASE02_PILLAR_IDS) {
      for (const grade of CASE02_PILLAR_GRADES) {
        expect(seen.has(`${pillarId}:${grade}`), `${pillarId}:${grade}`).toBe(true);
      }
    }
    expect(seen.size).toBe(12);

    const pillarsCode = readFileSync(resolve(__dirname, '..', 'pillars.ts'), 'utf8').replace(
      /\/\/.*$/gm,
      '',
    );
    expect(pillarsCode).not.toMatch(/scoreDelta|CLUE_0|DED_0/);
  });
});
