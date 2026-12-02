// Feature: case-engine, Property 33: No old-Run events after a Restart through the store
// For any s, Restart(T) and t dispatched through one Engine_Store, no Event_Listener
// receives, after the Restart, an Engine_Event whose actual runId belongs to an
// earlier Run, and the Run_Identity exposed through getState after the Restart
// differs from the Run_Identity of every earlier Run of the Session.
//
// **Validates: Requirements 15.3, 18.8, 18.9**
//
// How the test works:
//
// - `s` and `t` are two lists of store steps from the shared fixtures (dispatches
//   plus State_Listeners and Event_Listeners that subscribe, unsubscribe and
//   dispatch re-entrantly from Triggers), run through one real Engine_Store by
//   `Harness`. Between them comes the Restart(CASE_BRIEFING), made the way the
//   player makes it: REQUEST_RESTART then CONFIRM_RESTART.
// - Some generated listeners restart re-entrantly: on a chosen call, often the
//   call for an old-Run Engine_Event, they dispatch REQUEST_RESTART then
//   CONFIRM_RESTART. The store queues both, so the old Run's remaining
//   notifications are delivered first and the Restart is committed after them
//   (R18.12). This is where a store that processed a re-entrant dispatch at once
//   would deliver an old-Run event after the Restart.
// - Restart is only offered in ACT1, ACT2 and ACT3 (R15.7). `s` may leave the
//   game anywhere in the menu flow, so just before the Restart the harness walks
//   the menu flow back into ACT1 with the play-path Actions of `ACT1_PREFIX`.
//   Triggers are paused for that walk only, and the walk's notifications do not
//   count as listener calls, so no Trigger is used up without firing. The
//   REQUEST_RESTART and CONFIRM_RESTART dispatches run with Triggers live, so
//   listeners react during the Restart too. If a listener's reaction stopped the
//   Restart (for example by queueing CANCEL_RESTART), the harness restarts again
//   with Triggers paused, so the property always has its Restart.
// - Every Event_Listener, the one the harness subscribes first and the ones the
//   steps subscribe, checks each event it receives: the event's runId is the
//   runId `getState()` reports at that moment (the state is committed before any
//   listener is notified, R18.2), and no Run_Identity seen before is greater, so
//   no event of an earlier Run arrives once a later Run exists. The first
//   listener also checks that the events of each Run arrive numbered 0, 1, 2, ...
//   (R15.10).
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import {
  startLabelArb,
  startStateFor,
  storeStepArb,
  type Reaction,
  type StoreStep,
  type Trigger,
} from '../__fixtures__/arbitraries';
import { ACT1_PREFIX } from '../__fixtures__/reach';
import {
  acceptCase,
  cancelRestart,
  closeObj01Closeup,
  confirmRestart,
  createStore,
  openObj01Closeup,
  requestRestart,
  type EngineEvent,
  type EngineStore,
  type Phase,
  type Unsubscribe,
} from '../index';

/** The Phases where the Pause_Menu offers a Restart (R15.7). */
const PAUSE_PHASES: readonly Phase[] = ['ACT1', 'ACT2', 'ACT3'];

/** The two Reactions a listener uses to restart, in the order the player presses them. */
const RESTART_REACTIONS: readonly Reaction[] = Object.freeze([
  Object.freeze({ kind: 'dispatch', action: Object.freeze(requestRestart()) }),
  Object.freeze({ kind: 'dispatch', action: Object.freeze(confirmRestart()) }),
]);

/** One listener the steps subscribed. */
type Subscription = {
  readonly kind: 'state' | 'events';
  readonly triggers: readonly Trigger[];
  calls: number;
  live: boolean;
  unsubscribe: Unsubscribe;
};

class Harness {
  readonly store: EngineStore;
  /** Every Run_Identity `getState()` has reported so far. */
  readonly seenRunIds = new Set<number>();
  /**
   * The Phase of each Run when the harness first saw it. The harness's own
   * State_Listener is subscribed first, so for a Restart it reads the state the
   * Restart committed, before any other listener can react.
   */
  readonly firstPhaseOfRun = new Map<number, Phase>();
  /** What an Event_Listener saw that breaks the property; empty when it holds. */
  readonly violations: string[] = [];
  /** How many Restarts the listeners made from inside a notification. */
  reentrantRestarts = 0;
  /** The greatest Run_Identity `getState()` has reported so far. */
  private highestRunId: number;
  /** While false (the ACT1 walk), listener calls neither count nor fire Triggers. */
  private triggersLive = true;
  /**
   * CONFIRM_RESTART dispatches made by listeners during the current top-level
   * step, when that step is not itself a CONFIRM_RESTART.
   */
  private listenerConfirms = 0;
  private topLevelConfirm = false;
  private readonly subscriptions: Subscription[] = [];
  /** Per Run_Identity, the `seq` the first Event_Listener expects next. */
  private readonly nextSeq = new Map<number, number>();

  constructor(store: EngineStore) {
    this.store = store;
    this.highestRunId = store.getState().run.runId;
    this.seenRunIds.add(this.highestRunId);
    store.subscribe(() => this.observeRunId());
    store.subscribeEvents((event) => {
      this.checkEvent(event, 'first listener');
      const expected = this.nextSeq.get(event.id.runId) ?? 0;
      if (event.id.seq !== expected) {
        this.violations.push(
          `first listener: ${event.kind} of Run ${event.id.runId} has seq ${event.id.seq}, expected ${expected}`,
        );
      }
      this.nextSeq.set(event.id.runId, event.id.seq + 1);
    });
  }

  /** Records the Run_Identity `getState()` reports now; counts a Restart made inside a listener. */
  private observeRunId(): void {
    const now = this.store.getState().run.runId;
    if (now > this.highestRunId && this.listenerConfirms > 0 && !this.topLevelConfirm) {
      this.reentrantRestarts += 1;
      this.listenerConfirms = 0;
    }
    this.highestRunId = Math.max(this.highestRunId, now);
    this.seenRunIds.add(now);
    if (!this.firstPhaseOfRun.has(now)) this.firstPhaseOfRun.set(now, this.store.getState().run.phase);
  }

  private checkEvent(event: EngineEvent, who: string): void {
    const now = this.store.getState().run.runId;
    if (event.id.runId !== now) {
      this.violations.push(
        `${who}: ${event.kind} carries runId ${event.id.runId} while getState() reports runId ${now}`,
      );
    }
    if (event.id.runId < this.highestRunId) {
      this.violations.push(
        `${who}: ${event.kind} with runId ${event.id.runId} arrived after Run ${this.highestRunId} existed`,
      );
    }
    this.observeRunId();
  }

  private addSubscription(kind: Subscription['kind'], triggers: readonly Trigger[]): void {
    const subscription: Subscription = {
      kind,
      triggers,
      calls: 0,
      live: true,
      unsubscribe: () => undefined,
    };
    const name = `${kind === 'state' ? 'State' : 'Event'}_Listener #${this.subscriptions.length}`;
    const onCall = (event?: EngineEvent): void => {
      if (event !== undefined) this.checkEvent(event, name);
      // A paused call is not a call of the scenario: it neither fires nor uses up a Trigger.
      if (!this.triggersLive) return;
      const call = subscription.calls;
      subscription.calls += 1;
      for (const trigger of subscription.triggers) {
        if (trigger.onCall === call) this.react(trigger.reaction);
      }
    };
    subscription.unsubscribe =
      kind === 'state'
        ? this.store.subscribe(() => onCall())
        : this.store.subscribeEvents((event) => onCall(event));
    this.subscriptions.push(subscription);
  }

  private react(reaction: Reaction): void {
    switch (reaction.kind) {
      case 'dispatch':
        if (reaction.action.type === 'CONFIRM_RESTART') this.listenerConfirms += 1;
        this.store.dispatch(reaction.action);
        return;
      case 'subscribeState':
        this.addSubscription('state', []);
        return;
      case 'subscribeEvents':
        this.addSubscription('events', []);
        return;
      case 'unsubscribe': {
        const live = this.subscriptions.filter((subscription) => subscription.live);
        if (live.length === 0) return;
        const target = live[reaction.target % live.length];
        target.live = false;
        target.unsubscribe();
        return;
      }
    }
  }

  private beginTopLevel(confirms: boolean): void {
    this.listenerConfirms = 0;
    this.topLevelConfirm = confirms;
  }

  /** Runs one top-level step. */
  step(step: StoreStep): void {
    this.beginTopLevel(step.kind === 'dispatch' && step.action.type === 'CONFIRM_RESTART');
    switch (step.kind) {
      case 'dispatch':
        this.store.dispatch(step.action);
        break;
      case 'subscribeState':
        this.addSubscription('state', step.triggers);
        break;
      case 'subscribeEvents':
        this.addSubscription('events', step.triggers);
        break;
      case 'unsubscribe':
        this.react({ kind: 'unsubscribe', target: step.target });
        break;
    }
    this.observeRunId();
  }

  /** Dispatches REQUEST_RESTART then CONFIRM_RESTART from the top level. */
  private pressRestart(): void {
    this.beginTopLevel(true);
    this.store.dispatch(requestRestart());
    this.store.dispatch(confirmRestart());
    this.observeRunId();
  }

  /**
   * Restart(CASE_BRIEFING) through the store. Returns the Run_Identity exposed
   * right after it, and the Run_Identities seen before it.
   */
  restart(): { newRunId: number; earlier: ReadonlySet<number> } {
    this.triggersLive = false;
    for (const action of ACT1_PREFIX) this.store.dispatch(action);
    this.triggersLive = true;
    const phase = this.store.getState().run.phase;
    if (!PAUSE_PHASES.includes(phase)) {
      throw new Error(`test bug: expected ACT1, ACT2 or ACT3 before the Restart, got ${phase}`);
    }

    const earlier = new Set(this.seenRunIds);
    const before = Math.max(...earlier);
    this.pressRestart();

    if (this.store.getState().run.runId === before) {
      // A listener stopped this Restart, for example with CANCEL_RESTART. Restart
      // again with the Triggers paused, from whichever Pause_Menu Phase it is in.
      const now = this.store.getState().run.phase;
      if (!PAUSE_PHASES.includes(now)) {
        throw new Error(`test bug: the Restart did not happen and the phase is ${now}`);
      }
      this.triggersLive = false;
      this.pressRestart();
      this.triggersLive = true;
    }
    return { newRunId: this.store.getState().run.runId, earlier };
  }
}

/**
 * Half of the dispatch steps are drawn from the Actions that matter here: the
 * way back into ACT1, the two Engine_Event sources and the Restart Actions, so
 * that `t` often emits events in the new Run.
 */
const focusedStepArb: fc.Arbitrary<StoreStep> = fc
  .constantFrom(
    acceptCase(),
    openObj01Closeup(),
    closeObj01Closeup(),
    requestRestart(),
    confirmRestart(),
    cancelRestart(),
  )
  .map((action): StoreStep => ({ kind: 'dispatch', action: Object.freeze(action) }));

/**
 * A listener that restarts from inside a notification: on its `onCall`-th call
 * it dispatches REQUEST_RESTART then CONFIRM_RESTART. As an Event_Listener its
 * calls are old-Run Engine_Events (CLUE_COLLECTED, SCARE), which is the case the
 * property is about. Other Triggers may come before or after the two.
 */
const restartingListenerStepArb: fc.Arbitrary<StoreStep> = fc
  .record({
    kind: fc.constantFrom<'subscribeState' | 'subscribeEvents'>('subscribeEvents', 'subscribeEvents', 'subscribeState'),
    onCall: fc.integer({ min: 0, max: 2 }),
  })
  .map(({ kind, onCall }): StoreStep => ({
    kind,
    triggers: RESTART_REACTIONS.map((reaction) => ({ onCall, reaction })),
  }));

const stepsArb: fc.Arbitrary<StoreStep[]> = fc.array(
  fc.oneof(
    { weight: 4, arbitrary: storeStepArb },
    { weight: 4, arbitrary: focusedStepArb },
    { weight: 1, arbitrary: restartingListenerStepArb },
  ),
  { maxLength: 30, size: 'max' },
);

test.prop([startLabelArb, stepsArb, stepsArb], { numRuns: 200 })(
  'no Event_Listener receives an old-Run event after a Restart through the store (P33)',
  (start, s, t) => {
    const harness = new Harness(createStore(startStateFor(start)));

    for (const step of s) harness.step(step);
    const { newRunId, earlier } = harness.restart();

    // The Run_Identity exposed after the Restart differs from every earlier Run's (R15.1, R18.9).
    expect(earlier.has(newRunId), `Run_Identity ${newRunId} was already used`).toBe(false);
    expect(newRunId).toBeGreaterThan(Math.max(...earlier));
    // The Restart committed a Fresh_Run at CASE_BRIEFING. A listener may already
    // have moved on from there (for example with ACCEPT_CASE), so the Phase is
    // read as the Restart committed it.
    expect(harness.firstPhaseOfRun.get(newRunId)).toBe('CASE_BRIEFING');

    for (const step of t) harness.step(step);

    expect(harness.violations).toStrictEqual([]);
  },
);

/**
 * How often the generator makes the case the property is about. Over 200
 * scenarios a listener restarts from inside a notification in a good share of
 * them; if a generator change ever drops that to almost none, this fails.
 */
test('the scenarios often restart from inside a notification', () => {
  const samples = fc.sample(fc.tuple(startLabelArb, stepsArb, stepsArb), { numRuns: 200, seed: 33 });
  let withReentrantRestart = 0;
  for (const [start, s, t] of samples) {
    const harness = new Harness(createStore(startStateFor(start)));
    for (const step of s) harness.step(step);
    harness.restart();
    for (const step of t) harness.step(step);
    if (harness.reentrantRestarts > 0) withReentrantRestart += 1;
  }
  expect(withReentrantRestart).toBeGreaterThanOrEqual(20);
});

/**
 * A fixed play-through, so the property above cannot hold only because no event
 * ever follows a Restart: an event is emitted in Run 0, the Restart makes Run 1,
 * and the next event carries runId 1 and seq 0.
 */
test('a worked Restart: the first event after it belongs to the new Run (R15.10, R18.9)', () => {
  const harness = new Harness(createStore(startStateFor('ACT1')));
  const received: EngineEvent[] = [];
  harness.store.subscribeEvents((event) => received.push(event));

  harness.store.dispatch(openObj01Closeup());
  harness.store.dispatch(closeObj01Closeup());
  expect(received.map((event) => [event.kind, event.id])).toStrictEqual([
    ['CLUE_COLLECTED', { runId: 0, seq: 0 }],
    ['SCARE', { runId: 0, seq: 1 }],
  ]);

  const { newRunId } = harness.restart();
  expect(newRunId).toBe(1);
  expect(harness.store.getState().run.runId).toBe(1);

  harness.store.dispatch(acceptCase());
  harness.store.dispatch(openObj01Closeup());
  expect(received.slice(2).map((event) => [event.kind, event.id])).toStrictEqual([
    ['CLUE_COLLECTED', { runId: 1, seq: 0 }],
  ]);
  expect(harness.violations).toStrictEqual([]);
});

/**
 * A worked re-entrant Restart: the first Event_Listener restarts when it receives
 * CLUE_COLLECTED of Run 0. The listener after it still receives that event while
 * Run 0 is the committed Run, and the Restart is committed only after the round.
 */
test('a Restart dispatched from an Event_Listener is committed after the old Run’s round (R18.9, R18.12)', () => {
  const store = createStore(startStateFor('ACT1'));
  const log: string[] = [];
  store.subscribeEvents((event) => {
    log.push(`E1 ${event.kind} run ${event.id.runId}, state run ${store.getState().run.runId}`);
    if (event.kind === 'CLUE_COLLECTED' && event.id.runId === 0) {
      store.dispatch(requestRestart());
      store.dispatch(confirmRestart());
      log.push(`E1 after restart dispatch, state run ${store.getState().run.runId}`);
    }
  });
  store.subscribeEvents((event) => {
    log.push(`E2 ${event.kind} run ${event.id.runId}, state run ${store.getState().run.runId}`);
  });
  store.subscribe(() => log.push(`S phase ${store.getState().run.phase}, run ${store.getState().run.runId}`));

  store.dispatch(openObj01Closeup());

  expect(log).toStrictEqual([
    'S phase ACT1, run 0',
    'E1 CLUE_COLLECTED run 0, state run 0',
    'E1 after restart dispatch, state run 0',
    'E2 CLUE_COLLECTED run 0, state run 0',
    'S phase ACT1, run 0', // REQUEST_RESTART exposes the Restart_Confirmation
    'S phase CASE_BRIEFING, run 1', // CONFIRM_RESTART
  ]);

  log.length = 0;
  store.dispatch(acceptCase());
  store.dispatch(openObj01Closeup());
  expect(log.filter((line) => line.startsWith('E'))).toStrictEqual([
    'E1 CLUE_COLLECTED run 1, state run 1',
    'E2 CLUE_COLLECTED run 1, state run 1',
  ]);
});
