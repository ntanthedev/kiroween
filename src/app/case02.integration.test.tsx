// Integration tests for Case #02 composition, bidirectional preference sync,
// validation failure, Production Case #02 LOCKED / COMING_SOON gating, direct
// Case #02 store/bridge lifecycle routing, and Case #01 isolation.
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { case01, case02 } from '../cases';
import {
  acceptCase02,
  checkNotebookEntry,
  checkOutgoingCall,
  checkSameNameBusiness,
  compareSecurityAndGuide,
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RunId,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  openCase02Board,
  selectCase02,
  setCase02Language,
  setCase02ReduceEffects,
  tracePublicArticles,
} from '../engine/case02';
import {
  DED_IDS,
  acceptCase,
  advanceBeat,
  checkDomain,
  choose,
  closeObj01Closeup,
  closeVerify,
  confirmTestDeposit,
  createStore,
  examineObj03,
  getPhase,
  getPreferences,
  getRunIdentity,
  markOfficerFinding,
  markTab2Anomaly,
  openDeductionBoard,
  openObj01Closeup,
  openPhone,
  openThread,
  pickUpLoanNote,
  pressReconstruct,
  proceedFromConsequence,
  reportBeat4Presented,
  restartToBoard,
  selectCase,
  setLanguage,
  setReduceEffects,
  submitCombination,
  submitPin,
  xrayThread1,
  type EngineState,
  type EngineStore,
} from '../engine';
import { case02En } from '../locales/case02.en';
import { case02Vi } from '../locales/case02.vi';
import { en } from '../locales/en';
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

function finishCase01ToBoard(store: EngineStore): void {
  store.dispatch(selectCase('case_01_dem_xe_so'));
  store.dispatch(acceptCase());
  store.dispatch(openObj01Closeup());
  store.dispatch(closeObj01Closeup());
  store.dispatch(pickUpLoanNote());
  store.dispatch(examineObj03());
  store.dispatch(checkDomain());
  store.dispatch(markTab2Anomaly('SIX_FINGER'));
  store.dispatch(markTab2Anomaly('CERT_TEXT'));
  store.dispatch(openPhone());
  store.dispatch(submitPin(case01.phonePin));
  store.dispatch(xrayThread1());
  store.dispatch(openThread(2));
  store.dispatch(closeVerify());
  store.dispatch(markOfficerFinding('INSIGNIA'));
  store.dispatch(openDeductionBoard());
  for (const dedId of DED_IDS) {
    const ded = case01.deductions.find((d) => d.id === dedId)!;
    store.dispatch(submitCombination(ded.requiredClues));
  }
  store.dispatch(pressReconstruct());
  store.dispatch(confirmTestDeposit());
  store.dispatch(advanceBeat());
  store.dispatch(advanceBeat());
  store.dispatch(advanceBeat());
  store.dispatch(reportBeat4Presented());
  store.dispatch(choose('ANSWER'));
  store.dispatch(proceedFromConsequence());
  store.dispatch(restartToBoard());
}

describe('Case #02 Production gating, direct lifecycle, and Case #01 isolation', () => {
  test('Production CaseSelect locks case_02 initially and switches it to COMING_SOON after Case #01 finishes', () => {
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
      'LOCKED',
    );
    expect(caseSelect.querySelector('[data-case-id="case_03"]')?.getAttribute('data-status')).toBe(
      'LOCKED',
    );

    // Clicking LOCKED case_02 opens neither case02-briefing nor coming-soon-notice
    fireEvent.click(caseSelect.querySelector('[data-case-id="case_02"]')!);
    expect(screen.queryByTestId('case02-briefing')).toBeNull();
    expect(screen.queryByTestId('coming-soon-notice')).toBeNull();
    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('IDLE');
    expect(getPhase(store.getState())).toBe('CASE_SELECT');

    // Finish Case #01 through the normal play path -> back to Case Select
    act(() => {
      finishCase01ToBoard(store);
    });
    expect(getPreferences(store.getState()).case01Finished).toBe(true);
    expect(getPhase(store.getState())).toBe('CASE_SELECT');

    const updatedSelect = screen.getByTestId('case-select');
    expect(updatedSelect.querySelector('[data-case-id="case_02"]')?.getAttribute('data-status')).toBe(
      'COMING_SOON',
    );
    expect(updatedSelect.querySelector('[data-case-id="case_03"]')?.getAttribute('data-status')).toBe(
      'LOCKED',
    );

    // Clicking COMING_SOON case_02 opens the Case #01 coming-soon-notice (never Case02Briefing)
    fireEvent.click(updatedSelect.querySelector('[data-case-id="case_02"]')!);
    expect(screen.queryByTestId('case02-briefing')).toBeNull();
    expect(getCase02LifecyclePhase(c2.store.getState())).toBe('IDLE');
    const notice = screen.getByTestId('coming-soon-notice');
    expect(notice.textContent).toContain(en['caseSelect.comingSoonNotice']);
    fireEvent.click(within(notice).getByRole('button'));
    expect(screen.queryByTestId('coming-soon-notice')).toBeNull();
  });

  test('direct selectCase02() routes through Case #02 lifecycle while keeping Case #01 isolated', () => {
    const result = composeOk();
    const { store, case02: c2 } = result;
    store.dispatch(setLanguage('EN'));

    render(<App result={result} />);
    fireEvent.click(screen.getByTestId('start-menu').querySelector('button.primary')!);
    expect(getPhase(store.getState())).toBe('CASE_SELECT');

    // Direct store dispatch tests Case #02 layers without Production CaseSelect entry
    act(() => {
      c2.store.dispatch(selectCase02());
    });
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

    // Reconstruct -> ACT3
    fireEvent.click(screen.getByTestId('case02-reconstruct'));
    expect(screen.getByTestId('case02-act3')).toBeTruthy();
    expect(screen.queryByTestId('entry-fade')).toBeNull();
    fireEvent.click(screen.getByTestId('case02-act3-continue'));
    fireEvent.click(screen.getByTestId('case02-act3-continue'));
    fireEvent.click(screen.getByTestId('case02-pov-BOOKMARKED_SUPPORT'));
    fireEvent.click(screen.getByTestId('case02-act3-proceed'));

    // ACT4 Debrief -> Back to Case Board
    expect(screen.getByTestId('case02-debrief')).toBeTruthy();
    expect(getCase02Preferences(c2.store.getState()).case02Finished).toBe(true);
    expect(getPreferences(store.getState()).case01Finished).toBe(false);

    fireEvent.click(screen.getByTestId('case02-back-to-board'));
    const updatedSelect = screen.getByTestId('case-select');
    expect(updatedSelect.querySelector('[data-case-id="case_02"]')?.getAttribute('data-status')).toBe(
      'LOCKED',
    );

    // Case #01 was never mutated and still enters cleanly
    expect(getPhase(store.getState())).toBe('CASE_SELECT');
    expect(getRunIdentity(store.getState())).toBe(0);
    fireEvent.click(updatedSelect.querySelector('[data-case-id="case_01_dem_xe_so"]')!);
    expect(screen.getByTestId('case-briefing')).toBeTruthy();
    expect(getPhase(store.getState())).toBe('CASE_BRIEFING');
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


