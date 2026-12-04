// Feature: case-02-investigation-study, Property 12: Multi-tool sub-inspection persistence across overlay close/reopen (`getCase02InspectionMarks`)
//
// **Validates: Requirements 3.1, 11.2, 11.4, 12.3–12.7, 13.3, 13.4**

import { fc, test } from '@fast-check/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect } from 'vitest';
import { createCase02BridgeStore } from '../../../app/case02Bridge';
import { createStore } from '../../../engine';
import { reachAct1 } from '../../../engine/__fixtures__/reach';
import {
  checkNotebookEntry,
  checkOfficialSupportGuide,
  checkOsSecurityLog,
  checkOutgoingCall,
  checkSameNameBusiness,
  createCase02Store,
  flagE1DomAnomaly,
  getCase02InspectionMarks,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  setCase02Language,
  tracePublicArticles,
  type Case02Action,
} from '../../../engine/case02';
import { reachCase02Act1 } from '../../../engine/case02/__fixtures__/reach';
import { createInteractionChannel, type OverlayKind } from '../../../interaction/channel';
import { Case02OverlayLayer } from '../Case02OverlayLayer';

const BASE_CASE01_ACT1 = reachAct1();
const BASE_CASE02_ACT1 = reachCase02Act1();

const SUB_ACTIONS: readonly Case02Action[] = [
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
];

const INSPECTABLE_OVERLAYS: readonly Exclude<OverlayKind, 'CABINET' | 'NOTEBOOK'>[] = [
  'OBJ_01',
  'WASTEBASKET',
  'LAPTOP',
  'PHONE',
];

function byTestId(root: HTMLElement, id: string): HTMLElement {
  const el = root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (el === null) throw new Error(`Missing [data-testid="${id}"]`);
  return el;
}

afterEach(() => {
  cleanup();
});

describe('Property 12: Multi-tool sub-inspection persistence across overlay close/reopen', () => {
  test.prop(
    [
      fc.shuffledSubarray([...SUB_ACTIONS], { minLength: 0, maxLength: SUB_ACTIONS.length }),
      fc.constantFrom(...INSPECTABLE_OVERLAYS),
      fc.constantFrom('EN' as const, 'VI' as const),
    ],
    { numRuns: 100 },
  )(
    'closing and reopening any Case #02 overlay renders exact sub-marks from getCase02InspectionMarks with zero lost or phantom flags',
    (actions, targetOverlay, language) => {
      const case01Store = createStore(BASE_CASE01_ACT1);
      const case02Store = createCase02Store(BASE_CASE02_ACT1);
      case02Store.dispatch(setCase02Language(language));
      for (const action of actions) {
        case02Store.dispatch(action);
      }

      const bridgeStore = createCase02BridgeStore(case01Store, case02Store);
      const { channel } = createInteractionChannel(bridgeStore);

      const { container, unmount } = render(
        <Case02OverlayLayer
          case02Store={case02Store}
          bridgeStore={bridgeStore}
          channel={channel}
        />,
      );

      try {
        act(() => {
          channel.overlay.set(targetOverlay);
        });
        act(() => {
          channel.overlay.set(null);
        });
        act(() => {
          channel.overlay.set(targetOverlay);
        });

        const marks = getCase02InspectionMarks(case02Store.getState());
        expect(marks).not.toBeNull();
        if (marks === null) return;

        if (targetOverlay === 'OBJ_01') {
          expect(byTestId(container, 'case02-obj01-check').getAttribute('data-checked')).toBe(
            String(marks.notebookChecked),
          );
          if (marks.notebookChecked) {
            expect(
              byTestId(container, 'case02-obj01-match-status').getAttribute('data-status'),
            ).toBe(marks.e3Collected ? 'matched' : 'pending');
          } else {
            expect(container.querySelector('[data-testid="case02-obj01-match-status"]')).toBeNull();
          }
        } else if (targetOverlay === 'WASTEBASKET') {
          expect(byTestId(container, 'case02-obj02-verify').getAttribute('data-verified')).toBe(
            String(marks.e5InvoicesMatched),
          );
        } else if (targetOverlay === 'LAPTOP') {
          expect(byTestId(container, 'case02-e1-inspect-tab').getAttribute('data-checked')).toBe(
            String(marks.e1AlertTabOpened),
          );
          fireEvent.click(byTestId(container, 'case02-devtools-toggle'));
          expect(byTestId(container, 'case02-dom-flag-origin').getAttribute('data-flagged')).toBe(
            String(marks.e1DomFlags.includes('NEWS_ARTICLE_ORIGIN')),
          );
          expect(byTestId(container, 'case02-dom-flag-trap').getAttribute('data-flagged')).toBe(
            String(marks.e1DomFlags.includes('MODAL_ONMOUSELEAVE_TRAP')),
          );

          fireEvent.click(byTestId(container, 'case02-browser-tab-guide'));
          expect(byTestId(container, 'case02-e2-check-guide').getAttribute('data-checked')).toBe(
            String(marks.e2GuideChecked),
          );

          fireEvent.click(byTestId(container, 'case02-app-comparator'));
          expect(byTestId(container, 'case02-e2-check-security').getAttribute('data-checked')).toBe(
            String(marks.e2SecurityCompared),
          );
          expect(
            byTestId(container, 'case02-e4-inspect-session').getAttribute('data-checked'),
          ).toBe(String(marks.e4SessionInspected));

          fireEvent.click(byTestId(container, 'case02-app-tracer'));
          expect(byTestId(container, 'case02-e6-trace-articles').getAttribute('data-checked')).toBe(
            String(marks.articleSourceTraced),
          );
          expect(byTestId(container, 'case02-e6-check-business').getAttribute('data-checked')).toBe(
            String(marks.sameNameChecked),
          );
        } else {
          expect(byTestId(container, 'case02-phone').getAttribute('data-call-checked')).toBe(
            String(marks.callLogChecked),
          );
          expect(byTestId(container, 'case02-phone').getAttribute('data-e3-matched')).toBe(
            String(marks.e3Collected),
          );
          fireEvent.click(byTestId(container, 'case02-phone-app-recents'));
          expect(byTestId(container, 'case02-obj05-check-call').getAttribute('data-checked')).toBe(
            String(marks.callLogChecked),
          );
        }
      } finally {
        unmount();
      }
    },
    30_000,
  );
});
