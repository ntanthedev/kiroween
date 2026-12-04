import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { case02, validateCase02Data } from '../../../cases';
import {
  acceptCase02,
  checkOfficialSupportGuide,
  createCase02Engine,
  createCase02Store,
  getCase02CollectedEvidence,
  selectCase02,
  setCase02Language,
  setCase02ReduceEffects,
  type Case02Store,
} from '../../../engine/case02';
import { case02En } from '../../../locales/case02.en';
import { case02Vi } from '../../../locales/case02.vi';
import {
  CASE02_PRIVACY_CURTAIN_FULL_MS,
  CASE02_PRIVACY_CURTAIN_REDUCED_MS,
  TimelineSyncComparator,
} from './TimelineSyncComparator';

function setupComparator(language: 'EN' | 'VI' = 'EN'): Case02Store {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');
  const store = createCase02Store(engine.state);
  store.dispatch(setCase02Language(language));
  store.dispatch(selectCase02());
  store.dispatch(acceptCase02());
  return store;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('TimelineSyncComparator (OBJ_04 E2 & E4 + C2_SCARE_02 Privacy Curtain Replay, R9.3, R12.4, R12.5, R15.6)', () => {
  test('syncs OS Security Log + Guide for E2, mounts RemotePrivacyDiagramArt, and plays 650ms C2_SCARE_02 Privacy Curtain replay clearing to full contrast', () => {
    vi.useFakeTimers();
    const store = setupComparator('EN');
    render(<TimelineSyncComparator case02Store={store} />);

    expect(screen.getByTestId('simulated-dossier-badge').textContent).toBe(
      'Simulated dossier material',
    );
    const diagramSvg = within(screen.getByTestId('case02-privacy-diagram')).getByRole('img');
    expect(diagramSvg.getAttribute('aria-label')).toBe(case02En['case02.obj04.privacyDiagramAlt']);

    // Check OS Event Viewer + Official Guide -> collects E2
    fireEvent.click(screen.getByTestId('case02-e2-check-security'));
    expect(getCase02CollectedEvidence(store.getState())).toEqual([]);
    act(() => {
      store.dispatch(checkOfficialSupportGuide());
    });
    expect(getCase02CollectedEvidence(store.getState())).toEqual(['E2']);

    // Inspect 19:22:08 Session Audit -> collects E4 and shows non-blocking Privacy Curtain replay
    fireEvent.click(screen.getByTestId('case02-e4-inspect-session'));
    expect(getCase02CollectedEvidence(store.getState())).toEqual(['E2', 'E4']);

    const replay = screen.getByTestId('case02-privacy-curtain-replay');
    expect((replay as HTMLElement).style.pointerEvents).toBe('none');
    expect(replay.textContent).toContain('[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]');

    act(() => {
      vi.advanceTimersByTime(CASE02_PRIVACY_CURTAIN_FULL_MS);
    });
    expect(screen.queryByTestId('case02-privacy-curtain-replay')).toBeNull();
  });

  test('uses 600ms steady tint under reduceEffects and supports combined compareSecurityAndGuide button', () => {
    vi.useFakeTimers();
    const store = setupComparator('VI');
    store.dispatch(setCase02ReduceEffects(true));
    render(<TimelineSyncComparator case02Store={store} />);

    expect(screen.getByTestId('simulated-dossier-badge').textContent).toBe('Tư liệu mô phỏng');
    fireEvent.click(screen.getByTestId('case02-e2-sync-both'));
    expect(getCase02CollectedEvidence(store.getState())).toEqual(['E2']);

    fireEvent.click(screen.getByTestId('case02-e4-inspect-session'));
    const replay = screen.getByTestId('case02-privacy-curtain-replay');
    expect(replay.getAttribute('data-reduce-effects')).toBe('true');

    act(() => {
      vi.advanceTimersByTime(CASE02_PRIVACY_CURTAIN_REDUCED_MS);
    });
    expect(screen.queryByTestId('case02-privacy-curtain-replay')).toBeNull();
  });
});
