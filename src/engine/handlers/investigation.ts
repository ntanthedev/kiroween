// ACT1: the investigation (design "OBJ_01 close-up, clue collection and SCARE_01",
// R5.1, R5.7, R6.1, R13.1, R13.6). Only the OBJ_01 close-up is handled so far;
// the other objects, the phone and the Deduction_Board entry are added by later
// tasks.
import type { ClueId, ScareId } from '../ids';
import type { Emit, PhaseHandler } from '../reducer';
import { addToIdSet, type RunState } from '../state';

/**
 * Adds `clueId` to the collected set and emits CLUE_COLLECTED once. A clue that
 * is already collected changes nothing and emits nothing (R5.2).
 */
function collectClue(run: RunState, clueId: ClueId, emit: Emit): RunState {
  if (run.collectedClues.includes(clueId)) return run;
  emit({ kind: 'CLUE_COLLECTED', clueId });
  return { ...run, collectedClues: addToIdSet(run.collectedClues, clueId) };
}

/** Emits `scare` and records it, unless it was already emitted in this Run (R13.5). */
function emitScareOnce(run: RunState, scare: ScareId, emit: Emit): RunState {
  if (run.emittedScares.includes(scare)) return run;
  emit({ kind: 'SCARE', scare });
  return { ...run, emittedScares: addToIdSet(run.emittedScares, scare) };
}

/**
 * The first opening in the Run collects CLUE_01 and records PIN_Known (R5.1,
 * R6.1). Every later opening changes nothing: no "currently open" fact is kept,
 * because one that flips on reopening would change the state (R5.7, P1).
 */
function openObj01Closeup(run: RunState, emit: Emit): RunState {
  if (run.obj01EverOpened) return run;
  return collectClue({ ...run, obj01EverOpened: true, pinKnown: true }, 'CLUE_01', emit);
}

/**
 * The first close after the first opening emits SCARE_01 (R13.1). A close before
 * any opening, or after SCARE_01 was emitted, changes nothing (R13.6, P16).
 */
function closeObj01Closeup(run: RunState, emit: Emit): RunState {
  if (!run.obj01EverOpened) return run;
  return emitScareOnce(run, 'SCARE_01', emit);
}

/** The handler for ACT1. */
export const handleInvestigation: PhaseHandler = (run, action, _context, emit) => {
  switch (action.type) {
    case 'OPEN_OBJ01_CLOSEUP':
      return openObj01Closeup(run, emit);
    case 'CLOSE_OBJ01_CLOSEUP':
      return closeObj01Closeup(run, emit);
    default:
      return run;
  }
};
