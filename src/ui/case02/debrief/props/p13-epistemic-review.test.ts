// Feature: case-02-rewind-and-notebook, Property 13: 4-Pillar Epistemic Review determinism and Case #01 scoring isolation
//
// For any completed Case #02 run reaching `'ACT4'`, `getCase02DebriefView(state).pillarReviews`
// contains exactly the four canonical pillars (`originVerification`,
// `sequenceReconstruction`, `sourceIndependence`, `epistemicRestraint`) with valid
// `'EXEMPLARY' | 'VERIFIED' | 'NEEDS_ATTENTION'` tiers and resolved `EN`/`VI` keys,
// renders zero numeric total score, and never imports or invokes Case #01 scoring modules.
//
// **Validates: Requirements R13.1, R13.2, R17.5**
import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { render, screen } from '@testing-library/react';
import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  CASE02_PILLAR_GRADES,
  CASE02_PILLAR_IDS,
  CASE02_POV_CHOICES,
  getCase02DebriefView,
} from '../../../../engine/case02';
import { reachCase02Act4 } from '../../../../engine/case02/__fixtures__/reach';
import { t } from '../../../../locales/ui';
import { Case02EpistemicReview } from '../Case02EpistemicReview';

describe('Property 13: 4-Pillar Epistemic Review determinism and Case #01 scoring isolation', () => {
  it('renders all 4 canonical pillars with valid tiers, non-empty EN/VI copy, and zero numeric total score across arbitrary run histories', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...CASE02_POV_CHOICES),
        fc.integer({ min: 0, max: 3 }),
        fc.boolean(),
        fc.integer({ min: 0, max: 3 }),
        fc.boolean(),
        fc.integer({ min: 0, max: 3 }),
        fc.integer({ min: 0, max: 3 }),
        fc.constantFrom('EN' as const, 'VI' as const),
        (
          choice,
          h1Wrong,
          h2Reversed,
          h2Wrong,
          h3SupportedTrap,
          h3Wrong,
          hintsInAct1,
          language,
        ) => {
          const stateA = reachCase02Act4({
            choice,
            h1Wrong,
            h2Reversed,
            h2Wrong,
            h3SupportedTrap,
            h3Wrong,
            hintsInAct1,
          });
          // Hints must have zero effect on epistemic pillar review (non-punitive!).
          const stateNoHints = reachCase02Act4({
            choice,
            h1Wrong,
            h2Reversed,
            h2Wrong,
            h3SupportedTrap,
            h3Wrong,
            hintsInAct1: 0,
            hintsInAct2: 0,
          });

          const debriefA = getCase02DebriefView(stateA)!;
          const debriefB = getCase02DebriefView(stateNoHints)!;
          expect(debriefA.pillarReviews).toEqual(debriefB.pillarReviews);
          expect(debriefA.pillarReviews.map((p) => p.pillarId)).toEqual(CASE02_PILLAR_IDS);

          for (const p of debriefA.pillarReviews) {
            expect(CASE02_PILLAR_GRADES).toContain(p.tier);
            expect(t('EN', p.titleKey).length).toBeGreaterThan(0);
            expect(t('VI', p.titleKey).length).toBeGreaterThan(0);
            expect(t('EN', p.tierKey).length).toBeGreaterThan(0);
            expect(t('VI', p.tierKey).length).toBeGreaterThan(0);
            expect(t('EN', p.summaryKey).length).toBeGreaterThan(0);
            expect(t('VI', p.summaryKey).length).toBeGreaterThan(0);
          }

          const { unmount } = render(
            createElement(Case02EpistemicReview, {
              language,
              pillarReviews: debriefA.pillarReviews,
            }),
          );
          const container = screen.getByTestId('case02-epistemic-review');
          for (const id of CASE02_PILLAR_IDS) {
            expect(screen.getByTestId(`case02-pillar-${id}`)).toBeTruthy();
          }
          // Zero numeric score pattern like "100/100" or "Score:"
          expect(container.textContent ?? '').not.toMatch(/\b\d+\s*\/\s*\d+\b/);
          unmount();
        },
      ),
      { numRuns: 100 },
    );
  });

  it('contains zero Case #01 scoring or engine imports in Case02EpistemicReview.tsx', () => {
    const file = path.resolve(import.meta.dirname, '../Case02EpistemicReview.tsx');
    const source = fs.readFileSync(file, 'utf8');
    expect(source).not.toContain('scoreDelta');
    expect(source).not.toMatch(/from\s+['"][^'"]*engine['"]/);
  });
});
