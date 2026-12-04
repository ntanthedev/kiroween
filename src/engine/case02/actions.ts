// Actions and constructors for Case #02: The Other End.
import type { Case02E1DomAnomaly, Case02Language, Case02PovChoice } from './ids';

export type SubmitHypothesisPayload = {
  readonly hypothesisId: string;
  readonly verdict: string;
  readonly evidenceIds: readonly string[];
  readonly chronology?: readonly [string | null, string | null];
};

export type Case02Action =
  // Lifecycle & Board Navigation
  | { readonly type: 'SELECT_CASE_02' }
  | { readonly type: 'ACCEPT_CASE_02' }
  | { readonly type: 'EXIT_CASE_02_TO_BOARD' }
  | { readonly type: 'OPEN_CASE02_BOARD' }
  | { readonly type: 'CLOSE_CASE02_BOARD' }
  // ACT1 5-Tool Forensic Sub-Checks
  | { readonly type: 'INSPECT_SAVED_ALERT_TAB' }
  | { readonly type: 'FLAG_E1_DOM_ANOMALY'; readonly anomaly: string }
  | { readonly type: 'CHECK_OS_SECURITY_LOG' }
  | { readonly type: 'CHECK_OFFICIAL_SUPPORT_GUIDE' }
  | { readonly type: 'COMPARE_SECURITY_AND_GUIDE' }
  | { readonly type: 'CHECK_NOTEBOOK_ENTRY' }
  | { readonly type: 'CHECK_OUTGOING_CALL' }
  | { readonly type: 'INSPECT_SESSION_LOG' }
  | { readonly type: 'INSPECT_INVOICES' }
  | { readonly type: 'TRACE_PUBLIC_ARTICLES' }
  | { readonly type: 'CHECK_SAME_NAME_BUSINESS' }
  // ACT2 Three-Verdict Corkboard
  | {
      readonly type: 'SUBMIT_HYPOTHESIS';
      readonly hypothesisId: string;
      readonly verdict: string;
      readonly evidenceIds: readonly string[];
      readonly chronology?: readonly [string | null, string | null];
    }
  | { readonly type: 'DISMISS_H3_CALLOUT' }
  | { readonly type: 'PRESS_CASE02_RECONSTRUCT' }
  // ACT3 19:12-19:14 Margaret POV
  | { readonly type: 'ADVANCE_CASE02_ACT3' }
  | { readonly type: 'REPORT_CASE02_DECISION_PRESENTED' }
  | { readonly type: 'CHOOSE_CASE02_POV'; readonly choice: string }
  | { readonly type: 'PROCEED_TO_CASE02_DEBRIEF' }
  // ACT4 The Notebook Debrief
  | { readonly type: 'PREVIEW_CASE02_DEBRIEF_CHOICE'; readonly choice: string | null }
  // Hints, Restart & Preferences
  | { readonly type: 'REQUEST_CASE02_HINT' }
  | { readonly type: 'RESTART_CASE02_PLAY_AGAIN' }
  | { readonly type: 'REQUEST_CASE02_RESTART' }
  | { readonly type: 'CONFIRM_CASE02_RESTART' }
  | { readonly type: 'CANCEL_CASE02_RESTART' }
  | { readonly type: 'SET_CASE02_LANGUAGE'; readonly language: Case02Language }
  | { readonly type: 'SET_CASE02_REDUCE_EFFECTS'; readonly on: boolean };

type ActionOf<T extends Case02Action['type']> = Extract<Case02Action, { type: T }>;

// Lifecycle & Board Navigation
export const selectCase02 = (): ActionOf<'SELECT_CASE_02'> => ({ type: 'SELECT_CASE_02' });
export const acceptCase02 = (): ActionOf<'ACCEPT_CASE_02'> => ({ type: 'ACCEPT_CASE_02' });
export const exitCase02ToBoard = (): ActionOf<'EXIT_CASE_02_TO_BOARD'> => ({
  type: 'EXIT_CASE_02_TO_BOARD',
});
export const openCase02Board = (): ActionOf<'OPEN_CASE02_BOARD'> => ({ type: 'OPEN_CASE02_BOARD' });
export const closeCase02Board = (): ActionOf<'CLOSE_CASE02_BOARD'> => ({
  type: 'CLOSE_CASE02_BOARD',
});

// ACT1 5-Tool Forensic Sub-Checks
export const inspectSavedAlertTab = (): ActionOf<'INSPECT_SAVED_ALERT_TAB'> => ({
  type: 'INSPECT_SAVED_ALERT_TAB',
});
export const flagE1DomAnomaly = (
  anomaly: Case02E1DomAnomaly | (string & {}),
): ActionOf<'FLAG_E1_DOM_ANOMALY'> => ({
  type: 'FLAG_E1_DOM_ANOMALY',
  anomaly,
});
export const checkOsSecurityLog = (): ActionOf<'CHECK_OS_SECURITY_LOG'> => ({
  type: 'CHECK_OS_SECURITY_LOG',
});
export const checkOfficialSupportGuide = (): ActionOf<'CHECK_OFFICIAL_SUPPORT_GUIDE'> => ({
  type: 'CHECK_OFFICIAL_SUPPORT_GUIDE',
});
export const compareSecurityAndGuide = (): ActionOf<'COMPARE_SECURITY_AND_GUIDE'> => ({
  type: 'COMPARE_SECURITY_AND_GUIDE',
});
export const checkNotebookEntry = (): ActionOf<'CHECK_NOTEBOOK_ENTRY'> => ({
  type: 'CHECK_NOTEBOOK_ENTRY',
});
export const checkOutgoingCall = (): ActionOf<'CHECK_OUTGOING_CALL'> => ({
  type: 'CHECK_OUTGOING_CALL',
});
export const inspectSessionLog = (): ActionOf<'INSPECT_SESSION_LOG'> => ({
  type: 'INSPECT_SESSION_LOG',
});
export const inspectInvoices = (): ActionOf<'INSPECT_INVOICES'> => ({ type: 'INSPECT_INVOICES' });
export const tracePublicArticles = (): ActionOf<'TRACE_PUBLIC_ARTICLES'> => ({
  type: 'TRACE_PUBLIC_ARTICLES',
});
export const checkSameNameBusiness = (): ActionOf<'CHECK_SAME_NAME_BUSINESS'> => ({
  type: 'CHECK_SAME_NAME_BUSINESS',
});

// ACT2 Three-Verdict Corkboard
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

// ACT3 19:12-19:14 Margaret POV
export const advanceCase02Act3 = (): ActionOf<'ADVANCE_CASE02_ACT3'> => ({
  type: 'ADVANCE_CASE02_ACT3',
});
export const reportCase02DecisionPresented = (): ActionOf<'REPORT_CASE02_DECISION_PRESENTED'> => ({
  type: 'REPORT_CASE02_DECISION_PRESENTED',
});
export const chooseCase02Pov = (
  choice: Case02PovChoice | (string & {}),
): ActionOf<'CHOOSE_CASE02_POV'> => ({
  type: 'CHOOSE_CASE02_POV',
  choice,
});
export const proceedToCase02Debrief = (): ActionOf<'PROCEED_TO_CASE02_DEBRIEF'> => ({
  type: 'PROCEED_TO_CASE02_DEBRIEF',
});

// ACT4 The Notebook Debrief
export const previewCase02DebriefChoice = (
  choice: Case02PovChoice | (string & {}) | null,
): ActionOf<'PREVIEW_CASE02_DEBRIEF_CHOICE'> => ({
  type: 'PREVIEW_CASE02_DEBRIEF_CHOICE',
  choice,
});

// Hints
export const requestCase02Hint = (): ActionOf<'REQUEST_CASE02_HINT'> => ({
  type: 'REQUEST_CASE02_HINT',
});

// Restart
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

// Preferences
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
