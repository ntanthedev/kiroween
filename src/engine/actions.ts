// The full Action alphabet dispatched by World and UI (design "Actions") and one
// constructor per Action. Unknown IDs and out-of-phase Actions are absorbed by
// the reducer's no-op default (R2.6, P13), so the types here are as wide as the
// design says, not narrower.

import type { Language, OfficerFinding, PhoneAction } from './ids';

export type Action =
  // flow
  | { type: 'START_GAME' } // R3.2
  | { type: 'SELECT_CASE'; caseId: string } // R3.4, R3.5, R3.12, R3.17
  | { type: 'ACCEPT_CASE' } // R3.6
  | { type: 'DISMISS_COMING_SOON_NOTICE' } // R3.15, R3.16
  | { type: 'OPEN_DEDUCTION_BOARD' } // R3.7
  | { type: 'CLOSE_DEDUCTION_BOARD' } // R3.13
  // ACT1 objects / clues
  | { type: 'OPEN_OBJ01_CLOSEUP' } // CLUE_01, PIN_Known (R6.1)
  | { type: 'CLOSE_OBJ01_CLOSEUP' } // SCARE_01 first close after first open (R13.1)
  | { type: 'PICK_UP_LOAN_NOTE' } // OBJ_02 -> CLUE_02, SCARE_02
  | { type: 'READ_LEAFLET' } // OBJ_02 -> Leaflet_Read (R5.6)
  | { type: 'EXAMINE_OBJ03' } // -> CLUE_03
  | { type: 'CHECK_DOMAIN' } // OBJ_04 tab1 -> CLUE_04
  | { type: 'MARK_TAB2_ANOMALY'; anomaly: 'SIX_FINGER' | 'CERT_TEXT' } // both -> CLUE_05; six-finger first -> SCARE_03
  | { type: 'USE_XRAY_THREAD1' } // OBJ_05 -> CLUE_06 (phone must be unlocked)
  // ACT1 phone
  | { type: 'OPEN_PHONE' } // OBJ_05: clears Wrong_Passcode_Message; records opened-while-locked
  | { type: 'SUBMIT_PIN'; pin: string } // R6.4 / R6.5
  | { type: 'OPEN_THREAD'; thread: 1 | 2 } // thread 2 first open -> TRAP_01 (R7.1)
  | { type: 'PRESS_TRANSFER' } // R7.3 / R7.8 / R7.14
  | { type: 'CLOSE_WARNING' } // R7.5 / R7.13
  | { type: 'CLOSE_VERIFY' } // R7.6 / R7.12
  | { type: 'MARK_OFFICER_FINDING'; finding: OfficerFinding } // R7.7 / R7.11
  // ACT2 board
  | { type: 'SUBMIT_COMBINATION'; clues: string[] } // R8.1-8.5, 8.10, 8.11 (every entry checked before dedup)
  | { type: 'PRESS_RECONSTRUCT' } // R9.4 (only when available)
  // ACT3 flashback
  | { type: 'CONFIRM_TEST_DEPOSIT' } // Beat 1 (R10.2, R10.9)
  | { type: 'ADVANCE_BEAT' } // R10.3 / R10.4 / R10.8
  | { type: 'REPORT_BEAT4_PRESENTED' } // UI reports presentation done (R11.7, R11.11)
  | { type: 'CHOOSE'; phoneAction: PhoneAction } // -> CHOICE_A/B/C (R11.6)
  | { type: 'PROCEED_FROM_CONSEQUENCE' } // R11.5 / R11.13 -> ACT4
  // hints
  | { type: 'REQUEST_HINT' } // press H (R12)
  // restart
  | { type: 'RESTART_PLAY_AGAIN' } // ACT4 -> CASE_BRIEFING (R15.4)
  | { type: 'RESTART_TO_BOARD' } // ACT4 -> CASE_SELECT (R15.5)
  | { type: 'REQUEST_RESTART' } // Pause (ACT1-3) -> Restart_Confirmation (R15.7)
  | { type: 'CONFIRM_RESTART' } // R15.6 -> CASE_BRIEFING
  | { type: 'CANCEL_RESTART' } // R15.8
  // preferences (valid in any phase; never touch Run_State)
  | { type: 'SET_LANGUAGE'; language: Language } // R16.2
  | { type: 'SET_REDUCE_EFFECTS'; on: boolean }; // R16.2

/** The member of `Action` whose `type` is `T`. */
type ActionOf<T extends Action['type']> = Extract<Action, { type: T }>;

// ---------------------------------------------------------------------------
// Action constructors: one per Action, named after its `type` in camelCase.
// The one exception is `xrayThread1` (USE_XRAY_THREAD1): a name starting with
// `use` followed by a capital is read as a React hook by tooling such as the
// rules-of-hooks lint rule, and UI code calls these constructors from event
// handlers.
// ---------------------------------------------------------------------------

// flow
export const startGame = (): ActionOf<'START_GAME'> => ({ type: 'START_GAME' });
export const selectCase = (caseId: string): ActionOf<'SELECT_CASE'> => ({
  type: 'SELECT_CASE',
  caseId,
});
export const acceptCase = (): ActionOf<'ACCEPT_CASE'> => ({ type: 'ACCEPT_CASE' });
export const dismissComingSoonNotice = (): ActionOf<'DISMISS_COMING_SOON_NOTICE'> => ({
  type: 'DISMISS_COMING_SOON_NOTICE',
});
export const openDeductionBoard = (): ActionOf<'OPEN_DEDUCTION_BOARD'> => ({
  type: 'OPEN_DEDUCTION_BOARD',
});
export const closeDeductionBoard = (): ActionOf<'CLOSE_DEDUCTION_BOARD'> => ({
  type: 'CLOSE_DEDUCTION_BOARD',
});

// ACT1 objects / clues
export const openObj01Closeup = (): ActionOf<'OPEN_OBJ01_CLOSEUP'> => ({
  type: 'OPEN_OBJ01_CLOSEUP',
});
export const closeObj01Closeup = (): ActionOf<'CLOSE_OBJ01_CLOSEUP'> => ({
  type: 'CLOSE_OBJ01_CLOSEUP',
});
export const pickUpLoanNote = (): ActionOf<'PICK_UP_LOAN_NOTE'> => ({ type: 'PICK_UP_LOAN_NOTE' });
export const readLeaflet = (): ActionOf<'READ_LEAFLET'> => ({ type: 'READ_LEAFLET' });
export const examineObj03 = (): ActionOf<'EXAMINE_OBJ03'> => ({ type: 'EXAMINE_OBJ03' });
export const checkDomain = (): ActionOf<'CHECK_DOMAIN'> => ({ type: 'CHECK_DOMAIN' });
export const markTab2Anomaly = (
  anomaly: ActionOf<'MARK_TAB2_ANOMALY'>['anomaly'],
): ActionOf<'MARK_TAB2_ANOMALY'> => ({ type: 'MARK_TAB2_ANOMALY', anomaly });
/** Constructor for `USE_XRAY_THREAD1` (named without a `use` prefix, see above). */
export const xrayThread1 = (): ActionOf<'USE_XRAY_THREAD1'> => ({ type: 'USE_XRAY_THREAD1' });

// ACT1 phone
export const openPhone = (): ActionOf<'OPEN_PHONE'> => ({ type: 'OPEN_PHONE' });
export const submitPin = (pin: string): ActionOf<'SUBMIT_PIN'> => ({ type: 'SUBMIT_PIN', pin });
export const openThread = (thread: ActionOf<'OPEN_THREAD'>['thread']): ActionOf<'OPEN_THREAD'> => ({
  type: 'OPEN_THREAD',
  thread,
});
export const pressTransfer = (): ActionOf<'PRESS_TRANSFER'> => ({ type: 'PRESS_TRANSFER' });
export const closeWarning = (): ActionOf<'CLOSE_WARNING'> => ({ type: 'CLOSE_WARNING' });
export const closeVerify = (): ActionOf<'CLOSE_VERIFY'> => ({ type: 'CLOSE_VERIFY' });
export const markOfficerFinding = (
  finding: ActionOf<'MARK_OFFICER_FINDING'>['finding'],
): ActionOf<'MARK_OFFICER_FINDING'> => ({ type: 'MARK_OFFICER_FINDING', finding });

// ACT2 board
/**
 * Copies `clues` so a caller that mutates its array afterwards cannot change the
 * dispatched Action; entries and their order (including duplicates) are kept
 * exactly as given, because the reducer checks every entry before dedup (R8.11).
 */
export const submitCombination = (clues: readonly string[]): ActionOf<'SUBMIT_COMBINATION'> => ({
  type: 'SUBMIT_COMBINATION',
  clues: [...clues],
});
export const pressReconstruct = (): ActionOf<'PRESS_RECONSTRUCT'> => ({
  type: 'PRESS_RECONSTRUCT',
});

// ACT3 flashback
export const confirmTestDeposit = (): ActionOf<'CONFIRM_TEST_DEPOSIT'> => ({
  type: 'CONFIRM_TEST_DEPOSIT',
});
export const advanceBeat = (): ActionOf<'ADVANCE_BEAT'> => ({ type: 'ADVANCE_BEAT' });
export const reportBeat4Presented = (): ActionOf<'REPORT_BEAT4_PRESENTED'> => ({
  type: 'REPORT_BEAT4_PRESENTED',
});
export const choose = (phoneAction: ActionOf<'CHOOSE'>['phoneAction']): ActionOf<'CHOOSE'> => ({
  type: 'CHOOSE',
  phoneAction,
});
export const proceedFromConsequence = (): ActionOf<'PROCEED_FROM_CONSEQUENCE'> => ({
  type: 'PROCEED_FROM_CONSEQUENCE',
});

// hints
export const requestHint = (): ActionOf<'REQUEST_HINT'> => ({ type: 'REQUEST_HINT' });

// restart
export const restartPlayAgain = (): ActionOf<'RESTART_PLAY_AGAIN'> => ({
  type: 'RESTART_PLAY_AGAIN',
});
export const restartToBoard = (): ActionOf<'RESTART_TO_BOARD'> => ({ type: 'RESTART_TO_BOARD' });
export const requestRestart = (): ActionOf<'REQUEST_RESTART'> => ({ type: 'REQUEST_RESTART' });
export const confirmRestart = (): ActionOf<'CONFIRM_RESTART'> => ({ type: 'CONFIRM_RESTART' });
export const cancelRestart = (): ActionOf<'CANCEL_RESTART'> => ({ type: 'CANCEL_RESTART' });

// preferences
export const setLanguage = (language: ActionOf<'SET_LANGUAGE'>['language']): ActionOf<'SET_LANGUAGE'> => ({
  type: 'SET_LANGUAGE',
  language,
});
export const setReduceEffects = (on: boolean): ActionOf<'SET_REDUCE_EFFECTS'> => ({
  type: 'SET_REDUCE_EFFECTS',
  on,
});
