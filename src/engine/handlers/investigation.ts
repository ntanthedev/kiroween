// ACT1: the investigation (design "OBJ_01 close-up, clue collection and SCARE_01",
// R5.1-R5.8, R6.1, R13.1-R13.3, R13.6). The OBJ_01 close-up and the OBJ_02 to
// OBJ_04 Collecting_Interactions are handled so far; the phone and the
// Deduction_Board entry are added by later tasks.
//
// When one Action emits two events, the CLUE_COLLECTED comes first and the SCARE
// after it: the player gets the clue, then the effect of the interaction. The
// reducer numbers them in that order, so the store delivers them in it (R18.5).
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

/**
 * The first pick-up of the loan note collects CLUE_02, then emits SCARE_02
 * (R5.1, R13.2). A repeat changes nothing and emits nothing (R5.2, R5.8).
 */
function pickUpLoanNote(run: RunState, emit: Emit): RunState {
  if (run.collectedClues.includes('CLUE_02')) return run;
  return emitScareOnce(collectClue(run, 'CLUE_02', emit), 'SCARE_02', emit);
}

/**
 * Reading the Leaflet records Leaflet_Read and collects nothing (R5.6); it only
 * feeds "Find the source". Reading it again changes nothing (R5.8).
 */
function readLeaflet(run: RunState): RunState {
  if (run.leafletRead) return run;
  return { ...run, leafletRead: true };
}

/**
 * Marks one tab 2 anomaly. A mark already made, or an anomaly the Engine does
 * not know, changes nothing (R5.8). Marking the second anomaly collects CLUE_05;
 * marking the first one keeps it uncollected (R5.3). The first six-finger mark
 * emits SCARE_03 (R13.3), after CLUE_COLLECTED when that same mark completes
 * CLUE_05. A mark still counts after CLUE_05 is collected (R5.3).
 */
function markTab2Anomaly(run: RunState, anomaly: unknown, emit: Emit): RunState {
  const field = anomaly === 'SIX_FINGER' ? 'sixFinger' : anomaly === 'CERT_TEXT' ? 'certText' : null;
  if (field === null || run.tab2[field]) return run;
  const marked: RunState = { ...run, tab2: { ...run.tab2, [field]: true } };
  const withClue = marked.tab2.sixFinger && marked.tab2.certText ? collectClue(marked, 'CLUE_05', emit) : marked;
  return field === 'sixFinger' ? emitScareOnce(withClue, 'SCARE_03', emit) : withClue;
}
/** The handler for ACT1. */
export const handleInvestigation: PhaseHandler = (run, action, _context, emit) => {
  switch (action.type) {
    case 'OPEN_OBJ01_CLOSEUP':
      return openObj01Closeup(run, emit);
    case 'CLOSE_OBJ01_CLOSEUP':
      return closeObj01Closeup(run, emit);
    case 'PICK_UP_LOAN_NOTE':
      return pickUpLoanNote(run, emit);
    case 'READ_LEAFLET':
      return readLeaflet(run);
    case 'EXAMINE_OBJ03':
      return collectClue(run, 'CLUE_03', emit);
    case 'CHECK_DOMAIN':
      return collectClue(run, 'CLUE_04', emit);
    case 'MARK_TAB2_ANOMALY':
      return markTab2Anomaly(run, action.anomaly, emit);
    default:
      return run;
  }
};
