import { describe, expect, it } from 'vitest';
import {
  CASE02_ACT3_STEPS,
  CASE02_ALLOWED_TRANSITIONS,
  CASE02_E1_DOM_ANOMALIES,
  CASE02_EVIDENCE_IDS,
  CASE02_FORENSIC_TOOLS,
  CASE02_HINT_OBJ_IDS,
  CASE02_HYPOTHESIS_IDS,
  CASE02_ID,
  CASE02_LANGUAGES,
  CASE02_LIFECYCLE_PHASES,
  CASE02_OBJ_IDS,
  CASE02_PILLAR_GRADES,
  CASE02_PILLAR_IDS,
  CASE02_POV_CHOICES,
  CASE02_SCARE_IDS,
  CASE02_VERDICTS,
  acceptCase02,
  advanceCase02Act3,
  cancelCase02Restart,
  checkNotebookEntry,
  checkOfficialSupportGuide,
  checkOsSecurityLog,
  checkOutgoingCall,
  checkSameNameBusiness,
  chooseCase02Pov,
  closeCase02Board,
  compareSecurityAndGuide,
  confirmCase02Restart,
  dismissH3Callout,
  exitCase02ToBoard,
  flagE1DomAnomaly,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  isCase02TransitionAllowed,
  openCase02Board,
  pressCase02Reconstruct,
  previewCase02DebriefChoice,
  proceedToCase02Debrief,
  reportCase02DecisionPresented,
  requestCase02Hint,
  requestCase02Restart,
  restartCase02PlayAgain,
  selectCase02,
  setCase02Language,
  setCase02ReduceEffects,
  submitHypothesis,
  tracePublicArticles,
} from './index';

describe('Case #02 core IDs, phase transitions, and action constructors', () => {
  it('defines canonical readonly ID tuples and excludes decorative OBJ_03 from hintable objects', () => {
    expect(CASE02_ID).toBe('case_02');
    expect(CASE02_LANGUAGES).toEqual(['VI', 'EN']);
    expect(CASE02_OBJ_IDS).toEqual(['OBJ_01', 'OBJ_02', 'OBJ_03', 'OBJ_04', 'OBJ_05']);
    expect(CASE02_HINT_OBJ_IDS).toEqual(['OBJ_01', 'OBJ_02', 'OBJ_04', 'OBJ_05']);
    expect((CASE02_HINT_OBJ_IDS as readonly string[]).includes('OBJ_03')).toBe(false);
    expect(CASE02_EVIDENCE_IDS).toEqual(['E1', 'E2', 'E3', 'E4', 'E5', 'E6']);
    expect(CASE02_E1_DOM_ANOMALIES).toEqual([
      'NEWS_ARTICLE_ORIGIN',
      'MODAL_ONMOUSELEAVE_TRAP',
    ]);
    expect(CASE02_HYPOTHESIS_IDS).toEqual(['H1', 'H2', 'H3']);
    expect(CASE02_VERDICTS).toEqual(['REFUTED', 'SUPPORTED', 'INSUFFICIENT']);
    expect(CASE02_POV_CHOICES).toEqual(['CALL_POPUP', 'BOOKMARKED_SUPPORT', 'CALL_EMILY']);
    expect(CASE02_ACT3_STEPS).toEqual(['BEAT_1', 'BEAT_2', 'DECISION', 'OUTCOME']);
    expect(CASE02_SCARE_IDS).toEqual([
      'C2_SCARE_01',
      'C2_SCARE_02',
      'C2_SCARE_03',
      'C2_SCARE_04',
      'C2_SCARE_05',
      'C2_SCARE_06',
    ]);
    expect(CASE02_PILLAR_IDS).toEqual([
      'originVerification',
      'sequenceReconstruction',
      'sourceIndependence',
      'epistemicRestraint',
    ]);
    expect(CASE02_PILLAR_GRADES).toEqual(['NEEDS_ATTENTION', 'VERIFIED', 'EXEMPLARY']);
    expect(CASE02_FORENSIC_TOOLS).toEqual([
      'BrowserDevToolsInspector',
      'TimelineSyncComparator',
      'CrossMatchWidget',
      'DocumentForensicsLighttable',
      'SourceDiffTracer',
    ]);
  });

  it('enforces allowed lifecycle transitions and rejects skipping ACT3', () => {
    expect(CASE02_LIFECYCLE_PHASES).toEqual([
      'IDLE',
      'CASE_BRIEFING',
      'ACT1',
      'ACT2',
      'ACT3',
      'ACT4',
    ]);
    expect(CASE02_ALLOWED_TRANSITIONS).toHaveLength(12);
    expect(isCase02TransitionAllowed('ACT1', 'ACT2')).toBe(true);
    expect(isCase02TransitionAllowed('ACT2', 'ACT1')).toBe(true);
    expect(isCase02TransitionAllowed('ACT2', 'ACT3')).toBe(true);
    expect(isCase02TransitionAllowed('ACT3', 'ACT4')).toBe(true);
    expect(isCase02TransitionAllowed('ACT1', 'ACT4')).toBe(false);
    expect(isCase02TransitionAllowed('ACT2', 'ACT4')).toBe(false);
    expect(isCase02TransitionAllowed('ACT3', 'ACT2')).toBe(false);
  });

  it('constructs all 27 actions cleanly with defensive array copies and zero .run properties', () => {
    const rawEvidence = ['E3', 'E4'];
    const sub = submitHypothesis({
      hypothesisId: 'H2',
      verdict: 'SUPPORTED',
      evidenceIds: rawEvidence,
      chronology: ['E3', 'E4'],
    });
    rawEvidence.push('E1');
    expect(sub.evidenceIds).toEqual(['E3', 'E4']);

    const sampleActions = [
      selectCase02(),
      acceptCase02(),
      exitCase02ToBoard(),
      openCase02Board(),
      closeCase02Board(),
      inspectSavedAlertTab(),
      flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN'),
      checkOsSecurityLog(),
      checkOfficialSupportGuide(),
      compareSecurityAndGuide(),
      checkNotebookEntry(),
      checkOutgoingCall(),
      inspectSessionLog(),
      inspectInvoices(),
      tracePublicArticles(),
      checkSameNameBusiness(),
      sub,
      dismissH3Callout(),
      pressCase02Reconstruct(),
      advanceCase02Act3(),
      reportCase02DecisionPresented(),
      chooseCase02Pov('BOOKMARKED_SUPPORT'),
      proceedToCase02Debrief(),
      previewCase02DebriefChoice('CALL_EMILY'),
      requestCase02Hint(),
      restartCase02PlayAgain(),
      requestCase02Restart(),
      confirmCase02Restart(),
      cancelCase02Restart(),
      setCase02Language('VI'),
      setCase02ReduceEffects(true),
    ];

    for (const action of sampleActions) {
      expect('run' in action).toBe(false);
    }
  });
});
