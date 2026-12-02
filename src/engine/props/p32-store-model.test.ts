// Feature: case-engine, Property 32: Engine_Store model equivalence and notification discipline
// For any Action sequence dispatched through one Engine_Store, with State_Listeners
// and Event_Listeners subscribing, unsubscribing and dispatching re-entrantly at
// generated points: inside a listener notified for the k-th processed Action,
// getState() equals the reducer applied to the first k processed Actions, also
// right after that listener's own dispatch call returns; after the outermost
// dispatch call returns, it equals the reducer applied to every processed Action;
// State_Listeners are notified exactly once for each dispatch that changes
// Run_State or the Preferences and never for other dispatches; a listener that
// subscribes during a dispatch's notifications is not notified for it and is
// notified for every later processed dispatch; a listener that unsubscribes
// receives nothing from that moment, including later in the same round; each
// Event_Listener receives each Engine_Event of every dispatch it is eligible
// for, once, in emission order, compared by actual runId and seq.
//
// **Validates: Requirements 18.2, 18.3, 18.4, 18.5, 18.6, 18.7, 18.12, 18.13, 18.14**
//
// How the test works:
//
// - Each generated StoreStep is one stateless fc.Command. fc.modelRun runs it
//   on a real Engine_Store and on `StoreModel`, then compares the trace of every
//   listener call, the state each call read through getState(), and the state
//   after the step.
// - Both sides run the same scenario program (`perform`, `callListener`), so
//   the fixture's running rules apply the same way on each: a Trigger fires on
//   its listener's `onCall`-th call (0-based), Triggers of one call fire in list
//   order, a listener created by a Reaction has no Triggers, and an unsubscribe
//   `target` picks from the live subscriptions of both kinds, in subscription
//   order, modulo their count.
// - `StoreModel` follows Requirement 18 and design "Engine_Store", not
//   store.ts, and uses the pure reducer as its state oracle. It keeps its own
//   FIFO queue, takes the eligibility snapshot when the notifications of each
//   processed Action begin, re-checks a subscription before each call, and
//   decides whether an Action changes anything by comparing Run_State and the
//   Preferences structurally, because R18.4 is about values, not object
//   identity.
// - R18 leaves the order between listeners open; design step 4 and its worked
//   example fix it: every State_Listener in subscription order, then each
//   Engine_Event in emission order to every Event_Listener in subscription
//   order. The model needs that order because listeners react: whoever is
//   called first decides who is unsubscribed before their turn.
import { isDeepStrictEqual } from 'node:util';
import { fc, test } from '@fast-check/vitest';
import { expect, vi } from 'vitest';
import {
  startLabelArb,
  startStateFor,
  storeStepArb,
  type Reaction,
  type StartLabel,
  type StoreStep,
  type Trigger,
} from '../__fixtures__/arbitraries';
import {
  CASE_CATALOG,
  acceptCase,
  cancelRestart,
  closeObj01Closeup,
  confirmRestart,
  createStore,
  markTab2Anomaly,
  openObj01Closeup,
  pickUpLoanNote,
  dispatch as reduce,
  requestRestart,
  selectCase,
  setLanguage,
  setReduceEffects,
  startGame,
  type Action,
  type EngineEvent,
  type EngineState,
  type EngineStore,
  type Unsubscribe,
} from '../index';
import type { DispatchResult } from '../reducer';

// ---------------------------------------------------------------------------
// Several Engine_Events per Action (R18.5)
// ---------------------------------------------------------------------------
//
// Since task 7.1 two real Actions emit two Engine_Events in one dispatch
// (PICK_UP_LOAN_NOTE: CLUE_COLLECTED then SCARE_02; the second tab 2 anomaly:
// CLUE_COLLECTED(CLUE_05) and, for the six-finger mark, SCARE_03), and
// `m1ActionArb` draws both, so the first property exercises the order within
// one dispatch with the real reducer. The second property runs with
// `multiEvent.on`, for dispatches with more events: the reducer module seen
// by both the store and the model (through `../index`) then follows each
// emitted event with a copy carrying the next `seq`, and advances `nextSeq`
// to match, so every event-emitting Action emits two events in a known order.
// Both sides use the same reducer, so the model stays the oracle; with the
// flag off the reducer is the real one, unchanged.

const multiEvent = vi.hoisted(() => ({ on: false }));

vi.mock('../reducer', async (importOriginal) => {
  const original = await importOriginal<typeof import('../reducer')>();
  const dispatch = (state: EngineState, action: Action): DispatchResult => {
    const result = original.dispatch(state, action);
    if (!multiEvent.on || result.events.length === 0) return result;
    const events = result.events.flatMap((event, index) => [
      { ...event, id: { runId: event.id.runId, seq: event.id.seq + index } },
      { ...event, id: { runId: event.id.runId, seq: event.id.seq + index + 1 } },
    ]);
    const run = { ...result.state.run, nextSeq: result.state.run.nextSeq + result.events.length };
    return { state: { ...result.state, run }, events };
  };
  return { ...original, dispatch };
});

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------
//
// Half of the steps come from the shared `storeStepArb`. Its Actions span the
// whole alphabet, and many of them are no-ops in the Phases the scenarios
// reach. The other half come from `m1StepArb`, whose Actions are the menu flow,
// the Restart, the Preferences and the ACT1 Actions that emit Engine_Events,
// one or two per dispatch, so state changes and events are frequent.

/** Picks one of `actions`, each frozen like the fixture's Actions. */
const oneOfActions = (...actions: Action[]): fc.Arbitrary<Action> =>
  fc.constantFrom(...actions.map((action) => Object.freeze(action)));

/** Actions that change the state in some Phase, weighted towards those that emit Engine_Events. */
const m1ActionArb: fc.Arbitrary<Action> = fc.oneof(
  // CLUE_COLLECTED on the first opening in a Run, SCARE on the first closing after it.
  { weight: 4, arbitrary: oneOfActions(openObj01Closeup(), closeObj01Closeup()) },
  // Two Engine_Events in one dispatch (task 7.1).
  {
    weight: 3,
    arbitrary: oneOfActions(pickUpLoanNote(), markTab2Anomaly('SIX_FINGER'), markTab2Anomaly('CERT_TEXT')),
  },
  // The Restart that starts a new Run, in which both events can fire again.
  { weight: 3, arbitrary: oneOfActions(requestRestart(), confirmRestart(), cancelRestart()) },
  // The menu flow into ACT1.
  { weight: 2, arbitrary: oneOfActions(startGame(), selectCase(CASE_CATALOG[0].caseId), acceptCase()) },
  // The Preferences, in any Phase.
  {
    weight: 2,
    arbitrary: oneOfActions(
      setLanguage('VI'),
      setLanguage('EN'),
      setReduceEffects(false),
      setReduceEffects(true),
    ),
  },
);

/**
 * The fixture's Reactions, with dispatches drawn from `m1ActionArb` and
 * unsubscribes twice as likely, so more listeners leave before their turn.
 */
const m1ReactionArb: fc.Arbitrary<Reaction> = fc.oneof(
  { weight: 3, arbitrary: m1ActionArb.map((action): Reaction => ({ kind: 'dispatch', action })) },
  { weight: 1, arbitrary: fc.constant<Reaction>({ kind: 'subscribeState' }) },
  { weight: 1, arbitrary: fc.constant<Reaction>({ kind: 'subscribeEvents' }) },
  {
    weight: 2,
    arbitrary: fc.nat({ max: 15 }).map((target): Reaction => ({ kind: 'unsubscribe', target })),
  },
);

const m1TriggersArb: fc.Arbitrary<Trigger[]> = fc.array(
  fc.record({ onCall: fc.integer({ min: 0, max: 3 }), reaction: m1ReactionArb }),
  { maxLength: 3 },
);

const m1StepArb: fc.Arbitrary<StoreStep> = fc.oneof(
  { weight: 2, arbitrary: m1ActionArb.map((action): StoreStep => ({ kind: 'dispatch', action })) },
  {
    weight: 1,
    arbitrary: m1TriggersArb.map((triggers): StoreStep => ({ kind: 'subscribeState', triggers })),
  },
  {
    weight: 1,
    arbitrary: m1TriggersArb.map((triggers): StoreStep => ({ kind: 'subscribeEvents', triggers })),
  },
);

const stepArb: fc.Arbitrary<StoreStep> = fc.oneof(storeStepArb, m1StepArb);

// ---------------------------------------------------------------------------
// Labels for counterexamples and assertion messages
// ---------------------------------------------------------------------------

/** `SET_LANGUAGE "EN"`: the type, then each payload value as JSON. */
function describeAction(action: Action): string {
  const { type, ...payload } = action;
  return [type, ...Object.values(payload).map((value) => JSON.stringify(value))].join(' ');
}

function describeReaction(reaction: Reaction): string {
  switch (reaction.kind) {
    case 'dispatch':
      return `dispatch(${describeAction(reaction.action)})`;
    case 'subscribeState':
    case 'subscribeEvents':
      return `${reaction.kind}()`;
    case 'unsubscribe':
      return `unsubscribe(${reaction.target})`;
  }
}

/** `subscribeState(on call 0: dispatch(OPEN_OBJ01_CLOSEUP); on call 2: unsubscribe(5))`. */
function describeStep(step: StoreStep): string {
  switch (step.kind) {
    case 'dispatch':
      return `dispatch(${describeAction(step.action)})`;
    case 'subscribeState':
    case 'subscribeEvents': {
      const triggers = step.triggers.map(
        (trigger) => `on call ${trigger.onCall}: ${describeReaction(trigger.reaction)}`,
      );
      return `${step.kind}(${triggers.join('; ')})`;
    }
    case 'unsubscribe':
      return `unsubscribe(${step.target})`;
  }
}

// ---------------------------------------------------------------------------
// The scenario program, run the same way on the real store and on the model
// ---------------------------------------------------------------------------

/** One subscription made by the scenario. */
type ScenarioListener = {
  /** `S` (State_Listener) or `E` (Event_Listener), then the subscription ordinal: S0, E1, ... */
  readonly name: string;
  readonly kind: 'state' | 'events';
  readonly triggers: readonly Trigger[];
  /** Calls received so far, which is also the 0-based number of the next call. */
  calls: number;
  /** Subscribed and not yet unsubscribed by the scenario. */
  live: boolean;
};

/** Who subscribes or unsubscribes: a listener during its call, or the step itself. */
type Actor = { readonly listener: string } | 'top';

/** One entry of a step's trace, in the order it happened. */
type TraceEntry =
  | {
      readonly what: 'call';
      readonly who: string;
      readonly call: number;
      /** Only for an Event_Listener call. */
      readonly event?: EngineEvent;
    }
  | { readonly what: 'dispatched'; readonly who: string; readonly action: string }
  | { readonly what: 'subscribed'; readonly by: Actor; readonly who: string }
  | { readonly what: 'unsubscribed'; readonly by: Actor; readonly who: string | null };

/** What the scenario runs on: the real Engine_Store or `StoreModel`. */
interface Host {
  /** Every ScenarioListener, in subscription order. */
  readonly listeners: ScenarioListener[];
  /** Records `entry`; with `withState`, also what getState() returns now. */
  note(entry: TraceEntry, withState: boolean): void;
  dispatch(action: Action): void;
  subscribe(listener: ScenarioListener): void;
  unsubscribe(listener: ScenarioListener): void;
}

/** Runs a top-level step (`by` is 'top') or the Reaction of a Trigger of listener `by`. */
function perform(host: Host, by: Actor, operation: StoreStep | Reaction): void {
  switch (operation.kind) {
    case 'dispatch':
      host.dispatch(operation.action);
      if (by !== 'top') {
        host.note(
          { what: 'dispatched', who: by.listener, action: describeAction(operation.action) },
          true,
        );
      }
      return;
    case 'subscribeState':
    case 'subscribeEvents': {
      const kind = operation.kind === 'subscribeState' ? 'state' : 'events';
      const listener: ScenarioListener = {
        name: `${kind === 'state' ? 'S' : 'E'}${host.listeners.length}`,
        kind,
        // A top-level step carries Triggers; a listener created by a Reaction has none.
        triggers: 'triggers' in operation ? operation.triggers : [],
        calls: 0,
        live: true,
      };
      host.listeners.push(listener);
      host.note({ what: 'subscribed', by, who: listener.name }, false);
      host.subscribe(listener);
      return;
    }
    case 'unsubscribe': {
      const live = host.listeners.filter((listener) => listener.live);
      const listener = live.length === 0 ? null : live[operation.target % live.length];
      host.note({ what: 'unsubscribed', by, who: listener === null ? null : listener.name }, false);
      if (listener === null) return;
      listener.live = false;
      host.unsubscribe(listener);
      return;
    }
  }
}

/** One call of a listener: record it, then run the Triggers set for this call. */
function callListener(host: Host, listener: ScenarioListener, event: EngineEvent | null): void {
  const call = listener.calls;
  listener.calls += 1;
  host.note(
    event === null
      ? { what: 'call', who: listener.name, call }
      : { what: 'call', who: listener.name, call, event },
    true,
  );
  for (const trigger of listener.triggers) {
    if (trigger.onCall === call) perform(host, { listener: listener.name }, trigger.reaction);
  }
}

// ---------------------------------------------------------------------------
// The real Engine_Store
// ---------------------------------------------------------------------------

type Observed = { readonly entry: TraceEntry; readonly state?: EngineState };

class RealStore implements Host {
  readonly listeners: ScenarioListener[] = [];
  readonly store: EngineStore;
  /** What the listeners did and saw during the current step. */
  log: Observed[] = [];
  private readonly unsubscribes = new Map<ScenarioListener, Unsubscribe>();

  constructor(store: EngineStore) {
    this.store = store;
  }

  note(entry: TraceEntry, withState: boolean): void {
    this.log.push(withState ? { entry, state: this.store.getState() } : { entry });
  }

  dispatch(action: Action): void {
    this.store.dispatch(action);
  }

  subscribe(listener: ScenarioListener): void {
    const unsubscribe =
      listener.kind === 'state'
        ? this.store.subscribe(() => callListener(this, listener, null))
        : this.store.subscribeEvents((event) => callListener(this, listener, event));
    this.unsubscribes.set(listener, unsubscribe);
  }

  unsubscribe(listener: ScenarioListener): void {
    const unsubscribe = this.unsubscribes.get(listener);
    if (unsubscribe === undefined) throw new Error(`test bug: ${listener.name} has no Unsubscribe`);
    unsubscribe();
  }
}

// ---------------------------------------------------------------------------
// The model of Requirement 18
// ---------------------------------------------------------------------------

/** The k-th processed Action, while its notifications run. */
type Round = { readonly k: number; readonly action: string; readonly state: EngineState };

type Predicted = {
  readonly entry: TraceEntry;
  /** Set where the real side reads getState(): the state it must read. */
  readonly expected?: Round;
};

class StoreModel implements Host {
  readonly listeners: ScenarioListener[] = [];
  /** The trace predicted for the current step. */
  predicted: Predicted[] = [];
  /** The reducer applied to every processed Action, in processing order. */
  state: EngineState;
  private processedCount = 0;
  /** The modelled store's subscriptions of both kinds, in subscription order. */
  private subscribed: ScenarioListener[] = [];
  /** Set while an outermost dispatch call runs: the Actions queued during it. */
  private queue: Action[] | null = null;
  private round: Round | null = null;

  constructor(initial: EngineState) {
    this.state = initial;
  }

  note(entry: TraceEntry, withState: boolean): void {
    if (!withState) {
      this.predicted.push({ entry });
      return;
    }
    if (this.round === null) throw new Error(`test bug: '${entry.what}' outside a round`);
    // The k-th processed Action's state is committed before its notifications
    // begin (R18.2), and a dispatch during them only queues its Action
    // (R18.12), so the whole round reads the reducer applied to the first k
    // processed Actions (R18.13).
    this.predicted.push({ entry, expected: this.round });
  }

  dispatch(action: Action): void {
    if (this.queue !== null) {
      // R18.12: during notifications the call queues its Action and returns at once.
      this.queue.push(action);
      return;
    }
    // R18.12, R18.13: the outermost call processes its Action, then the queued
    // ones first in first out, each after every notification of the one before.
    this.queue = [action];
    try {
      for (let next = this.queue.shift(); next !== undefined; next = this.queue.shift()) {
        this.process(next);
      }
    } finally {
      this.queue = null;
      this.round = null;
    }
  }

  subscribe(listener: ScenarioListener): void {
    this.subscribed.push(listener);
  }

  unsubscribe(listener: ScenarioListener): void {
    this.subscribed = this.subscribed.filter((subscribed) => subscribed !== listener);
  }

  private process(action: Action): void {
    const before = this.state;
    const { state: after, events } = reduce(before, action);
    this.state = after;
    this.processedCount += 1;
    const k = this.processedCount;

    const changed =
      !isDeepStrictEqual(after.run, before.run) || !isDeepStrictEqual(after.prefs, before.prefs);
    if (!changed) {
      // R18.4: no listener is notified, so the Action must not emit an Engine_Event either.
      expect(
        events,
        `processed Action #${k} (${describeAction(action)}) changes neither Run_State nor the Preferences, so it must emit no Engine_Event`,
      ).toStrictEqual([]);
      return;
    }

    // The notifications begin. Only the subscriptions present now are eligible
    // (R18.3, R18.5, R18.14): a listener subscribed during the round is not in
    // `eligible`, and since the events were emitted before it subscribed, it
    // receives none of them (R18.6). A subscription that ended before its
    // turn is skipped (R18.7).
    this.round = { k, action: describeAction(action), state: after };
    const eligible = [...this.subscribed];
    const stillSubscribed = (listener: ScenarioListener) => this.subscribed.includes(listener);
    for (const listener of eligible) {
      if (listener.kind === 'state' && stillSubscribed(listener)) callListener(this, listener, null);
    }
    for (const event of events) {
      for (const listener of eligible) {
        if (listener.kind === 'events' && stillSubscribed(listener)) callListener(this, listener, event);
      }
    }
    this.round = null;
  }
}

// ---------------------------------------------------------------------------
// Commands and the property
// ---------------------------------------------------------------------------

function describeCheckpoint(entry: TraceEntry): string {
  switch (entry.what) {
    case 'call': {
      const { event } = entry;
      return event === undefined
        ? `${entry.who} call ${entry.call}`
        : `${entry.who} call ${entry.call} with ${event.kind} (runId ${event.id.runId}, seq ${event.id.seq})`;
    }
    case 'dispatched':
      return `${entry.who} right after its dispatch(${entry.action}) returned`;
    default:
      return entry.what;
  }
}

/** One StoreStep. It holds only the step, so fast-check can replay it while shrinking. */
class StepCommand implements fc.Command<StoreModel, RealStore> {
  private readonly step: StoreStep;

  constructor(step: StoreStep) {
    this.step = step;
  }

  /**
   * Every step applies in every state: an out-of-phase Action is a no-op and an
   * unsubscribe with no live subscription does nothing.
   */
  check(): boolean {
    return true;
  }

  run(model: StoreModel, real: RealStore): void {
    real.log = [];
    model.predicted = [];
    perform(real, 'top', this.step);
    perform(model, 'top', this.step);

    // Who is called, how often and in which order, and with which Engine_Events,
    // compared by actual runId and seq (R18.3-R18.7, R18.12, R18.14).
    expect(
      real.log.map((observed) => observed.entry),
      `listener trace of ${this.toString()}`,
    ).toStrictEqual(model.predicted.map((predicted) => predicted.entry));

    // getState() on entry to each call and right after each listener's own
    // dispatch call returned (R18.2, R18.13).
    model.predicted.forEach((predicted, index) => {
      if (predicted.expected === undefined) return;
      const { k, action, state } = predicted.expected;
      expect(
        real.log[index].state,
        `getState() at ${describeCheckpoint(predicted.entry)}, in the notifications of processed Action #${k} (${action}), must equal the reducer applied to the first ${k} processed Actions`,
      ).toStrictEqual(state);
    });

    // After a dispatch step the outermost call has returned with the queue
    // drained (R18.13); a subscribe or unsubscribe step changes no state.
    expect(
      real.store.getState(),
      `getState() after ${this.toString()} returned must equal the reducer applied to every processed Action`,
    ).toStrictEqual(model.state);
  }

  toString(): string {
    return describeStep(this.step);
  }
}

const commandsArb = fc.commands(
  [stepArb.map((step): fc.Command<StoreModel, RealStore> => new StepCommand(step))],
  // Up to 40 steps as in `storeScenarioArb`; `size: 'max'` lets the count reach 40.
  { maxCommands: 40, size: 'max' },
);

function runScenario(
  start: StartLabel,
  commands: Iterable<fc.Command<StoreModel, RealStore>>,
): void {
  fc.modelRun(
    () => ({
      // Two start states built separately, so the model shares no object with the store.
      model: new StoreModel(startStateFor(start)),
      real: new RealStore(createStore(startStateFor(start))),
    }),
    commands,
  );
}

// 500 model runs take about 2 s alone and about 5 s while the whole suite runs in
// parallel, so both properties get their own timeout instead of Vitest's 5 s default.
const P32_TIMEOUT_MS = 30_000;

test.prop([startLabelArb, commandsArb], { numRuns: 500 })(
  'Engine_Store model equivalence and notification discipline (P32)',
  (start, commands) => {
    runScenario(start, commands);
  },
  P32_TIMEOUT_MS,
);

test.prop([startLabelArb, commandsArb], { numRuns: 200 })(
  'P32 with two Engine_Events per event-emitting Action: emission order (R18.5)',
  (start, commands) => {
    multiEvent.on = true;
    try {
      runScenario(start, commands);
    } finally {
      multiEvent.on = false;
    }
  },
  P32_TIMEOUT_MS,
);
