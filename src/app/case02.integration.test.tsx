// Integration tests for Case #02 composition, bidirectional preference sync,
// validation failure, App lifecycle routing, Case #01 isolation, and case_03
// COMING_SOON unlock.
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { case02 } from '../cases';
import {
  acceptCase02,
  checkNotebookEntry,
  checkOutgoingCall,
  checkSameNameBusiness,
  compareSecurityAndGuide,
  flagE1DomAnomaly,
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RunId,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  openCase02Board,
  setCase02Language,
  setCase02ReduceEffects,
  tracePublicArticles,
} from '../engine/case02';
import {
  createStore,
  getPhase,
  getPreferences,
  getRunIdentity,
  setLanguage,
  setReduceEffects,
  type EngineState,
  type EngineStore,
} from '../engine';
import { case02En } from '../locales/case02.en';
import { case02Vi } from '../locales/case02.vi';
import { App } from './App';
import { composeApp, type ComposeResult } from './compose';

vi.mock('../world/Scene', async () => {
  const React = await import('react');
  return {
    Scene: () => React.createElement('div', { 'data-testid': 'scene-mock' }),
  };
});

function composeOk(): Extract<ComposeResult, { ok: true }> {
  const result = composeApp();
  if (!result.ok) throw new Error(`composeApp failed: ${JSON.stringify(result.issues)}`);
  return result;
}

describe('Case #02 composition and validation', () => {
  test('rejecting Case #02 data returns issues without creating any store or channel', () => {
    const created: EngineStore[] = [];
    const result = composeApp({
      createStore: (initial: EngineState) => {
        const s = createStore(initial);
        created.push(s);
        return s;
      },
      case02Data: { ...case02, lossAmountUsd: 100 },
    });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('expected invalid case02Data to fail');
    expect(result.issues.some((issue) => issue.path.includes('lossAmountUsd'))).toBe(true);
    expect(created).toHaveLength(0);
    expect('case02' in result).toBe(false);
    expect('channel' in result).toBe(false);
  });

  test('rejecting Case #02 locale dictionary returns issues without creating stores', () => {
    const result = composeApp({
      case02Locales: {
        vi: { ...case02Vi, 'case02.case.title': '   ' },
        en: case02En,
      },
    });
    expect(result.ok).toBe(false);
  });

  test('syncs language and reduceEffects bidirectionally between Case #01 and Case #02 without loops', () => {
    const result = composeOk();
    const { store, case02: c2 } = result;

    expect(getPreferences(store.getState()).language).toBe('EN');
    expect(getCase02Preferences(c2.store.getState()).language).toBe('EN');
    expect(getPreferences(c2.bridgeStore.getState()).language).toBe('EN');

    // Case #01 -> Case #02 + bridgeStore
    store.dispatch(setLanguage('VI'));
    store.dispatch(setReduceEffects(true));
    expect(getCase02Preferences(c2.store.getState()).language).toBe('VI');
    expect(getCase02Preferences(c2.store.getState()).reduceEffects).toBe(true);
    expect(getPreferences(c2.bridgeStore.getState()).language).toBe('VI');
    expect(getPreferences(c2.bridgeStore.getState()).reduceEffects).toBe(true);

    // Case #02 -> Case #01
    c2.store.dispatch(setCase02Language('EN'));
    c2.store.dispatch(setCase02ReduceEffects(false));
    expect(getPreferences(store.getState()).language).toBe('EN');
    expect(getPreferences(store.getState()).reduceEffects).toBe(false);
    expect(getPreferences(c2.bridgeStore.getState()).language).toBe('EN');
    expect(getPreferences(c2.bridgeStore.getState()).reduceEffects).toBe(false);

    // Bridge store -> both stores
    c2.bridgeStore.dispatch(setLanguage('VI'));
    expect(getPreferences(store.getState()).language).toBe('VI');
    expect(getCase02Preferences(c2.store.getState()).language).toBe('VI');
  });
});

describe('Case #02 App lifecycle, Case #01 isolation, and case_03 unlock', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('full Case #02 flow unlocks case_03 COMING_SOON while keeping Case #01 isolated', () => {
    vi.useFakeTimers();
    const result = composeOk();
    const { store, case02: c2 } = result;
    store.dispatch(setLanguage('EN'));

    render(<App result={result} />);

    // Start menu -> Case Select
    fireEvent.click(screen.getByTestId('start-menu').querySelector('button.primary')!);
    const caseSelect = screen.getByTestId('case-select');
    expect(caseSelect.querySelector('[data-case-id="case_01_dem_xe_so"]')?.getAttribute('data-status')).toBe(
      'UNLOCKED',
    );
    expect(caseSelect.querySelector('[data-case-id="case_02"]')?.getAttribute('data-status')).toBe(
      'UNLOCKED',
    );
    expect(caseSelect.querySelector('[data-case-id="case_03"]')?.getAttribute('data-status')).toBe(
      'LOCKED',
    );

    // Clicking LOCKED case_03 does not open coming-soon-notice
    fireEvent.click(caseSelect.querySelector('[data-case-id="case_03"]')!);
    expect(screen.queryByTestId('coming-soon-notice')).toBeNull();

    // Selecting Case #02 opens Case02Briefing without mutating Case #01
    fireEvent.click(caseSelect.querySelector('[data-case-id="case_02"]')!);
    expect(screen.getByTestId('case02-briefing')).toBeTruthy();
    expect(screen.queryByTestId('scene-mock')).toBeNull();
    expect(getPhase(store.getState())).toBe('CASE_SELECT');

    // Accept briefing -> ACT1 5-layer shell
    fireEvent.click(screen.getByTestId('case02-briefing-accept'));
    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('ACT1');
    const game = screen.getByTestId('game');
    expect([...game.children].map((el) => el.getAttribute('data-testid'))).toEqual([
      'layer-canvas',
      'layer-effects',
      'layer-hud',
      'layer-overlay',
      'layer-top',
    ]);
    expect(screen.getByTestId('entry-fade')).toBeTruthy();
    expect(screen.getByTestId('clue-counter').textContent).toContain('0/6');

    // Collect all 6 evidence items in ACT1
    act(() => {
      c2.store.dispatch(inspectSavedAlertTab());
      c2.store.dispatch(flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN'));
      c2.store.dispatch(flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP'));
      c2.store.dispatch(compareSecurityAndGuide());
      c2.store.dispatch(checkNotebookEntry());
      c2.store.dispatch(checkOutgoingCall());
      c2.store.dispatch(inspectSessionLog());
      c2.store.dispatch(inspectInvoices());
      c2.store.dispatch(tracePublicArticles());
      c2.store.dispatch(checkSameNameBusiness());
    });
    expect(screen.getByTestId('clue-counter').textContent).toContain('6/6');

    // Open ACT2 board, solve H1-H3, reconstruct -> ACT3 -> ACT4
    act(() => {
      c2.store.dispatch(openCase02Board());
    });
    expect(screen.getByTestId('case02-board')).toBeTruthy();

    // Solve H1 (REFUTED: E1, E2)
    fireEvent.click(screen.getByTestId('case02-evidence-E1'));
    fireEvent.click(screen.getByTestId('case02-evidence-E2'));
    fireEvent.click(screen.getByTestId('case02-verdict-REFUTED'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));

    // Solve H2 (SUPPORTED: E3, E4 + chronology E3 -> E4)
    fireEvent.click(screen.getByTestId('case02-hypothesis-H2'));
    fireEvent.click(screen.getByTestId('case02-evidence-E3'));
    fireEvent.click(screen.getByTestId('case02-evidence-E4'));
    fireEvent.click(screen.getByTestId('case02-verdict-SUPPORTED'));
    fireEvent.change(screen.getByTestId('case02-chronology-earlier'), { target: { value: 'E3' } });
    fireEvent.change(screen.getByTestId('case02-chronology-later'), { target: { value: 'E4' } });
    fireEvent.click(screen.getByTestId('case02-board-submit'));

    // Solve H3 (INSUFFICIENT: E5, E6)
    fireEvent.click(screen.getByTestId('case02-hypothesis-H3'));
    fireEvent.click(screen.getByTestId('case02-evidence-E5'));
    fireEvent.click(screen.getByTestId('case02-evidence-E6'));
    fireEvent.click(screen.getByTestId('case02-verdict-INSUFFICIENT'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));

    // Reconstruct -> ACT3 (C2_SCARE_06 4200 ms rewind -> BEAT_1 -> BEAT_2 -> DECISION -> OUTCOME)
    fireEvent.click(screen.getByTestId('case02-reconstruct'), { detail: 1 });
    expect(screen.getByTestId('case02-act3')).toBeTruthy();
    expect(screen.getByTestId('case02-rewind-screen')).toBeTruthy();
    expect(screen.queryByTestId('entry-fade')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(4200 + 1200);
    });
    fireEvent.click(screen.getByTestId('case02-act3-continue'));

    act(() => {
      vi.advanceTimersByTime(1250);
    });
    fireEvent.click(screen.getByTestId('case02-act3-continue'));

    act(() => {
      vi.advanceTimersByTime(450);
    });
    fireEvent.click(screen.getByTestId('case02-pov-BOOKMARKED_SUPPORT'), { detail: 1 });

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    fireEvent.click(screen.getByTestId('case02-act3-proceed'));

    // ACT4 Debrief -> Back to Case Board
    expect(screen.getByTestId('case02-debrief')).toBeTruthy();
    expect(getCase02Preferences(c2.store.getState()).case02Finished).toBe(true);
    expect(getPreferences(store.getState()).case01Finished).toBe(false);

    fireEvent.click(screen.getByTestId('case02-back-to-board'));
    const updatedSelect = screen.getByTestId('case-select');
    expect(updatedSelect.querySelector('[data-case-id="case_03"]')?.getAttribute('data-status')).toBe(
      'COMING_SOON',
    );

    // Clicking COMING_SOON case_03 displays the Case #03 notice and closes on button click
    fireEvent.click(updatedSelect.querySelector('[data-case-id="case_03"]')!);
    const notice = screen.getByTestId('coming-soon-notice');
    expect(notice.textContent).toContain(case02En['caseSelect.case03ComingSoonNotice']);
    fireEvent.click(within(notice).getByRole('button'));
    expect(screen.queryByTestId('coming-soon-notice')).toBeNull();

    // Case #01 was never mutated and still enters cleanly
    expect(getPhase(store.getState())).toBe('CASE_SELECT');
    expect(getRunIdentity(store.getState())).toBe(0);
    fireEvent.click(updatedSelect.querySelector('[data-case-id="case_01_dem_xe_so"]')!);
    expect(screen.getByTestId('case-briefing')).toBeTruthy();
    expect(getPhase(store.getState())).toBe('CASE_BRIEFING');

    c2.presentation.dispose();
  });

  test('Pause menu and restart confirmation work inside Case #02 via bridgeStore', () => {
    const result = composeOk();
    const { case02: c2 } = result;
    c2.store.dispatch({ type: 'SELECT_CASE_02' });
    c2.store.dispatch(acceptCase02());
    const initialRunId = getCase02RunId(c2.store.getState());

    render(<App result={result} />);
    fireEvent.click(screen.getByTestId('hud-pause'));
    expect(screen.getByTestId('pause-menu')).toBeTruthy();

    fireEvent.click(screen.getByTestId('pause-restart'));
    expect(screen.getByTestId('restart-confirmation')).toBeTruthy();

    fireEvent.click(screen.getByTestId('restart-confirm'));
    expect(screen.getByTestId('case02-briefing')).toBeTruthy();
    expect(getCase02RunId(c2.store.getState())).toBe(initialRunId + 1);
    expect(c2.channel.presentationContract.getPauseOpen()).toBe(false);
  });
});


