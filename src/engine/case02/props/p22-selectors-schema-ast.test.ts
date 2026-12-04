// Feature: case-02-the-other-end, Property 22: Selector Unavailable_Result contract, zero-.run AST invariant, and Case02_Schema mutations
import { test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { case02, case02Locales, validateCase02Data } from '../../../cases';
import { case02MutationArb } from '../../../cases/__fixtures__/case02Mutations';
import { case02SequenceArb } from '../__fixtures__/arbitraries';
import { bootCase02Engine, runCase02Actions } from '../__fixtures__/reach';
import {
  getCase02Act3View,
  getCase02BoardView,
  getCase02ClockKey,
  getCase02CollectedEvidence,
  getCase02CurrentHint,
  getCase02DebriefView,
  getCase02HudHeader,
  getCase02InspectionMarks,
  getCase02Journal,
  getCase02PillarReview,
  getCase02PlayedScares,
  getCase02RestartConfirmation,
  getCase02SolvedHypotheses,
  getCase02Stage,
  isCase02AttentionAlertActive,
} from '../index';

function hasOwnRunPropertyDeep(value: unknown, seen = new Set<object>()): boolean {
  if (value === null || typeof value !== 'object') return false;
  if (seen.has(value)) return false;
  seen.add(value);

  if (Array.isArray(value)) {
    return value.some((item) => hasOwnRunPropertyDeep(item, seen));
  }
  for (const [k, v] of Object.entries(value)) {
    if (k === 'run') return true;
    if (hasOwnRunPropertyDeep(v, seen)) return true;
  }
  return false;
}

describe('Property 22: Selector Unavailable_Result contract, zero-.run AST invariant, and Case02_Schema mutations', () => {
  test.prop([case02SequenceArb(45)], { numRuns: 100 })(
    'every phase-scoped Selector returns its exact Unavailable_Result outside valid phases and zero objects expose a .run property',
    (actions) => {
      const start = bootCase02Engine();
      const { history, events } = runCase02Actions(start, actions);
      expect(hasOwnRunPropertyDeep(events)).toBe(false);

      for (const step of history) {
        const s = step.next;
        const p = s.active.phase;

        expect(hasOwnRunPropertyDeep(step.action)).toBe(false);
        expect(hasOwnRunPropertyDeep(s)).toBe(false);

        if (p !== 'ACT1' && p !== 'ACT2' && p !== 'ACT3') {
          expect(getCase02RestartConfirmation(s)).toBe(false);
          expect(getCase02Stage(s)).toBeNull();
          expect(getCase02ClockKey(s)).toBeNull();
        }
        if (p !== 'ACT1' && p !== 'ACT2') {
          expect(getCase02HudHeader(s)).toBeNull();
          expect(getCase02CurrentHint(s)).toBeNull();
        }
        if (p === 'IDLE' || p === 'CASE_BRIEFING') {
          expect(getCase02Journal(s)).toEqual([]);
          expect(getCase02CollectedEvidence(s)).toEqual([]);
          expect(getCase02SolvedHypotheses(s)).toEqual([]);
          expect(getCase02PlayedScares(s)).toEqual([]);
        }
        if (p !== 'ACT1') {
          expect(getCase02InspectionMarks(s)).toBeNull();
        }
        if (p !== 'ACT2') {
          expect(getCase02BoardView(s)).toBeNull();
        }
        if (p !== 'ACT3') {
          expect(getCase02Act3View(s)).toBeNull();
          expect(isCase02AttentionAlertActive(s)).toBe(false);
        }
        if (p !== 'ACT4') {
          expect(getCase02DebriefView(s)).toBeNull();
          expect(getCase02PillarReview(s)).toEqual([]);
        }

        const views = [
          getCase02HudHeader(s),
          getCase02Stage(s),
          getCase02Journal(s),
          getCase02InspectionMarks(s),
          getCase02CurrentHint(s),
          getCase02BoardView(s),
          getCase02Act3View(s),
          getCase02PillarReview(s),
          getCase02DebriefView(s),
        ];
        expect(hasOwnRunPropertyDeep(views)).toBe(false);
      }
    },
  );

  it('round-trips canonical Case02Data through JSON without loss', () => {
    const roundTripped: unknown = JSON.parse(JSON.stringify(case02));
    const validated = validateCase02Data(roundTripped, case02Locales);
    expect(validated).toEqual({ ok: true, data: case02 });
  });

  test.prop([case02MutationArb], { numRuns: 100 })(
    'validateCase02Data rejects every schema, cross-reference, and locale mutation naming the offending path',
    (mutation) => {
      const res = validateCase02Data(mutation.data, mutation.locales);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        const joinedPaths = res.issues.map((iss) => iss.path.join('.'));
        expect(
          joinedPaths.some((p) => p.includes(mutation.expectedPathSegment)),
          `${mutation.kind}: expected "${mutation.expectedPathSegment}" in ${JSON.stringify(joinedPaths)}`,
        ).toBe(true);
      }
    },
  );
});
