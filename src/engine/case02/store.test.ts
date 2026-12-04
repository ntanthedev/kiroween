import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { case02 } from '../../cases/case-02';
import {
  acceptCase02,
  confirmCase02Restart,
  createCase02Engine,
  createCase02Store,
  flagE1DomAnomaly,
  getCase02LifecyclePhase,
  getCase02RunId,
  inspectInvoices,
  inspectSessionLog,
  requestCase02Restart,
  selectCase02,
  type Case02Event,
} from './index';

function makeStore() {
  const res = createCase02Engine({ ok: true, data: case02 });
  if (!res.ok) throw new Error('Expected valid engine');
  return createCase02Store(res.state);
}

describe('Case02Store snapshot notification, FIFO re-entrancy, and runId discipline', () => {
  it('commits state before notifying, silences no-ops, and snapshots listener eligibility', () => {
    const store = makeStore();
    const log: string[] = [];

    // No-op in IDLE: zero notifications
    let noopCalls = 0;
    const unsubNoop = store.subscribe(() => {
      noopCalls += 1;
    });
    store.dispatch(acceptCase02());
    expect(noopCalls).toBe(0);
    unsubNoop();

    let unsubL3: () => void = () => {};
    let l2Calls = 0;

    store.subscribe(() => {
      // L1: sees already-committed state
      log.push(`L1:${getCase02LifecyclePhase(store.getState())}`);
      if (getCase02LifecyclePhase(store.getState()) === 'CASE_BRIEFING') {
        // Unsubscribe L3 mid-round -> L3 must NOT fire in this round
        unsubL3();
        // Subscribe L2 mid-round -> L2 must NOT fire in this round, but MUST fire on queued round
        store.subscribe(() => {
          l2Calls += 1;
          log.push(`L2:${getCase02LifecyclePhase(store.getState())}`);
        });
        // Re-entrant dispatch -> queued FIFO after current round finishes
        store.dispatch(acceptCase02());
      }
    });

    unsubL3 = store.subscribe(() => {
      log.push('L3:should-not-fire');
    });

    store.dispatch(selectCase02());

    expect(log).toEqual(['L1:CASE_BRIEFING', 'L1:ACT1', 'L2:ACT1']);
    expect(l2Calls).toBe(1);
  });

  it('delivers ordered Case02Events and never emits older-runId events after restart', () => {
    const store = makeStore();
    const events: Case02Event[] = [];
    store.subscribeEvents((event) => {
      events.push(event);
    });

    store.dispatch(selectCase02());
    store.dispatch(acceptCase02());
    store.dispatch(inspectSessionLog());

    expect(events).toEqual([
      { kind: 'EVIDENCE_COLLECTED', evidenceId: 'E4', id: { runId: 1000, seq: 0 } },
      { kind: 'C2_SCARE', scare: 'C2_SCARE_02', id: { runId: 1000, seq: 1 } },
    ]);

    // Restart into fresh run 1001
    store.dispatch(requestCase02Restart());
    store.dispatch(confirmCase02Restart());
    expect(getCase02RunId(store.getState())).toBe(1001);

    const postRestartEvents: Case02Event[] = [];
    store.subscribeEvents((e) => {
      postRestartEvents.push(e);
    });

    store.dispatch(acceptCase02());
    store.dispatch(flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN'));
    store.dispatch(inspectInvoices());

    expect(postRestartEvents.every((e) => e.id.runId === 1001)).toBe(true);
    expect(postRestartEvents.map((e) => e.id.seq)).toEqual([0, 1, 2]);
  });

  it('keeps store.ts completely free of React and DOM imports', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const source = readFileSync(resolve(here, 'store.ts'), 'utf8');
    expect(source).not.toMatch(/from\s+['"]react/);
    expect(source).not.toMatch(/\b(?:window|document|setTimeout)\b/);
  });
});
