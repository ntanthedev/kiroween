import { describe, expect, it } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import type { Locales } from '../../locales';
import {
  CASE02_EVIDENCE_IDS,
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
  createCase02Engine,
  dismissH3Callout,
  dispatchCase02,
  exitCase02ToBoard,
  flagE1DomAnomaly,
  getCase02Act3View,
  getCase02BoardView,
  getCase02ClockKey,
  getCase02CollectedEvidence,
  getCase02CurrentHint,
  getCase02DebriefView,
  getCase02EnginePhase,
  getCase02HudHeader,
  getCase02InspectionMarks,
  getCase02Journal,
  getCase02LifecyclePhase,
  getCase02PillarReview,
  getCase02PlayedScares,
  getCase02Preferences,
  getCase02RestartConfirmation,
  getCase02RunId,
  getCase02SolvedHypotheses,
  getCase02Stage,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  isCase02AttentionAlertActive,
  openCase02Board,
  pressCase02Reconstruct,
  previewCase02DebriefChoice,
  proceedToCase02Debrief,
  reportCase02DecisionPresented,
  requestCase02Hint,
  requestCase02Restart,
  requiredCase02TextKeys,
  selectCase02,
  submitHypothesis,
  tracePublicArticles,
  type Case02Action,
  type Case02Event,
  type Case02State,
} from './index';

function syntheticLocales(): Locales {
  const vi: Record<string, string> = {};
  const en: Record<string, string> = {};
  for (const { key } of requiredCase02TextKeys(case02)) {
    const suffix = key.endsWith('.evidenceCounter') ? ' {found}/{total}' : '';
    vi[key] = `Bản tiếng Việt cho ${key}${suffix}`;
    en[key] = `English copy for ${key}${suffix}`;
  }
  return { vi, en };
}

function bootEngine(): Case02State {
  const res = createCase02Engine(validateCase02Data(case02, syntheticLocales()));
  if (!res.ok) throw new Error(`Expected valid case02: ${JSON.stringify(res.error)}`);
  return res.state;
}

function runActions(
  start: Case02State,
  actions: readonly Case02Action[],
): { state: Case02State; events: Case02Event[] } {
  let state = start;
  const events: Case02Event[] = [];
  for (const action of actions) {
    const out = dispatchCase02(state, action);
    state = out.state;
    events.push(...out.events);
  }
  return { state, events };
}

function collectAllEvidence(state: Case02State): { state: Case02State; events: Case02Event[] } {
  return runActions(state, [
    inspectSavedAlertTab(),
    flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN'),
    flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP'),
    checkOsSecurityLog(),
    checkOfficialSupportGuide(),
    checkNotebookEntry(),
    checkOutgoingCall(),
    inspectSessionLog(),
    inspectInvoices(),
    tracePublicArticles(),
    checkSameNameBusiness(),
  ]);
}

describe('Case #02 full 5-tool, 6-scare, 3-verdict, and 4-pillar walkthrough', () => {
  it('starts in IDLE with EN default and returns Unavailable_Result outside active phases', () => {
    const idle = bootEngine();
    expect(getCase02LifecyclePhase(idle)).toBe('IDLE');
    expect(getCase02EnginePhase(idle)).toBe('CASE_SELECT');
    expect(getCase02RunId(idle)).toBe(1000);
    expect(getCase02Preferences(idle)).toEqual({
      language: 'EN',
      reduceEffects: false,
      case02Finished: false,
    });
    expect(getCase02HudHeader(idle)).toBeNull();
    expect(getCase02Stage(idle)).toBeNull();
    expect(getCase02ClockKey(idle)).toBeNull();
    expect(getCase02Journal(idle)).toEqual([]);
    expect(getCase02CollectedEvidence(idle)).toEqual([]);
    expect(getCase02SolvedHypotheses(idle)).toEqual([]);
    expect(getCase02PlayedScares(idle)).toEqual([]);
    expect(getCase02InspectionMarks(idle)).toBeNull();
    expect(getCase02CurrentHint(idle)).toBeNull();
    expect(getCase02BoardView(idle)).toBeNull();
    expect(getCase02Act3View(idle)).toBeNull();
    expect(isCase02AttentionAlertActive(idle)).toBe(false);
    expect(getCase02PillarReview(idle)).toEqual([]);
    expect(getCase02DebriefView(idle)).toBeNull();
    expect(getCase02RestartConfirmation(idle)).toBe(false);
  });

  it('unlocks E1-E6 across all 5 tools and emits C2_SCARE_01..04 exactly once', () => {
    const act1 = runActions(bootEngine(), [selectCase02(), acceptCase02()]).state;
    const { state, events } = collectAllEvidence(act1);

    expect(getCase02CollectedEvidence(state)).toEqual(CASE02_EVIDENCE_IDS);
    expect(getCase02PlayedScares(state)).toEqual([
      'C2_SCARE_01',
      'C2_SCARE_02',
      'C2_SCARE_03',
      'C2_SCARE_04',
    ]);
    expect(
      events.map((e) =>
        e.kind === 'C2_SCARE' ? e.scare : e.kind === 'EVIDENCE_COLLECTED' ? e.evidenceId : e.kind,
      ),
    ).toEqual([
      'C2_SCARE_01',
      'E1',
      'E2',
      'E3',
      'C2_SCARE_03',
      'E4',
      'C2_SCARE_02',
      'E5',
      'C2_SCARE_04',
      'E6',
    ]);

    // Composite E2 equivalence on fresh ACT1
    const viaComposite = dispatchCase02(act1, compareSecurityAndGuide()).state;
    expect(getCase02CollectedEvidence(viaComposite)).toEqual(['E2']);
  });

  it('enforces R8.2 raw unknown-ID no-ops, H3 C2_SCARE_05, C2_SCARE_06 rewind, and 4-Pillar review', () => {
    const act1 = runActions(bootEngine(), [selectCase02(), acceptCase02()]).state;
    const withEvidence = collectAllEvidence(act1).state;
    const board = dispatchCase02(withEvidence, openCase02Board()).state;

    // Raw unknown ID is a strict Object.is no-op even on H3 + SUPPORTED (R8.2)
    const bogus = dispatchCase02(
      board,
      submitHypothesis({
        hypothesisId: 'H3',
        verdict: 'SUPPORTED',
        evidenceIds: ['E5', 'E_UNKNOWN'],
      }),
    );
    expect(Object.is(bogus.state, board)).toBe(true);
    expect(bogus.events).toEqual([]);

    // Valid H3 + SUPPORTED emits C2_SCARE_05 once and preserves clues
    const h3Trap1 = dispatchCase02(
      board,
      submitHypothesis({
        hypothesisId: 'H3',
        verdict: 'SUPPORTED',
        evidenceIds: ['E5', 'E6'],
      }),
    );
    expect(h3Trap1.state.active.h3SingleSourceCalloutVisible).toBe(true);
    expect(h3Trap1.events.map((e) => (e.kind === 'C2_SCARE' ? e.scare : e.kind))).toEqual([
      'C2_SCARE_05',
    ]);
    const h3Trap2 = dispatchCase02(
      dismissH3Callout().type ? dispatchCase02(h3Trap1.state, dismissH3Callout()).state : h3Trap1.state,
      submitHypothesis({
        hypothesisId: 'H3',
        verdict: 'SUPPORTED',
        evidenceIds: ['E5', 'E6'],
      }),
    );
    expect(h3Trap2.events).toEqual([]);

    // Solve all 3 hypotheses, verify getCase02SolvedHypotheses in ACT1, then reconstruct
    const solved = runActions(dispatchCase02(h3Trap2.state, dismissH3Callout()).state, [
      submitHypothesis({ hypothesisId: 'H1', verdict: 'REFUTED', evidenceIds: ['E1', 'E2'] }),
      submitHypothesis({
        hypothesisId: 'H2',
        verdict: 'SUPPORTED',
        evidenceIds: ['E3', 'E4'],
        chronology: ['E3', 'E4'],
      }),
      submitHypothesis({
        hypothesisId: 'H3',
        verdict: 'INSUFFICIENT',
        evidenceIds: ['E5', 'E6'],
      }),
    ]).state;

    const backInRoom = dispatchCase02(solved, closeCase02Board()).state;
    expect(getCase02SolvedHypotheses(backInRoom)).toEqual(['H1', 'H2', 'H3']);

    const recon = runActions(backInRoom, [openCase02Board(), pressCase02Reconstruct()]);
    expect(getCase02LifecyclePhase(recon.state)).toBe('ACT3');
    expect(isCase02AttentionAlertActive(recon.state)).toBe(true);
    expect(recon.events.map((e) => (e.kind === 'C2_SCARE' ? e.scare : e.kind))).toEqual([
      'CASE02_RECONSTRUCTED',
      'C2_SCARE_06',
    ]);

    // ACT3 -> DECISION -> BOOKMARKED_SUPPORT -> ACT4
    const afterDecision = runActions(recon.state, [
      requestCase02Hint(), // no-op in ACT3
      advanceCase02Act3(),
      advanceCase02Act3(),
      reportCase02DecisionPresented(),
      chooseCase02Pov('BOOKMARKED_SUPPORT'),
    ]).state;
    expect(isCase02AttentionAlertActive(afterDecision)).toBe(false);
    expect(getCase02Act3View(afterDecision)?.chosenPov).toBe('BOOKMARKED_SUPPORT');

    const act4 = dispatchCase02(afterDecision, proceedToCase02Debrief()).state;
    expect(getCase02Preferences(act4).case02Finished).toBe(true);

    const debrief = getCase02DebriefView(act4);
    expect(debrief?.pillarReviews.map((p) => [p.pillarId, p.tier])).toEqual([
      ['originVerification', 'EXEMPLARY'],
      ['sequenceReconstruction', 'EXEMPLARY'],
      ['sourceIndependence', 'NEEDS_ATTENTION'],
      ['epistemicRestraint', 'VERIFIED'],
    ]);

    // Simulator preview never mutates primaryChoice or pillarReviews
    const previewed = dispatchCase02(act4, previewCase02DebriefChoice('CALL_EMILY')).state;
    expect(getCase02DebriefView(previewed)?.primaryChoice).toBe('BOOKMARKED_SUPPORT');
    expect(getCase02DebriefView(previewed)?.previewChoice).toBe('CALL_EMILY');
    expect(getCase02DebriefView(previewed)?.pillarReviews).toEqual(debrief?.pillarReviews);

    // Restart confirmation round-trip in ACT1
    const restartReq = dispatchCase02(act1, requestCase02Restart()).state;
    const blocked = dispatchCase02(restartReq, inspectInvoices()).state;
    expect(Object.is(blocked, restartReq)).toBe(true);
    const cancelled = dispatchCase02(restartReq, cancelCase02Restart()).state;
    expect(cancelled.active).toEqual(act1.active);
    const confirmed = dispatchCase02(restartReq, confirmCase02Restart()).state;
    expect(getCase02RunId(confirmed)).toBe(1001);
    expect(getCase02LifecyclePhase(confirmed)).toBe('CASE_BRIEFING');
    expect(getCase02LifecyclePhase(dispatchCase02(act4, exitCase02ToBoard()).state)).toBe('IDLE');
  });
});
