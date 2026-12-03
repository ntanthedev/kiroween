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
import {
  OFFICER_FINDINGS,
  PHONE_ACTION_CHOICES,
  type Beat,
  type ChoiceId,
  type ClueId,
  type DedId,
  type OfficerFinding,
  type Outcome,
  type PhoneAction,
} from './ids';
import type { Phase } from './phase';
import {
  PAUSE_PHASES,
  allCluesCollected,
  allConclusionsSolved,
  isReconstructAvailable,
  isTrapActive,
} from './rules';
import { skillResultsOf, type SkillResultView } from './scoring';
import type { CaseData, EngineState, Hint, IdSet, Preferences } from './state';
import {
  BEAT1_DEPOSIT_RESULT_KEY,
  BEAT4_INCOMING_CALL_KEY,
  BEAT4_OFFICER_MESSAGE_KEY,
  CLOCK_KEYS,
  COMING_SOON_NOTICE_KEY,
  DEBRIEF_FICTION_NOTE_KEY,
  DEBRIEF_MISTAKEN_TRANSFER_KEY,
  DEBRIEF_SCAMMED_LINE_KEY,
  DEBRIEF_SHARE_INVITE_KEY,
  FIND_PASSCODE_KEY,
  HINT_FULL_HIGHLIGHT_KEY,
  HINT_PAIR_HIGHLIGHT_KEY,
  HINT_PASSCODE_KEY,
  HINT_RECONSTRUCT_KEY,
  HUD_CLUE_COUNTER_KEY,
  HUD_LOCATION_KEY,
  RECONSTRUCT_LEAD_LINE_KEY,
  RULE_NUMBERS,
  TIMELINE_STEPS,
  TRAP_WARNING_KEY,
  WRONG_PASSCODE_KEY,
  beatContentKey,
  beatExplanationKey,
  choiceCaptionKey,
  clueSummaryKey,
  clueTitleKey,
  consequenceMoneyKey,
  consequenceTextKey,
  consequenceTitleKey,
  debriefRuleKey,
  debriefTimelineKey,
  dedHeadingKey,
  dedTextKey,
  hintAreaKey,
  hintQuestionKey,
  newsDescriptionKey,
  newsLanguageNoteKey,
  newsTitleKey,
  stageObjectiveKey,
  stageQuestionKey,
  type NewsNumber,
  type StageId,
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

/**
 * The tab 2 anomalies, Officer_Findings and Leaflet_Read recorded in the
 * current Run, as the World and UI show them in ACT1 (R21.2). Both lists follow
 * a fixed order, never the order the player marked them in (R21.3).
 */
export type EvidenceMarksView = {
  /** Fixed order SIX_FINGER, CERT_TEXT. */
  tab2Anomalies: readonly ('SIX_FINGER' | 'CERT_TEXT')[];
  /** Fixed order INSIGNIA, NAMEPLATE, ACCOUNT. */
  officerFindings: readonly OfficerFinding[];
  leafletRead: boolean;
};

/** A solved Conclusion with its heading and text Text_Keys (R8.1, R8.12). */
export type SolvedConclusionCard = {
  ded: DedId;
  headingKey: TextKey;
  textKey: TextKey;
};

/** The HUD header in ACT1 and ACT2 (R4.1, R4.2). */
export type HudHeader = {
  caseTitleKey: TextKey;
  locationKey: TextKey;
  cluesFound: number;
  cluesTotal: number;
  /** `hud.clueCounter`, a template that takes `cluesFound` and `cluesTotal`. */
  clueCounterKey: TextKey;
};

/** The current HUD Stage with its objective and open-question Text_Keys (R4.3, R4.8). */
export type StageView = {
  stage: StageId;
  objectiveKey: TextKey;
  questionKey: TextKey;
};

/** The Reconstruct_Action and its lead line, on the Deduction_Board (R9.1-R9.3). */
export type ReconstructView = {
  available: boolean;
  leadLineKey: TextKey;
};

/**
 * The Current_Hint as a Selector returns it: the stored, key-free `Hint` plus the
 * Text_Key for its kind (R19.8).
 */
export type HintView = Hint & { textKey: TextKey };

/** What one exposed Beat shows: its content keys and its explanation key, if any (R10.5, R10.10-R10.12). */
export type BeatContentView = {
  beat: Beat;
  contentKeys: TextKey[];
  explanationKey: TextKey | null;
};

/** The three Phone_Actions of Beat 4, enabled once Beat4_Presented is recorded (R11.6, R11.9). */
export type PhoneActionsView = {
  enabled: boolean;
  actions: { phoneAction: PhoneAction; choice: ChoiceId; captionKey: TextKey }[];
};

/** The Consequence of the recorded Final_Choice, and no other outcome (R11.1, R11.10, R11.14). */
export type ConsequenceView = {
  outcome: Outcome;
  titleKey: TextKey;
  textKey: TextKey;
  moneyKey: TextKey;
};

/** One shared news link with its title and description keys; the language note is EN only (R17.5, R17.7, R17.8). */
export type NewsLinkView = {
  url: string;
  titleKey: TextKey;
  descriptionKey: TextKey;
  /** `debrief.news.<n>.languageNote` in EN (the article is in Vietnamese), `null` in VI. */
  languageNoteKey: TextKey | null;
};

/** Everything the debrief shows in ACT4 (R14.1, R14.9-R14.13, R17.1-R17.8). */
export type DebriefView = {
  finalChoice: ChoiceId;
  outcome: Outcome;
  skillResults: readonly SkillResultView[];
  /** The Consequences of the two choices not made, right after the Skill_Results (R17.1). */
  alternativeConsequences: readonly ConsequenceView[];
  /** The four timeline steps, each one key naming the event and its tactic (R14.13). */
  timelineKeys: readonly TextKey[];
  newsLinks: readonly NewsLinkView[];
  /** The three Rule Card rules (R17.6). */
  ruleCardKeys: readonly TextKey[];
  scammedLineKey: TextKey;
  fictionNoteKey: TextKey;
  /** The non-blaming line, only after a Mistaken_Transfer (R14.11). */
  mistakenTransferLineKey: TextKey | null;
  /** The invitation to send the Rule Card to family, only when "Share responsibly" is Needs_Attention (R14.12). */
  shareInviteKey: TextKey | null;
};
/** The Skill_Result view type lives with the scoring rules; Selectors return it. */
export type { SkillResultView };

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
  return inPhase(state, ...PAUSE_PHASES) && state.run.restartConfirmationVisible;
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
    closeVerifyAvailable: isTrapActive(trap),
    officerMarkingEnabled: trap === 'ENDED',
  };
}

/**
 * The evidence the player has marked so far (R21.1–R21.8). It reads only
 * 	ab2.sixFinger, 	ab2.certText, officerFindings and leafletRead, so a
 * close and reopen of a screen gives an equal value and a Restart gives the
 * Fresh_Run result. 
ull outside ACT1.
 */
export function getEvidenceMarks(state: EngineState): EvidenceMarksView | null {
  if (!inPhase(state, 'ACT1')) return null;
  const { tab2, officerFindings, leafletRead } = state.run;
  const tab2Anomalies: ('SIX_FINGER' | 'CERT_TEXT')[] = [];
  if (tab2.sixFinger) tab2Anomalies.push('SIX_FINGER');
  if (tab2.certText) tab2Anomalies.push('CERT_TEXT');
  return {
    tab2Anomalies,
    officerFindings: OFFICER_FINDINGS.filter((finding) => officerFindings.includes(finding)),
    leafletRead,
  };
}

// ---------------------------------------------------------------------------
// The Deduction_Board and the HUD
// ---------------------------------------------------------------------------

/** The solved Conclusions in DED order, from the Action that solves each (R8.8). */
export function getSolvedConclusions(state: EngineState): IdSet<DedId> {
  return state.run.solvedConclusions;
}

/** How many Conclusions are solved, `0..3` (R8.8). */
export function getSolvedCount(state: EngineState): number {
  return state.run.solvedConclusions.length;
}

const solvedCard = (ded: DedId): SolvedConclusionCard => ({
  ded,
  headingKey: dedHeadingKey(ded),
  textKey: dedTextKey(ded),
});

/**
 * The solved Conclusions with their heading and text Text_Keys, in the order
 * DED_01, DED_02, DED_03 whatever order they were solved in, from the Action that
 * solves each until the Run ends, in every Phase (R8.1, R8.12, P37). `[]` while
 * none is solved.
 */
export function getSolvedConclusionCards(state: EngineState): readonly SolvedConclusionCard[] {
  const solved = state.run.solvedConclusions;
  if (solved.length === 0) return NONE;
  return solved.map(solvedCard);
}

/**
 * The Conclusion_Chain: the cards of all three Conclusions in DED order, once
 * all three are solved (R9.3, R9.6, P2). Available in ACT2; `null` in every
 * other Phase and while a Conclusion is unsolved.
 */
export function getConclusionChain(state: EngineState): readonly SolvedConclusionCard[] | null {
  if (!inPhase(state, 'ACT2')) return null;
  if (!allConclusionsSolved(state.run, state.caseData)) return null;
  return state.run.solvedConclusions.map(solvedCard);
}

/**
 * The Reconstruct_Action and its lead line. Available in ACT2; `null` in every
 * other Phase (R9.9). `available` is true while all Conclusions are solved and
 * the Rewind has not happened (R9.1, R9.2, R9.7).
 */
export function getReconstruct(state: EngineState): ReconstructView | null {
  if (!inPhase(state, 'ACT2')) return null;
  return {
    available: isReconstructAvailable(state.run, state.caseData),
    leadLineKey: RECONSTRUCT_LEAD_LINE_KEY,
  };
}

/** The Wrong_Combinations counted since the Run started (R8.10, R12.8). */
export function getWrongCombinationCount(state: EngineState): number {
  return state.run.wrongCombinations;
}

/**
 * The HUD header: the Case #01 title, the location and the clue counter
 * `X/total` (R4.1, R4.2). Available in ACT1 and ACT2; `null` in every other Phase.
 */
export function getHudHeader(state: EngineState): HudHeader | null {
  if (!inPhase(state, 'ACT1', 'ACT2')) return null;
  return {
    caseTitleKey: CASE_CATALOG[0].titleKey,
    locationKey: HUD_LOCATION_KEY,
    cluesFound: state.run.collectedClues.length,
    cluesTotal: state.caseData.clues.length,
    clueCounterKey: HUD_CLUE_COUNTER_KEY,
  };
}

/**
 * The HUD Stage: the last row of the Requirement 4 Stage table whose condition
 * holds (R4.3, R4.8, R9.8). In ACT1 and ACT2 the rows are tested from the last
 * to the first, so the first match wins; `arrival` always matches. In ACT3 a
 * Beat from 1 to 3 is the Flashback Stage, and Beat 4 or the Consequence is the
 * Decision Stage. `null` outside ACT1, ACT2 and ACT3.
 */
function currentStage(state: EngineState): StageId | null {
  const { run, caseData } = state;
  if (run.phase === 'ACT3') {
    return run.beat !== null && run.beat <= 3 ? 'flashback' : 'decision';
  }
  if (run.phase !== 'ACT1' && run.phase !== 'ACT2') return null;
  const has = (clue: ClueId): boolean => run.collectedClues.includes(clue);
  if (allConclusionsSolved(run, caseData) && !run.rewindHappened) return 'reconstruct';
  if (allCluesCollected(run, caseData)) return 'allClues';
  if (has('CLUE_02') && has('CLUE_07')) return 'connect';
  if (has('CLUE_02')) return 'loanNote';
  if (run.obj05OpenedWhileLocked && !run.phoneUnlocked) return 'phoneLocked';
  return 'arrival';
}

/** The current Stage with its objective and open-question Text_Keys. Available in ACT1, ACT2 and ACT3. */
export function getStage(state: EngineState): StageView | null {
  const stage = currentStage(state);
  if (stage === null) return null;
  return { stage, objectiveKey: stageObjectiveKey(stage), questionKey: stageQuestionKey(stage) };
}

/**
 * The clock label as a Text_Key, never a literal (R4.4-R4.6, R19.4): `23:40` in
 * ACT1 and ACT2, the date of the exposed Beat while Beat 1, 2 or 3 is exposed,
 * and `23:15` while Beat 4 or the Consequence is exposed. `null` outside ACT1,
 * ACT2 and ACT3.
 */
export function getClockLabel(state: EngineState): TextKey | null {
  const { run } = state;
  if (run.phase === 'ACT1' || run.phase === 'ACT2') return CLOCK_KEYS.present;
  if (run.phase !== 'ACT3') return null;
  switch (run.beat) {
    case 1:
      return CLOCK_KEYS.beat1Date;
    case 2:
      return CLOCK_KEYS.beat2Date;
    case 3:
      return CLOCK_KEYS.beat3Date;
    case 4:
      return CLOCK_KEYS.decision;
    case null:
      return run.finalChoice !== null ? CLOCK_KEYS.decision : CLOCK_KEYS.present;
  }
}
// ---------------------------------------------------------------------------
// ACT3: the flashback and the Consequence
// ---------------------------------------------------------------------------

/** The exposed Beat, `1..4`. Available in ACT3 while a Beat is exposed; `null` otherwise, including during the Consequence. */
export function getBeat(state: EngineState): Beat | null {
  return inPhase(state, 'ACT3') ? state.run.beat : null;
}

/**
 * The content of the exposed Beat (R10.5, R10.10-R10.12, P38). Beats 1 to 3 show
 * `beat.<n>.content`; Beat 4 shows the officer's message and Minh's incoming
 * call. The explanation key is `beat.1.explanation` only after Confirm,
 * `beat.2.explanation` and `beat.3.explanation` while that Beat is exposed, and
 * `null` in Beat 4. Available in ACT3 while a Beat is exposed; `null` otherwise.
 */
export function getBeatContentKeys(state: EngineState): BeatContentView | null {
  const { run } = state;
  if (!inPhase(state, 'ACT3') || run.beat === null) return null;
  if (run.beat === 4) {
    return { beat: 4, contentKeys: [BEAT4_OFFICER_MESSAGE_KEY, BEAT4_INCOMING_CALL_KEY], explanationKey: null };
  }
  return {
    beat: run.beat,
    contentKeys: [beatContentKey(run.beat)],
    explanationKey: run.beat === 1 && !run.beat1Confirmed ? null : beatExplanationKey(run.beat),
  };
}

/**
 * The `+2,400,000 VND RECEIVED` result (`beat.1.depositResult`) once Confirm is
 * pressed, while Beat 1 is exposed (R10.2, R10.10). `null` otherwise.
 */
export function getTestDepositResult(state: EngineState): TextKey | null {
  const { run } = state;
  return inPhase(state, 'ACT3') && run.beat === 1 && run.beat1Confirmed ? BEAT1_DEPOSIT_RESULT_KEY : null;
}

/**
 * The three Phone_Actions with their caption keys while Beat 4 is exposed;
 * `enabled` exactly when Beat4_Presented is recorded (R11.9, P24). `null` in
 * Beats 1 to 3, while the Consequence is exposed and outside ACT3 (R20.4).
 */
export function getPhoneActions(state: EngineState): PhoneActionsView | null {
  const { run } = state;
  if (!inPhase(state, 'ACT3') || run.beat !== 4) return null;
  return {
    enabled: run.beat4Presented,
    actions: PHONE_ACTION_CHOICES.map(({ phoneAction, choice }) => ({
      phoneAction,
      choice,
      captionKey: choiceCaptionKey(choice),
    })),
  };
}

/** The Consequence view of one Final_Choice; `null` for a choice the Case_Data does not hold. */
function consequenceOf(caseData: CaseData, choiceId: ChoiceId): ConsequenceView | null {
  const choice = caseData.flashbackChoices.find((entry) => entry.id === choiceId);
  if (choice === undefined) return null;
  return {
    outcome: choice.outcome,
    titleKey: consequenceTitleKey(choice.outcome),
    textKey: consequenceTextKey(choice.outcome),
    moneyKey: consequenceMoneyKey(choice.outcome),
  };
}
/**
 * The Consequence of the recorded Final_Choice: its outcome with the title, text
 * and money keys (R11.1, R11.10, R11.14, P38). Available in ACT3 once a
 * Final_Choice is recorded; `null` otherwise.
 */
export function getConsequence(state: EngineState): ConsequenceView | null {
  const { run } = state;
  if (!inPhase(state, 'ACT3') || run.finalChoice === null) return null;
  return consequenceOf(state.caseData, run.finalChoice);
}

/** The recorded Final_Choice, or `null` while none is. Available in every Phase (R11.1). */
export function getFinalChoice(state: EngineState): ChoiceId | null {
  return state.run.finalChoice;
}
// ---------------------------------------------------------------------------
// Hints
// ---------------------------------------------------------------------------

/** The Text_Key of one Hint, derived on read: `run.currentHint` holds no key (R19.8). */
function hintTextKey(hint: Hint): TextKey {
  switch (hint.tier) {
    case 'AREA':
      return hintAreaKey(hint.object);
    case 'PASSCODE':
      return HINT_PASSCODE_KEY;
    case 'CONCLUSION_QUESTION':
      return hintQuestionKey(hint.ded);
    case 'PAIR_HIGHLIGHT':
      return HINT_PAIR_HIGHLIGHT_KEY;
    case 'FULL_HIGHLIGHT':
      return HINT_FULL_HIGHLIGHT_KEY;
    case 'RECONSTRUCT_POINTER':
      return HINT_RECONSTRUCT_KEY;
  }
}

/**
 * The Current_Hint with its Text_Key, while one is set (R12.*, R19.8, P15).
 * Available in ACT1 and ACT2; `null` in every other Phase and while no Hint is set.
 */
export function getCurrentHint(state: EngineState): HintView | null {
  const hint = state.run.currentHint;
  if (!inPhase(state, 'ACT1', 'ACT2') || hint === null) return null;
  return { ...hint, textKey: hintTextKey(hint) };
}

/** The H requests made in ACT1 and ACT2 of the Run (R12.3). Available in every Phase. */
export function getHintRequestCount(state: EngineState): number {
  return state.run.hintRequestCount;
}
// ---------------------------------------------------------------------------
// ACT4: the debrief
// ---------------------------------------------------------------------------

/**
 * The five Skill_Results, each with its name, level and "what you did" keys
 * (R14.2-R14.6, R14.9, R19.8). Computed from the Scored_Facts alone (P12).
 * Available in ACT4; `[]` in every other Phase.
 */
export function getSkillResults(state: EngineState): readonly SkillResultView[] {
  if (!inPhase(state, 'ACT4')) return NONE;
  return skillResultsOf(state.run, state.caseData);
}

/**
 * The debrief: the Final_Choice outcome, the Skill_Results, the Consequences of
 * the other two choices, the timeline, the two news links, the Rule Card and the
 * extra lines (R14.1, R14.11-R14.13, R17.*). It reads the Run and the Language
 * Preference only, so it does not change while the player stays in ACT4 (R17.2,
 * P23). Available in ACT4; `null` in every other Phase.
 */
export function getDebrief(state: EngineState): DebriefView | null {
  const { run, caseData, prefs } = state;
  if (!inPhase(state, 'ACT4') || run.finalChoice === null) return null;
  const chosen = consequenceOf(caseData, run.finalChoice);
  if (chosen === null) return null;

  const skillResults = skillResultsOf(run, caseData);
  const shareLevel = skillResults.find((result) => result.skill === 'shareResponsibly')?.level;
  const alternativeConsequences = caseData.flashbackChoices
    .filter((choice) => choice.id !== run.finalChoice)
    .map((choice) => consequenceOf(caseData, choice.id))
    .filter((view): view is ConsequenceView => view !== null);

  return {
    finalChoice: run.finalChoice,
    outcome: chosen.outcome,
    skillResults,
    alternativeConsequences,
    timelineKeys: TIMELINE_STEPS.map(debriefTimelineKey),
    newsLinks: caseData.newsLinks.slice(0, 2).map((url, index) => {
      const news: NewsNumber = index === 0 ? 1 : 2;
      return {
        url,
        titleKey: newsTitleKey(news),
        descriptionKey: newsDescriptionKey(news),
        languageNoteKey: prefs.language === 'EN' ? newsLanguageNoteKey(news) : null,
      };
    }),
    ruleCardKeys: RULE_NUMBERS.map(debriefRuleKey),
    scammedLineKey: DEBRIEF_SCAMMED_LINE_KEY,
    fictionNoteKey: DEBRIEF_FICTION_NOTE_KEY,
    mistakenTransferLineKey: run.mistakenTransfer ? DEBRIEF_MISTAKEN_TRANSFER_KEY : null,
    shareInviteKey: shareLevel === 'needsAttention' ? DEBRIEF_SHARE_INVITE_KEY : null,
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
