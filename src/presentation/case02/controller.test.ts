import { describe, expect, test } from 'vitest';
import {
  advanceCase02Act3,
  confirmCase02Restart,
  getCase02RunId,
  proceedToCase02Debrief,
  requestCase02Restart,
  restartCase02PlayAgain,
} from '../../engine/case02';
import { reachCase02Act3Decision, reachCase02Act4 } from '../../engine/case02/__fixtures__/reach';
import { PRESSURE_OFF } from '../../interaction/case02PresentationContract';
import { createCase02PresentationHarness } from './__fixtures__/harness';
import { case02ScreenFor, readCase02Step } from './router';

describe('Case02PresentationController (case-02-rewind-and-notebook/1.7)', () => {
  test('drives synchronous ACT2 -> ACT3 rewind, chains to beat1, eases pressure on calm POV choice, and runs notebookEntry on ACT4', () => {
    const h = createCase02PresentationHarness();
    const { store, contractBundle, controller, clock, audio } = h;
    const { contract } = contractBundle;

    h.pressReconstruct();
    const runId = getCase02RunId(store.getState());

    // First-frame synchronous handoff: rewind @ cut (0 ms), pressure ON (620 ms).
    expect(contract.getStep(runId)).toEqual({
      kind: 'rewind',
      index: 0,
      status: 'running',
    });
    expect(case02ScreenFor(store.getState(), readCase02Step(store.getState(), contract))).toEqual({
      kind: 'rewind',
    });
    expect(contract.getPressure(runId)).toEqual({ on: true, periodMs: 620 });

    // 350 ms -> tapeSeekSweep; 1050 ms -> dialToneRewind; 4200 ms -> chains to beat1!
    clock.advance(4200);
    expect(audio.calls.filter((c) => c.op === 'play').map((c) => c.cue)).toEqual([
      'tapeSeekSweep',
      'dialToneRewind',
    ]);
    expect(contract.getStep(runId)).toEqual({
      kind: 'beat1',
      index: 0,
      status: 'running',
    });
    expect(case02ScreenFor(store.getState(), readCase02Step(store.getState(), contract))).toEqual({
      kind: 'beat1',
    });

    clock.advance(1200);
    expect(audio.calls.map((c) => c.cue)).toContain('popupSiren');
    expect(contract.getStep(runId)).toEqual({
      kind: 'beat1',
      index: 2,
      status: 'done',
    });

    // Advance BEAT_1 -> BEAT_2 -> DECISION
    store.dispatch(advanceCase02Act3());
    expect(contract.getStep(runId)?.kind).toBe('beat2');
    clock.advance(1250);
    expect(contract.getStep(runId)?.status).toBe('done');

    store.dispatch(advanceCase02Act3());
    expect(contract.getStep(runId)).toEqual({
      kind: 'decision',
      index: 0,
      status: 'running',
    });
    clock.advance(450);
    expect(controller.choiceGate.getSnapshot().choicesReady).toBe(true);

    // Choose BOOKMARKED_SUPPORT -> synchronous pressure OFF + outcome sequence
    const res = controller.choiceGate.activate('BOOKMARKED_SUPPORT', {
      kind: 'click',
      detail: 1,
    });
    expect(res).toEqual({ kind: 'recorded', choice: 'BOOKMARKED_SUPPORT' });
    expect(contract.getPressure(runId)).toEqual(PRESSURE_OFF);
    expect(contract.getStep(runId)).toEqual({
      kind: 'outcome',
      index: 0,
      status: 'running',
    });

    clock.advance(1500);
    expect(contract.getStep(runId)).toEqual({
      kind: 'outcome',
      index: 2,
      status: 'done',
    });

    // Proceed to ACT4 -> fountainPenScratch @ 0 ms -> settled @ 1100 ms
    store.dispatch(proceedToCase02Debrief());
    expect(contract.getStep(runId)).toEqual({
      kind: 'notebookEntry',
      index: 0,
      status: 'running',
    });
    expect(audio.calls.at(-1)?.cue).toBe('fountainPenScratch');

    clock.advance(1100);
    expect(contract.getStep(runId)).toEqual({
      kind: 'notebookEntry',
      index: 1,
      status: 'done',
    });

    // Play again -> runId increments, old state cleared
    store.dispatch(restartCase02PlayAgain());
    const nextRunId = getCase02RunId(store.getState());
    expect(nextRunId).toBe(runId + 1);
    expect(contract.getStep(nextRunId)).toBeNull();
    expect(contract.getPressure(nextRunId)).toEqual(PRESSURE_OFF);

    h.dispose();
  });

  test('cancels held sequence on mid-pause restart without stale resume (R17.4) in both listener orders', () => {
    for (const resetOrder of ['resetBeforeController', 'controllerBeforeReset'] as const) {
      const h = createCase02PresentationHarness({ resetOrder });
      h.pressReconstruct();
      h.clock.advance(500); // mid-rewind with tapeSeekSweep playing
      h.contractBundle.pause.open();
      expect(h.contractBundle.contract.getStep(getCase02RunId(h.store.getState()))?.status).toBe(
        'held',
      );

      h.store.dispatch(requestCase02Restart());
      h.store.dispatch(confirmCase02Restart());

      const newRunId = getCase02RunId(h.store.getState());
      const callsAfterRestart = h.audio.calls.length;
      h.clock.advance(10_000);
      expect(h.audio.calls.length).toBe(callsAfterRestart);
      expect(h.contractBundle.contract.getStep(newRunId)).toBeNull();
      expect(h.contractBundle.contract.getPressure(newRunId)).toEqual(PRESSURE_OFF);
      h.dispose();
    }
  });

  test('supports clean late adoption over existing ACT3 DECISION and ACT4 states without replaying rewind', () => {
    const hDec = createCase02PresentationHarness({
      initialState: reachCase02Act3Decision(true),
    });
    const decRunId = getCase02RunId(hDec.store.getState());
    expect(hDec.contractBundle.contract.getStep(decRunId)).toEqual({
      kind: 'decision',
      index: 1,
      status: 'done',
    });
    expect(hDec.controller.choiceGate.getSnapshot().choicesReady).toBe(true);
    expect(hDec.audio.calls).toHaveLength(0);
    hDec.dispose();

    const hAct4 = createCase02PresentationHarness({
      initialState: reachCase02Act4({ choice: 'CALL_POPUP' }),
    });
    const act4RunId = getCase02RunId(hAct4.store.getState());
    expect(hAct4.contractBundle.contract.getStep(act4RunId)).toEqual({
      kind: 'notebookEntry',
      index: 1,
      status: 'done',
    });
    hAct4.dispose();
  });
});
