import { describe, expect, it } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import {
  CASE02_EVIDENCE_IDS,
  CASE02_HYPOTHESIS_IDS,
  CASE02_POV_CHOICES,
  acceptCase02,
  advanceCase02Act3,
  cancelCase02Restart,
  checkNotebookEntry,
  checkOutgoingCall,
  checkSameNameBusiness,
  chooseCase02Pov,
  closeCase02Board,
  compareSecurityAndGuide,
  confirmCase02Restart,
  createCase02Engine,
  createCase02Store,
  dismissH3Callout,
  dispatchCase02,
  exitCase02ToBoard,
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
  getCase02Preferences,
  getCase02RestartConfirmation,
  getCase02RunId,
  getCase02Stage,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  openCase02Board,
  pressCase02Reconstruct,
  previewCase02DebriefChoice,
  proceedToCase02Debrief,
  requestCase02Hint,
  requestCase02Restart,
  restartCase02PlayAgain,
  selectCase02,
  setCase02Language,
  setCase02ReduceEffects,
  submitHypothesis,
  tracePublicArticles,
  type Case02Action,
  type Case02Event,
  type Case02State,
} from './index';

function bootEngine(): Case02State {
  const res = createCase02Engine(validateCase02Data(case02));
  if (!res.ok) throw new Error(`Expected valid case02: ${JSON.stringify(res.error)}`);
  return res.state;
}

function runActions(start: Case02State, actions: readonly Case02Action[]): {
  state: Case02State;
  events: Case02Event[];
} {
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
    checkNotebookEntry(),
    checkOutgoingCall(),
    inspectInvoices(),
    inspectSessionLog(),
    inspectSavedAlertTab(),
    compareSecurityAndGuide(),
    tracePublicArticles(),
    checkSameNameBusiness(),
  ]);
}

describe('Case #02 engine initialization & state structure', () => {
  it('starts in IDLE with runId 1000, nextRunId 1001, and no property named run', () => {
    const state = bootEngine();
    expect(Object.keys(state).sort()).toEqual(['active', 'caseData', 'nextRunId', 'prefs']);
    expect('run' in state).toBe(false);
    expect(getCase02LifecyclePhase(state)).toBe('IDLE');
    expect(getCase02EnginePhase(state)).toBe('CASE_SELECT');
    expect(getCase02RunId(state)).toBe(1000);
    expect(state.nextRunId).toBe(1001);
    expect(getCase02Preferences(state)).toEqual({
      language: 'VI',
      reduceEffects: false,
      case02Finished: false,
    });
    expect(Object.isFrozen(state.caseData)).toBe(true);
  });

  it('rejects invalid validation results cleanly without creating state', () => {
    const res = createCase02Engine({
      ok: false,
      issues: [{ path: ['lossAmountUsd'], message: 'bad amount' }],
    });
    expect(res).toEqual({
      ok: false,
      error: {
        kind: 'INVALID_CASE_DATA',
        issues: [{ path: ['lossAmountUsd'], message: 'bad amount' }],
      },
    });
  });

  it('selectors return unavailable values outside their applicable phases', () => {
    const idle = bootEngine();
    expect(getCase02HudHeader(idle)).toBeNull();
    expect(getCase02Stage(idle)).toBeNull();
    expect(getCase02ClockKey(idle)).toBeNull();
    expect(getCase02Journal(idle)).toEqual([]);
    expect(getCase02CollectedEvidence(idle)).toEqual([]);
    expect(getCase02InspectionMarks(idle)).toBeNull();
    expect(getCase02CurrentHint(idle)).toBeNull();
    expect(getCase02BoardView(idle)).toBeNull();
    expect(getCase02Act3View(idle)).toBeNull();
    expect(getCase02DebriefView(idle)).toBeNull();
    expect(getCase02RestartConfirmation(idle)).toBe(false);
  });
});

describe('Case #02 evidence collection & bidirectional unlocks', () => {
  it('unlocks E3 regardless of whether OBJ_01 or OBJ_05 is checked first', () => {
    const base = runActions(bootEngine(), [selectCase02(), acceptCase02()]).state;

    const nbFirst = runActions(base, [checkNotebookEntry(), checkOutgoingCall()]);
    expect(nbFirst.state.active.collectedEvidence).toEqual(['E3']);
    expect(nbFirst.events).toEqual([
      { kind: 'EVIDENCE_COLLECTED', evidenceId: 'E3', id: { runId: 1000, seq: 0 } },
    ]);

    const phoneFirst = runActions(base, [checkOutgoingCall(), checkNotebookEntry()]);
    expect(phoneFirst.state.active.collectedEvidence).toEqual(['E3']);
    expect(phoneFirst.events).toEqual([
      { kind: 'EVIDENCE_COLLECTED', evidenceId: 'E3', id: { runId: 1000, seq: 0 } },
    ]);
  });

  it('unlocks E6 regardless of whether articles or same-name business is checked first', () => {
    const base = runActions(bootEngine(), [selectCase02(), acceptCase02()]).state;

    const articlesFirst = runActions(base, [tracePublicArticles(), checkSameNameBusiness()]);
    expect(articlesFirst.state.active.collectedEvidence).toEqual(['E6']);

    const bizFirst = runActions(base, [checkSameNameBusiness(), tracePublicArticles()]);
    expect(bizFirst.state.active.collectedEvidence).toEqual(['E6']);
  });

  it('collects all 6 evidences E1..E6 and updates HUD & Journal', () => {
    const act1 = runActions(bootEngine(), [selectCase02(), acceptCase02()]).state;
    const { state, events } = collectAllEvidence(act1);

    expect(getCase02CollectedEvidence(state)).toEqual(CASE02_EVIDENCE_IDS);
    expect(events).toHaveLength(6);
    expect(events.map((e) => e.id.seq)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(getCase02HudHeader(state)).toEqual({
      caseTitleKey: 'case02.case.title',
      locationKey: 'case02.hud.location',
      foundCount: 6,
      totalCount: 6,
      counterKey: 'case02.hud.evidenceCounter',
    });
    expect(getCase02Journal(state)).toHaveLength(6);
    expect(getCase02Stage(state)?.stage).toBe('deduce');
  });
});

describe('Case #02 deduction board (H1-H3, chronology, H3 single-source callout)', () => {
  function readyBoard(): Case02State {
    const act1 = runActions(bootEngine(), [selectCase02(), acceptCase02()]).state;
    const collected = collectAllEvidence(act1).state;
    return dispatchCase02(collected, openCase02Board()).state;
  }

  it('handles H2 chronology order (19:14 before 19:22) and gives WRONG_ORDER when reversed', () => {
    const board = readyBoard();
    const reversed = dispatchCase02(
      board,
      submitHypothesis({
        hypothesisId: 'H2',
        verdict: 'SUPPORTED',
        evidenceIds: ['E3', 'E4'],
        chronology: ['E4', 'E3'],
      }),
    ).state;

    expect(reversed.active.solvedHypotheses).toEqual([]);
    expect(reversed.active.wrongAttempts).toBe(1);
    expect(reversed.active.lastFeedback).toBe('WRONG_ORDER');
    expect(getCase02BoardView(reversed)?.feedbackKey).toBe('case02.board.feedback.wrongOrder');

    const correct = dispatchCase02(
      reversed,
      submitHypothesis({
        hypothesisId: 'H2',
        verdict: 'SUPPORTED',
        evidenceIds: ['E4', 'E3'],
        chronology: ['E3', 'E4'],
      }),
    ).state;

    expect(correct.active.solvedHypotheses).toEqual(['H2']);
    expect(correct.active.lastFeedback).toBeNull();
  });

  it('shows H3 single-source callout on SUPPORTED without removing collected evidence and supports DISMISS_H3_CALLOUT', () => {
    const board = readyBoard();
    const wrong = dispatchCase02(
      board,
      submitHypothesis({
        hypothesisId: 'H3',
        verdict: 'SUPPORTED',
        evidenceIds: ['E5', 'E6'],
      }),
    ).state;

    expect(wrong.active.h3SingleSourceCalloutVisible).toBe(true);
    expect(wrong.active.lastFeedback).toBe('H3_SINGLE_SOURCE');
    expect(wrong.active.collectedEvidence).toEqual(CASE02_EVIDENCE_IDS);

    const view = getCase02BoardView(wrong);
    expect(view?.h3SingleSourceCalloutVisible).toBe(true);
    expect(view?.h3CalloutKey).toBe('case02.board.h3Callout');

    const dismissed = dispatchCase02(wrong, dismissH3Callout()).state;
    expect(dismissed.active.h3SingleSourceCalloutVisible).toBe(false);
    expect(dismissed.active.lastFeedback).toBeNull();

    const solved = dispatchCase02(
      dismissed,
      submitHypothesis({
        hypothesisId: 'H3',
        verdict: 'INSUFFICIENT',
        evidenceIds: ['E5', 'E6'],
      }),
    ).state;
    expect(solved.active.solvedHypotheses).toEqual(['H3']);
  });

  it('reveals 5-step timeline and Reconstruct when H1, H2, and H3 are all solved', () => {
    const board = readyBoard();
    const { state } = runActions(board, [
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
    ]);

    expect(state.active.solvedHypotheses).toEqual(CASE02_HYPOTHESIS_IDS);
    const view = getCase02BoardView(state);
    expect(view?.timelineVisible).toBe(true);
    expect(view?.timelineKeys).toHaveLength(5);
    expect(view?.reconstructAvailable).toBe(true);
    expect(getCase02Stage(state)?.stage).toBe('reconstruct');
  });
});

describe('Case #02 Act 3 Margaret POV, Act 4 Debrief, Hints, Restart & Store', () => {
  function solvedBoard(): Case02State {
    const act1 = runActions(bootEngine(), [selectCase02(), acceptCase02()]).state;
    const collected = collectAllEvidence(act1).state;
    return runActions(collected, [
      openCase02Board(),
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
  }

  it.each(CASE02_POV_CHOICES)(
    'plays full ACT3 -> ACT4 lifecycle for POV choice %s',
    (choice) => {
      const board = solvedBoard();
      const rec = dispatchCase02(board, pressCase02Reconstruct());
      expect(rec.events).toEqual([{ kind: 'CASE02_RECONSTRUCTED', id: { runId: 1000, seq: 6 } }]);
      expect(getCase02LifecyclePhase(rec.state)).toBe('ACT3');
      expect(getCase02Act3View(rec.state)).toMatchObject({
        step: 'BEAT_1',
        clockKey: 'case02.clock.beat1',
        attentionActive: true,
        canAdvance: true,
      });

      const beat2 = dispatchCase02(rec.state, advanceCase02Act3()).state;
      expect(getCase02Act3View(beat2)?.step).toBe('BEAT_2');
      expect(getCase02ClockKey(beat2)).toBe('case02.clock.beat2');

      const decision = dispatchCase02(beat2, advanceCase02Act3()).state;
      expect(getCase02Act3View(decision)?.step).toBe('DECISION');
      expect(getCase02Act3View(decision)?.choices).toHaveLength(3);
      expect(getCase02ClockKey(decision)).toBe('case02.clock.decision');

      const outcome = dispatchCase02(decision, chooseCase02Pov(choice)).state;
      const outcomeView = getCase02Act3View(outcome);
      expect(outcomeView?.step).toBe('OUTCOME');
      expect(outcomeView?.chosenPov).toBe(choice);
      expect(outcomeView?.attentionActive).toBe(choice === 'CALL_POPUP');
      expect(outcomeView?.canProceedToDebrief).toBe(true);

      const debrief = dispatchCase02(outcome, proceedToCase02Debrief()).state;
      expect(getCase02LifecyclePhase(debrief)).toBe('ACT4');
      expect(getCase02Preferences(debrief).case02Finished).toBe(true);

      const debriefView = getCase02DebriefView(debrief);
      expect(debriefView?.primaryChoice).toBe(choice);
      expect(debriefView?.alternativeChoices).toHaveLength(2);
      expect(debriefView?.alternativeChoices.map((c) => c.choice)).not.toContain(choice);
      expect(debriefView?.ftcResource.url).toBe(
        'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams',
      );

      const alt = debriefView!.alternativeChoices[0]!.choice;
      const previewed = dispatchCase02(debrief, previewCase02DebriefChoice(alt)).state;
      expect(getCase02DebriefView(previewed)?.previewChoice).toBe(alt);
      expect(getCase02DebriefView(previewed)?.previewView?.choice).toBe(alt);

      const cleared = dispatchCase02(previewed, previewCase02DebriefChoice(null)).state;
      expect(getCase02DebriefView(cleared)?.previewChoice).toBeNull();
    },
  );

  it('progresses hints through AREA, HYPOTHESIS_QUESTION, HYPOTHESIS_GUIDE, and RECONSTRUCT_POINTER', () => {
    const act1 = runActions(bootEngine(), [selectCase02(), acceptCase02()]).state;
    const h1 = dispatchCase02(act1, requestCase02Hint()).state;
    expect(getCase02CurrentHint(h1)).toEqual({
      tier: 'AREA',
      object: 'OBJ_01',
      textKey: 'case02.hint.area.OBJ_01',
    });

    // Checking notebook clears OBJ_01 area hint
    const afterNb = dispatchCase02(h1, checkNotebookEntry()).state;
    expect(getCase02CurrentHint(afterNb)).toBeNull();

    // Collect all evidence, open board, ask hint -> H1 question
    const allEv = collectAllEvidence(afterNb).state;
    const board = dispatchCase02(allEv, openCase02Board()).state;
    const hQ = dispatchCase02(board, requestCase02Hint()).state;
    expect(getCase02CurrentHint(hQ)).toEqual({
      tier: 'HYPOTHESIS_QUESTION',
      hypothesisId: 'H1',
      textKey: 'case02.hint.question.H1',
    });

    // Two wrong attempts escalate to HYPOTHESIS_GUIDE
    const twoWrong = runActions(hQ, [
      submitHypothesis({ hypothesisId: 'H1', verdict: 'SUPPORTED', evidenceIds: ['E1', 'E2'] }),
      submitHypothesis({ hypothesisId: 'H1', verdict: 'INSUFFICIENT', evidenceIds: ['E1', 'E2'] }),
      requestCase02Hint(),
    ]).state;
    expect(getCase02CurrentHint(twoWrong)).toEqual({
      tier: 'HYPOTHESIS_GUIDE',
      hypothesisId: 'H1',
      evidenceIds: ['E1', 'E2'],
      verdict: 'REFUTED',
      textKey: 'case02.hint.guide.H1',
    });

    // Solved board gives RECONSTRUCT_POINTER
    const solved = solvedBoard();
    const hRec = dispatchCase02(solved, requestCase02Hint()).state;
    expect(getCase02CurrentHint(hRec)).toEqual({
      tier: 'RECONSTRUCT_POINTER',
      textKey: 'case02.hint.reconstruct',
    });
  });

  it('handles pause confirmation, restart, exit to board, and store subscriptions', () => {
    const store = createCase02Store(bootEngine());
    let stateNotifications = 0;
    const seenEvents: Case02Event[] = [];
    store.subscribe(() => {
      stateNotifications += 1;
    });
    store.subscribeEvents((event) => {
      seenEvents.push(event);
    });

    store.dispatch(selectCase02());
    store.dispatch(acceptCase02());
    store.dispatch(inspectSavedAlertTab());
    expect(seenEvents).toHaveLength(1);
    expect(stateNotifications).toBe(3);

    // No-op does not notify
    store.dispatch(inspectSavedAlertTab());
    expect(stateNotifications).toBe(3);

    // Request restart blocks gameplay actions until confirmed or cancelled
    store.dispatch(requestCase02Restart());
    expect(getCase02RestartConfirmation(store.getState())).toBe(true);
    store.dispatch(inspectInvoices());
    expect(getCase02CollectedEvidence(store.getState())).toEqual(['E1']);

    store.dispatch(cancelCase02Restart());
    expect(getCase02RestartConfirmation(store.getState())).toBe(false);

    store.dispatch(setCase02Language('EN'));
    store.dispatch(setCase02ReduceEffects(true));
    store.dispatch(requestCase02Restart());
    store.dispatch(confirmCase02Restart());
    expect(getCase02LifecyclePhase(store.getState())).toBe('CASE_BRIEFING');
    expect(getCase02RunId(store.getState())).toBe(1001);
    expect(getCase02CollectedEvidence(store.getState())).toEqual([]);
    expect(getCase02Preferences(store.getState())).toEqual({
      language: 'EN',
      reduceEffects: true,
      case02Finished: false,
    });

    // Exit from briefing back to IDLE
    store.dispatch(exitCase02ToBoard());
    expect(getCase02LifecyclePhase(store.getState())).toBe('IDLE');
    expect(getCase02EnginePhase(store.getState())).toBe('CASE_SELECT');
    expect(getCase02RunId(store.getState())).toBe(1002);

    // Play again from ACT4
    const finished = runActions(store.getState(), [
      selectCase02(),
      acceptCase02(),
      checkNotebookEntry(),
      checkOutgoingCall(),
      inspectInvoices(),
      inspectSessionLog(),
      inspectSavedAlertTab(),
      compareSecurityAndGuide(),
      tracePublicArticles(),
      checkSameNameBusiness(),
      openCase02Board(),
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
      pressCase02Reconstruct(),
      advanceCase02Act3(),
      advanceCase02Act3(),
      chooseCase02Pov('CALL_EMILY'),
      proceedToCase02Debrief(),
    ]).state;
    const restarted = dispatchCase02(finished, restartCase02PlayAgain()).state;
    expect(getCase02LifecyclePhase(restarted)).toBe('CASE_BRIEFING');
    expect(getCase02Preferences(restarted).case02Finished).toBe(true);
    expect(getCase02RunId(restarted)).toBe(1003);
    expect(closeCase02Board()).toEqual({ type: 'CLOSE_CASE02_BOARD' });
  });
});
