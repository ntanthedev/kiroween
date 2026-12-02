// Feature: case-engine, Property 7: CLUE_07 is still collectable after a mistaken transfer
// From any state with Phase ACT1, no Restart_Confirmation exposed, the phone
// unlocked, TRAP_01 active (flood, warning or calm), CLUE_07 uncollected and a
// Mistaken_Transfer recorded, appending close-warning (a no-op unless the warning
// is exposed), Close_Verify and marking one Officer_Finding ends TRAP_01 and
// collects CLUE_07.
//
// **Validates: Requirements 7.4, 7.5, 7.6, 7.7**
//
// How the test works:
//
// - Start states come from `reachTrap(any, true)`: FLOODING (after a press and a
//   reopening), WARNING and CALM, each with a Mistaken_Transfer. The test asserts
//   the precondition of the property on every start state before it appends
//   anything, so a helper that drifted would fail loudly instead of passing on
//   the wrong states.
// - A random prefix from `sequenceArb` is then applied, and the property runs
//   only on the prefixes that keep the precondition (`fc.pre`), so the start
//   states are not only the three that the helper builds by hand.
// - The appended Actions are close-warning, Close_Verify and one Officer_Finding
//   of the three. The test checks TRAP_01 ended, CLUE_07 is collected through
//   exactly one CLUE_COLLECTED event, the Mistaken_Transfer is still recorded and
//   the Phase is still ACT1.
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { sequenceArb } from '../__fixtures__/arbitraries';
import { applyAll, reachTrap, type ActiveTrapState } from '../__fixtures__/reach';
import {
  closeVerify,
  closeWarning,
  dispatch,
  getCollectedClues,
  getThread2View,
  markOfficerFinding,
  type EngineState,
} from '../index';

const TRAP_STATES: readonly ActiveTrapState[] = ['FLOODING', 'WARNING', 'CALM'];
const FINDINGS = ['INSIGNIA', 'NAMEPLATE', 'ACCOUNT'] as const;

/** The precondition of Property 7, as a list of what is wrong (empty when it holds). */
function preconditionFailures(state: EngineState): string[] {
  const { run } = state;
  const failures: string[] = [];
  if (run.phase !== 'ACT1') failures.push(`phase is ${run.phase}`);
  if (run.restartConfirmationVisible) failures.push('Restart_Confirmation is exposed');
  if (!run.phoneUnlocked) failures.push('the phone is locked');
  if (run.trap !== 'FLOODING' && run.trap !== 'WARNING' && run.trap !== 'CALM') {
    failures.push(`TRAP_01 is not active (${run.trap})`);
  }
  if (run.collectedClues.includes('CLUE_07')) failures.push('CLUE_07 is collected');
  if (!run.mistakenTransfer) failures.push('no Mistaken_Transfer is recorded');
  return failures;
}

/** Appends close-warning, Close_Verify and one Officer_Finding, and checks the property. */
function appendAndCheck(start: EngineState, finding: (typeof FINDINGS)[number]): void {
  const { state, events } = applyAll(start, [closeWarning(), closeVerify(), markOfficerFinding(finding)]);
  expect(state.run.trap).toBe('ENDED');
  expect(getCollectedClues(state)).toContain('CLUE_07');
  expect(events.filter((e) => e.kind === 'CLUE_COLLECTED' && e.clueId === 'CLUE_07')).toHaveLength(1);
  expect(state.run.officerFindings).toContain(finding);
  expect(state.run.mistakenTransfer).toBe(true);
  expect(state.run.phase).toBe('ACT1');
  // No later state exposes the flood, the Transfer_Button or the warning (R7.6).
  expect(getThread2View(state)).toMatchObject({
    floodVisible: false,
    transferButtonVisible: false,
    warningVisible: false,
    officerMarkingEnabled: true,
  });
}

describe('Property 7: CLUE_07 is still collectable after a mistaken transfer', () => {
  it.each(TRAP_STATES)('the %s start state meets the precondition, asserted before appending', (trap) => {
    const start = reachTrap(trap, true);
    expect(preconditionFailures(start)).toEqual([]);
    expect(start.run.trap).toBe(trap);
  });

  test.prop([fc.constantFrom(...TRAP_STATES), fc.constantFrom(...FINDINGS)], { numRuns: 100 })(
    'appending close-warning, Close_Verify and one finding ends TRAP_01 and collects CLUE_07',
    (trap, finding) => {
      const start = reachTrap(trap, true);
      expect(preconditionFailures(start)).toEqual([]);
      appendAndCheck(start, finding);
    },
  );

  test.prop([fc.constantFrom(...TRAP_STATES), sequenceArb, fc.constantFrom(...FINDINGS)], { numRuns: 300 })(
    'holds from any state reached by a random prefix that keeps the precondition',
    (trap, prefix, finding) => {
      const { state: start } = applyAll(reachTrap(trap, true), prefix);
      fc.pre(preconditionFailures(start).length === 0);
      appendAndCheck(start, finding);
    },
  );

  it('the random prefixes keep the precondition often enough to test it', () => {
    const prefixes = fc.sample(fc.tuple(fc.constantFrom(...TRAP_STATES), sequenceArb), { numRuns: 200, seed: 7 });
    const kept = prefixes.filter(
      ([trap, prefix]) => preconditionFailures(applyAll(reachTrap(trap, true), prefix).state).length === 0,
    );
    expect(kept.length).toBeGreaterThanOrEqual(40);
    // ... and from more than one TRAP_01 state.
    const traps = new Set(kept.map(([trap, prefix]) => applyAll(reachTrap(trap, true), prefix).state.run.trap));
    expect(traps.size).toBeGreaterThanOrEqual(2);
  });

  it('a Close_Verify alone also ends TRAP_01 from the warning (R7.6)', () => {
    const { state } = applyAll(reachTrap('WARNING', true), [closeVerify()]);
    expect(state.run.trap).toBe('ENDED');
    expect(state.run.collectedClues).toEqual([]);
    expect(dispatch(state, markOfficerFinding('ACCOUNT')).state.run.collectedClues).toEqual(['CLUE_07']);
  });
});
