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
// - Restart is only offered in ACT1, ACT2 and ACT3 (R15.7). `s` may leave the
//   game anywhere in the menu flow, or restart on its own, so just before the
//   Restart the harness walks the menu flow back into ACT1 with the normal
//   play-path Actions of `ACT1_PREFIX`. Triggers are switched off for that
//   stretch so no listener can undo it, and are switched on again for `t`.
// - Every Event_Listener, the one the harness subscribes first and the ones the
//   steps subscribe later, checks each event it receives: the event's runId is
//   the runId `getState()` reports at that moment (the state is committed before
//   any listener is notified, R18.2), and once the Restart has happened it is
//   greater than every Run_Identity seen before it. The first listener also
//   checks that the events of each Run arrive numbered 0, 1, 2, ... (R15.10).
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
  /** What an Event_Listener saw that breaks the property; empty when it holds. */
  readonly violations: string[] = [];
  /** Set by `restart`: the greatest Run_Identity of any earlier Run. */
  private runIdBeforeRestart: number | null = null;
  private triggersEnabled = true;
  private readonly subscriptions: Subscription[] = [];
  /** Per Run_Identity, the `seq` the first Event_Listener expects next. */
  private readonly nextSeq = new Map<number, number>();

  constructor(store: EngineStore) {
    this.store = store;
    this.seenRunIds.add(store.getState().run.runId);
    store.subscribe(() => {
      this.seenRunIds.add(store.getState().run.runId);
    });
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

  private checkEvent(event: EngineEvent, who: string): void {
    const now = this.store.getState().run.runId;
    if (event.id.runId !== now) {
      this.violations.push(
        `${who}: ${event.kind} carries runId ${event.id.runId} while getState() reports runId ${now}`,
      );
    }
    if (this.runIdBeforeRestart !== null && event.id.runId <= this.runIdBeforeRestart) {
      this.violations.push(
        `${who}: ${event.kind} with runId ${event.id.runId} reached a listener after the Restart, but Run ${this.runIdBeforeRestart} and earlier ended before it`,
      );
    }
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
      const call = subscription.calls;
      subscription.calls += 1;
      if (!this.triggersEnabled) return;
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

  step(step: StoreStep): void {
    switch (step.kind) {
      case 'dispatch':
        this.store.dispatch(step.action);
        return;
      case 'subscribeState':
        this.addSubscription('state', step.triggers);
        return;
      case 'subscribeEvents':
        this.addSubscription('events', step.triggers);
        return;
      case 'unsubscribe':
        this.react({ kind: 'unsubscribe', target: step.target });
        return;
    }
  }

  /**
   * Restart(CASE_BRIEFING) through the store. Returns the Run_Identity exposed
   * right after it, and the Run_Identities seen before it.
   */
  restart(): { newRunId: number; earlier: ReadonlySet<number> } {
    this.triggersEnabled = false;
    for (const action of ACT1_PREFIX) this.store.dispatch(action);
    const phase = this.store.getState().run.phase;
    if (!PAUSE_PHASES.includes(phase)) {
      throw new Error(`test bug: expected ACT1, ACT2 or ACT3 before the Restart, got ${phase}`);
    }
    const earlier = new Set(this.seenRunIds);
    this.runIdBeforeRestart = Math.max(...earlier);
    this.store.dispatch(requestRestart());
    this.store.dispatch(confirmRestart());
    this.triggersEnabled = true;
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

const stepsArb: fc.Arbitrary<StoreStep[]> = fc.array(fc.oneof(storeStepArb, focusedStepArb), {
  maxLength: 30,
  size: 'max',
});

test.prop([startLabelArb, stepsArb, stepsArb], { numRuns: 200 })(
  'no Event_Listener receives an old-Run event after a Restart through the store (P33)',
  (start, s, t) => {
    const harness = new Harness(createStore(startStateFor(start)));

    for (const step of s) harness.step(step);
    const { newRunId, earlier } = harness.restart();

    // The Run_Identity exposed after the Restart differs from every earlier Run's (R15.1, R18.9).
    expect(earlier.has(newRunId), `Run_Identity ${newRunId} was already used`).toBe(false);
    expect(newRunId).toBeGreaterThan(Math.max(...earlier));
    expect(harness.store.getState().run.phase).toBe('CASE_BRIEFING');

    for (const step of t) harness.step(step);

    expect(harness.violations).toStrictEqual([]);
  },
);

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
