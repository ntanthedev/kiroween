// case-engine/3.9: the Engine_Store worked example and API tests (design
// "Engine_Store", R18.1, R18.3-R18.7, R18.12-R18.14).
//
// The store is driven through the normal play path: Case #01 is validated and
// loaded with `createEngine`, then START_GAME, SELECT_CASE and ACCEPT_CASE
// reach ACT1. The worked example maps X to OPEN_OBJ01_CLOSEUP (collects
// CLUE_01, emits E1 = CLUE_COLLECTED) and Y to CLOSE_OBJ01_CLOSEUP (records
// SCARE_01, emits SCARE). The pure reducer is the oracle for expected states.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { case01, validateCaseData } from '../cases';
import { locales } from '../locales';
import {
  acceptCase,
  closeObj01Closeup,
  createEngine,
  createStore,
  openObj01Closeup,
  dispatch as reduce,
  selectCase,
  setLanguage,
  setReduceEffects,
  startGame,
  type EngineEvent,
  type EngineState,
  type EngineStore,
} from './index';

const X = openObj01Closeup();
const Y = closeObj01Closeup();

/** A store for Case #01 in ACT1, reached through the store before any test listener subscribes. */
function act1Store(): EngineStore {
  const created = createEngine(validateCaseData(case01, locales));
  if (!created.ok) throw new Error('Case #01 was rejected by validateCaseData');
  const store = createStore(created.state);
  store.dispatch(startGame());
  store.dispatch(selectCase('case_01_dem_xe_so'));
  store.dispatch(acceptCase());
  expect(store.getState().run.phase).toBe('ACT1');
  return store;
}

describe('Engine_Store worked example (R18.3, R18.5-R18.7, R18.12-R18.14)', () => {
  it('produces exactly the listed calls and the model-equivalent states', () => {
    const store = act1Store();
    const act1 = store.getState();

    // Oracle: the pure reducer applied to X, then to Y.
    const afterX = reduce(act1, X);
    const afterY = reduce(afterX.state, Y);
    expect(afterX.events).toEqual([
      { kind: 'CLUE_COLLECTED', clueId: 'CLUE_01', id: { runId: act1.run.runId, seq: 0 } },
    ]);
    expect(afterY.events).toEqual([
      { kind: 'SCARE', scare: 'SCARE_01', id: { runId: act1.run.runId, seq: 1 } },
    ]);

    const log: { who: string; state: EngineState }[] = [];
    const elEvents: EngineEvent[] = [];
    let stateRightAfterOwnDispatch: EngineState | undefined;
    let l1Calls = 0;

    const L3 = () => {
      log.push({ who: 'L3', state: store.getState() });
    };
    const EL = (event: EngineEvent) => {
      log.push({ who: `EL(${event.kind === 'SCARE' ? event.scare : event.clueId})`, state: store.getState() });
      elEvents.push(event);
    };
    let unsubscribeL2: () => void = () => {};
    const L1 = () => {
      l1Calls += 1;
      log.push({ who: 'L1', state: store.getState() });
      if (l1Calls !== 1) return;
      store.subscribe(L3);
      unsubscribeL2();
      store.subscribeEvents(EL);
      store.dispatch(Y);
      stateRightAfterOwnDispatch = store.getState();
    };
    const L2 = () => {
      log.push({ who: 'L2', state: store.getState() });
    };

    store.subscribe(L1);
    unsubscribeL2 = store.subscribe(L2);

    store.dispatch(X);

    expect(log.map((entry) => entry.who)).toEqual(['L1', 'L1', 'L3', 'EL(SCARE_01)']);
    // Inside a listener for the k-th processed Action, getState() is the reducer
    // folded over the first k Actions (R18.13).
    expect(log[0].state).toEqual(afterX.state);
    expect(log[1].state).toEqual(afterY.state);
    expect(log[2].state).toEqual(afterY.state);
    expect(log[3].state).toEqual(afterY.state);
    // L1's own dispatch(Y) only queued Y, so the state was still the one after X.
    expect(stateRightAfterOwnDispatch).toEqual(afterX.state);
    // EL subscribed during X's round: it never receives E1, only Y's event.
    expect(elEvents).toEqual(afterY.events);
    // With the queue drained, getState() is the reducer folded over X then Y.
    expect(store.getState()).toEqual(afterY.state);
  });
});

describe('Engine_Store notifications', () => {
  it('notifies no listener for a dispatch that changes nothing (R18.4)', () => {
    const store = act1Store();
    store.dispatch(X);
    const before = store.getState();

    let stateCalls = 0;
    const events: EngineEvent[] = [];
    store.subscribe(() => {
      stateCalls += 1;
    });
    store.subscribeEvents((event) => {
      events.push(event);
    });

    store.dispatch(X);

    expect(stateCalls).toBe(0);
    expect(events).toEqual([]);
    expect(store.getState()).toBe(before);
  });

  it('notifies State_Listeners before delivering the events of the same dispatch', () => {
    const store = act1Store();
    const log: string[] = [];
    // The Event_Listener subscribes first, so the order is not subscription order.
    store.subscribeEvents((event) => {
      log.push(`event:${event.kind}`);
    });
    store.subscribe(() => {
      log.push('state');
    });

    store.dispatch(X);

    expect(log).toEqual(['state', 'event:CLUE_COLLECTED']);
  });

  it('notifies State_Listeners once for a Preference-only change and delivers no event (R18.3, R18.4)', () => {
    const store = act1Store();
    let callsA = 0;
    let callsB = 0;
    const events: EngineEvent[] = [];
    store.subscribe(() => {
      callsA += 1;
    });
    store.subscribe(() => {
      callsB += 1;
    });
    store.subscribeEvents((event) => {
      events.push(event);
    });

    store.dispatch(setLanguage('VI'));
    expect(store.getState().prefs.language).toBe('VI');
    expect([callsA, callsB]).toEqual([1, 1]);
    expect(events).toEqual([]);

    const before = store.getState();
    store.dispatch(setLanguage('VI'));
    expect([callsA, callsB]).toEqual([1, 1]);
    expect(events).toEqual([]);
    expect(store.getState()).toBe(before);
  });
});

describe('Engine_Store subscriptions', () => {
  it('never calls a listener again after it unsubscribes itself (R18.7)', () => {
    const store = act1Store();

    let selfStateCalls = 0;
    const unsubscribeSelfState = store.subscribe(() => {
      selfStateCalls += 1;
      unsubscribeSelfState();
    });
    const selfEvents: EngineEvent[] = [];
    const unsubscribeSelfEvents = store.subscribeEvents((event) => {
      selfEvents.push(event);
      unsubscribeSelfEvents();
    });
    let otherStateCalls = 0;
    store.subscribe(() => {
      otherStateCalls += 1;
    });
    const otherEvents: EngineEvent[] = [];
    store.subscribeEvents((event) => {
      otherEvents.push(event);
    });

    store.dispatch(X);
    store.dispatch(Y);
    expect(selfStateCalls).toBe(1);
    expect(selfEvents.map((event) => event.kind)).toEqual(['CLUE_COLLECTED']);

    // A second Unsubscribe call does nothing and leaves the other subscriptions alone.
    expect(() => unsubscribeSelfState()).not.toThrow();
    expect(() => unsubscribeSelfEvents()).not.toThrow();
    store.dispatch(setLanguage('VI'));

    expect(selfStateCalls).toBe(1);
    expect(selfEvents).toHaveLength(1);
    expect(otherStateCalls).toBe(3);
    expect(otherEvents.map((event) => event.kind)).toEqual(['CLUE_COLLECTED', 'SCARE']);
  });

  it('treats the same function subscribed twice as two subscriptions', () => {
    const store = act1Store();
    let stateCalls = 0;
    const stateListener = () => {
      stateCalls += 1;
    };
    const events: EngineEvent[] = [];
    const eventListener = (event: EngineEvent) => {
      events.push(event);
    };

    const unsubscribeStateA = store.subscribe(stateListener);
    const unsubscribeStateB = store.subscribe(stateListener);
    const unsubscribeEventsA = store.subscribeEvents(eventListener);
    const unsubscribeEventsB = store.subscribeEvents(eventListener);

    store.dispatch(X);
    expect(stateCalls).toBe(2);
    expect(events.map((event) => event.kind)).toEqual(['CLUE_COLLECTED', 'CLUE_COLLECTED']);

    unsubscribeStateA();
    unsubscribeEventsA();
    store.dispatch(Y);
    expect(stateCalls).toBe(3);
    expect(events.map((event) => event.kind)).toEqual(['CLUE_COLLECTED', 'CLUE_COLLECTED', 'SCARE']);

    unsubscribeStateB();
    unsubscribeEventsB();
    store.dispatch(setLanguage('VI'));
    expect(stateCalls).toBe(3);
    expect(events).toHaveLength(3);
  });

  it('lets a listener error reach the dispatch caller and keeps working afterwards', () => {
    // Only behavior that holds under either listener-error policy is checked:
    // whether the rest of the failing round or queued Actions are delivered is
    // not specified by Requirement 18.
    const store = act1Store();
    const act1 = store.getState();
    const afterX = reduce(act1, X).state;
    const afterY = reduce(afterX, Y).state;

    let throwingCalls = 0;
    store.subscribe(() => {
      throwingCalls += 1;
      if (throwingCalls === 1) throw new Error('listener failed');
    });
    let otherCalls = 0;
    store.subscribe(() => {
      otherCalls += 1;
    });

    expect(() => store.dispatch(X)).toThrow('listener failed');
    expect(store.getState()).toEqual(afterX);

    const throwingBefore = throwingCalls;
    const otherBefore = otherCalls;
    const events: EngineEvent[] = [];
    store.subscribeEvents((event) => {
      events.push(event);
    });

    expect(() => store.dispatch(Y)).not.toThrow();
    expect(store.getState()).toEqual(afterY);
    expect(throwingCalls - throwingBefore).toBe(1);
    expect(otherCalls - otherBefore).toBe(1);
    expect(events.map((event) => event.kind)).toEqual(['SCARE']);

    store.dispatch(setReduceEffects(true));
    expect(otherCalls - otherBefore).toBe(2);
  });
});

describe('Engine_Store API (R18.1)', () => {
  it('exposes exactly getState, dispatch, subscribe and subscribeEvents', () => {
    const store = act1Store();
    expect(Object.keys(store).sort()).toEqual(['dispatch', 'getState', 'subscribe', 'subscribeEvents']);
    expect(typeof store.dispatch).toBe('function');
    expect(typeof store.getState).toBe('function');
    expect(typeof store.subscribe).toBe('function');
    expect(typeof store.subscribeEvents).toBe('function');
  });

  it('store.ts imports only Engine modules: no React, Three.js, DOM or state library', () => {
    const source = readFileSync(fileURLToPath(new URL('./store.ts', import.meta.url)), 'utf8');
    const patterns = [
      // import ... from '<spec>' and export ... from '<spec>', possibly across lines
      /^\s*(?:import|export)\b[^;]*?\bfrom\s*['"]([^'"]+)['"]/gm,
      // import '<spec>'
      /^\s*import\s*['"]([^'"]+)['"]/gm,
    ];
    const specifiers = patterns.flatMap((pattern) =>
      [...source.matchAll(pattern)].map((match) => match[1]),
    );

    expect(specifiers.length).toBeGreaterThan(0);
    const forbidden =
      /^(?:react|react-dom|three|@react-three|redux|@reduxjs|zustand|jsdom|happy-dom|linkedom)(?:\/|$)/;
    for (const specifier of specifiers) {
      expect(specifier.startsWith('./'), specifier).toBe(true);
      expect(forbidden.test(specifier), specifier).toBe(false);
    }
  });
});
