// Feature: case-02-investigation-study, Property 14: `Case02Board` `H3 + SUPPORTED` non-punitive preservation
//
// **Validates: Requirements 9.6, 14.4, 14.5**

import { fc, test } from '@fast-check/vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect } from 'vitest';
import {
  CASE02_EVIDENCE_IDS,
  checkNotebookEntry,
  checkOutgoingCall,
  checkSameNameBusiness,
  compareSecurityAndGuide,
  createCase02Store,
  flagE1DomAnomaly,
  getCase02BoardView,
  getCase02CollectedEvidence,
  getCase02SolvedHypotheses,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  openCase02Board,
  setCase02Language,
  setCase02ReduceEffects,
  submitHypothesis,
  tracePublicArticles,
  type Case02Action,
  type Case02Event,
  type Case02EvidenceId,
} from '../../../engine/case02';
import { reachCase02Act1 } from '../../../engine/case02/__fixtures__/reach';
import { Case02Board } from '../Case02Board';

const BASE_CASE02_ACT1 = reachCase02Act1();

const ACTIONS_FOR_EVIDENCE: Readonly<Record<Case02EvidenceId, readonly Case02Action[]>> = {
  E1: [
    inspectSavedAlertTab(),
    flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN'),
    flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP'),
  ],
  E2: [compareSecurityAndGuide()],
  E3: [checkNotebookEntry(), checkOutgoingCall()],
  E4: [inspectSessionLog()],
  E5: [inspectInvoices()],
  E6: [tracePublicArticles(), checkSameNameBusiness()],
};

function byTestId(root: HTMLElement, id: string): HTMLElement {
  const el = root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (el === null) throw new Error(`Missing [data-testid="${id}"]`);
  return el;
}

afterEach(() => {
  cleanup();
});

describe('Property 14: Case02Board H3 + SUPPORTED non-punitive preservation', () => {
  test.prop(
    [
      fc.subarray([...CASE02_EVIDENCE_IDS], { minLength: 0, maxLength: 6 }),
      fc.boolean(),
      fc.boolean(),
      fc.constantFrom('EN' as const, 'VI' as const),
      fc.boolean(),
      fc.subarray([...CASE02_EVIDENCE_IDS], { minLength: 0, maxLength: 6 }),
      fc.integer({ min: 1, max: 3 }),
    ],
    { numRuns: 100 },
  )(
    'submitting H3 + SUPPORTED shows single-source callout, preserves collectedEvidence and solvedHypotheses, and emits C2_SCARE_05 once',
    (
      evidenceSubset,
      solveH1First,
      solveH2First,
      language,
      reduceEffects,
      pickedOnBoard,
      repeatCount,
    ) => {
      const store = createCase02Store(BASE_CASE02_ACT1);
      store.dispatch(setCase02Language(language));
      store.dispatch(setCase02ReduceEffects(reduceEffects));

      const needed = new Set<Case02EvidenceId>(evidenceSubset);
      if (solveH1First) {
        needed.add('E1');
        needed.add('E2');
      }
      if (solveH2First) {
        needed.add('E3');
        needed.add('E4');
      }

      for (const id of CASE02_EVIDENCE_IDS) {
        if (needed.has(id)) {
          for (const action of ACTIONS_FOR_EVIDENCE[id]) {
            store.dispatch(action);
          }
        }
      }

      store.dispatch(openCase02Board());
      if (solveH1First) {
        store.dispatch(
          submitHypothesis({ hypothesisId: 'H1', verdict: 'REFUTED', evidenceIds: ['E1', 'E2'] }),
        );
      }
      if (solveH2First) {
        store.dispatch(
          submitHypothesis({
            hypothesisId: 'H2',
            verdict: 'SUPPORTED',
            evidenceIds: ['E3', 'E4'],
            chronology: ['E3', 'E4'],
          }),
        );
      }

      const beforeEvidence = [...getCase02CollectedEvidence(store.getState())];
      const beforeSolved = [...getCase02SolvedHypotheses(store.getState())];

      const scare05Events: Case02Event[] = [];
      store.subscribeEvents((ev) => {
        if (ev.kind === 'C2_SCARE' && ev.scare === 'C2_SCARE_05') {
          scare05Events.push(ev);
        }
      });

      const { container, unmount } = render(<Case02Board case02Store={store} />);
      try {
        fireEvent.click(byTestId(container, 'case02-hypothesis-H3'));

        for (const evId of pickedOnBoard) {
          if (needed.has(evId)) {
            fireEvent.click(byTestId(container, `case02-evidence-${evId}`));
          }
        }

        for (let i = 0; i < repeatCount; i += 1) {
          if (i > 0) {
            fireEvent.click(byTestId(container, 'case02-h3-dismiss'));
          }
          fireEvent.click(byTestId(container, 'case02-verdict-SUPPORTED'));
          fireEvent.click(byTestId(container, 'case02-board-submit'));

          expect(getCase02BoardView(store.getState())?.h3SingleSourceCalloutVisible).toBe(true);
          const calloutText = byTestId(container, 'case02-h3-callout-text').textContent ?? '';
          expect(calloutText).toContain(
            language === 'VI' ? 'Theo thông báo' : 'According to the announcement',
          );
          expect(
            byTestId(container, 'case02-yarn-h3-snapped').getAttribute('data-snapped'),
          ).toBe('true');
          expect(getCase02CollectedEvidence(store.getState())).toEqual(beforeEvidence);
          expect(getCase02SolvedHypotheses(store.getState())).toEqual(beforeSolved);
        }

        expect(scare05Events).toHaveLength(1);
      } finally {
        unmount();
      }
    },
    30_000,
  );
});
