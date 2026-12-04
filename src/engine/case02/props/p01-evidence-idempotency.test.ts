// Feature: case-02-the-other-end, Property 1: Evidence collection idempotency, canonical 'E1'..'E6' ordering, and at-most-once event emission
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  case02InvestigationActionArb,
  case02SequenceArb,
} from '../__fixtures__/arbitraries';
import {
  bootCase02Engine,
  reachCase02Act1,
  runCase02Actions,
} from '../__fixtures__/reach';
import {
  CASE02_EVIDENCE_IDS,
  dispatchCase02,
  getCase02HudHeader,
  getCase02RunId,
  type Case02EvidenceId,
} from '../index';

describe('Property 1: Evidence collection idempotency, canonical E1..E6 ordering, and at-most-once emission', () => {
  test.prop([case02SequenceArb(45)], { numRuns: 120 })(
    'keeps collectedEvidence duplicate-free in canonical E1..E6 order and emits EVIDENCE_COLLECTED at most once per runId',
    (actions) => {
      const { history } = runCase02Actions(bootCase02Engine(), actions);
      const emittedPerRun = new Map<number, Set<Case02EvidenceId>>();

      for (const step of history) {
        const { collectedEvidence, phase } = step.next.active;
        expect(new Set(collectedEvidence).size).toBe(collectedEvidence.length);
        expect(collectedEvidence.length).toBeLessThanOrEqual(6);

        const canonicalFiltered = CASE02_EVIDENCE_IDS.filter((id) =>
          collectedEvidence.includes(id),
        );
        expect(collectedEvidence).toEqual(canonicalFiltered);

        if (phase === 'ACT1' || phase === 'ACT2') {
          expect(getCase02HudHeader(step.next)?.foundCount).toBe(collectedEvidence.length);
        }

        for (const event of step.events) {
          if (event.kind !== 'EVIDENCE_COLLECTED') continue;
          const runSet = emittedPerRun.get(event.id.runId) ?? new Set<Case02EvidenceId>();
          expect(runSet.has(event.evidenceId)).toBe(false);
          runSet.add(event.evidenceId);
          emittedPerRun.set(event.id.runId, runSet);
          expect(event.id.runId).toBe(getCase02RunId(step.next));
        }
      }
    },
  );

  test.prop([fc.array(case02InvestigationActionArb, { minLength: 1, maxLength: 20 })], {
    numRuns: 120,
  })(
    'repeating an already-recorded ACT1 inspection action is a strict Object.is no-op with zero events',
    (actions) => {
      let state = reachCase02Act1();
      for (const action of actions) {
        const first = dispatchCase02(state, action);
        state = first.state;
        const repeat = dispatchCase02(state, action);
        expect(Object.is(repeat.state, state)).toBe(true);
        expect(repeat.events).toEqual([]);
      }
    },
  );
});
