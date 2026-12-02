// The hint assistant (design "Hints (hints.ts)", Requirement 12). All of it is
// pure and reads only the Run and the Case_Data. `computeHint` says which Hint an
// H request makes the Current_Hint, `computeHintTier` is the ordinal of the
// Conclusion hints that P21 follows, and `maybeClearHint` drops a Current_Hint
// whose target stopped being valid. Nothing here sets a Hint except
// `requestHint`, so a cleared Hint stays cleared until the next H request (R12.13).
import { DED_IDS, OBJ_IDS, type ClueId, type DedId } from './ids';
import type { CaseData, Hint, RunState } from './state';

/**
 * The tier ordinal of the Conclusion hints: 0 Conclusion_Question, 1
 * Pair_Highlight, 2 Full_Highlight. It follows the Wrong_Combination count, so
 * it never decreases within a Run (R12.2, R12.4, R12.6, R12.8, P21).
 */
export type HintTierOrdinal = 0 | 1 | 2;

/** The first unsolved Conclusion in DED order, with its requiredClues; `null` when all are solved. */
function firstUnsolved(
  run: RunState,
  caseData: CaseData,
): { id: DedId; requiredClues: readonly ClueId[] } | null {
  for (const id of DED_IDS) {
    if (run.solvedConclusions.includes(id)) continue;
    const ded = caseData.deductions.find((candidate) => candidate.id === id);
    if (ded !== undefined) return ded;
  }
  return null;
}

/** Whether every clue of the Case_Data is collected (R12.1: "at least seven distinct clues"). */
const allCluesCollected = (run: RunState, caseData: CaseData): boolean =>
  run.collectedClues.length >= caseData.clues.length;

/**
 * The tier of the Conclusion hint the run facts call for: 0 below two
 * Wrong_Combinations, 1 for two or three, 2 for four or more. `null` when no
 * Conclusion hint applies: a clue is still uncollected (R12.1) or every
 * Conclusion is solved (R12.7).
 */
export function computeHintTier(run: RunState, caseData: CaseData): HintTierOrdinal | null {
  if (!allCluesCollected(run, caseData)) return null;
  if (firstUnsolved(run, caseData) === null) return null;
  if (run.wrongCombinations < 2) return 0;
  return run.wrongCombinations <= 3 ? 1 : 2;
}

/**
 * The Hint an H request makes the Current_Hint, from the run facts at that moment
 * (R12.1, R12.2, R12.4-R12.7). In priority order:
 *
 * 1. The phone is locked and PIN_Known is not recorded: the passcode area Hint
 *    for OBJ_01 (R12.5), ahead of the area Hint.
 * 2. A clue is uncollected: an area Hint naming the lowest of OBJ_01 to OBJ_05
 *    that holds an uncollected clue (R12.1).
 * 3. Every clue is collected and a Conclusion is unsolved: the Hint of the tier
 *    `computeHintTier` gives, for the first unsolved Conclusion.
 * 4. Every Conclusion is solved and no Rewind has happened: the Reconstruct_Pointer (R12.7).
 *
 * `null` when none applies, which no Run in ACT1 or ACT2 reaches.
 */
export function computeHint(run: RunState, caseData: CaseData): Hint | null {
  if (!run.phoneUnlocked && !run.pinKnown) return { tier: 'PASSCODE', object: 'OBJ_01' };

  if (!allCluesCollected(run, caseData)) {
    const object = OBJ_IDS.find((obj) =>
      caseData.clues.some((clue) => clue.sourceObject === obj && !run.collectedClues.includes(clue.id)),
    );
    if (object !== undefined) return { tier: 'AREA', object };
  }

  const tier = computeHintTier(run, caseData);
  const target = firstUnsolved(run, caseData);
  if (tier !== null && target !== null) {
    if (tier === 0) return { tier: 'CONCLUSION_QUESTION', ded: target.id };
    const [first, second] = target.requiredClues;
    if (tier === 1 && first !== undefined && second !== undefined) {
      return { tier: 'PAIR_HIGHLIGHT', ded: target.id, cards: [first, second] };
    }
    return { tier: 'FULL_HIGHLIGHT', ded: target.id, cards: [...target.requiredClues] };
  }

  if (target === null && !run.rewindHappened) return { tier: 'RECONSTRUCT_POINTER' };
  return null;
}

/**
 * An H request in ACT1 or ACT2: counts the request (R12.3), makes the computed
 * Hint the Current_Hint and changes no Scored_Fact (R12.9). When no Hint applies
 * the Current_Hint stays as it is.
 */
export function requestHint(run: RunState, caseData: CaseData): RunState {
  return {
    ...run,
    hintRequestCount: run.hintRequestCount + 1,
    currentHint: computeHint(run, caseData) ?? run.currentHint,
  };
}

/** Whether the Current_Hint's target is no longer valid (R12.10-R12.12, R12.15). */
function isStale(hint: Hint, run: RunState, caseData: CaseData): boolean {
  // The Rewind clears every kind (R12.12).
  if (run.rewindHappened) return true;
  switch (hint.tier) {
    case 'AREA':
      // The object holds no uncollected clue any more (R12.10).
      return !caseData.clues.some(
        (clue) => clue.sourceObject === hint.object && !run.collectedClues.includes(clue.id),
      );
    case 'PASSCODE':
      // CLUE_01 is collected: no replacement Hint (R12.15).
      return run.collectedClues.includes('CLUE_01');
    case 'CONCLUSION_QUESTION':
    case 'PAIR_HIGHLIGHT':
    case 'FULL_HIGHLIGHT':
      // The targeted Conclusion is solved (R12.11).
      return run.solvedConclusions.includes(hint.ded);
    case 'RECONSTRUCT_POINTER':
      // Only the Rewind clears it, handled above.
      return false;
  }
}

/**
 * Hint clearing, run after every Phase handler (design "Reducer routing" step 5).
 * It only clears: it computes and reveals no replacement (R12.13). It returns
 * `run` itself when the Current_Hint is unset or still valid.
 */
export function maybeClearHint(run: RunState, caseData: CaseData): RunState {
  if (run.currentHint === null || !isStale(run.currentHint, run, caseData)) return run;
  return { ...run, currentHint: null };
}
