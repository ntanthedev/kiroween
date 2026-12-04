// Feature: case-02-the-other-end, Property 6: One-shot C2_SCARE_01-C2_SCARE_06 emission and unique { runId, seq } EventIds
import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02SequenceArb } from '../__fixtures__/arbitraries';
import { bootCase02Engine, runCase02Actions } from '../__fixtures__/reach';
import { CASE02_SCARE_IDS, type Case02ScareId } from '../index';

describe('Property 6: One-shot C2_SCARE_01-C2_SCARE_06 emission and unique { runId, seq } EventIds', () => {
  test.prop([case02SequenceArb(50)], { numRuns: 140 })(
    'emits each cyber-intrusion scare at most once per runId with strictly increasing gap-free seq 0, 1, 2...',
    (actions) => {
      const { history } = runCase02Actions(bootCase02Engine(), actions);
      const scaresPerRun = new Map<number, Set<Case02ScareId>>();
      const seqsPerRun = new Map<number, number[]>();

      for (const step of history) {
        const { runId, playedScares } = step.next.active;
        const canonicalScares = CASE02_SCARE_IDS.filter((s) => playedScares.includes(s));
        expect(playedScares).toEqual(canonicalScares);

        for (const event of step.events) {
          expect(event.id.runId).toBe(runId);
          const seqList = seqsPerRun.get(runId) ?? [];
          expect(event.id.seq).toBe(seqList.length);
          seqList.push(event.id.seq);
          seqsPerRun.set(runId, seqList);

          if (event.kind === 'C2_SCARE') {
            const seen = scaresPerRun.get(runId) ?? new Set<Case02ScareId>();
            expect(seen.has(event.scare)).toBe(false);
            seen.add(event.scare);
            scaresPerRun.set(runId, seen);
            expect(playedScares.includes(event.scare)).toBe(true);
          }
        }

        const emittedSoFar = scaresPerRun.get(runId) ?? new Set<Case02ScareId>();
        expect([...emittedSoFar].sort()).toEqual([...playedScares].sort());
      }
    },
  );
});
