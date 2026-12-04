import { fireEvent, render, screen } from '@testing-library/react';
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
  createCase02Engine,
  createCase02Store,
  getCase02CollectedEvidence,
  getCase02InspectionMarks,
  selectCase02,
  setCase02Language,
  type Case02Action,
  type Case02Event,
  type Case02Store,
} from '../../engine/case02';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
import { InvoicesOverlay } from './overlays/InvoicesOverlay';

function setupLighttable(language: 'EN' | 'VI' = 'EN') {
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

  const case02Store: Case02Store = {
    ...rawStore,
    dispatch: (action) => {
      actions.push(action);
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
  return { case02Store, bridgeStore, channel, actions, events };
}

describe('DocumentForensicsLighttable & InvoicesOverlay (OBJ_02, R11.3, R11.4, R16.3)', () => {
  test('displays Simulated Dossier badge, $24,000 (19:31) + $24,500 (19:39) = $48,500 USD wires, collects E5 + C2_SCARE_04, and persists on reopen', () => {
    const { case02Store, bridgeStore, channel, actions, events } = setupLighttable('EN');
    channel.overlay.set('WASTEBASKET');

    const { unmount } = render(
      <InvoicesOverlay case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />,
    );
    expect(document.activeElement).toBe(screen.getByTestId('case02-overlay-close'));
    const lighttable = screen.getByTestId('case02-obj02-lighttable');
    expect(screen.getByTestId('simulated-dossier-badge').textContent).toBe(
      'Simulated dossier material',
    );
    expect(lighttable.textContent).toContain('Westbridge Support');
    expect(lighttable.textContent).toContain('19:31');
    expect(lighttable.textContent).toContain('$24,000');
    expect(lighttable.textContent).toContain('19:39');
    expect(lighttable.textContent).toContain('$24,500');
    expect(lighttable.textContent).toContain('$48,500');

    // Display-only focus buttons mutate zero engine state
    fireEvent.click(screen.getByTestId('case02-lighttable-mode-wires'));
    expect(lighttable.getAttribute('data-focus')).toBe('wires');
    expect(actions).toHaveLength(0);

    // Verify dispatches inspectInvoices() -> collects E5 + emits C2_SCARE_04
    fireEvent.click(screen.getByTestId('case02-obj02-verify'));
    expect(getCase02CollectedEvidence(case02Store.getState())).toEqual(['E5']);
    expect(getCase02InspectionMarks(case02Store.getState())?.e5InvoicesMatched).toBe(true);
    expect(events.some((e) => e.kind === 'C2_SCARE' && e.scare === 'C2_SCARE_04')).toBe(true);

    unmount();

    // Reopen restores verified state
    render(
      <InvoicesOverlay case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />,
    );
    expect(screen.getByTestId('case02-obj02-verify').getAttribute('data-verified')).toBe('true');
    expect(screen.getByTestId('case02-obj02-verified-badge')).toBeTruthy();
  });
});
