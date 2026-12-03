// The Presentation_Contract on its own (design "`src/interaction`", R29.2,
// R29.4, R29.6–R29.8).
import { describe, expect, test, vi } from 'vitest';
import { createPresentationContract, type PressureState, type StepRef } from './presentationContract';

const ON_800: PressureState = { on: true, periodMs: 800 };
const STEP_RUNNING: StepRef = { kind: 'beat2', index: 1, status: 'running' };

describe('snapshot identity (R29.7)', () => {
  test('getSnapshot returns the same object until a field changes', () => {
    const { contract, pause, pressure } = createPresentationContract();
    const first = contract.getSnapshot();
    expect(contract.getSnapshot()).toBe(first);

    pause.open();
    const afterPause = contract.getSnapshot();
    expect(afterPause).not.toBe(first);
    expect(afterPause.pauseOpen).toBe(true);
    expect(contract.getSnapshot()).toBe(afterPause);

    pressure.set(3, ON_800);
    const afterPressure = contract.getSnapshot();
    expect(afterPressure).not.toBe(afterPause);
    expect(afterPressure.pressure).toEqual({ runId: 3, value: ON_800 });
    // The untouched field keeps its object.
    expect(afterPressure.presentationStep).toBe(afterPause.presentationStep);
  });

  test('a write that changes nothing keeps the snapshot and notifies nobody', () => {
    const { contract, pause, pressure, step, reset } = createPresentationContract();
    reset.resetForNewRun(1);
    pressure.set(1, ON_800);
    step.set(1, STEP_RUNNING);
    const listener = vi.fn();
    contract.subscribe(listener);
    const before = contract.getSnapshot();

    pause.close(); // already closed
    pressure.set(1, { on: true, periodMs: 800 }); // equal value, new object
    step.set(1, { kind: 'beat2', index: 1, status: 'running' });

    expect(contract.getSnapshot()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
  });

  test('each field change notifies every listener once; unsubscribe stops it', () => {
    const { contract, pause } = createPresentationContract();
    const a = vi.fn();
    const b = vi.fn();
    const stopA = contract.subscribe(a);
    contract.subscribe(b);
    pause.open();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
    stopA();
    stopA();
    pause.close();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(2);
  });

  test('stored values are frozen copies of what the writer passed', () => {
    const { contract, pressure } = createPresentationContract();
    const value = { on: true as const, periodMs: 500 };
    pressure.set(2, value);
    value.periodMs = 999;
    expect(contract.getPressure(2)).toEqual({ on: true, periodMs: 500 });
    expect(Object.isFrozen(contract.getSnapshot())).toBe(true);
    expect(Object.isFrozen(contract.getSnapshot().pressure)).toBe(true);
    expect(Object.isFrozen(contract.getSnapshot().pressure.value)).toBe(true);
  });
});

describe('tagged reads (R29.6)', () => {
  test('getPressure returns off for a tag of another Run', () => {
    const { contract, pressure } = createPresentationContract();
    pressure.set(4, ON_800);
    expect(contract.getPressure(4)).toEqual(ON_800);
    expect(contract.getPressure(5)).toEqual({ on: false });
    expect(contract.getPressure(3)).toEqual({ on: false });
  });

  test('getStep returns null for a tag of another Run and keeps a done value of the current Run', () => {
    const { contract, step } = createPresentationContract();
    step.set(4, STEP_RUNNING);
    expect(contract.getStep(4)).toEqual(STEP_RUNNING);
    expect(contract.getStep(5)).toBeNull();

    const done: StepRef = { kind: 'consequence', index: 0, status: 'done' };
    step.set(4, done);
    expect(contract.getStep(4)).toEqual(done);
    expect(contract.getStep(5)).toBeNull();
  });

  test('before any write or reset every read is the new-Run value', () => {
    const { contract } = createPresentationContract();
    expect(contract.getPauseOpen()).toBe(false);
    expect(contract.getPressure(0)).toEqual({ on: false });
    expect(contract.getStep(0)).toBeNull();
  });
});

describe('reset re-tagging (R29.4)', () => {
  test('resetForNewRun sets every field to its new-Run value tagged with the new Run', () => {
    const { contract, pause, pressure, step, reset } = createPresentationContract();
    pause.open();
    pressure.set(1, ON_800);
    step.set(1, STEP_RUNNING);
    const listener = vi.fn();
    contract.subscribe(listener);

    reset.resetForNewRun(2);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(contract.getSnapshot()).toEqual({
      pauseOpen: false,
      pressure: { runId: 2, value: { on: false } },
      presentationStep: { runId: 2, value: null },
    });
    expect(contract.getPressure(2)).toEqual({ on: false });
    expect(contract.getStep(2)).toBeNull();
    expect(contract.getPressure(1)).toEqual({ on: false });
    expect(contract.getStep(1)).toBeNull();
  });

  test('a second reset to the same Run changes nothing', () => {
    const { contract, reset } = createPresentationContract();
    reset.resetForNewRun(7);
    const snapshot = contract.getSnapshot();
    const listener = vi.fn();
    contract.subscribe(listener);
    reset.resetForNewRun(7);
    expect(contract.getSnapshot()).toBe(snapshot);
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('shape (R29.7, R29.8)', () => {
  test('the read side has read operations only', () => {
    const { contract } = createPresentationContract();
    expect(Object.keys(contract).sort()).toEqual([
      'getPauseOpen',
      'getPressure',
      'getSnapshot',
      'getStep',
      'subscribe',
    ]);
  });

  test('each writer holds only its own write', () => {
    const bundle = createPresentationContract();
    expect(Object.keys(bundle).sort()).toEqual(['contract', 'pause', 'pressure', 'reset', 'step']);
    expect(Object.keys(bundle.pause).sort()).toEqual(['close', 'open']);
    expect(Object.keys(bundle.pressure)).toEqual(['set']);
    expect(Object.keys(bundle.step)).toEqual(['set']);
    expect(Object.keys(bundle.reset)).toEqual(['resetForNewRun']);
  });

  test('the snapshot holds exactly the three table fields and no elapsed time', () => {
    const { contract } = createPresentationContract();
    expect(Object.keys(contract.getSnapshot()).sort()).toEqual([
      'pauseOpen',
      'presentationStep',
      'pressure',
    ]);
  });
});
