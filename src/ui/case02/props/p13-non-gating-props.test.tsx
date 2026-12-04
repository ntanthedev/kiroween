// Feature: case-02-investigation-study, Property 13: Non-gating `OBJ_03` Mantel and context-app state invariance
//
// **Validates: Requirements 11.5, 12.1**

import { fc, test } from '@fast-check/vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect } from 'vitest';
import { createCase02BridgeStore } from '../../../app/case02Bridge';
import { createStore } from '../../../engine';
import { reachAct1 } from '../../../engine/__fixtures__/reach';
import {
  createCase02Store,
  setCase02Language,
  setCase02ReduceEffects,
  type Case02Action,
  type Case02Event,
  type Case02Store,
} from '../../../engine/case02';
import {
  ALL_EVIDENCE_ACTIONS,
  reachCase02Act1,
  runCase02Actions,
} from '../../../engine/case02/__fixtures__/reach';
import { createInteractionChannel } from '../../../interaction/channel';
import { Case02OverlayLayer } from '../Case02OverlayLayer';

const BASE_CASE01_ACT1 = reachAct1();
const BASE_CASE02_ACT1 = reachCase02Act1();

type NonGatingStep =
  | 'openMantelAndCloseX'
  | 'openComputerPlanner'
  | 'openComputerMail'
  | 'openComputerMinimize';

const NON_GATING_STEPS: readonly NonGatingStep[] = [
  'openMantelAndCloseX',
  'openComputerPlanner',
  'openComputerMail',
  'openComputerMinimize',
];

function byTestId(root: HTMLElement, id: string): HTMLElement {
  const el = root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (el === null) throw new Error(`Missing [data-testid="${id}"]`);
  return el;
}

afterEach(() => {
  cleanup();
});

describe('Property 13: Non-gating OBJ_03 Mantel and context-app state invariance', () => {
  test.prop(
    [
      fc.integer({ min: 0, max: ALL_EVIDENCE_ACTIONS.length }),
      fc.constantFrom('EN' as const, 'VI' as const),
      fc.boolean(),
      fc.array(fc.constantFrom(...NON_GATING_STEPS), { minLength: 1, maxLength: 6 }),
    ],
    { numRuns: 100 },
  )(
    'interacting with MantelKeepsakeOverlay (OBJ_03) and MargaretComputer planner/mail context apps dispatches zero actions and mutates zero engine state',
    (evidencePrefix, language, reduceEffects, steps) => {
      const startState = runCase02Actions(
        BASE_CASE02_ACT1,
        ALL_EVIDENCE_ACTIONS.slice(0, evidencePrefix),
      ).state;

      const case01Store = createStore(BASE_CASE01_ACT1);
      const rawStore = createCase02Store(startState);
      rawStore.dispatch(setCase02Language(language));
      rawStore.dispatch(setCase02ReduceEffects(reduceEffects));

      const dispatched: Case02Action[] = [];
      const emitted: Case02Event[] = [];
      rawStore.subscribeEvents((ev) => emitted.push(ev));

      const spiedStore: Case02Store = {
        ...rawStore,
        dispatch: (action) => {
          dispatched.push(action);
          rawStore.dispatch(action);
        },
      };

      const bridgeStore = createCase02BridgeStore(case01Store, spiedStore);
      const { channel } = createInteractionChannel(bridgeStore);
      const beforeState = spiedStore.getState();

      const { container, unmount } = render(
        <Case02OverlayLayer
          case02Store={spiedStore}
          bridgeStore={bridgeStore}
          channel={channel}
        />,
      );

      try {
        for (const step of steps) {
          if (step === 'openMantelAndCloseX') {
            act(() => {
              channel.overlay.set('CABINET');
            });
            expect(byTestId(container, 'case02-obj03-mantel')).toBeTruthy();
            fireEvent.click(byTestId(container, 'case02-overlay-close'));
            expect(channel.overlay.get()).toBeNull();
          } else if (step === 'openComputerPlanner') {
            act(() => {
              channel.overlay.set('LAPTOP');
            });
            fireEvent.click(byTestId(container, 'case02-app-planner'));
            expect(byTestId(container, 'case02-context-planner')).toBeTruthy();
            fireEvent.click(byTestId(container, 'case02-computer-close'));
          } else if (step === 'openComputerMail') {
            act(() => {
              channel.overlay.set('LAPTOP');
            });
            fireEvent.click(byTestId(container, 'case02-taskbar-mail'));
            expect(byTestId(container, 'case02-context-mail')).toBeTruthy();
            fireEvent.click(byTestId(container, 'case02-computer-close'));
          } else {
            act(() => {
              channel.overlay.set('LAPTOP');
            });
            fireEvent.click(byTestId(container, 'case02-app-planner'));
            fireEvent.click(byTestId(container, 'case02-window-minimize'));
            expect(byTestId(container, 'case02-computer-desktop-view')).toBeTruthy();
            fireEvent.click(byTestId(container, 'case02-computer-close'));
          }
        }

        expect(dispatched).toEqual([]);
        expect(emitted).toEqual([]);
        expect(Object.is(spiedStore.getState(), beforeState)).toBe(true);
      } finally {
        unmount();
      }
    },
    30_000,
  );
});
