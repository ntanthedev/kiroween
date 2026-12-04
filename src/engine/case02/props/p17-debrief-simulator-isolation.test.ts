// Feature: case-02-the-other-end, Property 17: ACT4 The Notebook stability and inline 19:14 simulator isolation
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  case02PovChoiceArb,
  unknownIdArb,
} from '../__fixtures__/arbitraries';
import {
  reachCase02Act4,
  runCase02Actions,
} from '../__fixtures__/reach';
import {
  CASE02_POV_CHOICES,
  getCase02DebriefView,
  getCase02PillarReview,
  previewCase02DebriefChoice,
  type Case02Action,
  type Case02PovChoice,
} from '../index';

describe('Property 17: ACT4 The Notebook stability and inline 19:14 simulator isolation', () => {
  test.prop(
    [
      case02PovChoiceArb,
      fc.boolean(),
      fc.boolean(),
      fc.array(fc.oneof(case02PovChoiceArb, unknownIdArb, fc.constant(null)), {
        minLength: 1,
        maxLength: 25,
      }),
    ],
    { numRuns: 100 },
  )(
    'PREVIEW_CASE02_DEBRIEF_CHOICE previews only the 2 non-chosen options (or null) and leaves primaryPovChoice, pillarReviews, evidence, runId, and prefs invariant',
    (primaryChoice, h2Reversed, h3SupportedTrap, previewTargets) => {
      const initial = reachCase02Act4({
        choice: primaryChoice,
        h2Reversed,
        h3SupportedTrap,
      });
      const baselinePillars = getCase02PillarReview(initial);
      const baselineEvidence = initial.active.collectedEvidence;
      const baselineSolved = initial.active.solvedHypotheses;
      const baselineRunId = initial.active.runId;
      const baselinePrefs = initial.prefs;
      const allowedAlternatives = CASE02_POV_CHOICES.filter(
        (c): c is Case02PovChoice => c !== primaryChoice,
      );

      const actions: Case02Action[] = previewTargets.map((target) =>
        previewCase02DebriefChoice(target),
      );
      const { history } = runCase02Actions(initial, actions);

      for (const step of history) {
        const preview = step.next.active.debriefPreviewChoice;
        if (preview !== null) {
          expect(allowedAlternatives).toContain(preview);
          expect(preview).not.toBe(primaryChoice);
        }

        const view = getCase02DebriefView(step.next);
        expect(view).not.toBeNull();
        expect(view?.primaryChoice).toBe(primaryChoice);
        expect(view?.alternativeChoices.map((a) => a.choice)).toEqual(allowedAlternatives);
        expect(view?.previewChoice).toBe(preview);
        if (preview === null) {
          expect(view?.previewView).toBeNull();
        } else {
          expect(view?.previewView?.choice).toBe(preview);
        }

        expect(step.next.active.primaryPovChoice).toBe(primaryChoice);
        expect(getCase02PillarReview(step.next)).toEqual(baselinePillars);
        expect(view?.pillarReviews).toEqual(baselinePillars);
        expect(step.next.active.collectedEvidence).toEqual(baselineEvidence);
        expect(step.next.active.solvedHypotheses).toEqual(baselineSolved);
        expect(step.next.active.runId).toBe(baselineRunId);
        expect(step.next.prefs).toEqual(baselinePrefs);
      }
    },
  );
});
