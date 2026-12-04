// Actions and constructors for Case #02: The Other End.
import type { Case02Language, Case02PovChoice } from './types';

export type SubmitHypothesisPayload = {
  hypothesisId: string;
  verdict: string;
  evidenceIds: readonly string[];
  chronology?: readonly [string | null, string | null];
};

export type Case02Action =
  // flow
  | { type: 'SELECT_CASE_02' }
  | { type: 'ACCEPT_CASE_02' }
  | { type: 'EXIT_CASE_02_TO_BOARD' }
  | { type: 'OPEN_CASE02_BOARD' }
  | { type: 'CLOSE_CASE02_BOARD' }
  // ACT1 room investigations
  | { type: 'CHECK_NOTEBOOK_ENTRY' }
  | { type: 'CHECK_OUTGOING_CALL' }
  | { type: 'INSPECT_INVOICES' }
  | { type: 'INSPECT_SESSION_LOG' }
  | { type: 'INSPECT_SAVED_ALERT_TAB' }
  | { type: 'COMPARE_SECURITY_AND_GUIDE' }
  | { type: 'TRACE_PUBLIC_ARTICLES' }
  | { type: 'CHECK_SAME_NAME_BUSINESS' }
  // ACT2 hypothesis board
  | {
      type: 'SUBMIT_HYPOTHESIS';
      hypothesisId: string;
      verdict: string;
      evidenceIds: readonly string[];
      chronology?: readonly [string | null, string | null];
    }
  | { type: 'DISMISS_H3_CALLOUT' }
  | { type: 'PRESS_CASE02_RECONSTRUCT' }
  // ACT3 Margaret POV reconstruction
  | { type: 'ADVANCE_CASE02_ACT3' }
  | { type: 'CHOOSE_CASE02_POV'; choice: Case02PovChoice }
  | { type: 'PROCEED_TO_CASE02_DEBRIEF' }
  // ACT4 debrief
  | { type: 'PREVIEW_CASE02_DEBRIEF_CHOICE'; choice: Case02PovChoice | null }
  // hints
  | { type: 'REQUEST_CASE02_HINT' }
  // restart
  | { type: 'RESTART_CASE02_PLAY_AGAIN' }
  | { type: 'REQUEST_CASE02_RESTART' }
  | { type: 'CONFIRM_CASE02_RESTART' }
  | { type: 'CANCEL_CASE02_RESTART' }
  // preferences
  | { type: 'SET_CASE02_LANGUAGE'; language: Case02Language }
  | { type: 'SET_CASE02_REDUCE_EFFECTS'; on: boolean };

type ActionOf<T extends Case02Action['type']> = Extract<Case02Action, { type: T }>;

// flow
export const selectCase02 = (): ActionOf<'SELECT_CASE_02'> => ({ type: 'SELECT_CASE_02' });
export const acceptCase02 = (): ActionOf<'ACCEPT_CASE_02'> => ({ type: 'ACCEPT_CASE_02' });
export const exitCase02ToBoard = (): ActionOf<'EXIT_CASE_02_TO_BOARD'> => ({
  type: 'EXIT_CASE_02_TO_BOARD',
});
export const openCase02Board = (): ActionOf<'OPEN_CASE02_BOARD'> => ({ type: 'OPEN_CASE02_BOARD' });
export const closeCase02Board = (): ActionOf<'CLOSE_CASE02_BOARD'> => ({
  type: 'CLOSE_CASE02_BOARD',
});

// ACT1
export const checkNotebookEntry = (): ActionOf<'CHECK_NOTEBOOK_ENTRY'> => ({
  type: 'CHECK_NOTEBOOK_ENTRY',
});
export const checkOutgoingCall = (): ActionOf<'CHECK_OUTGOING_CALL'> => ({
  type: 'CHECK_OUTGOING_CALL',
});
export const inspectInvoices = (): ActionOf<'INSPECT_INVOICES'> => ({ type: 'INSPECT_INVOICES' });
export const inspectSessionLog = (): ActionOf<'INSPECT_SESSION_LOG'> => ({
  type: 'INSPECT_SESSION_LOG',
});
export const inspectSavedAlertTab = (): ActionOf<'INSPECT_SAVED_ALERT_TAB'> => ({
  type: 'INSPECT_SAVED_ALERT_TAB',
});
export const compareSecurityAndGuide = (): ActionOf<'COMPARE_SECURITY_AND_GUIDE'> => ({
  type: 'COMPARE_SECURITY_AND_GUIDE',
});
export const tracePublicArticles = (): ActionOf<'TRACE_PUBLIC_ARTICLES'> => ({
  type: 'TRACE_PUBLIC_ARTICLES',
});
export const checkSameNameBusiness = (): ActionOf<'CHECK_SAME_NAME_BUSINESS'> => ({
  type: 'CHECK_SAME_NAME_BUSINESS',
});

// ACT2
export const submitHypothesis = (
  payload: SubmitHypothesisPayload,
): ActionOf<'SUBMIT_HYPOTHESIS'> => ({
  type: 'SUBMIT_HYPOTHESIS',
  hypothesisId: payload.hypothesisId,
  verdict: payload.verdict,
  evidenceIds: [...payload.evidenceIds],
  ...(payload.chronology === undefined
    ? {}
    : { chronology: [payload.chronology[0], payload.chronology[1]] as const }),
});
export const dismissH3Callout = (): ActionOf<'DISMISS_H3_CALLOUT'> => ({
  type: 'DISMISS_H3_CALLOUT',
});
export const pressCase02Reconstruct = (): ActionOf<'PRESS_CASE02_RECONSTRUCT'> => ({
  type: 'PRESS_CASE02_RECONSTRUCT',
});

// ACT3
export const advanceCase02Act3 = (): ActionOf<'ADVANCE_CASE02_ACT3'> => ({
  type: 'ADVANCE_CASE02_ACT3',
});
export const chooseCase02Pov = (choice: Case02PovChoice): ActionOf<'CHOOSE_CASE02_POV'> => ({
  type: 'CHOOSE_CASE02_POV',
  choice,
});
export const proceedToCase02Debrief = (): ActionOf<'PROCEED_TO_CASE02_DEBRIEF'> => ({
  type: 'PROCEED_TO_CASE02_DEBRIEF',
});

// ACT4
export const previewCase02DebriefChoice = (
  choice: Case02PovChoice | null,
): ActionOf<'PREVIEW_CASE02_DEBRIEF_CHOICE'> => ({
  type: 'PREVIEW_CASE02_DEBRIEF_CHOICE',
  choice,
});

// hints
export const requestCase02Hint = (): ActionOf<'REQUEST_CASE02_HINT'> => ({
  type: 'REQUEST_CASE02_HINT',
});

// restart
export const restartCase02PlayAgain = (): ActionOf<'RESTART_CASE02_PLAY_AGAIN'> => ({
  type: 'RESTART_CASE02_PLAY_AGAIN',
});
export const requestCase02Restart = (): ActionOf<'REQUEST_CASE02_RESTART'> => ({
  type: 'REQUEST_CASE02_RESTART',
});
export const confirmCase02Restart = (): ActionOf<'CONFIRM_CASE02_RESTART'> => ({
  type: 'CONFIRM_CASE02_RESTART',
});
export const cancelCase02Restart = (): ActionOf<'CANCEL_CASE02_RESTART'> => ({
  type: 'CANCEL_CASE02_RESTART',
});

// preferences
export const setCase02Language = (
  language: Case02Language,
): ActionOf<'SET_CASE02_LANGUAGE'> => ({
  type: 'SET_CASE02_LANGUAGE',
  language,
});
export const setCase02ReduceEffects = (on: boolean): ActionOf<'SET_CASE02_REDUCE_EFFECTS'> => ({
  type: 'SET_CASE02_REDUCE_EFFECTS',
  on,
});
