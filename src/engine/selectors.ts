// The M1 Selectors: read-only functions over EngineState (design "Selectors",
// Requirement 20). World and UI read the Engine only through Selectors, and every
// Text_Key they show is returned ready-made here (R19.8).
//
// Each Selector returns one fixed Unavailable_Result outside the Phases its
// content applies to, and computes its result from the state alone, so nothing
// is left over from an earlier state or Run (R20.1–R20.3). Content that is not
// tied to a Phase (collected clues, the Notebook, the Preferences, the
// Run_Identity) is returned in every Phase.
//
// The Selectors that build a new array or object return a new one on each call.
// A caller that needs a stable value across renders memoizes on the state
// snapshot (design "React integration").
import { CASE_CATALOG, caseStatusOf, type CaseId, type CaseStatus } from './catalog';
import type { ClueId } from './ids';
import type { Phase } from './phase';
import type { EngineState, IdSet, Preferences } from './state';
import {
  FIND_PASSCODE_KEY,
  TRAP_WARNING_KEY,
  WRONG_PASSCODE_KEY,
  clueSummaryKey,
  clueTitleKey,
  type TextKey,
} from './textkeys';

// ---------------------------------------------------------------------------
// View types, built on read and never stored
// ---------------------------------------------------------------------------

/** One Case_Catalog entry with its Case_Status, as listed in CASE_SELECT (R3.14). */
export type CaseCatalogEntry = {
  caseId: CaseId;
  titleKey: TextKey;
  status: CaseStatus;
};

/** A collected Clue_Card for the Notebook (R4.7). */
export type ClueCard = {
  clueId: ClueId;
  titleKey: TextKey;
  summaryKey: TextKey;
};

/** What the phone's thread 1 (the group chat) offers: the X-Ray tool (R5.1, R6.6). */
export type Thread1View = {
  xRayEnabled: boolean;
};

/**
 * What the phone's thread 2 (the "officer" messages) shows, all derived from
 * the TRAP_01 state (R7.*). The flood and the Transfer_Button are visible
 * together, exactly while the flood is exposed (R7.14).
 */
export type Thread2View = {
  floodVisible: boolean;
  transferButtonVisible: boolean;
  warningVisible: boolean;
  /** `phone.trapWarning` while the Mistaken_Transfer warning is exposed, else `null` (R19.8). */
  warningKey: TextKey | null;
  messagesReadable: boolean;
  closeVerifyAvailable: boolean;
  officerMarkingEnabled: boolean;
};

/** The Text_Key of the Coming_Soon_Notice while it is exposed (R3.12). */
const COMING_SOON_NOTICE_KEY: TextKey = 'caseSelect.comingSoonNotice';

/** The Unavailable_Result of the list Selectors: one shared, frozen empty list. */
const NONE: readonly never[] = Object.freeze([]);

const inPhase = (state: EngineState, ...phases: Phase[]): boolean =>
  phases.includes(state.run.phase);

// ---------------------------------------------------------------------------
// Flow
// ---------------------------------------------------------------------------

/** The current Phase. Available in every Phase (R3.*). */
export function getPhase(state: EngineState): Phase {
  return state.run.phase;
}

/**
 * The three Case_Catalog entries in catalog order, each with its title Text_Key
 * and Case_Status (R3.3, R3.11, R3.14, P29). Available in CASE_SELECT; `[]` in
 * every other Phase.
 */
export function getCaseCatalog(state: EngineState): readonly CaseCatalogEntry[] {
  if (!inPhase(state, 'CASE_SELECT')) return NONE;
  const { case01Finished } = state.prefs;
  return CASE_CATALOG.map((entry) => ({
    caseId: entry.caseId,
    titleKey: entry.titleKey,
    status: caseStatusOf(entry.caseId, case01Finished),
  }));
}

/**
 * The Case_Status of one catalog entry (R3.3, R3.11, P29). Available in
 * CASE_SELECT for a `caseId` in the Case_Catalog; `'UNAVAILABLE'` in every other
 * Phase and for any other string (R2.6).
 */
export function getCaseStatus(state: EngineState, caseId: string): CaseStatus | 'UNAVAILABLE' {
  if (!inPhase(state, 'CASE_SELECT')) return 'UNAVAILABLE';
  return caseStatusOf(caseId, state.prefs.case01Finished) ?? 'UNAVAILABLE';
}

/**
 * The Text_Key of the Coming_Soon_Notice while it is exposed, else `null`. It is
 * exposed only in CASE_SELECT, after the player selected a COMING_SOON case and
 * until it is dismissed (R3.12, R3.15, R3.18, P36).
 */
export function getComingSoonNotice(state: EngineState): TextKey | null {
  return inPhase(state, 'CASE_SELECT') && state.run.comingSoonNoticeVisible
    ? COMING_SOON_NOTICE_KEY
    : null;
}

/**
 * Whether the Restart_Confirmation is exposed. Available in ACT1, ACT2 and ACT3;
 * `false` in every other Phase (R15.7).
 */
export function getRestartConfirmation(state: EngineState): boolean {
  return inPhase(state, 'ACT1', 'ACT2', 'ACT3') && state.run.restartConfirmationVisible;
}

// ---------------------------------------------------------------------------
// ACT1: the phone (OBJ_05)
// ---------------------------------------------------------------------------

/**
 * Whether the phone is still locked (R6.*). Available in ACT1; `'UNAVAILABLE'`
 * in every other Phase.
 */
export function isPhoneLocked(state: EngineState): boolean | 'UNAVAILABLE' {
  if (!inPhase(state, 'ACT1')) return 'UNAVAILABLE';
  return !state.run.phoneUnlocked;
}

/**
 * The Find_Passcode_Message (`phone.findPasscode`) while the phone is locked and
 * PIN_Known is not recorded, else `null` (R6.2, P34). Available in ACT1.
 */
export function getFindPasscodeMessage(state: EngineState): TextKey | null {
  if (!inPhase(state, 'ACT1')) return null;
  const { phoneUnlocked, pinKnown } = state.run;
  return !phoneUnlocked && !pinKnown ? FIND_PASSCODE_KEY : null;
}

/**
 * The Wrong_Passcode_Message (`phone.wrongPasscode`) while the phone is locked
 * and a wrong PIN was submitted since the phone was last opened, else `null`
 * (R6.5, R6.8-R6.10, P34). Independent of the Find_Passcode_Message. Available
 * in ACT1.
 */
export function getWrongPasscodeMessage(state: EngineState): TextKey | null {
  if (!inPhase(state, 'ACT1')) return null;
  const { phoneUnlocked, wrongPasscodeVisible } = state.run;
  return !phoneUnlocked && wrongPasscodeVisible ? WRONG_PASSCODE_KEY : null;
}

/** Thread 1: the X-Ray tool works once the phone is unlocked (R6.6). `null` outside ACT1. */
export function getThread1View(state: EngineState): Thread1View | null {
  if (!inPhase(state, 'ACT1')) return null;
  return { xRayEnabled: state.run.phoneUnlocked };
}

/**
 * Thread 2 as TRAP_01 leaves it (R7.*, R19.8). Every field is `false`, and
 * `warningKey` is `null`, while the phone is locked. `null` outside ACT1.
 *
 * - flood and Transfer_Button: TRAP_01 is flooding (R7.1, R7.9, R7.14).
 * - warning: the Mistaken_Transfer warning is exposed, with `phone.trapWarning` (R7.3).
 * - messages readable: after the warning is closed and after Close_Verify (R7.5, R7.10).
 * - Close_Verify available: TRAP_01 is active, whichever of the three active
 *   states, including while the warning shows (R7.6).
 * - marking enabled: after Close_Verify (R7.6, R7.7, R7.10, R7.11).
 */
export function getThread2View(state: EngineState): Thread2View | null {
  if (!inPhase(state, 'ACT1')) return null;
  const { phoneUnlocked, trap } = state.run;
  if (!phoneUnlocked) {
    return {
      floodVisible: false,
      transferButtonVisible: false,
      warningVisible: false,
      warningKey: null,
      messagesReadable: false,
      closeVerifyAvailable: false,
      officerMarkingEnabled: false,
    };
  }
  const warningVisible = trap === 'WARNING';
  return {
    floodVisible: trap === 'FLOODING',
    transferButtonVisible: trap === 'FLOODING',
    warningVisible,
    warningKey: warningVisible ? TRAP_WARNING_KEY : null,
    messagesReadable: trap === 'CALM' || trap === 'ENDED',
    closeVerifyAvailable: trap === 'FLOODING' || trap === 'WARNING' || trap === 'CALM',
    officerMarkingEnabled: trap === 'ENDED',
  };
}
// ---------------------------------------------------------------------------
// Run facts exposed in every Phase
// ---------------------------------------------------------------------------

/**
 * The collected Clue_Cards for the Notebook, in clue ID order (R4.7), each with
 * its title and summary Text_Keys. `[]` while no clue is collected.
 */
export function getNotebook(state: EngineState): readonly ClueCard[] {
  const collected = state.run.collectedClues;
  if (collected.length === 0) return NONE;
  return collected.map((clueId) => ({
    clueId,
    titleKey: clueTitleKey(clueId),
    summaryKey: clueSummaryKey(clueId),
  }));
}

/** The collected clue IDs as an ascending, duplicate-free list (R5.*). */
export function getCollectedClues(state: EngineState): IdSet<ClueId> {
  return state.run.collectedClues;
}

/** X of the HUD counter `Clues found: X/7`: the number of distinct collected clues (R4.2). */
export function getClueCount(state: EngineState): number {
  return state.run.collectedClues.length;
}

/** Language, Reduce_Effects and Case_01_Finished (R16.1). */
export function getPreferences(state: EngineState): Preferences {
  return state.prefs;
}

/** The Run_Identity of the current Run (R15.10, R18.8). */
export function getRunIdentity(state: EngineState): number {
  return state.run.runId;
}
