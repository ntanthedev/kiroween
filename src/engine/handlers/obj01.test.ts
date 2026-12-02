// The OBJ_01 close-up by example (case-engine task 3.14).
// R5.7, R6.1, R13.1, R13.6; CLUE_01 collection is R5.1 (also covered by task 3.13).
import { describe, expect, it } from 'vitest';
import { applyAll, freshEngineForTest, reachAct1 } from '../__fixtures__/reach';
import {
  closeObj01Closeup,
  dispatch,
  getClueCount,
  getCollectedClues,
  getNotebook,
  openObj01Closeup,
  type EngineState,
} from '../index';

/** ACT1, OBJ_01 opened once and not yet closed. */
const afterFirstOpen = (): EngineState => applyAll(reachAct1(), [openObj01Closeup()]).state;

describe('opening OBJ_01', () => {
  it('the first opening collects CLUE_01, records PIN_Known and emits CLUE_COLLECTED (R5.1, R6.1)', () => {
    const { state, events } = applyAll(reachAct1(), [openObj01Closeup()]);

    expect(getCollectedClues(state)).toStrictEqual(['CLUE_01']);
    expect(getClueCount(state)).toBe(1);
    expect(state.run.pinKnown).toBe(true);
    expect(events).toStrictEqual([
      { kind: 'CLUE_COLLECTED', clueId: 'CLUE_01', id: { runId: 0, seq: 0 } },
    ]);
  });

  it('puts CLUE_01 in the notebook with its title and summary keys (R4.7)', () => {
    expect(getNotebook(afterFirstOpen())).toStrictEqual([
      { clueId: 'CLUE_01', titleKey: 'clue.CLUE_01.title', summaryKey: 'clue.CLUE_01.summary' },
    ]);
  });

  it('reopening is a no-op: same state, no event (R5.7)', () => {
    const state = afterFirstOpen();

    const result = dispatch(state, openObj01Closeup());

    expect(result.state).toBe(state);
    expect(result.events).toStrictEqual([]);
  });

  it('does nothing outside ACT1', () => {
    const state = freshEngineForTest();

    const result = dispatch(state, openObj01Closeup());

    expect(result.state).toBe(state);
    expect(result.events).toStrictEqual([]);
  });
});

describe('closing OBJ_01', () => {
  it('a close before any opening is a no-op (R13.6)', () => {
    const state = reachAct1();

    const result = dispatch(state, closeObj01Closeup());

    expect(result.state).toBe(state);
    expect(result.events).toStrictEqual([]);
  });

  it('the first close after the first opening emits SCARE_01 (R13.1)', () => {
    const before = afterFirstOpen();

    const { state, events } = applyAll(before, [closeObj01Closeup()]);

    expect(events).toStrictEqual([{ kind: 'SCARE', scare: 'SCARE_01', id: { runId: 0, seq: 1 } }]);
    expect(state.run.emittedScares).toStrictEqual(['SCARE_01']);
    expect(getCollectedClues(state)).toStrictEqual(['CLUE_01']);
  });

  it('a second close is a no-op: SCARE_01 plays once (R13.6)', () => {
    const { state: closed } = applyAll(afterFirstOpen(), [closeObj01Closeup()]);

    const result = dispatch(closed, closeObj01Closeup());

    expect(result.state).toBe(closed);
    expect(result.events).toStrictEqual([]);
  });

  it('opening and closing again after SCARE_01 changes nothing (R5.7, R13.6)', () => {
    const { state: closed } = applyAll(afterFirstOpen(), [closeObj01Closeup()]);

    const { state, events } = applyAll(closed, [openObj01Closeup(), closeObj01Closeup()]);

    expect(state).toBe(closed);
    expect(events).toStrictEqual([]);
  });
});

describe('the whole OBJ_01 sequence from the menu', () => {
  it('open then close yields CLUE_COLLECTED then SCARE_01 with consecutive seq (R5.1, R13.1)', () => {
    const { events } = applyAll(reachAct1(), [openObj01Closeup(), closeObj01Closeup()]);

    expect(events.map((event) => [event.kind, event.id.seq])).toStrictEqual([
      ['CLUE_COLLECTED', 0],
      ['SCARE', 1],
    ]);
  });
});
