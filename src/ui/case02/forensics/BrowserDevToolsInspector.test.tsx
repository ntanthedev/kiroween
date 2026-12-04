import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { case02, validateCase02Data } from '../../../cases';
import {
  acceptCase02,
  createCase02Engine,
  createCase02Store,
  getCase02CollectedEvidence,
  getCase02InspectionMarks,
  selectCase02,
  setCase02Language,
  type Case02Action,
  type Case02Event,
  type Case02Store,
} from '../../../engine/case02';
import { case02En } from '../../../locales/case02.en';
import { case02Vi } from '../../../locales/case02.vi';
import { BrowserDevToolsInspector } from './BrowserDevToolsInspector';

function setupInspector(language: 'EN' | 'VI' = 'EN') {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');
  const rawStore = createCase02Store(engine.state);
  rawStore.dispatch(setCase02Language(language));
  rawStore.dispatch(selectCase02());
  rawStore.dispatch(acceptCase02());

  const actions: Case02Action[] = [];
  const events: Case02Event[] = [];
  rawStore.subscribeEvents((ev) => events.push(ev));

  const store: Case02Store = {
    ...rawStore,
    dispatch: (action) => {
      actions.push(action);
      rawStore.dispatch(action);
    },
  };
  return { store, actions, events };
}

describe('BrowserDevToolsInspector (OBJ_04 E1 & Official Support Guide, R12.3, R12.4, C2A/3.2)', () => {
  test('renders Simulated Dossier badge & OhioDigestPhotoArt, opens DevTools via F12, ignores inert DOM lines, emits C2_SCARE_01 on first DOM flag, and collects E1', () => {
    const { store, actions, events } = setupInspector('EN');
    const { unmount } = render(<BrowserDevToolsInspector case02Store={store} />);

    expect(screen.getByTestId('simulated-dossier-badge').textContent).toBe(
      'Simulated dossier material',
    );
    const photoSvg = within(screen.getByTestId('case02-digest-photo')).getByRole('img');
    expect(photoSvg.getAttribute('aria-label')).toBe(case02En['case02.obj04.digestPhotoAlt']);
    expect(screen.getByTestId('case02-alert-modal').textContent).toContain('+1 (800) 555-0194');

    // F12 opens DevTools pane
    expect(screen.queryByTestId('case02-devtools-pane')).toBeNull();
    fireEvent.keyDown(window, { key: 'F12', code: 'F12' });
    expect(screen.getByTestId('case02-devtools-pane')).toBeTruthy();

    // Inert DOM lines dispatch nothing
    fireEvent.click(screen.getByTestId('case02-dom-inert-line'));
    expect(actions).toHaveLength(0);

    // First DOM anomaly emits C2_SCARE_01
    fireEvent.click(screen.getByTestId('case02-dom-flag-origin'));
    expect(events.some((e) => e.kind === 'C2_SCARE' && e.scare === 'C2_SCARE_01')).toBe(true);
    expect(getCase02CollectedEvidence(store.getState())).toEqual([]);

    // Second DOM anomaly + Inspect Tab completes E1
    fireEvent.click(screen.getByTestId('case02-dom-flag-trap'));
    fireEvent.click(screen.getByTestId('case02-e1-inspect-tab'));
    expect(getCase02CollectedEvidence(store.getState())).toEqual(['E1']);

    // Tab 2 checks Official OS Support Guide
    fireEvent.click(screen.getByTestId('case02-browser-tab-guide'));
    expect(screen.getByTestId('simulated-dossier-badge').textContent).toBe(
      'Simulated dossier material',
    );
    fireEvent.click(screen.getByTestId('case02-e2-check-guide'));
    expect(getCase02InspectionMarks(store.getState())?.e2GuideChecked).toBe(true);

    unmount();

    // Reopen restores recorded flags
    render(<BrowserDevToolsInspector case02Store={store} />);
    expect(screen.getByTestId('case02-e1-inspect-tab').getAttribute('data-checked')).toBe('true');
    fireEvent.click(screen.getByTestId('case02-devtools-toggle'));
    expect(screen.getByTestId('case02-dom-flag-origin').getAttribute('data-flagged')).toBe('true');
    expect(screen.getByTestId('case02-dom-flag-trap').getAttribute('data-flagged')).toBe('true');
  });
});
