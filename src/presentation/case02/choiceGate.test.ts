import { describe, expect, test } from 'vitest';
import {
  advanceCase02Act3,
  cancelCase02Restart,
  requestCase02Restart,
  type Case02PovChoice,
} from '../../engine/case02';
import { createDroppingCase02Store } from './__fixtures__/DroppingCase02Store';
import { createCase02PresentationHarness } from './__fixtures__/harness';

describe('Case02ChoiceGate (case-02-rewind-and-notebook/1.6)', () => {
  test('exercises all 9 refusal reasons in deterministic order and records exactly one choice', () => {
    const h = createCase02PresentationHarness();
    const { store, controller, contractBundle, clock } = h;
    const gate = controller.choiceGate;

    // 1. repeat
    expect(gate.activate('CALL_EMILY', { kind: 'key', repeat: true })).toEqual({
      kind: 'refused',
      reason: 'repeat',
    });
    // 2. multiClick
    expect(gate.activate('CALL_EMILY', { kind: 'click', detail: 2 })).toEqual({
      kind: 'refused',
      reason: 'multiClick',
    });
    // 3. otherRun (still in ACT2 before Reconstruct)
    expect(gate.activate('CALL_EMILY', { kind: 'click', detail: 1 })).toEqual({
      kind: 'refused',
      reason: 'otherRun',
    });

    // Enter ACT3 -> rewind starts -> advance to BEAT_1 -> BEAT_2 -> DECISION
    h.pressReconstruct();
    expect(gate.activate('CALL_EMILY', { kind: 'click', detail: 1 })).toEqual({
      kind: 'refused',
      reason: 'notReady',
    });

    clock.advance(4200); // rewind done -> beat1 starts
    store.dispatch(advanceCase02Act3()); // BEAT_2
    store.dispatch(advanceCase02Act3()); // DECISION @ 0 ms (< 450 ms choices_ready)

    // 8. notReady before 450 ms choices_ready
    expect(gate.getSnapshot().choicesReady).toBe(false);
    expect(gate.activate('CALL_EMILY', { kind: 'click', detail: 1 })).toEqual({
      kind: 'refused',
      reason: 'notReady',
    });

    clock.advance(450); // choices_ready @ 450 ms!
    expect(gate.getSnapshot().choicesReady).toBe(true);
    expect(Object.is(gate.getSnapshot(), gate.getSnapshot())).toBe(true);

    // 4. paused
    contractBundle.pause.open();
    expect(gate.getSnapshot().choicesReady).toBe(false);
    expect(gate.activate('CALL_EMILY', { kind: 'click', detail: 1 })).toEqual({
      kind: 'refused',
      reason: 'paused',
    });
    contractBundle.pause.close();

    // 5. restartConfirmation
    store.dispatch(requestCase02Restart());
    expect(gate.activate('CALL_EMILY', { kind: 'click', detail: 1 })).toEqual({
      kind: 'refused',
      reason: 'restartConfirmation',
    });
    store.dispatch(cancelCase02Restart());

    // 9. unlisted
    expect(
      gate.activate('UNKNOWN_CHOICE' as Case02PovChoice, { kind: 'click', detail: 1 }),
    ).toEqual({
      kind: 'refused',
      reason: 'unlisted',
    });

    // 7. inFlight (re-entrant activation during store notification while lock is held)
    let reentrantResult: unknown = null;
    const unsubReentrant = store.subscribe(() => {
      if (reentrantResult === null) {
        reentrantResult = gate.activate('CALL_POPUP', { kind: 'click', detail: 1 });
      }
    });
    // Wait: during store.subscribe after state commit, chosenPov is already non-null -> alreadyChosen!
    // Let's also verify gate.subscribe (which fires BEFORE store.dispatch!) catches exact 'inFlight'!
    let preDispatchReentrant: unknown = null;
    const unsubGate = gate.subscribe(() => {
      if (preDispatchReentrant === null && gate.getSnapshot().inFlight) {
        preDispatchReentrant = gate.activate('CALL_POPUP', {
          kind: 'click',
          detail: 1,
        });
      }
    });

    const recorded = gate.activate('CALL_EMILY', { kind: 'click', detail: 1 });
    expect(recorded).toEqual({ kind: 'recorded', choice: 'CALL_EMILY' });
    expect(preDispatchReentrant).toEqual({ kind: 'refused', reason: 'inFlight' });

    // 6. alreadyChosen on subsequent attempt
    expect(gate.activate('BOOKMARKED_SUPPORT', { kind: 'click', detail: 1 })).toEqual({
      kind: 'refused',
      reason: 'alreadyChosen',
    });

    unsubGate();
    unsubReentrant();
    h.dispose();
  });

  test('recovers inFlight = false when DroppingCase02Store drops CHOOSE_CASE02_POV (R9.4)', () => {
    let wrapperRef: ReturnType<typeof createDroppingCase02Store> | null = null;
    const h = createCase02PresentationHarness({
      storeWrapper: (inner) => {
        wrapperRef = createDroppingCase02Store(inner, true);
        return wrapperRef;
      },
    });
    h.pressReconstruct();
    h.clock.advance(4200);
    h.store.dispatch(advanceCase02Act3());
    h.store.dispatch(advanceCase02Act3());
    h.clock.advance(450);

    const dropped = h.controller.choiceGate.activate('BOOKMARKED_SUPPORT', {
      kind: 'click',
      detail: 1,
    });
    expect(dropped).toEqual({ kind: 'notRecorded' });
    expect(h.controller.choiceGate.getSnapshot().inFlight).toBe(false);
    expect(h.controller.choiceGate.getSnapshot().choicesReady).toBe(true);

    wrapperRef!.setDropChoosePov(false);
    const second = h.controller.choiceGate.activate('BOOKMARKED_SUPPORT', {
      kind: 'key',
      repeat: false,
    });
    expect(second).toEqual({ kind: 'recorded', choice: 'BOOKMARKED_SUPPORT' });
    expect(h.controller.choiceGate.getSnapshot().inFlight).toBe(true);
    h.dispose();
  });
});
