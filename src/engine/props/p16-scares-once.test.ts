// Feature: case-engine, Property 16: SCARE_01-03 once and event identities unique
// SCARE_01, SCARE_02 and SCARE_03 are each emitted at most once per Run; SCARE_01
// is emitted only by the first close of the OBJ_01 close-up after its first
// opening; every Engine_Event identity (actual runId and seq) is unique within
// the Run.
//
// **Validates: Requirements 13.1, 13.2, 13.3, 13.5, 13.6**
//
// How the test works:
//
// - Sequences start in START_MENU or ACT1 and are folded Action by Action through
//   the pure reducer. A model beside it follows, per Run, the first opening of
//   the OBJ_01 close-up and whether SCARE_01 has played. After each Action the
//   test checks which scares were emitted and why:
//     SCARE_01  exactly the first close after the first opening (a close before
//               any opening, or after SCARE_01, emits nothing: R13.6),
//     SCARE_02  exactly when CLUE_02 is newly collected, right after its event,
//     SCARE_03  exactly the first six-finger mark, after CLUE_COLLECTED(CLUE_05)
//               when that mark also completes CLUE_05.
//   It also checks that an Action emits each scare at most once and that the
//   Run's scares never repeat.
// - Identities: every `{ runId, seq }` over the whole sequence is unique, the
//   `seq` of a Run counts 0, 1, 2, ... in emission order, every event carries the
//   `runId` of the state it came from, and `nextSeq` equals the events so far.
// - The same sequences then run through a real Engine_Store with two
//   Event_Listeners. Both must receive exactly the reducer's events, each once,
//   in emission order. PICK_UP_LOAN_NOTE and the second tab 2 anomaly emit two
//   events in one dispatch, so this is where R18.5's order within one dispatch is
//   exercised with real Actions.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { actionArb, startStateArb } from '../__fixtures__/arbitraries';
import { applyAll, reachAct1 } from '../__fixtures__/reach';
import {
  acceptCase,
  closeObj01Closeup,
  createStore,
  dispatch,
  markTab2Anomaly,
  openObj01Closeup,
  pickUpLoanNote,
  requestRestart,
  confirmRestart,
  cancelRestart,
  selectCase,
  startGame,
  type Action,
  type EngineEvent,
  type EngineState,
  type ScareId,
} from '../index';

/** Mostly the interactions that emit scares, with the menu flow and Restart now and then. */
const scareActionArb: fc.Arbitrary<Action> = fc.oneof(
  { weight: 4, arbitrary: fc.constantFrom(openObj01Closeup(), closeObj01Closeup()) },
  { weight: 3, arbitrary: fc.constant(pickUpLoanNote()) },
  { weight: 3, arbitrary: fc.constantFrom(markTab2Anomaly('SIX_FINGER'), markTab2Anomaly('CERT_TEXT')) },
  { weight: 1, arbitrary: fc.constantFrom(requestRestart(), confirmRestart(), cancelRestart()) },
  { weight: 1, arbitrary: fc.constantFrom(startGame(), selectCase('case_01_dem_xe_so'), acceptCase()) },
  { weight: 1, arbitrary: actionArb },
);
const scareSequenceArb: fc.Arbitrary<Action[]> = fc.array(scareActionArb, { maxLength: 60, size: 'max' });
const wholeAlphabetArb: fc.Arbitrary<Action[]> = fc.array(actionArb, { maxLength: 60, size: 'max' });

const labelOf = (event: EngineEvent): string => (event.kind === 'SCARE' ? event.scare : event.clueId);

type Tally = { scares: Record<ScareId, number>; multiEventDispatches: number };
const noTally = (): Tally => ({
  scares: { SCARE_01: 0, SCARE_02: 0, SCARE_03: 0, SCARE_04: 0, SCARE_05: 0 },
  multiEventDispatches: 0,
});

/** Folds `actions` and checks Property 16 after each Action; returns every event in order. */
function foldAndCheck(start: EngineState, actions: readonly Action[], tally: Tally = noTally()): EngineEvent[] {
  let state = start;
  const all: EngineEvent[] = [];
  const identities = new Set<string>();
  const scaresByRun = new Map<number, Set<ScareId>>();
  // Per Run: opened = the OBJ_01 close-up was opened, played = SCARE_01 played.
  let model = { runId: start.run.runId, opened: false, played: false };
  for (const action of actions) {
    const before = state;
    const { state: next, events } = dispatch(before, action);
    if (next.run.runId !== model.runId) model = { runId: next.run.runId, opened: false, played: false };
    const evaluated = before.run.phase === 'ACT1' && !before.run.restartConfirmationVisible;

    // SCARE_01: exactly the first close after the first opening (R13.1, R13.6).
    const scares = events.flatMap((e) => (e.kind === 'SCARE' ? [e.scare] : []));
    const expectScare01 = evaluated && action.type === 'CLOSE_OBJ01_CLOSEUP' && model.opened && !model.played;
    expect(scares.includes('SCARE_01'), `SCARE_01 after ${action.type}`).toBe(expectScare01);
    if (evaluated && action.type === 'OPEN_OBJ01_CLOSEUP') model.opened = true;
    if (expectScare01) model.played = true;
    if (evaluated && action.type === 'CLOSE_OBJ01_CLOSEUP' && !expectScare01) {
      // A close before any opening, or after SCARE_01, changes nothing (R13.6).
      expect(next).toBe(before);
      expect(events).toEqual([]);
    }

    // SCARE_02: exactly when CLUE_02 is newly collected, right after its event (R13.2).
    const clue02Events = events.filter((e) => e.kind === 'CLUE_COLLECTED' && e.clueId === 'CLUE_02');
    expect(scares.includes('SCARE_02')).toBe(clue02Events.length === 1);
    if (clue02Events.length === 1) {
      const at = events.indexOf(clue02Events[0]!);
      expect(events[at + 1]).toMatchObject({ kind: 'SCARE', scare: 'SCARE_02' });
    }

    // SCARE_03: exactly the first six-finger mark, after CLUE_05 when it completes it (R13.3).
    const expectScare03 =
      evaluated &&
      action.type === 'MARK_TAB2_ANOMALY' &&
      action.anomaly === 'SIX_FINGER' &&
      !before.run.tab2.sixFinger;
    expect(scares.includes('SCARE_03')).toBe(expectScare03);
    if (expectScare03) {
      expect(events.at(-1)).toMatchObject({ kind: 'SCARE', scare: 'SCARE_03' });
      if (events.length === 2) expect(events[0]).toMatchObject({ kind: 'CLUE_COLLECTED', clueId: 'CLUE_05' });
    }

    // Once per Run, and at most once per Action (R13.5).
    const emittedInRun = scaresByRun.get(next.run.runId) ?? new Set<ScareId>();
    for (const scare of scares) {
      expect(emittedInRun.has(scare), `${scare} twice in Run ${next.run.runId}`).toBe(false);
      emittedInRun.add(scare);
      tally.scares[scare] += 1;
    }
    scaresByRun.set(next.run.runId, emittedInRun);
    expect(new Set(scares).size).toBe(scares.length);
    if (events.length > 1) tally.multiEventDispatches += 1;

    // Identities: unique, consecutive from 0 in each Run, carrying the Run's runId.
    events.forEach((event, index) => {
      const key = `${event.id.runId}:${event.id.seq}`;
      expect(identities.has(key), `identity ${key} repeated`).toBe(false);
      identities.add(key);
      expect(event.id.runId).toBe(before.run.runId);
      expect(event.id.seq).toBe(before.run.nextSeq + index);
    });
    expect(next.run.nextSeq).toBe(next.run.runId === before.run.runId ? before.run.nextSeq + events.length : 0);
    all.push(...events);
    state = next;
  }
  return all;
}

/** Runs `actions` through a real store with two Event_Listeners; returns what each received. */
function throughStore(start: EngineState, actions: readonly Action[]): { first: EngineEvent[]; second: EngineEvent[] } {
  const store = createStore(start);
  const first: EngineEvent[] = [];
  const second: EngineEvent[] = [];
  store.subscribeEvents((event) => first.push(event));
  store.subscribeEvents((event) => second.push(event));
  for (const action of actions) store.dispatch(action);
  return { first, second };
}

describe('Property 16: SCARE_01-03 once and event identities unique', () => {
  test.prop([startStateArb, scareSequenceArb], { numRuns: 300 })(
    'holds over sequences weighted towards the scare triggers',
    (start, actions) => {
      foldAndCheck(start, actions);
    },
  );

  test.prop([startStateArb, wholeAlphabetArb], { numRuns: 200 })(
    'holds over sequences of the whole alphabet',
    (start, actions) => {
      foldAndCheck(start, actions);
    },
  );

  test.prop([startStateArb, scareSequenceArb], { numRuns: 200 })(
    'a real store delivers each event once to every Event_Listener, in emission order (R18.5)',
    (start, actions) => {
      const expected = applyAll(start, actions).events;
      const { first, second } = throughStore(start, actions);
      expect(first).toEqual(expected);
      expect(second).toEqual(expected);
    },
  );

  it('the generator emits all three scares and several events in one dispatch often enough', () => {
    const tally = noTally();
    for (const [start, actions] of fc.sample(fc.tuple(startStateArb, scareSequenceArb), { numRuns: 200, seed: 16 })) {
      foldAndCheck(start, actions, tally);
    }
    expect(tally.scares.SCARE_01).toBeGreaterThanOrEqual(60);
    expect(tally.scares.SCARE_02).toBeGreaterThanOrEqual(60);
    expect(tally.scares.SCARE_03).toBeGreaterThanOrEqual(60);
    expect(tally.multiEventDispatches).toBeGreaterThanOrEqual(40);
  });
});

describe('Property 16 worked examples', () => {
  it('a close before any opening emits nothing, and so does a close after SCARE_01 (R13.6)', () => {
    const start = reachAct1();
    expect(dispatch(start, closeObj01Closeup())).toEqual({ state: start, events: [] });
    const played = applyAll(start, [openObj01Closeup(), closeObj01Closeup()]);
    expect(played.events.map(labelOf)).toEqual(['CLUE_01', 'SCARE_01']);
    expect(dispatch(played.state, closeObj01Closeup())).toEqual({ state: played.state, events: [] });
  });

  it('the loan note emits CLUE_COLLECTED then SCARE_02, delivered in that order to every listener', () => {
    const { events } = applyAll(reachAct1(), [pickUpLoanNote()]);
    expect(events.map(labelOf)).toEqual(['CLUE_02', 'SCARE_02']);
    expect(events.map((e) => e.id.seq)).toEqual([0, 1]);
    const { first, second } = throughStore(reachAct1(), [pickUpLoanNote()]);
    expect(first.map(labelOf)).toEqual(['CLUE_02', 'SCARE_02']);
    expect(second).toEqual(first);
  });

  it('the second tab 2 anomaly emits CLUE_05 then, when it is the six-finger mark, SCARE_03', () => {
    const certFirst = applyAll(reachAct1(), [markTab2Anomaly('CERT_TEXT'), markTab2Anomaly('SIX_FINGER')]);
    expect(certFirst.events.map(labelOf)).toEqual(['CLUE_05', 'SCARE_03']);
    const sixFirst = applyAll(reachAct1(), [markTab2Anomaly('SIX_FINGER'), markTab2Anomaly('CERT_TEXT')]);
    expect(sixFirst.events.map(labelOf)).toEqual(['SCARE_03', 'CLUE_05']);
  });

  it('a Restart gives the new Run its own identities and its own scares (R13.5)', () => {
    const events = applyAll(reachAct1(), [
      pickUpLoanNote(),
      requestRestart(),
      confirmRestart(),
      acceptCase(),
      pickUpLoanNote(),
    ]).events;
    expect(events.map((e) => `${e.id.runId}:${e.id.seq}:${labelOf(e)}`)).toEqual([
      '0:0:CLUE_02',
      '0:1:SCARE_02',
      '1:0:CLUE_02',
      '1:1:SCARE_02',
    ]);
  });
});
