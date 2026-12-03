import { describe, expect, it } from 'vitest';
import {
  cancelRestart,
  confirmRestart,
  createStore,
  getFinalChoice,
  getRunIdentity,
  requestRestart,
  type Action,
  type EngineState,
  type EngineStore,
  type PhoneAction,
} from '../engine';
import { reachBeat4 } from '../engine/__fixtures__/reach';
import { createPresentationContract } from '../interaction/presentationContract';
import { createChoiceGate, type ActivationInput, type ChoiceResult } from './choiceGate';
import { createDroppingStore } from './__fixtures__/DroppingStore';
const click: ActivationInput = { kind: 'click', detail: 1 };
type Setup = {
  store: EngineStore;
  gate: ReturnType<typeof createChoiceGate>;
  bundle: ReturnType<typeof createPresentationContract>;
  dispatched: Action[];
  syncRunCalls: { count: number };
  beat4Run: { value: number | null };
};
/** A gate over `store`, with every Action it dispatches kept in `dispatched`. */
function setup(store: EngineStore): Setup {
  const bundle = createPresentationContract();
  const dispatched: Action[] = [];
  const spyStore: EngineStore = {
    ...store,
    dispatch(action) {
      dispatched.push(action);
      store.dispatch(action);
    },
  };
  const syncRunCalls = { count: 0 };
  const beat4Run: { value: number | null } = { value: getRunIdentity(store.getState()) };
  const gate = createChoiceGate({
    store: spyStore,
    contract: bundle.contract,
    beat4RunId: () => beat4Run.value,
    syncRun: () => {
      syncRunCalls.count += 1;
    },
  });
  return { store, gate, bundle, dispatched, syncRunCalls, beat4Run };
}
function chooseActions(dispatched: readonly Action[]): Action[] {
  return dispatched.filter((action) => action.type === 'CHOOSE');
}
describe('choice gate refusals dispatch nothing', () => {
  it('refuses a key repeat with repeat', () => {
    const s = setup(createStore(reachBeat4(true)));
    expect(s.gate.activate('TRANSFER', { kind: 'key', repeat: true })).toEqual({ kind: 'refused', reason: 'repeat' });
    expect(s.dispatched).toEqual([]);
    expect(getFinalChoice(s.store.getState())).toBeNull();
    expect(s.gate.getSnapshot().inFlight).toBe(false);
  });
  it('refuses the second click of a multi-click with multiClick', () => {
    const s = setup(createStore(reachBeat4(true)));
    expect(s.gate.activate('TRANSFER', { kind: 'click', detail: 2 })).toEqual({
      kind: 'refused',
      reason: 'multiClick',
    });
    expect(s.dispatched).toEqual([]);
    expect(s.gate.getSnapshot().inFlight).toBe(false);
  });
  it('refuses an activation while the lock is held with inFlight', () => {
    const s = setup(createStore(reachBeat4(true)));
    expect(s.gate.activate('DECLINE', click)).toEqual({ kind: 'recorded', choice: 'CHOICE_B' });
    expect(chooseActions(s.dispatched)).toHaveLength(1);
    expect(s.gate.activate('TRANSFER', click)).toEqual({ kind: 'refused', reason: 'inFlight' });
    expect(chooseActions(s.dispatched)).toHaveLength(1);
    expect(getFinalChoice(s.store.getState())).toBe('CHOICE_B');
  });
  it('refuses with notEnabled while Beat 4 is not presented', () => {
    const s = setup(createStore(reachBeat4(false)));
    expect(s.gate.activate('TRANSFER', click)).toEqual({ kind: 'refused', reason: 'notEnabled' });
    expect(s.dispatched).toEqual([]);
  });
  it('refuses with notEnabled outside Beat 4', () => {
    const s = setup(createStore(reachBeat4(true)));
    s.store.dispatch({ type: 'CHOOSE', phoneAction: 'TRANSFER' });
    const afterChoice = createStore(s.store.getState());
    const late = setup(afterChoice);
    expect(late.gate.activate('TRANSFER', click)).toEqual({ kind: 'refused', reason: 'notEnabled' });
    expect(late.dispatched).toEqual([]);
  });
  it('refuses with alreadyChosen when a Final_Choice is recorded and the buttons are still enabled', () => {
    const base = reachBeat4(true);
    const chosen: EngineState = { ...base, run: { ...base.run, finalChoice: 'CHOICE_A' } };
    const s = setup(createStore(chosen));
    expect(s.gate.activate('DECLINE', click)).toEqual({ kind: 'refused', reason: 'alreadyChosen' });
    expect(s.dispatched).toEqual([]);
  });
  it('refuses with paused while the Pause_Menu is open, and accepts after it closes', () => {
    const s = setup(createStore(reachBeat4(true)));
    s.bundle.pause.open();
    expect(s.gate.activate('ANSWER', click)).toEqual({ kind: 'refused', reason: 'paused' });
    expect(s.dispatched).toEqual([]);
    s.bundle.pause.close();
    expect(s.gate.activate('ANSWER', click)).toEqual({ kind: 'recorded', choice: 'CHOICE_C' });
  });
  it('refuses with restartConfirmation while the dialog is visible, and accepts after cancel', () => {
    const s = setup(createStore(reachBeat4(true)));
    s.store.dispatch(requestRestart());
    expect(s.gate.activate('TRANSFER', click)).toEqual({ kind: 'refused', reason: 'restartConfirmation' });
    expect(s.dispatched).toEqual([]);
    s.store.dispatch(cancelRestart());
    expect(s.gate.activate('TRANSFER', click)).toEqual({ kind: 'recorded', choice: 'CHOICE_A' });
  });
  it('refuses with otherRun when the recorded Beat 4 Run is another Run or none', () => {
    const s = setup(createStore(reachBeat4(true)));
    s.beat4Run.value = getRunIdentity(s.store.getState()) + 1;
    expect(s.gate.activate('TRANSFER', click)).toEqual({ kind: 'refused', reason: 'otherRun' });
    s.beat4Run.value = null;
    expect(s.gate.activate('TRANSFER', click)).toEqual({ kind: 'refused', reason: 'otherRun' });
    expect(s.dispatched).toEqual([]);
  });
  it('refuses with unlisted for a phoneAction the Selector does not list', () => {
    const s = setup(createStore(reachBeat4(true)));
    expect(s.gate.activate('HANG_UP' as PhoneAction, click)).toEqual({ kind: 'refused', reason: 'unlisted' });
    expect(s.dispatched).toEqual([]);
    expect(s.gate.getSnapshot().inFlight).toBe(false);
  });
  it('applies the refusal order when several reasons hold', () => {
    const s = setup(createStore(reachBeat4(false)));
    s.bundle.pause.open();
    s.store.dispatch(requestRestart());
    s.beat4Run.value = null;
    const unlisted = 'HANG_UP' as PhoneAction;
    expect(s.gate.activate(unlisted, { kind: 'key', repeat: true })).toEqual({ kind: 'refused', reason: 'repeat' });
    expect(s.gate.activate(unlisted, { kind: 'click', detail: 2 })).toEqual({ kind: 'refused', reason: 'multiClick' });
    expect(s.gate.activate(unlisted, click)).toEqual({ kind: 'refused', reason: 'notEnabled' });
    expect(s.dispatched).toEqual([]);
  });
  it('runs syncRun once at the start of every activation, refused or not', () => {
    const s = setup(createStore(reachBeat4(true)));
    s.gate.activate('TRANSFER', { kind: 'key', repeat: true });
    s.gate.activate('TRANSFER', click);
    s.gate.activate('TRANSFER', click);
    expect(s.syncRunCalls.count).toBe(3);
  });
});
describe('choice gate with the real store', () => {
  it.each([
    ['TRANSFER', 'CHOICE_A'],
    ['DECLINE', 'CHOICE_B'],
    ['ANSWER', 'CHOICE_C'],
  ] as const)('records %s as %s and keeps the lock', (phoneAction, choice) => {
    const s = setup(createStore(reachBeat4(true)));
    const runId = getRunIdentity(s.store.getState());
    expect(s.gate.activate(phoneAction, click)).toEqual({ kind: 'recorded', choice });
    expect(s.dispatched).toEqual([{ type: 'CHOOSE', phoneAction }]);
    expect(getFinalChoice(s.store.getState())).toBe(choice);
    expect(s.gate.getSnapshot()).toEqual({ runId, inFlight: true });
  });
  it('accepts a key activation without repeat', () => {
    const s = setup(createStore(reachBeat4(true)));
    expect(s.gate.activate('TRANSFER', { kind: 'key', repeat: false })).toEqual({
      kind: 'recorded',
      choice: 'CHOICE_A',
    });
  });
  it('sets the lock before choose is dispatched and tells subscribers once', () => {
    const s = setup(createStore(reachBeat4(true)));
    const seen: boolean[] = [];
    s.gate.subscribe(() => seen.push(s.gate.getSnapshot().inFlight));
    s.gate.activate('TRANSFER', click);
    expect(seen).toEqual([true]);
    expect(s.dispatched).toHaveLength(1);
  });
  it('refuses with inFlight an activation made from a store listener during the dispatch', () => {
    const s = setup(createStore(reachBeat4(true)));
    const nested: ChoiceResult[] = [];
    s.store.subscribe(() => {
      nested.push(s.gate.activate('DECLINE', click));
    });
    expect(s.gate.activate('TRANSFER', click)).toEqual({ kind: 'recorded', choice: 'CHOICE_A' });
    expect(nested).toEqual([{ kind: 'refused', reason: 'inFlight' }]);
    expect(chooseActions(s.dispatched)).toHaveLength(1);
    expect(getFinalChoice(s.store.getState())).toBe('CHOICE_A');
  });
  it('reads the lock as released once the Run changes', () => {
    const s = setup(createStore(reachBeat4(true)));
    s.gate.activate('TRANSFER', click);
    const before = s.gate.getSnapshot();
    expect(before.inFlight).toBe(true);
    s.store.dispatch(requestRestart());
    s.store.dispatch(confirmRestart());
    const after = s.gate.getSnapshot();
    expect(after.runId).not.toBe(before.runId);
    expect(after.inFlight).toBe(false);
  });
});
describe('choice gate snapshot and subscription', () => {
  it('returns the same snapshot object until the lock changes', () => {
    const s = setup(createStore(reachBeat4(true)));
    const first = s.gate.getSnapshot();
    expect(s.gate.getSnapshot()).toBe(first);
    s.gate.activate('TRANSFER', { kind: 'key', repeat: true });
    expect(s.gate.getSnapshot()).toBe(first);
    s.gate.activate('TRANSFER', click);
    const second = s.gate.getSnapshot();
    expect(second).not.toBe(first);
    expect(s.gate.getSnapshot()).toBe(second);
  });
  it('does not notify for a refusal and stops notifying after unsubscribe', () => {
    const s = setup(createStore(reachBeat4(true)));
    let calls = 0;
    const unsubscribe = s.gate.subscribe(() => {
      calls += 1;
    });
    s.gate.activate('TRANSFER', { kind: 'click', detail: 2 });
    expect(calls).toBe(0);
    unsubscribe();
    unsubscribe();
    s.gate.activate('TRANSFER', click);
    expect(calls).toBe(0);
  });
});
describe('choice gate when the Engine does not record the choice', () => {
  it('returns notRecorded, releases the lock and allows exactly one more choose on a new single click', () => {
    const dropping = createDroppingStore(createStore(reachBeat4(true)));
    const s = setup(dropping);
    const seen: boolean[] = [];
    s.gate.subscribe(() => seen.push(s.gate.getSnapshot().inFlight));
    expect(s.gate.activate('TRANSFER', click)).toEqual({ kind: 'notRecorded' });
    expect(dropping.dropped).toEqual([{ type: 'CHOOSE', phoneAction: 'TRANSFER' }]);
    expect(s.gate.getSnapshot().inFlight).toBe(false);
    expect(seen).toEqual([true, false]);
    expect(getFinalChoice(dropping.getState())).toBeNull();
    expect(s.gate.activate('TRANSFER', { kind: 'key', repeat: true })).toEqual({ kind: 'refused', reason: 'repeat' });
    expect(s.gate.activate('TRANSFER', { kind: 'click', detail: 2 })).toEqual({
      kind: 'refused',
      reason: 'multiClick',
    });
    expect(dropping.dropped).toHaveLength(1);
    expect(s.gate.activate('DECLINE', click)).toEqual({ kind: 'notRecorded' });
    expect(dropping.dropped).toEqual([
      { type: 'CHOOSE', phoneAction: 'TRANSFER' },
      { type: 'CHOOSE', phoneAction: 'DECLINE' },
    ]);
    expect(s.gate.getSnapshot().inFlight).toBe(false);
  });
  it('refuses with inFlight an activation made from inside the dispatch', () => {
    const real = createStore(reachBeat4(true));
    const nested: ChoiceResult[] = [];
    let gate: ReturnType<typeof createChoiceGate> | null = null;
    const hooked: EngineStore = {
      ...real,
      dispatch(action) {
        if (action.type === 'CHOOSE' && gate !== null) nested.push(gate.activate('DECLINE', click));
      },
    };
    const bundle = createPresentationContract();
    gate = createChoiceGate({
      store: hooked,
      contract: bundle.contract,
      beat4RunId: () => getRunIdentity(real.getState()),
      syncRun: () => {},
    });
    expect(gate.activate('TRANSFER', click)).toEqual({ kind: 'notRecorded' });
    expect(nested).toEqual([{ kind: 'refused', reason: 'inFlight' }]);
  });
});
