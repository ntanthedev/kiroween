// Skill_Results (design "Skill_Result computation", Requirement 14).
//
// Scored_Facts are a view of the Run, derived on read and never stored, so two
// Action sequences that record the same Scored_Facts give the same Skill_Results
// (P12). Nothing here reads a clue's `skillTag`, a Hint request or any other run
// fact (R14.8, R14.10).
import { SKILL_IDS, type ChoiceId, type SkillId, type SkillLevel } from './ids';
import type { CaseData, RunState } from './state';
import { debriefLineKey, skillLevelKey, skillNameKey, type TextKey } from './textkeys';

/** The run facts the Skill_Levels are computed from (design "Skill_Result computation"). */
export type ScoredFacts = {
  checkDomainUsed: boolean; // CLUE_04 collected
  leafletRead: boolean;
  tab2SixFinger: boolean;
  tab2CertText: boolean;
  xRayThread1: boolean; // CLUE_06 collected
  officerFindings: number; // 0..3
  mistakenTransfer: boolean;
  finalChoice: ChoiceId | null;
};

/** One of the five Skill_Results with the Text_Keys the debrief shows for it (R14.9, R19.8). */
export type SkillResultView = {
  skill: SkillId;
  skillNameKey: TextKey; // debrief.skill.<skill>.name
  level: SkillLevel;
  levelKey: TextKey; // debrief.level.<level>
  lineKey: TextKey; // debrief.line.<skill>.<level>
};

/** The Scored_Facts of a Run. */
export function scoredFactsOf(run: RunState): ScoredFacts {
  return {
    checkDomainUsed: run.collectedClues.includes('CLUE_04'),
    leafletRead: run.leafletRead,
    tab2SixFinger: run.tab2.sixFinger,
    tab2CertText: run.tab2.certText,
    xRayThread1: run.collectedClues.includes('CLUE_06'),
    officerFindings: run.officerFindings.length,
    mistakenTransfer: run.mistakenTransfer,
    finalChoice: run.finalChoice,
  };
}

/**
 * "Find the source": Good with Check Domain and the Leaflet, Pass with Check
 * Domain alone (R14.2). Needs_Attention cannot be reached in ACT4, because
 * CLUE_04 is needed for DED_02 (P27); it is returned only for a Run that is not
 * in ACT4.
 */
function findSourceLevel(facts: ScoredFacts): SkillLevel {
  if (!facts.checkDomainUsed) return 'needsAttention';
  return facts.leafletRead ? 'good' : 'pass';
}

/**
 * "Analyze": both tab 2 anomalies and the X-Ray are required; all three
 * Officer_Findings make it Good and one or two make it Pass (R14.3).
 * Needs_Attention cannot be reached in ACT4 (P27).
 */
function analyzeLevel(facts: ScoredFacts): SkillLevel {
  const evidence = facts.tab2SixFinger && facts.tab2CertText && facts.xRayThread1;
  if (!evidence || facts.officerFindings < 1) return 'needsAttention';
  return facts.officerFindings >= 3 ? 'good' : 'pass';
}

/** "Evaluate": Needs_Attention after a Mistaken_Transfer, Good otherwise (R14.4). */
function evaluateLevel(facts: ScoredFacts): SkillLevel {
  return facts.mistakenTransfer ? 'needsAttention' : 'good';
}

/**
 * "Act correctly": the recorded Final_Choice's `scoreDelta` ranked against the
 * other choices in the Case_Data, lowest Needs_Attention, middle Pass, highest
 * Good (R14.5). No Final_Choice, or one the Case_Data lacks, is Needs_Attention.
 */
function actCorrectlyLevel(facts: ScoredFacts, caseData: CaseData): SkillLevel {
  const chosen = caseData.flashbackChoices.find((choice) => choice.id === facts.finalChoice);
  if (chosen === undefined) return 'needsAttention';
  const deltas = caseData.flashbackChoices.map((choice) => choice.scoreDelta);
  if (chosen.scoreDelta === Math.min(...deltas)) return 'needsAttention';
  return chosen.scoreDelta === Math.max(...deltas) ? 'good' : 'pass';
}

/** "Share responsibly": Good for CHOICE_C, Needs_Attention for CHOICE_A or CHOICE_B (R14.6). */
function shareResponsiblyLevel(facts: ScoredFacts): SkillLevel {
  return facts.finalChoice === 'CHOICE_C' ? 'good' : 'needsAttention';
}

/** The Skill_Level of one skill, from the Scored_Facts and the Case_Data alone. */
export function skillLevelOf(skill: SkillId, facts: ScoredFacts, caseData: CaseData): SkillLevel {
  switch (skill) {
    case 'findSource':
      return findSourceLevel(facts);
    case 'analyze':
      return analyzeLevel(facts);
    case 'evaluate':
      return evaluateLevel(facts);
    case 'actCorrectly':
      return actCorrectlyLevel(facts, caseData);
    case 'shareResponsibly':
      return shareResponsiblyLevel(facts);
  }
}

/** The five Skill_Results in skill order, each with its name, level and line keys. */
export function skillResultsOf(run: RunState, caseData: CaseData): readonly SkillResultView[] {
  const facts = scoredFactsOf(run);
  return SKILL_IDS.map((skill) => {
    const level = skillLevelOf(skill, facts, caseData);
    return {
      skill,
      skillNameKey: skillNameKey(skill),
      level,
      levelKey: skillLevelKey(level),
      lineKey: debriefLineKey(skill, level),
    };
  });
}
