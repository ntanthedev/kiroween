// Composition_Root (case-engine task 3.8, R1.6, R18.11; investigation-room 4.1, R2.1, R2.2, R2.7).
import { describe, expect, test } from 'vitest';
import { case01 } from '../cases';
import { createStore, type EngineState, type EngineStore } from '../engine';
import { composeApp } from './compose';
import { createPointerLockPort } from './pointerLockPort';

function countingFactory() {
  const created: EngineStore[] = [];
  const factory = (initial: EngineState): EngineStore => {
    const store = createStore(initial);
    created.push(store);
    return store;
  };
  return { factory, created };
}

function composeOk(deps: Parameters<typeof composeApp>[0] = {}) {
  const result = composeApp(deps);
  if (!result.ok) throw new Error(`case01 was rejected: ${JSON.stringify(result.issues)}`);
  return result;
}

describe('composeApp', () => {
  test('creates exactly one store and gives World and UI that same instance (R18.11)', () => {
    const { factory, created } = countingFactory();
    const result = composeOk({ createStore: factory });
    expect(created).toHaveLength(1);
    expect(result.store).toBe(created[0]);
    expect(result.world.store).toBe(result.store);
    expect(result.ui.store).toBe(result.store);
  });

  test('the store holds the initial Engine state: START_MENU, Run_Identity 0', () => {
    const { run } = composeOk().store.getState();
    expect(run.phase).toBe('START_MENU');
    expect(run.runId).toBe(0);
  });

  test('rejected Case_Data returns its issues and creates no store (R1.6)', () => {
    const { factory, created } = countingFactory();
    const result = composeApp({ createStore: factory, caseData: { ...case01, phonePin: '20O9' } });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('invalid phonePin was accepted');
    expect(result.issues.some((issue) => issue.path[0] === 'phonePin')).toBe(true);
    expect(created).toHaveLength(0);
  });

  test('rejected Case_Data creates no channel and no port (R1.6)', () => {
    const result = composeApp({ caseData: { ...case01, phonePin: '20O9' } });
    expect(result.ok).toBe(false);
    expect('channel' in result).toBe(false);
    expect('port' in result).toBe(false);
  });
});

describe('the Interaction_Channel in the result (R2.1, R2.2)', () => {
  test('World and UI share one channel and one store', () => {
    const result = composeOk();
    expect(result.channel).toBe(result.world.channel);
    expect(result.world.channel).toBe(result.ui.channel);
    expect(result.world.store).toBe(result.ui.store);
  });

  test('no write handle and no reset is reachable from the channel (R29.7)', () => {
    const { channel } = composeOk();
    const seen = new Set<unknown>();
    const keys: string[] = [];
    const visit = (value: unknown) => {
      if ((typeof value !== 'object' && typeof value !== 'function') || value === null || seen.has(value)) return;
      seen.add(value);
      for (const key of Object.keys(value)) {
        keys.push(key);
        visit((value as Record<string, unknown>)[key]);
      }
    };
    visit(channel);
    for (const forbidden of ['pressure', 'step', 'reset', 'resetForNewRun', 'writers']) {
      expect(keys, forbidden).not.toContain(forbidden);
    }
    expect('set' in channel.presentationContract).toBe(false);
  });

  test('the pressure writer is on the UI side only', () => {
    const result = composeOk();
    expect(typeof result.ui.pressureWriter.set).toBe('function');
    expect('pressureWriter' in result.world).toBe(false);
    expect('pressureWriter' in result).toBe(false);
  });

  test('the native port is the injected one, and creating the channel makes no native call', () => {
    const port = createPointerLockPort();
    const result = composeOk({ port });
    expect(result.port).toBe(port);
    // No Canvas yet: a request has no target and does nothing, with no DOM in this node test.
    expect(() => result.channel.pointerLock.request()).not.toThrow();
  });
});
