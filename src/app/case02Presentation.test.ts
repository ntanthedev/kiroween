import { afterEach, describe, expect, test, vi } from 'vitest';
import { createStore } from '../engine';
import { freshEngineForTest } from '../engine/__fixtures__/reach';
import {
  advanceCase02Act3,
  confirmCase02Restart,
  createCase02Store,
  getCase02RunId,
  pressCase02Reconstruct,
  requestCase02Restart,
} from '../engine/case02';
import { reachCase02Act2Solved } from '../engine/case02/__fixtures__/reach';
import { createInteractionChannel } from '../interaction/channel';
import { PRESSURE_OFF } from '../interaction/presentationContract';
import { createCase02BridgeStore } from './case02Bridge';
import { createCase02Presentation } from './case02Presentation';
import { createAudioGate } from './sound';

afterEach(() => {
  vi.useRealTimers();
});

describe('createCase02Presentation (case-02-rewind-and-notebook/9.1)', () => {
  test('uses call-time browser clock (interceptable by fake timers), bridges pause & pressure onto case02Channel, and cleans up on run reset', () => {
    vi.useFakeTimers();

    const case01Store = createStore(freshEngineForTest());
    const initialCase01State = case01Store.getState();
    const case02Store = createCase02Store(reachCase02Act2Solved());
    const bridgeStore = createCase02BridgeStore(case01Store, case02Store);
    const { channel: case02Channel, writers: case02Writers } =
      createInteractionChannel(bridgeStore);

    let createdContexts = 0;
    const gate = createAudioGate(() => {
      createdContexts += 1;
      return null;
    });

    const wiring = createCase02Presentation({
      store: case02Store,
      channel: case02Channel,
      pressureWriter: case02Writers.pressure,
      gate,
    });

    // Zero AudioContexts before first gesture even when worldSound plays
    wiring.worldSound.play('penlightClick');
    expect(createdContexts).toBe(0);

    // Press Reconstruct -> rewind starts @ cut (0 ms), pressure propagates to case02Channel!
    case02Store.dispatch(pressCase02Reconstruct());
    const runId = getCase02RunId(case02Store.getState());
    expect(wiring.contract.getStep(runId)).toEqual({
      kind: 'rewind',
      index: 0,
      status: 'running',
    });
    expect(case02Channel.presentationContract.getPressure(runId)).toEqual({
      on: true,
      periodMs: 620,
    });

    // Opening pause via case02Channel freezes Case02PresentationController
    case02Channel.pause.open();
    expect(wiring.contract.getPauseOpen()).toBe(true);
    expect(wiring.contract.getStep(runId)?.status).toBe('held');
    vi.advanceTimersByTime(5000);
    expect(wiring.contract.getStep(runId)?.kind).toBe('rewind');

    // Closing pause resumes -> 4200 ms completes rewind and chains into beat1
    case02Channel.pause.close();
    vi.advanceTimersByTime(4200);
    expect(wiring.contract.getStep(runId)).toEqual({
      kind: 'beat1',
      index: 0,
      status: 'running',
    });

    // Advance to DECISION, wait 450 ms, choose CALL_EMILY -> pressure turns OFF on case02Channel!
    case02Store.dispatch(advanceCase02Act3());
    case02Store.dispatch(advanceCase02Act3());
    vi.advanceTimersByTime(450);
    expect(
      wiring.presentation.choiceGate.activate('CALL_EMILY', {
        kind: 'click',
        detail: 1,
      }),
    ).toEqual({ kind: 'recorded', choice: 'CALL_EMILY' });
    expect(case02Channel.presentationContract.getPressure(runId)).toEqual(PRESSURE_OFF);

    // Mid-ACT3 restart increments runId, fires channel.onRunReset, resets contract & stops audio
    case02Store.dispatch(requestCase02Restart());
    case02Store.dispatch(confirmCase02Restart());
    const nextRunId = getCase02RunId(case02Store.getState());
    expect(nextRunId).toBeGreaterThan(runId);
    expect(wiring.contract.getStep(nextRunId)).toBeNull();
    expect(case02Channel.presentationContract.getPressure(nextRunId)).toEqual(
      PRESSURE_OFF,
    );

    // Case #01 store remained bit-for-bit untouched
    expect(case01Store.getState()).toBe(initialCase01State);

    wiring.dispose();
  });
});
