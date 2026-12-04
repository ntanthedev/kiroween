// Feature: case-02-the-other-end, Property 19: Pure reducer determinism and live Language / Reduce_Effects preference invariance
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  case02LanguageArb,
  case02PreferenceActionArb,
  case02SequenceArb,
} from '../__fixtures__/arbitraries';
import {
  bootCase02Engine,
  runCase02Actions,
} from '../__fixtures__/reach';
import type { Case02Action } from '../index';

describe('Property 19: Pure reducer determinism and live Language / Reduce_Effects preference invariance', () => {
  test.prop([case02LanguageArb, fc.boolean(), case02SequenceArb(45)], { numRuns: 100 })(
    'two fresh engines folded over identical action sequences produce deeply equal state and event streams',
    (language, reduceEffects, actions) => {
      const engineA = bootCase02Engine({ language, reduceEffects });
      const engineB = bootCase02Engine({ language, reduceEffects });

      const outA = runCase02Actions(engineA, actions);
      const outB = runCase02Actions(engineB, actions);

      expect(outA.state).toEqual(outB.state);
      expect(outA.events).toEqual(outB.events);
    },
  );

  test.prop(
    [
      case02SequenceArb(35),
      fc.array(fc.tuple(fc.nat({ max: 35 }), case02PreferenceActionArb), {
        minLength: 1,
        maxLength: 15,
      }),
    ],
    { numRuns: 100 },
  )(
    'inserting arbitrary SET_CASE02_LANGUAGE and SET_CASE02_REDUCE_EFFECTS actions anywhere leaves active state and emitted Case02Events identical',
    (baseActions, insertions) => {
      const interleaved: Case02Action[] = [...baseActions];
      const sortedInsertions = [...insertions].sort((a, b) => b[0] - a[0]);
      for (const [idx, prefAction] of sortedInsertions) {
        const clamped = Math.min(idx, interleaved.length);
        interleaved.splice(clamped, 0, prefAction);
      }

      const baseline = runCase02Actions(bootCase02Engine(), baseActions);
      const withPrefs = runCase02Actions(bootCase02Engine(), interleaved);

      expect(withPrefs.state.active).toEqual(baseline.state.active);
      expect(withPrefs.state.nextRunId).toEqual(baseline.state.nextRunId);
      expect(withPrefs.events).toEqual(baseline.events);
    },
  );
});
