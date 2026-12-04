// Feature: case-02-the-other-end, Property 21: Case02Store reducer-oracle equivalence, listener snapshot discipline, and zero stale-run events
import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { case02StoreScenarioArb } from '../__fixtures__/arbitraries';
import { bootCase02Engine } from '../__fixtures__/reach';
import {
  createCase02Store,
  dispatchCase02,
  type Case02Action,
  type Case02Event,
  type Case02Unsubscribe,
} from '../index';

describe('Property 21: Case02Store reducer-oracle equivalence, listener snapshot discipline, and zero stale-run events', () => {
  test.prop([case02StoreScenarioArb], { numRuns: 100 })(
    'interleaved dispatch, subscribe, mid-round unsubscribe, and re-entrant dispatch match FIFO dispatchCase02 with zero no-op or stale-run notifications',
    (commands) => {
      const initial = bootCase02Engine();
      const store = createCase02Store(initial);
      const fifoDispatched: Case02Action[] = [];

      const stateSubs: Array<{ active: boolean; unsub: Case02Unsubscribe }> = [];
      const eventSubs: Array<{ active: boolean; unsub: Case02Unsubscribe }> = [];
      let maxObservedRunId = initial.active.runId;

      const enqueueWithRecord = (action: Case02Action): void => {
        fifoDispatched.push(action);
        store.dispatch(action);
      };

      for (const cmd of commands) {
        switch (cmd.kind) {
          case 'dispatch': {
            const prev = store.getState();
            let notifications = 0;
            const probeUnsub = store.subscribe(() => {
              notifications += 1;
            });
            enqueueWithRecord(cmd.action);
            probeUnsub();

            if (Object.is(store.getState(), prev)) {
              expect(notifications).toBe(0);
            }
            maxObservedRunId = Math.max(maxObservedRunId, store.getState().active.runId);
            break;
          }

          case 'subscribeState': {
            let firedReentrantly = false;
            const record = {
              active: true,
              unsub: (): void => undefined,
            };
            record.unsub = store.subscribe(() => {
              expect(record.active).toBe(true);
              const snap = store.getState();
              expect(snap.active.runId).toBeGreaterThanOrEqual(maxObservedRunId);
              maxObservedRunId = Math.max(maxObservedRunId, snap.active.runId);
              if (!firedReentrantly && cmd.reentrantAction !== null) {
                firedReentrantly = true;
                enqueueWithRecord(cmd.reentrantAction);
              }
            });
            stateSubs.push(record);
            break;
          }

          case 'subscribeEvents': {
            const record = {
              active: true,
              unsub: (): void => undefined,
            };
            record.unsub = store.subscribeEvents((event: Case02Event) => {
              expect(record.active).toBe(true);
              const currentRunId = store.getState().active.runId;
              expect(event.id.runId).toBe(currentRunId);
              expect(event.id.runId).toBeGreaterThanOrEqual(maxObservedRunId);
            });
            eventSubs.push(record);
            break;
          }

          case 'unsubscribeState': {
            if (stateSubs.length > 0) {
              const target = stateSubs[cmd.index % stateSubs.length]!;
              target.active = false;
              target.unsub();
            }
            break;
          }

          case 'unsubscribeEvents': {
            if (eventSubs.length > 0) {
              const target = eventSubs[cmd.index % eventSubs.length]!;
              target.active = false;
              target.unsub();
            }
            break;
          }
        }
      }

      // Oracle equivalence over the exact FIFO sequence of dispatched actions.
      let oracleState = initial;
      for (const action of fifoDispatched) {
        oracleState = dispatchCase02(oracleState, action).state;
      }
      expect(store.getState()).toEqual(oracleState);
    },
  );
});
