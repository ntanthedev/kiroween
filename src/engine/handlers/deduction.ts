// ACT2: the Deduction_Board (design "Deduction board" and "Reconstruct / Rewind";
// R3.7, R3.8, R3.13, R8.1-R8.11, R9.1-R9.5, R9.9, R13.4). Closing the board,
// submitting a Combination, pressing the Reconstruct_Action and the Hint request
// (R12) are handled here; opening the board belongs to the ACT1 handler.
import { requestHint } from '../hints';
import type { ClueId } from '../ids';
import type { Emit, PhaseHandler } from '../reducer';
import { addToIdSet, type CaseData, type RunState } from '../state';
import { emitScareOnce } from './investigation';

/**
 * Whether the Reconstruct_Action is available: the board is open, every
 * Conclusion of the Case_Data is solved and the Rewind has not happened yet
 * (R9.1, R9.2, R9.9). Selectors and the handler both ask this one question.
 */
export function isReconstructAvailable(run: RunState, caseData: CaseData): boolean {
  return (
    run.phase === 'ACT2' &&
    !run.rewindHappened &&
    run.solvedConclusions.length === caseData.deductions.length
  );
}

/** Whether `clues` and `required` hold the same clue IDs, whatever the order. */
const sameClueSet = (clues: ReadonlySet<string>, required: readonly ClueId[]): boolean =>
  clues.size === required.length && required.every((clue) => clues.has(clue));

/**
 * Evaluates one Combination (R8.1-R8.5, R8.10, R8.11):
 *
 * 1. Every entry is checked as dispatched, before duplicates are removed. An
 *    entry that is not a clue ID of the Case_Data makes the whole Action a
 *    no-op, with no Wrong_Combination (R8.11, P10).
 * 2. The entries become a set, so order and repeats do not matter (R8.2).
 * 3. Fewer than two distinct cards, or a card that is not collected: no-op (R8.5).
 * 4. The set equals the requiredClues of an unsolved Conclusion: it is solved
 *    (R8.1). Of a solved Conclusion: no-op (R8.4).
 * 5. No Conclusion has exactly this set, subsets and supersets included: one
 *    Wrong_Combination, nothing solved (R8.3).
 *
 * The count starts with the Run, so a wrong set submitted before all seven
 * clues are collected counts too (R8.10, R12.8).
 */
function submitCombination(run: RunState, clues: unknown, caseData: CaseData): RunState {
  if (!Array.isArray(clues)) return run;
  const known: ReadonlySet<string> = new Set(caseData.clues.map((clue) => clue.id));
  if (!clues.every((entry): entry is string => typeof entry === 'string' && known.has(entry))) return run;

  const cards: ReadonlySet<string> = new Set<string>(clues);
  if (cards.size < 2) return run;
  if (![...cards].every((card) => run.collectedClues.includes(card as ClueId))) return run;

  const matched = caseData.deductions.find((ded) => sameClueSet(cards, ded.requiredClues));
  if (matched === undefined) return { ...run, wrongCombinations: run.wrongCombinations + 1 };
  if (run.solvedConclusions.includes(matched.id)) return run;
  return { ...run, solvedConclusions: addToIdSet(run.solvedConclusions, matched.id) };
}

/**
 * The Rewind: only while the Reconstruct_Action is available. It records the
 * Rewind, emits SCARE_05, moves to ACT3 and exposes Beat 1 (R9.4). While it is
 * unavailable, including after the Rewind, nothing changes and nothing is
 * emitted (R9.5, R9.9, P3).
 */
function pressReconstruct(run: RunState, caseData: CaseData, emit: Emit): RunState {
  if (!isReconstructAvailable(run, caseData)) return run;
  return emitScareOnce({ ...run, rewindHappened: true, phase: 'ACT3', beat: 1 }, 'SCARE_05', emit);
}

/** The handler for ACT2. */
export const handleDeduction: PhaseHandler = (run, action, context, emit) => {
  switch (action.type) {
    case 'CLOSE_DEDUCTION_BOARD':
      return { ...run, phase: 'ACT1' };
    case 'SUBMIT_COMBINATION':
      return submitCombination(run, action.clues, context.caseData);
    case 'PRESS_RECONSTRUCT':
      return pressReconstruct(run, context.caseData, emit);
    case 'REQUEST_HINT':
      return requestHint(run, context.caseData);
    default:
      return run;
  }
};
