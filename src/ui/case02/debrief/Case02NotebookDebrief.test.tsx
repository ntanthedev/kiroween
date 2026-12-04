import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import {
  advanceCase02Act3,
  createCase02Store,
  getCase02DebriefView,
  getCase02LifecyclePhase,
  getCase02RunId,
  proceedToCase02Debrief,
} from '../../../engine/case02';
import { reachCase02Act4 } from '../../../engine/case02/__fixtures__/reach';
import { createCase02PresentationHarness } from '../../../presentation/case02/__fixtures__/harness';
import { Case02PresentationProvider } from '../act3/context';
import { Case02Debrief } from '../Case02Debrief';
import { Case02NotebookDebrief } from './Case02NotebookDebrief';

describe('Case02NotebookDebrief (case-02-rewind-and-notebook/8.4)', () => {
  test('focuses #case02-debrief-heading on mount, animates fountain-pen inscription inside provider, renders 4-Pillar review, simulator clear, Margaret/Emily SVG, FTC link, and PNG export', async () => {
    const h = createCase02PresentationHarness();
    h.pressReconstruct();
    act(() => {
      h.clock.advance(4200 + 1200);
      h.store.dispatch(advanceCase02Act3());
      h.store.dispatch(advanceCase02Act3());
      h.clock.advance(450);
      h.controller.choiceGate.activate('BOOKMARKED_SUPPORT', {
        kind: 'click',
        detail: 1,
      });
      h.store.dispatch(proceedToCase02Debrief());
    });

    const exportedNames: string[] = [];
    render(
      <Case02PresentationProvider
        store={h.store}
        contract={h.contractBundle.contract}
        controller={h.controller}
      >
        <Case02NotebookDebrief
          exporter={async (deps) => {
            const lang = deps.getLanguage();
            const fileName = `case-02-rule-card-${lang.toLowerCase()}.png`;
            exportedNames.push(fileName);
            return { status: 'downloaded', fileName };
          }}
        />
      </Case02PresentationProvider>,
    );

    // Heading receives keyboard focus on mount (R12.1)
    expect(document.activeElement?.id).toBe('case02-debrief-heading');

    // Fountain-pen inscription starts stroking at 0 ms and settles at 1100 ms
    const note = screen.getByTestId('case02-debrief-notebook-note');
    expect(note.textContent).toContain('Name given on the call. Identity unverified.');
    expect(note.getAttribute('data-ink-state')).toBe('stroking');
    expect(h.audio.calls.some((c) => c.cue === 'fountainPenScratch')).toBe(true);

    act(() => {
      h.clock.advance(1100);
    });
    expect(note.getAttribute('data-ink-state')).toBe('settled');

    // 4-Pillar Epistemic Review rendered with exemplary tiers on clean run
    expect(screen.getByTestId('case02-epistemic-review')).toBeTruthy();
    expect(
      screen.getByTestId('case02-pillar-originVerification').getAttribute('data-tier'),
    ).toBe('EXEMPLARY');
    expect(
      screen.getByTestId('case02-pillar-epistemicRestraint').getAttribute('data-tier'),
    ).toBe('EXEMPLARY');

    // Inline 19:14 simulator toggle + Clear preview leaves primaryChoice immutable
    fireEvent.click(screen.getByTestId('case02-debrief-alt-CALL_POPUP'));
    expect(screen.getByTestId('case02-debrief-preview').getAttribute('data-choice')).toBe(
      'CALL_POPUP',
    );
    expect(getCase02DebriefView(h.store.getState())?.primaryChoice).toBe(
      'BOOKMARKED_SUPPORT',
    );

    fireEvent.click(screen.getByTestId('case02-debrief-simulator-clear'));
    expect(screen.queryByTestId('case02-debrief-preview')).toBeNull();

    // Download Rule Card PNG
    fireEvent.click(screen.getByTestId('case02-download-rule-card'), { detail: 1 });
    await waitFor(() => expect(exportedNames).toEqual(['case-02-rule-card-en.png']));

    // Verified official FTC link
    const ftc = screen.getByTestId('case02-ftc-link') as HTMLAnchorElement;
    expect(ftc.href).toBe(
      'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams',
    );
    expect(ftc.target).toBe('_blank');
    expect(ftc.rel).toContain('noopener');
    expect(ftc.rel).toContain('noreferrer');

    h.dispose();
  });

  test('mounts standalone via <Case02Debrief store={...} /> defaulting notebookEntry to settled and handles defensive null-debrief fallback', () => {
    const store = createCase02Store(reachCase02Act4({ choice: 'CALL_EMILY' }));
    const { unmount } = render(<Case02Debrief store={store} />);
    expect(
      screen.getByTestId('case02-debrief-notebook-note').getAttribute('data-ink-state'),
    ).toBe('settled');
    unmount();

    // Defensive R12.5 fallback when phase === 'ACT4' but primaryPovChoice === null
    const brokenState = {
      ...reachCase02Act4(),
      active: {
        ...reachCase02Act4().active,
        primaryPovChoice: null,
      },
    };
    const brokenStore = createCase02Store(brokenState);
    const prevRun = getCase02RunId(brokenStore.getState());
    render(<Case02Debrief case02Store={brokenStore} />);
    expect(screen.getByTestId('case02-debrief-unavailable')).toBeTruthy();
    fireEvent.click(screen.getByTestId('case02-play-again'));
    expect(getCase02LifecyclePhase(brokenStore.getState())).toBe('CASE_BRIEFING');
    expect(getCase02RunId(brokenStore.getState())).toBe(prevRun + 1);
  });

  test('displays accessible role="alert" error when Rule Card export fails', async () => {
    const store = createCase02Store(reachCase02Act4());
    const failingExporter = vi.fn(async () => ({
      status: 'error' as const,
      reason: 'font' as const,
    }));
    render(<Case02Debrief store={store} exporter={failingExporter} />);
    fireEvent.click(screen.getByTestId('case02-download-rule-card'), { detail: 1 });
    const alert = await screen.findByTestId('case02-rule-card-error');
    expect(alert.getAttribute('role')).toBe('alert');
  });
});
