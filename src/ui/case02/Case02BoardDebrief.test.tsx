import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import { createStore } from '../../engine';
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
  requestCase02Restart,
  selectCase02,
  setCase02Language,
  setCase02ReduceEffects,
  submitHypothesis,
  tracePublicArticles,
  type Case02PovChoice,
  type Case02Store,
} from '../../engine/case02';
import { createInteractionChannel } from '../../interaction/channel';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import type { ExportRuleCardDeps, ExportRuleCardResult } from '../debrief/ruleCard/export';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { Case02Act3 } from './Case02Act3';
import { Case02Board } from './Case02Board';
import { Case02Debrief } from './Case02Debrief';

function setupCase02Store(): Case02Store {
  const validation = validateCase02Data(case02);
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

describe('Case02Board (ACT2)', () => {
  test('solves H1, H2 (with chronology), and H3, handles wrong attempts without losing evidence, reveals 5-step timeline, and reconstructs', () => {
    const store = reachAct2AllEvidence();
    store.dispatch(setCase02Language('VI'));
    render(<Case02Board case02Store={store} />);

    expect(screen.getByTestId('case02-board')).toBeTruthy();

    // Wrong attempt on H1 preserves all 6 collected evidence cards.
    fireEvent.click(screen.getByTestId('case02-evidence-E1'));
    fireEvent.click(screen.getByTestId('case02-verdict-SUPPORTED'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-board-feedback').getAttribute('data-feedback')).toBe(
      'WRONG_EVIDENCE',
    );
    expect(getCase02CollectedEvidence(store.getState())).toHaveLength(6);

    // Solve H1: REFUTED + E1 + E2.
    fireEvent.click(screen.getByTestId('case02-evidence-E2'));
    fireEvent.click(screen.getByTestId('case02-verdict-REFUTED'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-hypothesis-verdict-H1').textContent).toBe(
      case02Vi['case02.verdict.REFUTED'],
    );

    // Switch to H2: test wrong chronology order (E4 before E3) first.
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

    // Fix H2 chronology: E3 (19:14) earlier, E4 (19:22) later.
    fireEvent.change(screen.getByTestId('case02-chronology-earlier'), { target: { value: 'E3' } });
    fireEvent.change(screen.getByTestId('case02-chronology-later'), { target: { value: 'E4' } });
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-hypothesis-verdict-H2').textContent).toBe(
      case02Vi['case02.verdict.SUPPORTED'],
    );

    // Switch to H3: selecting SUPPORTED highlights "Theo thông báo…" callout.
    fireEvent.click(screen.getByTestId('case02-hypothesis-H3'));
    fireEvent.click(screen.getByTestId('case02-verdict-SUPPORTED'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    const callout = screen.getByTestId('case02-h3-callout');
    expect(callout.textContent).toContain('Theo thông báo');

    // Dismiss callout and re-select INSUFFICIENT + E5 + E6.
    fireEvent.click(screen.getByTestId('case02-h3-dismiss'));
    expect(screen.queryByTestId('case02-h3-callout')).toBeNull();
    fireEvent.click(screen.getByTestId('case02-evidence-E5'));
    fireEvent.click(screen.getByTestId('case02-evidence-E6'));
    fireEvent.click(screen.getByTestId('case02-verdict-INSUFFICIENT'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-hypothesis-verdict-H3').textContent).toBe(
      case02Vi['case02.verdict.INSUFFICIENT'],
    );

    // 5-step verified timeline and Reconstruct button are now visible.
    const timeline = screen.getByTestId('case02-board-timeline');
    expect(timeline.querySelectorAll('li')).toHaveLength(5);
    const reconstructBtn = screen.getByTestId('case02-reconstruct');
    fireEvent.click(reconstructBtn, { detail: 1 });
    expect(getCase02LifecyclePhase(store.getState())).toBe('ACT3');
  });

  test('supports H3 Return to dossier, EN copy, Assistant hint, and X close button', () => {
    const store = reachAct2AllEvidence();
    store.dispatch(setCase02Language('EN'));
    const onClosedByClick = vi.fn();
    render(<Case02Board case02Store={store} onClosedByClick={onClosedByClick} />);

    // Assistant button displays hint.
    fireEvent.click(screen.getByTestId('case02-board-assistant'));
    expect(screen.getByTestId('case02-board-hint').textContent).toContain(
      case02En['case02.hint.question.H1']!,
    );

    // H3 SUPPORTED callout in EN shows "According to the announcement…" and Return to dossier closes board.
    fireEvent.click(screen.getByTestId('case02-hypothesis-H3'));
    fireEvent.click(screen.getByTestId('case02-verdict-SUPPORTED'));
    fireEvent.click(screen.getByTestId('case02-board-submit'));
    expect(screen.getByTestId('case02-h3-callout-text').textContent).toContain(
      'According to the announcement',
    );
    fireEvent.click(screen.getByTestId('case02-h3-return-dossier'));
    expect(getCase02LifecyclePhase(store.getState())).toBe('ACT1');
    expect(onClosedByClick).toHaveBeenCalledTimes(1);

    // Re-open board and close via X button.
    act(() => store.dispatch(openCase02Board()));
    fireEvent.click(screen.getByTestId('case02-board-close'));
    expect(getCase02LifecyclePhase(store.getState())).toBe('ACT1');
    expect(onClosedByClick).toHaveBeenCalledTimes(2);
  });
});

describe('Case02Act3 (Margaret POV)', () => {
  test('is strictly player-paced with no timer, keeps persistent $48,500 disclaimer, and handles all 3 POV choices', () => {
    vi.useFakeTimers();
    const store = reachAct3();
    store.dispatch(setCase02Language('VI'));
    render(<Case02Act3 case02Store={store} />);

    expect(screen.getByTestId('case02-act3-clock').textContent).toBe('19:12');
    expect(screen.getByTestId('case02-act3-disclaimer').textContent).toContain('48.500 USD');

    // Advancing fake timers does NOT auto-advance BEAT_1.
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('BEAT_1');

    fireEvent.click(screen.getByTestId('case02-act3-continue'));
    expect(screen.getByTestId('case02-act3-clock').textContent).toBe('19:13');
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('BEAT_2');

    fireEvent.click(screen.getByTestId('case02-act3-continue'));
    expect(screen.getByTestId('case02-act3-clock').textContent).toBe('19:14');
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('DECISION');
    expect(screen.getByTestId('case02-pov-CALL_POPUP')).toBeTruthy();
    expect(screen.getByTestId('case02-pov-BOOKMARKED_SUPPORT')).toBeTruthy();
    expect(screen.getByTestId('case02-pov-CALL_EMILY')).toBeTruthy();

    // Choosing BOOKMARKED_SUPPORT eases attention and shows reaction + explanation.
    fireEvent.click(screen.getByTestId('case02-pov-BOOKMARKED_SUPPORT'));
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('OUTCOME');
    expect(screen.getByTestId('case02-act3').getAttribute('data-attention')).toBe('eased');
    expect(screen.getByTestId('case02-act3-reaction').textContent).toBe(
      case02Vi['case02.pov.BOOKMARKED_SUPPORT.reaction'],
    );
    expect(screen.getByTestId('case02-act3-explanation').textContent).toBe(
      case02Vi['case02.pov.BOOKMARKED_SUPPORT.explanation'],
    );

    fireEvent.click(screen.getByTestId('case02-act3-proceed'));
    expect(getCase02LifecyclePhase(store.getState())).toBe('ACT4');
  });

  test.each([
    ['CALL_POPUP', 'active'],
    ['BOOKMARKED_SUPPORT', 'eased'],
    ['CALL_EMILY', 'eased'],
  ] as const)('POV choice %s sets attention to %s and renders EN copy + reduceEffects', (choice, expectedAttention) => {
    const store = reachAct3();
    store.dispatch(setCase02Language('EN'));
    store.dispatch(setCase02ReduceEffects(true));
    store.dispatch(advanceCase02Act3());
    store.dispatch(advanceCase02Act3());
    render(<Case02Act3 case02Store={store} />);

    expect(screen.getByTestId('case02-act3-disclaimer').textContent).toContain('$48,500');
    expect(screen.getByTestId('case02-act3').getAttribute('data-reduce-effects')).toBe('true');

    fireEvent.click(screen.getByTestId(`case02-pov-${choice}`));
    expect(screen.getByTestId('case02-act3').getAttribute('data-attention')).toBe(expectedAttention);
    expect(screen.getByTestId('case02-act3-reaction').textContent).toBe(
      case02En[`case02.pov.${choice}.reaction`],
    );
    expect(screen.getByTestId('case02-act3-explanation').textContent).toBe(
      case02En[`case02.pov.${choice}.explanation`],
    );
  });

  test('Pause button and Esc key toggle channel.pause unless RestartConfirmation is open', () => {
    const store = reachAct3();
    const { channel } = createInteractionChannel(createStore(freshEngineForTest()));
    render(<Case02Act3 case02Store={store} channel={channel} />);

    expect(channel.presentationContract.getPauseOpen()).toBe(false);
    fireEvent.click(screen.getByTestId('case02-act3-pause'));
    expect(channel.presentationContract.getPauseOpen()).toBe(true);

    // Esc closes Pause when open.
    fireEvent.keyDown(window, { code: 'Escape' });
    expect(channel.presentationContract.getPauseOpen()).toBe(false);

    // Esc opens Pause when closed.
    fireEvent.keyDown(window, { code: 'Escape' });
    expect(channel.presentationContract.getPauseOpen()).toBe(true);

    // When RestartConfirmation is visible, Esc does not toggle pause.
    act(() => store.dispatch(requestCase02Restart()));
    fireEvent.keyDown(window, { code: 'Escape' });
    expect(channel.presentationContract.getPauseOpen()).toBe(true);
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
    expect(screen.getByTestId('case02-summary-what-happened').textContent).toBe(
      case02Vi['case02.debrief.summary.whatHappened'],
    );
    expect(screen.getByTestId('case02-summary-decisive-evidence').textContent).toBe(
      case02Vi['case02.debrief.summary.decisiveEvidence'],
    );
    expect(screen.getByTestId('case02-summary-what-remains-unknown').textContent).toBe(
      case02Vi['case02.debrief.summary.whatRemainsUnknown'],
    );
    expect(screen.getByTestId('case02-debrief-historical-disclaimer').textContent).toContain(
      '48.500 USD',
    );

    // Inline alternative preview leaves primary choice intact.
    fireEvent.click(screen.getByTestId('case02-debrief-alt-CALL_POPUP'));
    expect(screen.getByTestId('case02-debrief-preview-reaction').textContent).toBe(
      case02Vi['case02.pov.CALL_POPUP.reaction'],
    );
    expect(screen.getByTestId('case02-debrief-preview-explanation').textContent).toBe(
      case02Vi['case02.pov.CALL_POPUP.explanation'],
    );
    expect(getCase02DebriefView(store.getState())?.primaryChoice).toBe('CALL_EMILY');
    expect(screen.getByTestId('case02-debrief-primary-label').textContent).toBe(
      case02Vi['case02.pov.CALL_EMILY.label'],
    );

    // Real FTC link and fiction note.
    const ftcLink = screen.getByTestId('case02-ftc-link') as HTMLAnchorElement;
    expect(ftcLink.href).toBe(
      'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams',
    );
    expect(ftcLink.target).toBe('_blank');
    expect(ftcLink.rel).toContain('noopener');
    expect(ftcLink.rel).toContain('noreferrer');
    expect(screen.getByTestId('case02-debrief-fiction-note').textContent).toBe(
      case02Vi['case02.debrief.fictionNote'],
    );

    // Switch language to EN.
    fireEvent.click(screen.getByTestId('case02-debrief-lang-EN'));
    expect(getCase02Preferences(store.getState()).language).toBe('EN');
    expect(screen.getByTestId('case02-debrief-notebook-note').textContent).toContain(
      'Identity unverified',
    );
    expect(screen.getByTestId('case02-debrief-historical-disclaimer').textContent).toContain(
      '$48,500',
    );
    expect(screen.getByTestId('case02-play-again').textContent).toBe('Play Case #02 Again');
  });

  test('exports Case #02 Rule Card with 3 rules + title and shows error notice on failure', async () => {
    const store = reachAct4('BOOKMARKED_SUPPORT');
    store.dispatch(setCase02Language('VI'));
    const captured: { runId: number; language: string; title: string; rules: readonly string[] }[] = [];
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

    // First click fails and displays cardError.
    fireEvent.click(downloadBtn, { detail: 1 });
    const err = await screen.findByTestId('case02-rule-card-error');
    expect(err.textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefCardError]);

    // Switch to EN and retry -> succeeds and clears error.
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
