// Read-only phase-gated Selectors over Case02State (19 Selectors total).
// Every player-facing string is returned as a Case #02 Text_Key (`case02.*`).
// No property in any returned view is named `run` (R2.9).
import type { TextKey } from '../textkeys';
import {
  allCase02EvidenceCollected,
  allCase02HypothesesSolved,
} from './hints';
import {
  CASE02_POV_CHOICES,
  type Case02Act3Step,
  type Case02E1DomAnomaly,
  type Case02EvidenceId,
  type Case02HypothesisId,
  type Case02PovChoice,
  type Case02ScareId,
  type Case02Verdict,
} from './ids';
import type { Case02EnginePhase, Case02LifecyclePhase } from './phase';
import {
  computeCase02PillarReview,
  deriveCase02EpistemicFacts,
  type Case02PillarReview,
} from './pillars';
import type {
  Case02BoardFeedback,
  Case02Hint,
  Case02Preferences,
  Case02State,
} from './state';
import {
  CASE02_ACT3_KEYS,
  CASE02_BOARD_KEYS,
  CASE02_CLOCK_KEYS,
  CASE02_DEBRIEF_KEYS,
  CASE02_HINT_RECONSTRUCT_KEY,
  CASE02_HUD_EVIDENCE_COUNTER_KEY,
  CASE02_HUD_LOCATION_KEY,
  CASE02_OBJ01_KEYS,
  CASE02_RULE_NUMBERS,
  CASE02_TIMELINE_STEPS,
  CASE02_TITLE_KEY,
  case02EvidenceSummaryKey,
  case02EvidenceTitleKey,
  case02HintAreaKey,
  case02HintGuideKey,
  case02HintPairHighlightKey,
  case02HintQuestionKey,
  case02HypothesisStatementKey,
  case02HypothesisSummaryKey,
  case02PovExplanationKey,
  case02PovLabelKey,
  case02PovReactionKey,
  case02RuleKey,
  case02StageObjectiveKey,
  case02StageQuestionKey,
  case02TimelineKey,
  case02VerdictKey,
  type Case02StageId,
} from './textkeys';

export type Case02HudHeader = {
  readonly caseTitleKey: TextKey;
  readonly locationKey: TextKey;
  readonly foundCount: number;
  readonly totalCount: number;
  readonly counterKey: TextKey;
};

export type Case02StageView = {
  readonly stage: Case02StageId;
  readonly objectiveKey: TextKey;
  readonly questionKey: TextKey;
};

export type Case02JournalCard = {
  readonly evidenceId: Case02EvidenceId;
  readonly titleKey: TextKey;
  readonly summaryKey: TextKey;
};

export type Case02InspectionMarksView = {
  readonly e1AlertTabOpened: boolean;
  readonly e1DomFlags: readonly Case02E1DomAnomaly[];
  readonly e2SecurityCompared: boolean;
  readonly e2GuideChecked: boolean;
  readonly notebookChecked: boolean;
  readonly callLogChecked: boolean;
  readonly e4SessionInspected: boolean;
  readonly e5InvoicesMatched: boolean;
  readonly articleSourceTraced: boolean;
  readonly sameNameChecked: boolean;
  readonly e1Collected: boolean;
  readonly e2Collected: boolean;
  readonly e3Collected: boolean;
  readonly e4Collected: boolean;
  readonly e5Collected: boolean;
  readonly e6Collected: boolean;
  readonly e1Inspected: boolean;
  readonly e2Inspected: boolean;
  readonly e4Inspected: boolean;
  readonly e5Inspected: boolean;
};

export type Case02HintView = Case02Hint & { readonly textKey: TextKey };

export type Case02HypothesisCardView = {
  readonly hypothesisId: Case02HypothesisId;
  readonly statementKey: TextKey;
  readonly solved: boolean;
  readonly verdict: Case02Verdict | null;
  readonly verdictKey: TextKey | null;
  readonly summaryKey: TextKey | null;
  readonly requiresChronology: boolean;
};

export type Case02BoardHypothesisView = Case02HypothesisCardView;

export type Case02BoardView = {
  readonly collectedEvidence: readonly Case02EvidenceId[];
  readonly hypotheses: readonly Case02HypothesisCardView[];
  readonly solvedHypotheses: readonly Case02HypothesisId[];
  readonly h3SingleSourceCalloutVisible: boolean;
  readonly h3CalloutKey: TextKey | null;
  readonly lastFeedback: Case02BoardFeedback | null;
  readonly feedbackKey: TextKey | null;
  readonly wrongAttempts: number;
  readonly timelineVisible: boolean;
  readonly timelineKeys: readonly TextKey[];
  readonly reconstructAvailable: boolean;
  readonly reconstructLeadKey: TextKey;
  readonly reconstructLabelKey: TextKey;
};

export type Case02Act3ChoiceView = {
  readonly choice: Case02PovChoice;
  readonly labelKey: TextKey;
};

export type Case02Act3View = {
  readonly step: Case02Act3Step;
  readonly clockKey: TextKey;
  readonly attentionActive: boolean;
  readonly disclaimerKey: TextKey;
  readonly beatContentKey: TextKey | null;
  readonly canAdvance: boolean;
  readonly decisionPresented: boolean;
  readonly choices: readonly Case02Act3ChoiceView[];
  readonly chosenPov: Case02PovChoice | null;
  readonly outcomeReactionKey: TextKey | null;
  readonly outcomeExplanationKey: TextKey | null;
  readonly canProceedToDebrief: boolean;
};

export type Case02DebriefAlternativeView = {
  readonly choice: Case02PovChoice;
  readonly labelKey: TextKey;
  readonly reactionKey: TextKey;
  readonly explanationKey: TextKey;
};

export type Case02DebriefView = {
  readonly notebookEntryKey: TextKey;
  readonly notebookNoteKey: TextKey;
  readonly margaretLineKey: TextKey;
  readonly emilyLineKey: TextKey;
  readonly summaryKeys: {
    readonly whatHappenedKey: TextKey;
    readonly decisiveEvidenceKey: TextKey;
    readonly whatRemainsUnknownKey: TextKey;
  };
  readonly primaryChoice: Case02PovChoice;
  readonly primaryLabelKey: TextKey;
  readonly primaryReactionKey: TextKey;
  readonly primaryExplanationKey: TextKey;
  readonly pillarReviews: readonly Case02PillarReview[];
  readonly historicalDisclaimerKey: TextKey;
  readonly alternativeChoices: readonly Case02DebriefAlternativeView[];
  readonly previewChoice: Case02PovChoice | null;
  readonly previewView: Case02DebriefAlternativeView | null;
  readonly ruleCardKeys: readonly TextKey[];
  readonly ruleCardTakeawayKey: TextKey;
  readonly ftcResource: {
    readonly url: string;
    readonly titleKey: TextKey;
    readonly descriptionKey: TextKey;
  };
  readonly fictionNoteKey: TextKey;
};

const NONE: readonly never[] = Object.freeze([]);
const PAUSE_PHASES: readonly Case02LifecyclePhase[] = ['ACT1', 'ACT2', 'ACT3'];

const inPhase = (state: Case02State, ...phases: Case02LifecyclePhase[]): boolean =>
  phases.includes(state.active.phase);

export function getCase02LifecyclePhase(state: Case02State): Case02LifecyclePhase {
  return state.active.phase;
}

export function getCase02EnginePhase(state: Case02State): Case02EnginePhase {
  return state.active.phase === 'IDLE' ? 'CASE_SELECT' : state.active.phase;
}

export function getCase02RunId(state: Case02State): number {
  return state.active.runId;
}

export function getCase02Preferences(state: Case02State): Case02Preferences {
  return state.prefs;
}

export function getCase02RestartConfirmation(state: Case02State): boolean {
  return inPhase(state, ...PAUSE_PHASES) && state.active.restartConfirmationVisible;
}

export function getCase02HudHeader(state: Case02State): Case02HudHeader | null {
  if (!inPhase(state, 'ACT1', 'ACT2')) return null;
  return {
    caseTitleKey: CASE02_TITLE_KEY,
    locationKey: CASE02_HUD_LOCATION_KEY,
    foundCount: state.active.collectedEvidence.length,
    totalCount: state.caseData.evidences.length,
    counterKey: CASE02_HUD_EVIDENCE_COUNTER_KEY,
  };
}

function currentCase02Stage(state: Case02State): Case02StageId | null {
  const { active } = state;
  if (active.phase === 'ACT3') {
    return active.act3Step === 'DECISION' || active.act3Step === 'OUTCOME'
      ? 'decision'
      : 'flashback';
  }
  if (active.phase !== 'ACT1' && active.phase !== 'ACT2') return null;
  if (allCase02HypothesesSolved(active) && !active.rewindHappened) return 'reconstruct';
  if (allCase02EvidenceCollected(active)) return 'deduce';
  if (active.notebookChecked !== active.callLogChecked) return 'matchCall';
  return 'investigate';
}

export function getCase02Stage(state: Case02State): Case02StageView | null {
  const stage = currentCase02Stage(state);
  if (stage === null) return null;
  return {
    stage,
    objectiveKey: case02StageObjectiveKey(stage),
    questionKey: case02StageQuestionKey(stage),
  };
}

export function getCase02ClockKey(state: Case02State): TextKey | null {
  const { active } = state;
  if (active.phase === 'ACT1' || active.phase === 'ACT2') return CASE02_CLOCK_KEYS.present;
  if (active.phase !== 'ACT3') return null;
  switch (active.act3Step) {
    case 'BEAT_1':
      return CASE02_CLOCK_KEYS.beat1;
    case 'BEAT_2':
      return CASE02_CLOCK_KEYS.beat2;
    case 'DECISION':
    case 'OUTCOME':
      return CASE02_CLOCK_KEYS.decision;
    case null:
      return CASE02_CLOCK_KEYS.present;
  }
}

export function getCase02Journal(state: Case02State): readonly Case02JournalCard[] {
  if (!inPhase(state, 'ACT1', 'ACT2', 'ACT3', 'ACT4')) return NONE;
  const collected = state.active.collectedEvidence;
  if (collected.length === 0) return NONE;
  return collected.map((evidenceId) => ({
    evidenceId,
    titleKey: case02EvidenceTitleKey(evidenceId),
    summaryKey: case02EvidenceSummaryKey(evidenceId),
  }));
}

export function getCase02CollectedEvidence(
  state: Case02State,
): readonly Case02EvidenceId[] {
  if (!inPhase(state, 'ACT1', 'ACT2', 'ACT3', 'ACT4')) return NONE;
  return state.active.collectedEvidence;
}

export function getCase02SolvedHypotheses(
  state: Case02State,
): readonly Case02HypothesisId[] {
  if (!inPhase(state, 'ACT1', 'ACT2', 'ACT3', 'ACT4')) return NONE;
  return state.active.solvedHypotheses;
}

export function getCase02PlayedScares(
  state: Case02State,
): readonly Case02ScareId[] {
  if (!inPhase(state, 'ACT1', 'ACT2', 'ACT3', 'ACT4')) return NONE;
  return state.active.playedScares;
}

export function getCase02InspectionMarks(
  state: Case02State,
): Case02InspectionMarksView | null {
  if (!inPhase(state, 'ACT1')) return null;
  const { active } = state;
  const e1Collected = active.collectedEvidence.includes('E1');
  const e2Collected = active.collectedEvidence.includes('E2');
  const e3Collected = active.collectedEvidence.includes('E3');
  const e4Collected = active.collectedEvidence.includes('E4');
  const e5Collected = active.collectedEvidence.includes('E5');
  const e6Collected = active.collectedEvidence.includes('E6');

  return {
    e1AlertTabOpened: active.e1AlertTabOpened,
    e1DomFlags: active.e1DomFlags,
    e2SecurityCompared: active.e2SecurityCompared,
    e2GuideChecked: active.e2GuideChecked,
    notebookChecked: active.notebookChecked,
    callLogChecked: active.callLogChecked,
    e4SessionInspected: active.e4SessionInspected,
    e5InvoicesMatched: active.e5InvoicesMatched,
    articleSourceTraced: active.articleSourceTraced,
    sameNameChecked: active.sameNameChecked,
    e1Collected,
    e2Collected,
    e3Collected,
    e4Collected,
    e5Collected,
    e6Collected,
    e1Inspected: e1Collected,
    e2Inspected: e2Collected,
    e4Inspected: e4Collected,
    e5Inspected: e5Collected,
  };
}

function hintTextKey(hint: Case02Hint): TextKey {
  switch (hint.tier) {
    case 'AREA':
      return case02HintAreaKey(hint.object);
    case 'HYPOTHESIS_QUESTION':
      return case02HintQuestionKey(hint.hypothesisId);
    case 'HYPOTHESIS_PAIR_HIGHLIGHT':
      return case02HintPairHighlightKey(hint.hypothesisId);
    case 'HYPOTHESIS_FULL_GUIDE':
    case 'HYPOTHESIS_GUIDE':
      return case02HintGuideKey(hint.hypothesisId);
    case 'RECONSTRUCT_POINTER':
      return CASE02_HINT_RECONSTRUCT_KEY;
  }
}

export function getCase02CurrentHint(state: Case02State): Case02HintView | null {
  if (!inPhase(state, 'ACT1', 'ACT2') || state.active.currentHint === null) return null;
  const hint = state.active.currentHint;
  return { ...hint, textKey: hintTextKey(hint) };
}

function feedbackTextKey(feedback: Case02BoardFeedback | null): TextKey | null {
  switch (feedback) {
    case 'WRONG_EVIDENCE':
      return CASE02_BOARD_KEYS.wrongEvidence;
    case 'WRONG_VERDICT':
      return CASE02_BOARD_KEYS.wrongVerdict;
    case 'WRONG_ORDER':
      return CASE02_BOARD_KEYS.wrongOrder;
    case 'H3_SINGLE_SOURCE':
      return CASE02_BOARD_KEYS.h3SingleSource;
    case null:
      return null;
  }
}

export function getCase02BoardView(state: Case02State): Case02BoardView | null {
  if (!inPhase(state, 'ACT2')) return null;
  const { active, caseData } = state;
  const allSolved = allCase02HypothesesSolved(active);
  const hypotheses: Case02HypothesisCardView[] = caseData.hypotheses.map((spec) => {
    const solved = active.solvedHypotheses.includes(spec.id);
    return {
      hypothesisId: spec.id,
      statementKey: case02HypothesisStatementKey(spec.id),
      solved,
      verdict: solved ? spec.expectedVerdict : null,
      verdictKey: solved ? case02VerdictKey(spec.expectedVerdict) : null,
      summaryKey: solved ? case02HypothesisSummaryKey(spec.id) : null,
      requiresChronology: spec.requiresChronology,
    };
  });

  return {
    collectedEvidence: active.collectedEvidence,
    hypotheses,
    solvedHypotheses: active.solvedHypotheses,
    h3SingleSourceCalloutVisible: active.h3SingleSourceCalloutVisible,
    h3CalloutKey: active.h3SingleSourceCalloutVisible ? CASE02_BOARD_KEYS.h3Callout : null,
    lastFeedback: active.lastFeedback,
    feedbackKey: feedbackTextKey(active.lastFeedback),
    wrongAttempts: active.wrongAttempts,
    timelineVisible: allSolved,
    timelineKeys: allSolved ? CASE02_TIMELINE_STEPS.map(case02TimelineKey) : NONE,
    reconstructAvailable: allSolved && !active.rewindHappened,
    reconstructLeadKey: CASE02_BOARD_KEYS.reconstructLead,
    reconstructLabelKey: CASE02_BOARD_KEYS.reconstruct,
  };
}

function beatContentKeyForStep(step: Case02Act3Step): TextKey | null {
  switch (step) {
    case 'BEAT_1':
      return CASE02_ACT3_KEYS.beat1Content;
    case 'BEAT_2':
      return CASE02_ACT3_KEYS.beat2Content;
    case 'DECISION':
      return CASE02_ACT3_KEYS.decisionPrompt;
    case 'OUTCOME':
      return null;
  }
}

export function getCase02Act3View(state: Case02State): Case02Act3View | null {
  const { active } = state;
  const step = active.act3Step;
  if (!inPhase(state, 'ACT3') || step === null) return null;
  const clockKey = getCase02ClockKey(state) ?? CASE02_CLOCK_KEYS.decision;
  const chosenPov = step === 'OUTCOME' ? active.primaryPovChoice : null;

  return {
    step,
    clockKey,
    attentionActive: active.attentionActive,
    disclaimerKey: CASE02_ACT3_KEYS.historicalDisclaimer,
    beatContentKey: beatContentKeyForStep(step),
    canAdvance: step === 'BEAT_1' || step === 'BEAT_2',
    decisionPresented: active.decisionPresented,
    choices:
      step === 'DECISION'
        ? CASE02_POV_CHOICES.map((choice) => ({
            choice,
            labelKey: case02PovLabelKey(choice),
          }))
        : NONE,
    chosenPov,
    outcomeReactionKey: chosenPov !== null ? case02PovReactionKey(chosenPov) : null,
    outcomeExplanationKey: chosenPov !== null ? case02PovExplanationKey(chosenPov) : null,
    canProceedToDebrief: step === 'OUTCOME' && active.primaryPovChoice !== null,
  };
}

export function isCase02AttentionAlertActive(state: Case02State): boolean {
  return state.active.phase === 'ACT3' && state.active.attentionActive;
}

export function getCase02PillarReview(state: Case02State): readonly Case02PillarReview[] {
  if (!inPhase(state, 'ACT4') || state.active.primaryPovChoice === null) return NONE;
  return computeCase02PillarReview(deriveCase02EpistemicFacts(state.active));
}

function alternativeViewOf(choice: Case02PovChoice): Case02DebriefAlternativeView {
  return {
    choice,
    labelKey: case02PovLabelKey(choice),
    reactionKey: case02PovReactionKey(choice),
    explanationKey: case02PovExplanationKey(choice),
  };
}

export function getCase02DebriefView(state: Case02State): Case02DebriefView | null {
  const { active, caseData } = state;
  const primaryChoice = active.primaryPovChoice;
  if (!inPhase(state, 'ACT4') || primaryChoice === null) return null;
  const previewChoice = active.debriefPreviewChoice;
  const pillarReviews = computeCase02PillarReview(deriveCase02EpistemicFacts(active));

  return {
    notebookEntryKey: CASE02_OBJ01_KEYS.entryText,
    notebookNoteKey: CASE02_DEBRIEF_KEYS.notebookNote,
    margaretLineKey: CASE02_DEBRIEF_KEYS.margaretLine,
    emilyLineKey: CASE02_DEBRIEF_KEYS.emilyLine,
    summaryKeys: {
      whatHappenedKey: CASE02_DEBRIEF_KEYS.whatHappened,
      decisiveEvidenceKey: CASE02_DEBRIEF_KEYS.decisiveEvidence,
      whatRemainsUnknownKey: CASE02_DEBRIEF_KEYS.whatRemainsUnknown,
    },
    primaryChoice,
    primaryLabelKey: case02PovLabelKey(primaryChoice),
    primaryReactionKey: case02PovReactionKey(primaryChoice),
    primaryExplanationKey: case02PovExplanationKey(primaryChoice),
    pillarReviews,
    historicalDisclaimerKey: CASE02_DEBRIEF_KEYS.historicalDisclaimer,
    alternativeChoices: CASE02_POV_CHOICES.filter((c) => c !== primaryChoice).map(
      alternativeViewOf,
    ),
    previewChoice,
    previewView: previewChoice !== null ? alternativeViewOf(previewChoice) : null,
    ruleCardKeys: CASE02_RULE_NUMBERS.map(case02RuleKey),
    ruleCardTakeawayKey: CASE02_DEBRIEF_KEYS.ruleCardTakeaway,
    ftcResource: {
      url: caseData.ftcResourceUrl,
      titleKey: CASE02_DEBRIEF_KEYS.ftcTitle,
      descriptionKey: CASE02_DEBRIEF_KEYS.ftcDescription,
    },
    fictionNoteKey: CASE02_DEBRIEF_KEYS.fictionNote,
  };
}
