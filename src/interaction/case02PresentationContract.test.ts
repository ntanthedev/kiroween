import { describe, expect, test, vi } from 'vitest';
import type {
  Case02PresentationContract as PresentationSideContract,
  Case02StepWriter as PresentationSideStepWriter,
} from '../presentation/case02/contract';
import {
  createCase02PresentationContract,
  PRESSURE_OFF,
} from './case02PresentationContract';
import { createPresentationContract } from './presentationContract';

describe('createCase02PresentationContract (case-02-rewind-and-notebook/1.2)', () => {
  test('is structurally assignable to src/presentation/case02/contract interfaces', () => {
    const bundle = createCase02PresentationContract();
    const readSide: PresentationSideContract = bundle.contract;
    const writeStep: PresentationSideStepWriter = bundle.step;
    expect(readSide.getPauseOpen()).toBe(false);
    expect(writeStep).toBeDefined();
  });

  test('standalone mode manages pause, run-tagged pressure, run-tagged step, Object.is snapshots, and reset', () => {
    const bundle = createCase02PresentationContract();
    const { contract, pause, pressure, step, reset } = bundle;

    const s0 = contract.getSnapshot();
    expect(Object.is(contract.getSnapshot(), s0)).toBe(true);
    expect(Object.isFrozen(s0)).toBe(true);
    expect(contract.getPauseOpen()).toBe(false);
    expect(contract.getPressure(1)).toBe(PRESSURE_OFF);
    expect(contract.getStep(1)).toBeNull();

    let notifications = 0;
    const unsub = contract.subscribe(() => {
      notifications += 1;
    });

    pause.open();
    expect(notifications).toBe(1);
    expect(contract.getPauseOpen()).toBe(true);
    pause.open(); // idempotent no-op
    expect(notifications).toBe(1);

    pressure.set(1, { on: true, periodMs: 620 });
    expect(notifications).toBe(2);
    expect(contract.getPressure(1)).toEqual({ on: true, periodMs: 620 });
    expect(contract.getPressure(2)).toBe(PRESSURE_OFF);

    const mutableStep = { kind: 'rewind' as const, index: 2, status: 'running' as const };
    step.set(1, mutableStep);
    expect(notifications).toBe(3);
    expect(contract.getStep(1)).toEqual({ kind: 'rewind', index: 2, status: 'running' });
    expect(Object.isFrozen(contract.getStep(1))).toBe(true);
    expect(contract.getStep(2)).toBeNull();

    // Identical write keeps snapshot identity and fires zero notifications.
    const sBeforeNoop = contract.getSnapshot();
    step.set(1, { kind: 'rewind', index: 2, status: 'running' });
    expect(notifications).toBe(3);
    expect(Object.is(contract.getSnapshot(), sBeforeNoop)).toBe(true);

    // Reset for run 2 clears pause, pressure, and step in a single notification.
    reset.resetCase02ForNewRun(2);
    expect(notifications).toBe(4);
    expect(contract.getPauseOpen()).toBe(false);
    expect(contract.getPressure(1)).toBe(PRESSURE_OFF);
    expect(contract.getPressure(2)).toBe(PRESSURE_OFF);
    expect(contract.getStep(1)).toBeNull();
    expect(contract.getStep(2)).toBeNull();

    // Repeated reset for same runId is a no-op.
    reset.resetCase02ForNewRun(2);
    expect(notifications).toBe(4);

    unsub();
  });

  test('bridged mode forwards pauseOpen and pressure across backing contract while isolating Case02StepRef', () => {
    const backing = createPresentationContract();
    const bundle = createCase02PresentationContract({
      contract: backing.contract,
      pause: backing.pause,
      pressure: backing.pressure,
    });

    const listener = vi.fn();
    const unsub = bundle.contract.subscribe(listener);

    // Backing pause toggle (e.g. TopLayer PauseMenu) reaches Case02PresentationContract.
    backing.pause.open();
    expect(bundle.contract.getPauseOpen()).toBe(true);
    expect(bundle.contract.getSnapshot().pauseOpen).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    // Case #02 controller pressure write reaches backing contract (e.g. EffectLayer).
    bundle.pressure.set(5, { on: true, periodMs: 620 });
    expect(backing.contract.getPressure(5)).toEqual({ on: true, periodMs: 620 });
    expect(bundle.contract.getPressure(5)).toEqual({ on: true, periodMs: 620 });
    expect(listener).toHaveBeenCalledTimes(2);

    // Case #02 step write does not touch backing contract's Case #01 StepRef.
    bundle.step.set(5, { kind: 'decision', index: 1, status: 'done' });
    expect(bundle.contract.getStep(5)).toEqual({ kind: 'decision', index: 1, status: 'done' });
    expect(backing.contract.getStep(5)).toBeNull();
    expect(listener).toHaveBeenCalledTimes(3);

    // Simulating case02Channel run reset + onRunReset callback.
    backing.reset.resetForNewRun(6);
    bundle.reset.resetCase02ForNewRun(6);
    expect(bundle.contract.getPauseOpen()).toBe(false);
    expect(bundle.contract.getPressure(5)).toBe(PRESSURE_OFF);
    expect(bundle.contract.getPressure(6)).toBe(PRESSURE_OFF);
    expect(bundle.contract.getStep(5)).toBeNull();
    expect(bundle.contract.getStep(6)).toBeNull();

    const stableSnap = bundle.contract.getSnapshot();
    expect(Object.is(bundle.contract.getSnapshot(), stableSnap)).toBe(true);

    unsub();

    // Unsubscribed wrapper still reads updated backing snapshots without stale cache.
    backing.pause.open();
    const unsubSnap1 = bundle.contract.getSnapshot();
    const unsubSnap2 = bundle.contract.getSnapshot();
    expect(unsubSnap1.pauseOpen).toBe(true);
    expect(Object.is(unsubSnap1, unsubSnap2)).toBe(true);
  });
});
