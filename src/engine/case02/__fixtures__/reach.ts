// Deterministic state builders and action helpers for Case #02 tests & properties.
import { case02, case02Locales, validateCase02Data } from '../../../cases';
import {
  acceptCase02,
  advanceCase02Act3,
  checkNotebookEntry,
  checkOfficialSupportGuide,
  checkOsSecurityLog,
  checkOutgoingCall,
  checkSameNameBusiness,
  chooseCase02Pov,
  createCase02Engine,
  dismissH3Callout,
  dispatchCase02,
  flagE1DomAnomaly,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  openCase02Board,
  pressCase02Reconstruct,
  proceedToCase02Debrief,
  reportCase02DecisionPresented,
  requestCase02Hint,
  selectCase02,
  setCase02Language,
  setCase02ReduceEffects,
  submitHypothesis,
  tracePublicArticles,
  type Case02Action,
  type Case02Event,
  type Case02HypothesisId,
  type Case02Language,
  type Case02PovChoice,
  type Case02State,
} from '../index';

export type Case02StepRecord = {
  readonly action: Case02Action;
  readonly prev: Case02State;
  readonly next: Case02State;
  readonly events: readonly Case02Event[];
};

export function bootCase02Engine(prefs?: {
  readonly language?: Case02Language;
  readonly reduceEffects?: boolean;
}): Case02State {
  const created = createCase02Engine(validateCase02Data(case02, case02Locales));
  if (!created.ok) {
    throw new Error(`Expected valid canonical case02: ${JSON.stringify(created.error)}`);
  }
  let state = created.state;
  if (prefs?.language !== undefined) {
    state = dispatchCase02(state, setCase02Language(prefs.language)).state;
  }
  if (prefs?.reduceEffects !== undefined) {
    state = dispatchCase02(state, setCase02ReduceEffects(prefs.reduceEffects)).state;
  }
  return state;
}

export function runCase02Actions(
  start: Case02State,
  actions: readonly Case02Action[],
): {
  readonly state: Case02State;
  readonly events: Case02Event[];
  readonly history: Case02StepRecord[];
} {
  let state = start;
  const events: Case02Event[] = [];
  const history: Case02StepRecord[] = [];
  for (const action of actions) {
    const prev = state;
    const out = dispatchCase02(prev, action);
    state = out.state;
    events.push(...out.events);
    history.push({ action, prev, next: state, events: out.events });
  }
  return { state, events, history };
}

export const ALL_EVIDENCE_ACTIONS: readonly Case02Action[] = Object.freeze([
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

export function solveHypothesisAction(hypothesisId: Case02HypothesisId): Case02Action {
  switch (hypothesisId) {
    case 'H1':
      return submitHypothesis({
        hypothesisId: 'H1',
        verdict: 'REFUTED',
        evidenceIds: ['E1', 'E2'],
      });
    case 'H2':
      return submitHypothesis({
        hypothesisId: 'H2',
        verdict: 'SUPPORTED',
        evidenceIds: ['E3', 'E4'],
        chronology: ['E3', 'E4'],
      });
    case 'H3':
      return submitHypothesis({
        hypothesisId: 'H3',
        verdict: 'INSUFFICIENT',
        evidenceIds: ['E5', 'E6'],
      });
  }
}

export function reachCase02Briefing(): Case02State {
  return dispatchCase02(bootCase02Engine(), selectCase02()).state;
}

export function reachCase02Act1(): Case02State {
  return runCase02Actions(bootCase02Engine(), [selectCase02(), acceptCase02()]).state;
}

export function reachCase02AllEvidence(): Case02State {
  return runCase02Actions(reachCase02Act1(), ALL_EVIDENCE_ACTIONS).state;
}

export function reachCase02Act2AllEvidence(): Case02State {
  return dispatchCase02(reachCase02AllEvidence(), openCase02Board()).state;
}

export function reachCase02Act2Solved(
  order: readonly [Case02HypothesisId, Case02HypothesisId, Case02HypothesisId] = [
    'H1',
    'H2',
    'H3',
  ],
): Case02State {
  return runCase02Actions(reachCase02Act2AllEvidence(), order.map(solveHypothesisAction)).state;
}

export function reachCase02Act3Beat1(): Case02State {
  return dispatchCase02(reachCase02Act2Solved(), pressCase02Reconstruct()).state;
}

export function reachCase02Act3Decision(presented = false): Case02State {
  const actions: Case02Action[] = [advanceCase02Act3(), advanceCase02Act3()];
  if (presented) actions.push(reportCase02DecisionPresented());
  return runCase02Actions(reachCase02Act3Beat1(), actions).state;
}

export function reachCase02Act3Outcome(choice: Case02PovChoice = 'BOOKMARKED_SUPPORT'): Case02State {
  return dispatchCase02(reachCase02Act3Decision(true), chooseCase02Pov(choice)).state;
}

export type ReachCase02Act4Options = {
  readonly choice?: Case02PovChoice;
  readonly h1Wrong?: number;
  readonly h2Reversed?: boolean;
  readonly h2Wrong?: number;
  readonly h3SupportedTrap?: boolean;
  readonly h3Wrong?: number;
  readonly hintsInAct1?: number;
  readonly hintsInAct2?: number;
};

export function reachCase02Act4(options: ReachCase02Act4Options = {}): Case02State {
  const choice = options.choice ?? 'BOOKMARKED_SUPPORT';
  const h1Wrong = options.h1Wrong ?? 0;
  const h2Reversed = options.h2Reversed ?? false;
  const h2Wrong = options.h2Wrong ?? 0;
  const h3SupportedTrap = options.h3SupportedTrap ?? false;
  const h3Wrong = options.h3Wrong ?? 0;
  const hintsInAct1 = options.hintsInAct1 ?? 0;
  const hintsInAct2 = options.hintsInAct2 ?? 0;

  const actions: Case02Action[] = [selectCase02(), acceptCase02()];
  for (let i = 0; i < hintsInAct1; i += 1) actions.push(requestCase02Hint());
  actions.push(...ALL_EVIDENCE_ACTIONS, openCase02Board());

  for (let i = 0; i < h1Wrong; i += 1) {
    actions.push(
      submitHypothesis({
        hypothesisId: 'H1',
        verdict: 'SUPPORTED',
        evidenceIds: ['E1', 'E2'],
      }),
    );
  }

  if (h2Reversed) {
    actions.push(
      submitHypothesis({
        hypothesisId: 'H2',
        verdict: 'SUPPORTED',
        evidenceIds: ['E3', 'E4'],
        chronology: ['E4', 'E3'],
      }),
    );
  }
  for (let i = 0; i < h2Wrong; i += 1) {
    actions.push(
      submitHypothesis({
        hypothesisId: 'H2',
        verdict: 'REFUTED',
        evidenceIds: ['E3', 'E4'],
      }),
    );
  }

  if (h3SupportedTrap) {
    actions.push(
      submitHypothesis({
        hypothesisId: 'H3',
        verdict: 'SUPPORTED',
        evidenceIds: ['E5', 'E6'],
      }),
      dismissH3Callout(),
    );
  }
  for (let i = 0; i < h3Wrong; i += 1) {
    actions.push(
      submitHypothesis({
        hypothesisId: 'H3',
        verdict: 'REFUTED',
        evidenceIds: ['E5', 'E6'],
      }),
    );
  }

  for (let i = 0; i < hintsInAct2; i += 1) actions.push(requestCase02Hint());

  actions.push(
    solveHypothesisAction('H1'),
    solveHypothesisAction('H2'),
    solveHypothesisAction('H3'),
    pressCase02Reconstruct(),
    advanceCase02Act3(),
    advanceCase02Act3(),
    reportCase02DecisionPresented(),
    chooseCase02Pov(choice),
    proceedToCase02Debrief(),
  );

  return runCase02Actions(bootCase02Engine(), actions).state;
}
