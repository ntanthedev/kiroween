// Read-only selectors over Case02State.
// Every player-facing string is returned as a Case #02 Text_Key (`case02.*`).
// No property in any returned view is named `run`.
import type { TextKey } from '../textkeys';
import {
  allCase02EvidenceCollected,
  allCase02HypothesesSolved,
} from './hints';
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
  CASE02_HUD_EVIDENCE_COUNTER_KEY,
  CASE02_HUD_LOCATION_KEY,
  CASE02_HINT_RECONSTRUCT_KEY,
  CASE02_RULE_NUMBERS,
  CASE02_TIMELINE_STEPS,
  CASE02_TITLE_KEY,
  case02EvidenceSummaryKey,
  case02EvidenceTitleKey,
  case02HintAreaKey,
  case02HintGuideKey,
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
import {
  CASE02_POV_CHOICES,
  type Case02Act3Step,
  type Case02EnginePhase,
  type Case02EvidenceId,
  type Case02HypothesisId,
  type Case02LifecyclePhase,
  type Case02PovChoice,
  type Case02Verdict,
} from './types';

export type Case02HudHeader = {
  caseTitleKey: TextKey;
  locationKey: TextKey;
  foundCount: number;
  totalCount: number;
  counterKey: TextKey;
};

export type Case02StageView = {
  stage: Case02StageId;
  objectiveKey: TextKey;
  questionKey: TextKey;
};

export type Case02JournalCard = {
  evidenceId: Case02EvidenceId;
  titleKey: TextKey;
  summaryKey: TextKey;
};

export type Case02InspectionMarksView = {
  notebookChecked: boolean;
  callLogChecked: boolean;
  articleSourceTraced: boolean;
  sameNameChecked: boolean;
  e1Inspected: boolean;
  e2Inspected: boolean;
  e4Inspected: boolean;
  e5Inspected: boolean;
};

export type Case02HintView = Case02Hint & { textKey: TextKey };

export type Case02HypothesisCardView = {
  hypothesisId: Case02HypothesisId;
  statementKey: TextKey;
  solved: boolean;
  verdict: Case02Verdict | null;
  verdictKey: TextKey | null;
  summaryKey: TextKey | null;
  requiresChronology: boolean;
};

export type Case02BoardView = {
  collectedEvidence: readonly Case02EvidenceId[];
  hypotheses: readonly Case02HypothesisCardView[];
  solvedHypotheses: readonly Case02HypothesisId[];
  h3SingleSourceCalloutVisible: boolean;
  h3CalloutKey: TextKey | null;
  lastFeedback: Case02BoardFeedback | null;
  feedbackKey: TextKey | null;
  wrongAttempts: number;
  timelineVisible: boolean;
  timelineKeys: readonly TextKey[];
  reconstructAvailable: boolean;
  reconstructLeadKey: TextKey;
  reconstructLabelKey: TextKey;
};

export type Case02Act3ChoiceView = {
  choice: Case02PovChoice;
  labelKey: TextKey;
};

export type Case02Act3View = {
  step: Case02Act3Step;
  clockKey: TextKey;
  attentionActive: boolean;
  disclaimerKey: TextKey;
  beatContentKey: TextKey | null;
  canAdvance: boolean;
  choices: readonly Case02Act3ChoiceView[];
  chosenPov: Case02PovChoice | null;
  outcomeReactionKey: TextKey | null;
  outcomeExplanationKey: TextKey | null;
  canProceedToDebrief: boolean;
};

export type Case02DebriefAlternativeView = {
  choice: Case02PovChoice;
  labelKey: TextKey;
  reactionKey: TextKey;
  explanationKey: TextKey;
};

export type Case02DebriefView = {
  primaryChoice: Case02PovChoice;
  primaryLabelKey: TextKey;
  primaryReactionKey: TextKey;
  primaryExplanationKey: TextKey;
  notebookNoteKey: TextKey;
  margaretLineKey: TextKey;
  emilyLineKey: TextKey;
  summaryKeys: {
    whatHappenedKey: TextKey;
    decisiveEvidenceKey: TextKey;
    whatRemainsUnknownKey: TextKey;
  };
  historicalDisclaimerKey: TextKey;
  alternativeChoices: readonly Case02DebriefAlternativeView[];
  previewChoice: Case02PovChoice | null;
  previewView: Case02DebriefAlternativeView | null;
  ruleCardKeys: readonly TextKey[];
  ruleCardTakeawayKey: TextKey;
  ftcResource: {
    url: string;
    titleKey: TextKey;
    descriptionKey: TextKey;
  };
  fictionNoteKey: TextKey;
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

export function getCase02InspectionMarks(
  state: Case02State,
): Case02InspectionMarksView | null {
  if (!inPhase(state, 'ACT1')) return null;
  const { active } = state;
  return {
    notebookChecked: active.notebookChecked,
    callLogChecked: active.callLogChecked,
    articleSourceTraced: active.articleSourceTraced,
    sameNameChecked: active.sameNameChecked,
    e1Inspected: active.collectedEvidence.includes('E1'),
    e2Inspected: active.collectedEvidence.includes('E2'),
    e4Inspected: active.collectedEvidence.includes('E4'),
    e5Inspected: active.collectedEvidence.includes('E5'),
  };
}

function hintTextKey(hint: Case02Hint): TextKey {
  switch (hint.tier) {
    case 'AREA':
      return case02HintAreaKey(hint.object);
    case 'HYPOTHESIS_QUESTION':
      return case02HintQuestionKey(hint.hypothesisId);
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

  return {
    primaryChoice,
    primaryLabelKey: case02PovLabelKey(primaryChoice),
    primaryReactionKey: case02PovReactionKey(primaryChoice),
    primaryExplanationKey: case02PovExplanationKey(primaryChoice),
    notebookNoteKey: CASE02_DEBRIEF_KEYS.notebookNote,
    margaretLineKey: CASE02_DEBRIEF_KEYS.margaretLine,
    emilyLineKey: CASE02_DEBRIEF_KEYS.emilyLine,
    summaryKeys: {
      whatHappenedKey: CASE02_DEBRIEF_KEYS.whatHappened,
      decisiveEvidenceKey: CASE02_DEBRIEF_KEYS.decisiveEvidence,
      whatRemainsUnknownKey: CASE02_DEBRIEF_KEYS.whatRemainsUnknown,
    },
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
