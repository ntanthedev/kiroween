// Feature: case-02-the-other-end, Property 20: Restart confirmation guard, REQUEST -> CANCEL round-trip, clean reset, and Case #01 isolation
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { composeApp } from '../../../app/compose';
import {
  case02ActionArb,
  case02GameplayActionArb,
  case02SequenceArb,
} from '../__fixtures__/arbitraries';
import {
  reachCase02Act1,
  reachCase02Act2AllEvidence,
  reachCase02Act3Beat1,
  reachCase02Act4,
  runCase02Actions,
} from '../__fixtures__/reach';
import {
  cancelCase02Restart,
  confirmCase02Restart,
  dispatchCase02,
  exitCase02ToBoard,
  freshCase02Active,
  requestCase02Restart,
  restartCase02PlayAgain,
} from '../index';

describe('Property 20: Restart confirmation guard, REQUEST -> CANCEL round-trip, clean reset, and Case #01 isolation', () => {
  test.prop(
    [
      fc.constantFrom('ACT1', 'ACT2', 'ACT3'),
      fc.array(case02GameplayActionArb, { minLength: 1, maxLength: 20 }),
    ],
    { numRuns: 100 },
  )(
    'REQUEST_CASE02_RESTART blocks gameplay actions, REQUEST -> CANCEL restores active state, and CONFIRM resets cleanly',
    (startPhase, blockedActions) => {
      const start =
        startPhase === 'ACT1'
          ? reachCase02Act1()
          : startPhase === 'ACT2'
            ? reachCase02Act2AllEvidence()
            : reachCase02Act3Beat1();

      const requested = dispatchCase02(start, requestCase02Restart()).state;
      expect(requested.active.restartConfirmationVisible).toBe(true);

      const duringModal = runCase02Actions(requested, blockedActions);
      expect(duringModal.events).toEqual([]);

      const cancelled = dispatchCase02(duringModal.state, cancelCase02Restart()).state;
      expect(cancelled.active).toEqual(start.active);

      const confirmed = dispatchCase02(requested, confirmCase02Restart()).state;
      expect(confirmed.active.runId).toBeGreaterThan(start.active.runId);
      expect(confirmed.active).toEqual(freshCase02Active('CASE_BRIEFING', confirmed.active.runId));
      expect(confirmed.prefs).toEqual(start.prefs);
    },
  );

  test.prop([fc.boolean()], { numRuns: 100 })(
    'RESTART_CASE02_PLAY_AGAIN and EXIT_CASE_02_TO_BOARD from ACT4 yield freshCase02Active with higher runId and preserved prefs',
    (playAgain) => {
      const act4 = reachCase02Act4();
      expect(act4.prefs.case02Finished).toBe(true);

      const reset = dispatchCase02(
        act4,
        playAgain ? restartCase02PlayAgain() : exitCase02ToBoard(),
      ).state;
      const expectedPhase = playAgain ? 'CASE_BRIEFING' : 'IDLE';
      expect(reset.active.runId).toBeGreaterThan(act4.active.runId);
      expect(reset.active).toEqual(freshCase02Active(expectedPhase, reset.active.runId));
      expect(reset.prefs).toEqual(act4.prefs);
    },
  );

  test.prop([case02SequenceArb(35), case02ActionArb], { numRuns: 100 })(
    'arbitrary Case02Action sequences on composeApp().case02.store never mutate Case #01 non-preference state',
    (actions, extraAction) => {
      const composed = composeApp();
      if (!composed.ok) throw new Error('Expected composeApp() ok');

      const omitPrefs = (obj: object): Record<string, unknown> =>
        Object.fromEntries(Object.entries(obj).filter(([key]) => key !== 'prefs'));

      const snapshotBefore = structuredClone(omitPrefs(composed.store.getState()));

      for (const action of [...actions, extraAction]) {
        composed.case02.store.dispatch(action);
      }

      expect(omitPrefs(composed.store.getState())).toEqual(snapshotBefore);
    },
  );
});
