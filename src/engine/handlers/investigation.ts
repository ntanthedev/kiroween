// ACT1: the investigation (design "OBJ_01 close-up, clue collection and SCARE_01",
// "Phone PIN gate" and "TRAP_01 sub-state machine"; R5.1-R5.8, R6.1-R6.11,
// R7.1-R7.14, R13.1-R13.4, R13.6). The OBJ_01 close-up, the OBJ_02 to OBJ_04
// Collecting_Interactions and the phone (PIN gate, thread 1 X-Ray, thread 2 and
// TRAP_01), the Deduction_Board entry and the Hint request are handled.
//
// When one Action emits two events, the CLUE_COLLECTED comes first and the SCARE
// after it: the player gets the clue, then the effect of the interaction. The
// reducer numbers them in that order, so the store delivers them in it (R18.5).
import type { Action } from '../actions';
import { requestHint } from '../hints';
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
export function emitScareOnce(run: RunState, scare: ScareId, emit: Emit): RunState {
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
// --- The phone (OBJ_05) -----------------------------------------------------

/**
 * The five thread Actions that do nothing while the phone is locked (R6.6).
 * Typed as Action types, so renaming or removing one of them is a compile error.
 */
const PHONE_GATED: ReadonlySet<Action['type']> = new Set<Action['type']>([
  'OPEN_THREAD',
  'USE_XRAY_THREAD1',
  'PRESS_TRANSFER',
  'CLOSE_VERIFY',
  'MARK_OFFICER_FINDING',
]);

/** The three evidence marks of the officer's messages (R7.7). */
const OFFICER_FINDINGS: readonly string[] = ['INSIGNIA', 'NAMEPLATE', 'ACCOUNT'];

/**
 * Opening OBJ_05 stops exposing the Wrong_Passcode_Message until the next wrong
 * PIN (R6.8) and, while the phone is still locked, records the opening for the
 * Phone-locked Stage (R4.8). It returns `run` itself when both are already so.
 */
function openPhone(run: RunState): RunState {
  const openedWhileLocked = run.obj05OpenedWhileLocked || !run.phoneUnlocked;
  if (!run.wrongPasscodeVisible && openedWhileLocked === run.obj05OpenedWhileLocked) return run;
  return { ...run, wrongPasscodeVisible: false, obj05OpenedWhileLocked: openedWhileLocked };
}

/**
 * The phonePin unlocks the phone for the rest of the Run, whether or not
 * PIN_Known is recorded, and stops the Wrong_Passcode_Message (R6.4, R6.9). Any
 * other PIN keeps it locked and exposes the message (R6.5); there is no attempt
 * limit (R6.7). A submission on an unlocked phone changes nothing (R6.11).
 */
function submitPin(run: RunState, pin: unknown, phonePin: string): RunState {
  if (run.phoneUnlocked) return run;
  if (pin === phonePin) return { ...run, phoneUnlocked: true, wrongPasscodeVisible: false };
  if (run.wrongPasscodeVisible) return run;
  return { ...run, wrongPasscodeVisible: true };
}

/**
 * Opening thread 2 starts TRAP_01 the first time and emits SCARE_04 once (R7.1,
 * R13.4). While TRAP_01 is active, opening it again floods again without a
 * second scare (R7.9). After Close_Verify the thread is just readable (R7.10).
 * Thread 1 holds no state, so opening it changes nothing.
 */
function openThread(run: RunState, thread: unknown, emit: Emit): RunState {
  if (thread !== 2 || run.trap === 'ENDED' || run.trap === 'FLOODING') return run;
  return emitScareOnce({ ...run, trap: 'FLOODING' }, 'SCARE_04', emit);
}

/** X-Ray on the members of thread 1 collects CLUE_06 (R5.1); the phone gate is applied before. */
function useXrayThread1(run: RunState, emit: Emit): RunState {
  return collectClue(run, 'CLUE_06', emit);
}

/**
 * The Transfer_Button exists only while the flood is exposed (R7.14). The first
 * press records the Mistaken_Transfer; a later one only shows the warning again
 * (R7.3, R7.8). Either way the flood stops and the clues, Conclusions and Phase
 * stay as they are (R7.4).
 */
function pressTransfer(run: RunState): RunState {
  if (run.trap !== 'FLOODING') return run;
  return { ...run, trap: 'WARNING', mistakenTransfer: true };
}

/** Closing the warning leaves thread 2 readable with Close_Verify available (R7.5, R7.13). */
function closeWarning(run: RunState): RunState {
  if (run.trap !== 'WARNING') return run;
  return { ...run, trap: 'CALM' };
}

/**
 * Close_Verify ends TRAP_01 in every active state, including while the warning
 * shows, removes the Transfer_Button for the Run and enables the marking (R7.6).
 * It changes nothing when TRAP_01 is not active (R7.12).
 */
function closeVerify(run: RunState): RunState {
  if (run.trap !== 'FLOODING' && run.trap !== 'WARNING' && run.trap !== 'CALM') return run;
  return { ...run, trap: 'ENDED' };
}

/**
 * Marks one Officer_Finding. Only after Close_Verify (R7.7, R7.11); a mark
 * already made, or a finding the Engine does not know, changes nothing (R5.8).
 * The first mark collects CLUE_07 when it is uncollected, whether or not a
 * Mistaken_Transfer happened before (R7.7, P7); later marks only record.
 */
function markOfficerFinding(run: RunState, finding: unknown, emit: Emit): RunState {
  if (run.trap !== 'ENDED' || typeof finding !== 'string' || !OFFICER_FINDINGS.includes(finding)) return run;
  const known = finding as 'INSIGNIA' | 'NAMEPLATE' | 'ACCOUNT';
  if (run.officerFindings.includes(known)) return run;
  return collectClue({ ...run, officerFindings: addToIdSet(run.officerFindings, known) }, 'CLUE_07', emit);
}

/** Opening the Deduction_Board moves to ACT2, whatever clues are collected (R3.7). */
function openDeductionBoard(run: RunState): RunState {
  return { ...run, phase: 'ACT2' };
}

/** The handler for ACT1. */
export const handleInvestigation: PhaseHandler = (run, action, context, emit) => {
  // While the phone is locked, exactly the five thread Actions change nothing (R6.6).
  if (!run.phoneUnlocked && PHONE_GATED.has(action.type)) return run;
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
    case 'OPEN_DEDUCTION_BOARD':
      return openDeductionBoard(run);
    case 'REQUEST_HINT':
      return requestHint(run, context.caseData);
    case 'OPEN_PHONE':
      return openPhone(run);
    case 'SUBMIT_PIN':
      return submitPin(run, action.pin, context.caseData.phonePin);
    case 'OPEN_THREAD':
      return openThread(run, action.thread, emit);
    case 'USE_XRAY_THREAD1':
      return useXrayThread1(run, emit);
    case 'PRESS_TRANSFER':
      return pressTransfer(run);
    case 'CLOSE_WARNING':
      return closeWarning(run);
    case 'CLOSE_VERIFY':
      return closeVerify(run);
    case 'MARK_OFFICER_FINDING':
      return markOfficerFinding(run, action.finding, emit);
    default:
      return run;
  }
};
