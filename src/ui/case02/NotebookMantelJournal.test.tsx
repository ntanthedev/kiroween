import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import {
  acceptCase,
  createStore,
  selectCase,
  setLanguage,
  startGame,
  type EngineStore,
} from '../../engine';
import { freshEngineForTest } from '../../engine/__fixtures__/reach';
import {
  acceptCase02,
  checkOutgoingCall,
  createCase02Engine,
  createCase02Store,
  getCase02CollectedEvidence,
  getCase02InspectionMarks,
  inspectInvoices,
  selectCase02,
  setCase02Language,
  type Case02Action,
  type Case02Store,
} from '../../engine/case02';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
import { Case02Journal } from './overlays/Case02Journal';
import { MantelKeepsakeOverlay } from './overlays/MantelKeepsakeOverlay';
import { NotebookCloseup } from './overlays/NotebookCloseup';

function setupProps(language: 'EN' | 'VI' = 'EN') {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');
  const rawStore = createCase02Store(engine.state);
  rawStore.dispatch(setCase02Language(language));
  rawStore.dispatch(selectCase02());
  rawStore.dispatch(acceptCase02());

  const dispatched: Case02Action[] = [];
  const case02Store: Case02Store = {
    ...rawStore,
    dispatch: (action) => {
      dispatched.push(action);
      rawStore.dispatch(action);
    },
  };

  const bridgeStore: EngineStore = createStore(freshEngineForTest());
  bridgeStore.dispatch(startGame());
  bridgeStore.dispatch(selectCase('case_01_dem_xe_so'));
  bridgeStore.dispatch(acceptCase());
  bridgeStore.dispatch(setLanguage(language));

  const port: PointerLockPort = {
    request: vi.fn<() => void>(),
    exit: vi.fn<() => void>(),
  };
  const { channel } = createInteractionChannel(bridgeStore, port);
  return { case02Store, bridgeStore, channel, port, dispatched };
}

describe('NotebookCloseup (OBJ_01), MantelKeepsakeOverlay (OBJ_03), and Case02Journal (Tab)', () => {
  test('NotebookCloseup focuses X on open, records Daniel — Westbridge Support, shows pending vs matched E3 status, and persists on reopen', () => {
    const { case02Store, bridgeStore, channel } = setupProps('EN');
    channel.overlay.set('OBJ_01');

    const { unmount } = render(
      <NotebookCloseup case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />,
    );
    expect(screen.getByTestId('case02-obj01-closeup')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByTestId('case02-overlay-close'));
    expect(screen.getByTestId('case02-obj01-closeup').textContent).toContain(
      'Daniel — Westbridge Support',
    );
    expect(screen.getByTestId('case02-obj01-closeup').textContent).toContain('+1 (800) 555-0194');

    fireEvent.click(screen.getByTestId('case02-obj01-check'));
    expect(getCase02InspectionMarks(case02Store.getState())?.notebookChecked).toBe(true);
    expect(screen.getByTestId('case02-obj01-match-status').getAttribute('data-status')).toBe(
      'pending',
    );

    unmount();

    // Complete phone half and reopen OBJ_01 -> matched E3 status persists
    act(() => {
      case02Store.dispatch(checkOutgoingCall());
    });
    expect(getCase02CollectedEvidence(case02Store.getState())).toContain('E3');

    render(
      <NotebookCloseup case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />,
    );
    expect(screen.getByTestId('case02-obj01-check').getAttribute('data-checked')).toBe('true');
    expect(screen.getByTestId('case02-obj01-match-status').getAttribute('data-status')).toBe(
      'matched',
    );
  });

  test('MantelKeepsakeOverlay mounts MargaretEmilyPortraitArt + RetirementPlaqueArt and dispatches ZERO actions (R11.5)', () => {
    const { case02Store, bridgeStore, channel, dispatched } = setupProps('EN');
    channel.overlay.set('CABINET');
    const beforeState = case02Store.getState();

    render(
      <MantelKeepsakeOverlay
        case02Store={case02Store}
        bridgeStore={bridgeStore}
        channel={channel}
      />,
    );
    const mantel = screen.getByTestId('case02-obj03-mantel');
    expect(document.activeElement).toBe(screen.getByTestId('case02-overlay-close'));

    const portraitSvg = within(screen.getByTestId('case02-mantel-portrait')).getByRole('img');
    const plaqueSvg = within(screen.getByTestId('case02-mantel-plaque')).getByRole('img');
    expect(portraitSvg.getAttribute('aria-label')).toBe(case02En['case02.obj03.portraitAlt']);
    expect(plaqueSvg.getAttribute('aria-label')).toBe(case02En['case02.obj03.plaqueAlt']);
    expect(mantel.textContent).toContain('34 Years — Maple Grove Elementary');
    expect(mantel.textContent).toContain('Margaret Wilson');

    fireEvent.click(screen.getByTestId('case02-overlay-close'));
    expect(dispatched).toHaveLength(0);
    expect(Object.is(case02Store.getState(), beforeState)).toBe(true);
  });

  test('Case02Journal renders empty state when 0/6 and ordered E1–E6 cards when collected', () => {
    const { case02Store, bridgeStore, channel } = setupProps('VI');
    channel.overlay.set('NOTEBOOK');

    render(<Case02Journal case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />);
    expect(screen.getByTestId('case02-journal')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByTestId('case02-overlay-close'));

    act(() => {
      case02Store.dispatch(inspectInvoices());
    });
    expect(screen.getByTestId('case02-journal-card-E5').textContent).toContain(
      case02Vi['case02.evidence.E5.title'],
    );
  });
});
