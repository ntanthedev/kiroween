import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import { acceptCase, createStore, selectCase, startGame } from '../../engine';
import { freshEngineForTest } from '../../engine/__fixtures__/reach';
import {
  acceptCase02,
  advanceCase02Act3,
  checkNotebookEntry,
  checkOutgoingCall,
  checkSameNameBusiness,
  chooseCase02Pov,
  compareSecurityAndGuide,
  createCase02Engine,
  createCase02Store,
  flagE1DomAnomaly,
  getCase02CollectedEvidence,
  getCase02DebriefView,
  getCase02LifecyclePhase,
  getCase02Preferences,
  getCase02RunId,
  inspectInvoices,
  inspectSavedAlertTab,
  inspectSessionLog,
  openCase02Board,
  pressCase02Reconstruct,
  proceedToCase02Debrief,
  selectCase02,
  setCase02Language,
  submitHypothesis,
  tracePublicArticles,
  type Case02PovChoice,
  type Case02Store,
} from '../../engine/case02';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import type { ExportRuleCardDeps, ExportRuleCardResult } from '../debrief/ruleCard/export';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { Case02Board } from './Case02Board';
import { Case02Debrief } from './Case02Debrief';

function setupCase02Store(): Case02Store {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  if (!validation.ok) throw new Error('Case #02 validation failed');
  const initial = createCase02Engine(validation);
  if (!initial.ok) throw new Error('Case #02 engine init failed');
  return createCase02Store(initial.state);
}

function reachAct2AllEvidence(): Case02Store {
  const store = setupCase02Store();
  store.dispatch(selectCase02());
  store.dispatch(acceptCase02());
  store.dispatch(inspectSavedAlertTab());
  store.dispatch(flagE1DomAnomaly('NEWS_ARTICLE_ORIGIN'));
  store.dispatch(flagE1DomAnomaly('MODAL_ONMOUSELEAVE_TRAP'));
  store.dispatch(compareSecurityAndGuide());
  store.dispatch(checkNotebookEntry());
  store.dispatch(checkOutgoingCall());
  store.dispatch(inspectSessionLog());
  store.dispatch(inspectInvoices());
  store.dispatch(tracePublicArticles());
  store.dispatch(checkSameNameBusiness());
  store.dispatch(openCase02Board());
  return store;
}

function reachAct3(): Case02Store {
  const store = reachAct2AllEvidence();
  store.dispatch(
    submitHypothesis({ hypothesisId: 'H1', verdict: 'REFUTED', evidenceIds: ['E1', 'E2'] }),
  );
  store.dispatch(
    submitHypothesis({
      hypothesisId: 'H2',
      verdict: 'SUPPORTED',
      evidenceIds: ['E3', 'E4'],
      chronology: ['E3', 'E4'],
    }),
  );
  store.dispatch(
    submitHypothesis({ hypothesisId: 'H3', verdict: 'INSUFFICIENT', evidenceIds: ['E5', 'E6'] }),
  );
  store.dispatch(pressCase02Reconstruct());
  return store;
}

function reachAct4(choice: Case02PovChoice = 'BOOKMARKED_SUPPORT'): Case02Store {
  const store = reachAct3();
  store.dispatch(advanceCase02Act3());
  store.dispatch(advanceCase02Act3());
  store.dispatch(chooseCase02Pov(choice));
  store.dispatch(proceedToCase02Debrief());
  return store;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Case02Board (ACT2, 9.1 & C2A/3.2)', () => {
  test('renders OhioHouseMapArt, dynamic SVG catenary yarn, H2 chronology, H3 callout + C2_SCARE_05 snapped yarn, 5-step timeline, and single-fire Reconstruct', () => {
    const store = reachAct2AllEvidence();
    store.dispatch(setCase02Language('VI'));
    render(<Case02Board case02Store={store} />);

    expect(screen.getByTestId('case02-board')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByTestId('case02-board-close'));

    const mapSvg = within(screen.getByTestId('case02-board-map')).getByRole('img');
    expect(mapSvg.getAttribute('aria-label')).toBe(case02Vi['case02.briefing.houseMapAlt']);
    expect(screen.getByTestId('case02-board-yarn-svg')).toBeTruthy();

    // Selecting E1 draws SVG catenary yarn path to H1; wrong attempt preserves all 6 evidence cards
    fireEvent.click(screen.getByTestId('case02-evidence-E1'));
    expect(screen.getByTestId('case02-yarn-H1-E1')).toBeTruthy();
    fireEvent.click(screen.getByTestId('case02-verdict-SUPPORTED'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-board-feedback').getAttribute('data-feedback')).toBe(
      'WRONG_EVIDENCE',
    );
    expect(getCase02CollectedEvidence(store.getState())).toHaveLength(6);

    // Solve H1: REFUTED + E1 + E2
    fireEvent.click(screen.getByTestId('case02-evidence-E2'));
    fireEvent.click(screen.getByTestId('case02-verdict-REFUTED'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-hypothesis-verdict-H1').textContent).toBe(
      case02Vi['case02.verdict.REFUTED'],
    );

    // Switch to H2: test wrong chronology order (E4 before E3) first
    fireEvent.click(screen.getByTestId('case02-hypothesis-H2'));
    fireEvent.click(screen.getByTestId('case02-evidence-E3'));
    fireEvent.click(screen.getByTestId('case02-evidence-E4'));
    fireEvent.click(screen.getByTestId('case02-verdict-SUPPORTED'));
    fireEvent.change(screen.getByTestId('case02-chronology-earlier'), { target: { value: 'E4' } });
    fireEvent.change(screen.getByTestId('case02-chronology-later'), { target: { value: 'E3' } });
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-board-feedback').getAttribute('data-feedback')).toBe(
      'WRONG_ORDER',
    );

    // Fix H2 chronology: E3 (19:14) earlier, E4 (19:22) later
    fireEvent.change(screen.getByTestId('case02-chronology-earlier'), { target: { value: 'E3' } });
    fireEvent.change(screen.getByTestId('case02-chronology-later'), { target: { value: 'E4' } });
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-hypothesis-verdict-H2').textContent).toBe(
      case02Vi['case02.verdict.SUPPORTED'],
    );

    // Switch to H3: selecting SUPPORTED highlights "Theo thông báo…" callout and snaps H3 yarn (C2_SCARE_05)
    fireEvent.click(screen.getByTestId('case02-hypothesis-H3'));
    fireEvent.click(screen.getByTestId('case02-verdict-SUPPORTED'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    const callout = screen.getByTestId('case02-h3-callout');
    expect(callout.textContent).toContain('Theo thông báo');
    expect(screen.getByTestId('case02-yarn-h3-snapped').getAttribute('data-snapped')).toBe('true');

    // Dismiss callout and re-select INSUFFICIENT + E5 + E6
    fireEvent.click(screen.getByTestId('case02-h3-dismiss'));
    expect(screen.queryByTestId('case02-h3-callout')).toBeNull();
    fireEvent.click(screen.getByTestId('case02-evidence-E5'));
    fireEvent.click(screen.getByTestId('case02-evidence-E6'));
    fireEvent.click(screen.getByTestId('case02-verdict-INSUFFICIENT'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-hypothesis-verdict-H3').textContent).toBe(
      case02Vi['case02.verdict.INSUFFICIENT'],
    );

    // 5-step verified timeline and Reconstruct button are now visible; Assistant highlights Reconstruct (RECONSTRUCT_POINTER)
    const timeline = screen.getByTestId('case02-board-timeline');
    expect(timeline.querySelectorAll('li')).toHaveLength(5);
    fireEvent.click(screen.getByTestId('case02-board-assistant'));
    expect(screen.getByTestId('case02-reconstruct').getAttribute('data-highlighted')).toBe('true');

    let reconstructCount = 0;
    const spyStore: Case02Store = {
      ...store,
      dispatch: (action) => {
        if (action.type === 'PRESS_CASE02_RECONSTRUCT') reconstructCount += 1;
        store.dispatch(action);
      },
    };
    render(<Case02Board case02Store={spyStore} />);
    const reconstructBtns = screen.getAllByTestId('case02-reconstruct');
    fireEvent.click(reconstructBtns[1]!, { detail: 1 });
    fireEvent.click(reconstructBtns[1]!, { detail: 2 });
    expect(reconstructCount).toBe(1);
    expect(getCase02LifecyclePhase(store.getState())).toBe('ACT3');
  });

  test('supports 4-tier Assistant hint highlighting (PAIR_HIGHLIGHT, FULL_GUIDE, RECONSTRUCT_POINTER) and X / Return-to-Dossier pointerLock.request()', () => {
    const store = reachAct2AllEvidence();
    store.dispatch(setCase02Language('EN'));

    const bridgeStore = createStore(freshEngineForTest());
    bridgeStore.dispatch(startGame());
    bridgeStore.dispatch(selectCase('case_01_dem_xe_so'));
    bridgeStore.dispatch(acceptCase());
    const port: PointerLockPort = {
      request: vi.fn<() => void>(),
      exit: vi.fn<() => void>(),
    };
    const { channel } = createInteractionChannel(bridgeStore, port);

    const onClosedByClick = vi.fn();
    render(<Case02Board case02Store={store} channel={channel} onClosedByClick={onClosedByClick} />);

    // Tier 1 (0 wrong attempts): HYPOTHESIS_QUESTION
    fireEvent.click(screen.getByTestId('case02-board-assistant'));
    expect(screen.getByTestId('case02-board-hint').getAttribute('data-hint-tier')).toBe(
      'HYPOTHESIS_QUESTION',
    );

    // Trigger 2 wrong attempts (ordinal 2: wrongAttempts in 2..3) -> HYPOTHESIS_PAIR_HIGHLIGHT highlights E1 & E2
    fireEvent.click(screen.getByTestId('case02-verdict-SUPPORTED'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    fireEvent.click(screen.getByTestId('case02-board-assistant'));
    expect(screen.getByTestId('case02-board-hint').getAttribute('data-hint-tier')).toBe(
      'HYPOTHESIS_PAIR_HIGHLIGHT',
    );
    expect(screen.getByTestId('case02-evidence-E1').getAttribute('data-highlighted')).toBe('true');
    expect(screen.getByTestId('case02-evidence-E2').getAttribute('data-highlighted')).toBe('true');

    // Trigger 2 more wrong attempts (wrongAttempts >= 4) -> HYPOTHESIS_FULL_GUIDE
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    fireEvent.click(screen.getByTestId('case02-board-assistant'));
    expect(screen.getByTestId('case02-board-hint').getAttribute('data-hint-tier')).toBe(
      'HYPOTHESIS_FULL_GUIDE',
    );

    // H3 SUPPORTED callout in EN -> Return to dossier closes board and requests Pointer Lock
    fireEvent.click(screen.getByTestId('case02-hypothesis-H3'));
    fireEvent.click(screen.getByTestId('case02-verdict-SUPPORTED'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-h3-callout-text').textContent).toContain(
      'According to the announcement',
    );
    fireEvent.click(screen.getByTestId('case02-h3-return-dossier'));
    expect(getCase02LifecyclePhase(store.getState())).toBe('ACT1');
    expect(port.request).toHaveBeenCalledTimes(1);
    expect(onClosedByClick).toHaveBeenCalledTimes(1);

    // Reopen board (releasing pending lock as ACT1 -> ACT2 does on bridgeStore) and close via X -> requests Pointer Lock
    act(() => {
      channel.pointerLock.release();
      store.dispatch(openCase02Board());
    });
    fireEvent.click(screen.getByTestId('case02-board-close'));
    expect(getCase02LifecyclePhase(store.getState())).toBe('ACT1');
    expect(port.request).toHaveBeenCalledTimes(2);
  });
});

describe('Case02Debrief (ACT4)', () => {
  test('renders Notebook inscription, dialogue, 3 summary rows, inline alternative preview without erasing primary choice, FTC link, and VI/EN toggle', () => {
    const store = reachAct4('CALL_EMILY');
    store.dispatch(setCase02Language('VI'));
    render(<Case02Debrief case02Store={store} />);

    expect(screen.getByTestId('case02-debrief-notebook-note').textContent).toContain(
      'Danh tính chưa xác minh',
    );
    expect(screen.getByTestId('case02-debrief-margaret').textContent).toBe(
      case02Vi['case02.debrief.margaretLine'],
    );
    expect(screen.getByTestId('case02-debrief-emily').textContent).toBe(
      case02Vi['case02.debrief.emilyLine'],
    );
    expect(screen.getByTestId('case02-debrief-historical-disclaimer').textContent).toContain(
      '48.500 USD',
    );

    fireEvent.click(screen.getByTestId('case02-debrief-alt-CALL_POPUP'));
    expect(screen.getByTestId('case02-debrief-preview-reaction').textContent).toBe(
      case02Vi['case02.pov.CALL_POPUP.reaction'],
    );
    expect(getCase02DebriefView(store.getState())?.primaryChoice).toBe('CALL_EMILY');

    const ftcLink = screen.getByTestId('case02-ftc-link') as HTMLAnchorElement;
    expect(ftcLink.href).toBe(
      'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams',
    );

    fireEvent.click(screen.getByTestId('case02-debrief-lang-EN'));
    expect(getCase02Preferences(store.getState()).language).toBe('EN');
    expect(screen.getByTestId('case02-debrief-notebook-note').textContent).toContain(
      'Identity unverified',
    );
  });

  test('exports Case #02 Rule Card with 3 rules + title and shows error notice on failure', async () => {
    const store = reachAct4('BOOKMARKED_SUPPORT');
    store.dispatch(setCase02Language('VI'));
    const captured: {
      runId: number;
      language: string;
      title: string;
      rules: readonly string[];
    }[] = [];
    const exporter = vi
      .fn(async (deps: ExportRuleCardDeps): Promise<ExportRuleCardResult> => {
        const lang = deps.getLanguage();
        const content = deps.getContent(lang);
        captured.push({
          runId: deps.getRunIdentity(),
          language: lang,
          title: content.title,
          rules: content.rules,
        });
        return { status: 'downloaded', fileName: `family-rule-card-${lang.toLowerCase()}.png` };
      })
      .mockImplementationOnce(async () => ({ status: 'error', reason: 'font' }));

    render(<Case02Debrief case02Store={store} exporter={exporter} />);

    const downloadBtn = screen.getByTestId('case02-download-rule-card');
    expect(downloadBtn.textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefDownload]);

    fireEvent.click(downloadBtn, { detail: 1 });
    const err = await screen.findByTestId('case02-rule-card-error');
    expect(err.textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefCardError]);

    fireEvent.click(screen.getByTestId('case02-debrief-lang-EN'));
    expect(downloadBtn.textContent).toBe(uiEn[FLASHBACK_UI_KEYS.debriefDownload]);

    fireEvent.click(downloadBtn, { detail: 1 });
    await waitFor(() => expect(screen.queryByTestId('case02-rule-card-error')).toBeNull());
    expect(captured[0]).toEqual({
      runId: getCase02RunId(store.getState()),
      language: 'EN',
      title: case02En['case02.case.title'],
      rules: [
        case02En['case02.debrief.rule.1'],
        case02En['case02.debrief.rule.2'],
        case02En['case02.debrief.rule.3'],
      ],
    });
  });

  test('Play Case #02 Again restarts into CASE_BRIEFING with new runId, and Back to Case Board returns to IDLE', () => {
    const storeA = reachAct4('CALL_POPUP');
    const prevRunId = getCase02RunId(storeA.getState());
    const { unmount } = render(<Case02Debrief case02Store={storeA} />);
    fireEvent.click(screen.getByTestId('case02-play-again'));
    expect(getCase02LifecyclePhase(storeA.getState())).toBe('CASE_BRIEFING');
    expect(getCase02RunId(storeA.getState())).toBe(prevRunId + 1);
    unmount();

    const storeB = reachAct4('CALL_EMILY');
    render(<Case02Debrief case02Store={storeB} />);
    fireEvent.click(screen.getByTestId('case02-back-to-board'));
    expect(getCase02LifecyclePhase(storeB.getState())).toBe('IDLE');
  });
});
