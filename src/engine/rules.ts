// Run-fact rules that more than one module asks about: handlers, hints and
// Selectors all read the same answer from here, so the rule has one definition.
// Pure functions over the Run and the Case_Data; nothing here changes state.
import type { ObjId } from './ids';
import type { Phase } from './phase';
import type { CaseData, RunState } from './state';

/** The Phases in which the Pause_Menu offers "Play this case again" (R15.7). */
export const PAUSE_PHASES: readonly Phase[] = ['ACT1', 'ACT2', 'ACT3'];

/** The three TRAP_01 states in which the trap is still active (R7.6). */
export type ActiveTrapState = 'FLOODING' | 'WARNING' | 'CALM';

/**
 * Whether TRAP_01 is active: flooding, showing the warning, or calm with
 * Close_Verify still available. `UNOPENED` and `ENDED` are not active (R7.6, R7.12).
 */
export function isTrapActive(trap: RunState['trap']): trap is ActiveTrapState {
  return trap === 'FLOODING' || trap === 'WARNING' || trap === 'CALM';
}

/**
 * Whether every Conclusion of the Case_Data is solved. `solvedConclusions` only
 * holds `DedId`s, each at most once, so with Case_Data that passed validation
 * (every `DedId` exactly once) its length cannot exceed the Conclusion count.
 */
export function allConclusionsSolved(run: RunState, caseData: CaseData): boolean {
  return run.solvedConclusions.length === caseData.deductions.length;
}

/**
 * Whether every clue of the Case_Data is collected (R12.1: "at least seven
 * distinct clues").
 *
 * `>=` and `===` agree for every state a Session can reach: `validateCaseData`
 * (src/cases) accepts only Case_Data whose clue list holds each `ClueId` exactly
 * once, `createEngine` takes only an accepted result, and
 * `collectedClues` only holds `ClueId`s, each at most once, so its length never
 * exceeds the clue count. They could differ only for Case_Data that skipped
 * validation (`freshEngine`, which the public API does not expose).
 */
export function allCluesCollected(run: RunState, caseData: CaseData): boolean {
  return run.collectedClues.length >= caseData.clues.length;
}

/** Whether `object` still holds a clue that is not collected (R12.1, R12.10). */
export function hasUncollectedClue(run: RunState, caseData: CaseData, object: ObjId): boolean {
  return caseData.clues.some(
    (clue) => clue.sourceObject === object && !run.collectedClues.includes(clue.id),
  );
}

/**
 * Whether the Reconstruct_Action is available: the board is open, every
 * Conclusion of the Case_Data is solved and the Rewind has not happened yet
 * (R9.1, R9.2, R9.9). Selectors and the handler both ask this one question.
 */
export function isReconstructAvailable(run: RunState, caseData: CaseData): boolean {
  return run.phase === 'ACT2' && !run.rewindHappened && allConclusionsSolved(run, caseData);
}
