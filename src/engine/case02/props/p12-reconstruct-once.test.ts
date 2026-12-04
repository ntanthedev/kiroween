// Feature: case-02-the-other-end, Property 12: Reconstruct transition happens at most once per Run and clears currentHint
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  case02HypothesisPermutationArb,
  case02SequenceArb,
} from '../__fixtures__/arbitraries';
import {
  bootCase02Engine,
  reachCase02Act2Solved,
  runCase02Actions,
} from '../__fixtures__/reach';
import {
  dispatchCase02,
  getCase02CurrentHint,
  pressCase02Reconstruct,
  requestCase02Hint,
} from '../index';

describe('Property 12: Reconstruct transition happens at most once per Run and clears currentHint', () => {
  test.prop([case02HypothesisPermutationArb, fc.integer({ min: 0, max: 4 }), case02SequenceArb(25)], {
    numRuns: 100,
  })(
    'solved board clears currentHint on PRESS_CASE02_RECONSTRUCT and emits CASE02_RECONSTRUCTED + C2_SCARE_06 once',
    (order, hintsBefore, tail) => {
      let state = reachCase02Act2Solved(order);
      for (let i = 0; i < hintsBefore; i += 1) {
        state = dispatchCase02(state, requestCase02Hint()).state;
      }
      if (hintsBefore > 0) {
        expect(getCase02CurrentHint(state)?.tier).toBe('RECONSTRUCT_POINTER');
      }

      const runId = state.active.runId;
      const first = dispatchCase02(state, pressCase02Reconstruct());
      expect(first.state.active.phase).toBe('ACT3');
      expect(first.state.active.act3Step).toBe('BEAT_1');
      expect(first.state.active.decisionPresented).toBe(false);
      expect(first.state.active.attentionActive).toBe(true);
      expect(first.state.active.rewindHappened).toBe(true);
      expect(first.state.active.currentHint).toBeNull();
      expect(getCase02CurrentHint(first.state)).toBeNull();
      expect(first.events.map((e) => (e.kind === 'C2_SCARE' ? e.scare : e.kind))).toEqual([
        'CASE02_RECONSTRUCTED',
        'C2_SCARE_06',
      ]);

      // Repeating PRESS_CASE02_RECONSTRUCT immediately is a strict no-op.
      const repeat = dispatchCase02(first.state, pressCase02Reconstruct());
      expect(Object.is(repeat.state, first.state)).toBe(true);
      expect(repeat.events).toEqual([]);

      // Across arbitrary subsequent actions within the same runId, no second reconstruct fires.
      const after = runCase02Actions(first.state, tail);
      const sameRunEvents = after.events.filter((e) => e.id.runId === runId);
      expect(sameRunEvents.filter((e) => e.kind === 'CASE02_RECONSTRUCTED')).toHaveLength(0);
      expect(
        sameRunEvents.filter((e) => e.kind === 'C2_SCARE' && e.scare === 'C2_SCARE_06'),
      ).toHaveLength(0);
    },
  );

  test.prop([case02SequenceArb(50)], { numRuns: 100 })(
    'arbitrary action streams emit at most one CASE02_RECONSTRUCTED and C2_SCARE_06 per runId',
    (actions) => {
      const { events } = runCase02Actions(bootCase02Engine(), actions);
      const reconByRun = new Map<number, number>();
      const scare06ByRun = new Map<number, number>();

      for (const ev of events) {
        if (ev.kind === 'CASE02_RECONSTRUCTED') {
          reconByRun.set(ev.id.runId, (reconByRun.get(ev.id.runId) ?? 0) + 1);
        }
        if (ev.kind === 'C2_SCARE' && ev.scare === 'C2_SCARE_06') {
          scare06ByRun.set(ev.id.runId, (scare06ByRun.get(ev.id.runId) ?? 0) + 1);
        }
      }

      for (const count of reconByRun.values()) expect(count).toBeLessThanOrEqual(1);
      for (const count of scare06ByRun.values()) expect(count).toBeLessThanOrEqual(1);
    },
  );
});
