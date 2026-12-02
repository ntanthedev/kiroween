// Composition_Root (case-engine task 3.8, R1.6, R18.11).
import { describe, expect, test } from 'vitest';
import { case01 } from '../cases';
import { createStore, type EngineState, type EngineStore } from '../engine';
import { composeApp } from './compose';

function countingFactory() {
  const created: EngineStore[] = [];
  const factory = (initial: EngineState): EngineStore => {
    const store = createStore(initial);
    created.push(store);
    return store;
  };
  return { factory, created };
}

describe('composeApp', () => {
  test('creates exactly one store and gives World and UI that same instance (R18.11)', () => {
    const { factory, created } = countingFactory();
    const result = composeApp({ createStore: factory });

    expect(created).toHaveLength(1);
    if (!result.ok) throw new Error(`case01 was rejected: ${JSON.stringify(result.issues)}`);
    expect(result.store).toBe(created[0]);
    expect(result.world.store).toBe(result.store);
    expect(result.ui.store).toBe(result.store);
  });

  test('the store holds the initial Engine state: START_MENU, Run_Identity 0', () => {
    const result = composeApp();

    if (!result.ok) throw new Error(`case01 was rejected: ${JSON.stringify(result.issues)}`);
    const { run } = result.store.getState();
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
});
