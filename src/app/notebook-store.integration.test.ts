// The notebook interaction through one real Engine_Store (case-engine task 3.13).
//
// A "world-like" consumer holding `world.store` dispatches the play path; a
// separate "ui-like" consumer holding `ui.store` reads Selectors in a
// State_Listener and receives Engine_Events in an Event_Listener. Both got their
// store from `composeApp()`, so this is the M1 handoff: what World dispatches,
// UI sees, with no copy of the rules in either.
import { describe, expect, test } from 'vitest';
import {
  acceptCase,
  closeObj01Closeup,
  getClueCount,
  getNotebook,
  getPhase,
  getRunIdentity,
  openObj01Closeup,
  selectCase,
  startGame,
  type ClueCard,
  type EngineEvent,
} from '../engine';
import { composeApp } from './compose';

/** `composeApp()` plus a UI consumer that records what it was told. */
function setUp() {
  const composed = composeApp();
  if (!composed.ok) throw new Error(`case01 was rejected: ${JSON.stringify(composed.issues)}`);
  const { world, ui } = composed;

  // The ui-like consumer: it reads only through `ui.store`.
  const notebooks: (readonly ClueCard[])[] = [];
  const events: EngineEvent[] = [];
  ui.store.subscribe(() => {
    notebooks.push(getNotebook(ui.store.getState()));
  });
  ui.store.subscribeEvents((event) => {
    events.push(event);
  });

  return { composed, world, ui, notebooks, events };
}

describe('notebook interaction through one store', () => {
  test('World and UI hold the one store the Composition_Root created (R18.11)', () => {
    const { composed, world, ui } = setUp();

    expect(world.store).toBe(ui.store);
    expect(world.store).toBe(composed.store);
  });

  test('the menu flow reaches ACT1 and the UI is notified for each Phase change (R18.2, R18.3)', () => {
    const { world, ui, notebooks, events } = setUp();

    world.store.dispatch(startGame());
    world.store.dispatch(selectCase('case_01_dem_xe_so'));
    world.store.dispatch(acceptCase());

    expect(getPhase(ui.store.getState())).toBe('ACT1');
    expect(notebooks).toHaveLength(3);
    expect(notebooks.every((notebook) => notebook.length === 0)).toBe(true);
    expect(events).toStrictEqual([]);
  });

  test('opening OBJ_01 puts CLUE_01 in the UI notebook and delivers CLUE_COLLECTED once (R4.7, R5.1, R6.1, R13.1)', () => {
    const { world, ui, notebooks, events } = setUp();
    world.store.dispatch(startGame());
    world.store.dispatch(selectCase('case_01_dem_xe_so'));
    world.store.dispatch(acceptCase());
    notebooks.length = 0;

    world.store.dispatch(openObj01Closeup());

    // The State_Listener ran once and read the new clue through getNotebook.
    expect(notebooks).toHaveLength(1);
    expect(notebooks[0]).toStrictEqual([
      {
        clueId: 'CLUE_01',
        titleKey: 'clue.CLUE_01.title',
        summaryKey: 'clue.CLUE_01.summary',
      },
    ]);
    expect(getNotebook(ui.store.getState())).toStrictEqual(notebooks[0]);
    expect(getClueCount(ui.store.getState())).toBe(1);
    // PIN_Known is recorded with the clue (R6.1).
    expect(ui.store.getState().run.pinKnown).toBe(true);
    // The Event_Listener received CLUE_COLLECTED(CLUE_01) exactly once, with the Run's identity (R5.1).
    expect(events).toStrictEqual([
      { kind: 'CLUE_COLLECTED', clueId: 'CLUE_01', id: { runId: 0, seq: 0 } },
    ]);
  });

  test('closing OBJ_01 delivers SCARE_01 once, and reopening and closing again notify nobody (R5.7, R13.1, R13.6)', () => {
    const { world, ui, notebooks, events } = setUp();
    world.store.dispatch(startGame());
    world.store.dispatch(selectCase('case_01_dem_xe_so'));
    world.store.dispatch(acceptCase());
    world.store.dispatch(openObj01Closeup());
    notebooks.length = 0;
    events.length = 0;

    world.store.dispatch(closeObj01Closeup());

    expect(events).toStrictEqual([{ kind: 'SCARE', scare: 'SCARE_01', id: { runId: 0, seq: 1 } }]);
    // The close changes Run_State (the scare is recorded), so the UI is notified once.
    expect(notebooks).toHaveLength(1);

    const stateBefore = ui.store.getState();
    notebooks.length = 0;
    events.length = 0;

    world.store.dispatch(openObj01Closeup());
    world.store.dispatch(closeObj01Closeup());

    expect(notebooks).toStrictEqual([]);
    expect(events).toStrictEqual([]);
    expect(ui.store.getState()).toBe(stateBefore);
    expect(getClueCount(ui.store.getState())).toBe(1);
  });

  test('every event carries the current Run_Identity (R15.10, R18.5)', () => {
    const { world, ui, events } = setUp();
    world.store.dispatch(startGame());
    world.store.dispatch(selectCase('case_01_dem_xe_so'));
    world.store.dispatch(acceptCase());
    world.store.dispatch(openObj01Closeup());
    world.store.dispatch(closeObj01Closeup());

    expect(events).toHaveLength(2);
    const runId = getRunIdentity(ui.store.getState());
    for (const event of events) expect(event.id.runId).toBe(runId);
    expect(events.map((event) => event.id.seq)).toStrictEqual([0, 1]);
  });
});
