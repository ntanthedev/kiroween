import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  createStore,
  getDebrief,
  getPhase,
  setLanguage,
  type ChoiceId,
  type DebriefView,
  type EngineStore,
} from '../../engine';
import { reachAct4 } from '../../engine/__fixtures__/reach';
import { en } from '../../locales/en';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { vi } from '../../locales/vi';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { DebriefScreen } from './DebriefScreen';

const CHOICES: readonly ChoiceId[] = ['CHOICE_A', 'CHOICE_B', 'CHOICE_C'];
const ENDING_TITLE_KEYS = ['consequence.bad.title', 'consequence.neutral.title', 'consequence.best.title'] as const;

/** A real store at ACT4 for the given Final_Choice. */
function act4Store(choice: ChoiceId): EngineStore {
  return createStore(reachAct4({ choice }));
}

/** The `getDebrief` result of a real ACT4 store. */
function debriefOf(store: EngineStore): DebriefView {
  const view = getDebrief(store.getState());
  if (view === null) throw new Error('getDebrief returned null in ACT4');
  return view;
}

/** A real ACT4 store whose Debrief is unavailable: the Run holds no Final_Choice. */
function act4StoreWithoutDebrief(): EngineStore {
  const real = createStore(reachAct4());
  let source = real.getState();
  let broken = { ...source, run: { ...source.run, finalChoice: null } };
  return {
    ...real,
    getState: () => {
      const state = real.getState();
      if (state !== source) {
        source = state;
        broken = { ...state, run: { ...state.run, finalChoice: null } };
      }
      return broken;
    },
  };
}

const textOf = (dictionary: Record<string, string>, key: string): string => dictionary[key] as string;

describe('DebriefScreen', () => {
  describe.each(CHOICES)('with a real ACT4 state for %s', (choice) => {
    test('shows the stamp, four timeline steps in order, five results, two alternatives, two links, the scammed line and the fiction note', () => {
      const store = act4Store(choice);
      render(<DebriefScreen store={store} />);
      const view = debriefOf(store);
      expect(getPhase(store.getState())).toBe('ACT4');
      const root = screen.getByTestId('debrief-screen');

      expect(screen.getByTestId('debrief-stamp').textContent).toBe(uiEn[FLASHBACK_UI_KEYS.debriefStamp]);
      const steps = screen.getAllByTestId('debrief-timeline-step');
      expect(view.timelineKeys).toHaveLength(4);
      expect(steps.map((step) => step.textContent)).toEqual(view.timelineKeys.map((key) => textOf(en, key)));
      expect(screen.getAllByTestId('debrief-skill')).toHaveLength(5);
      expect(screen.getAllByTestId('debrief-skill').map((item) => item.getAttribute('data-skill'))).toEqual(
        view.skillResults.map((result) => result.skill),
      );
      expect(screen.getAllByTestId('debrief-alternative')).toHaveLength(2);
      expect(
        screen.getAllByTestId('debrief-alternative').map((item) => item.getAttribute('data-outcome')),
      ).toEqual(view.alternativeConsequences.map((alternative) => alternative.outcome));
      expect(screen.getAllByTestId('debrief-news-link')).toHaveLength(2);
      expect(within(root).getByTestId('debrief-download-rule-card').textContent).toBe(
        uiEn[FLASHBACK_UI_KEYS.debriefDownload],
      );
      expect(screen.getByTestId('debrief-scammed').textContent).toBe(textOf(en, view.scammedLineKey));
      expect(screen.getByTestId('debrief-fiction-note').textContent).toBe(textOf(en, view.fictionNoteKey));
      expect(within(root).getByTestId('debrief-language')).toBeTruthy();
      expect(within(root).getByTestId('debrief-restart')).toBeTruthy();
    });

    test('shows no title of the chosen ending and no total score', () => {
      const store = act4Store(choice);
      render(<DebriefScreen store={store} />);
      const root = screen.getByTestId('debrief-screen');
      const view = debriefOf(store);
      const chosenTitle = view.outcome === 'bad' ? 'consequence.bad.title' : view.outcome === 'best' ? 'consequence.best.title' : 'consequence.neutral.title';
      expect(ENDING_TITLE_KEYS).toContain(chosenTitle);
      expect(root.textContent).not.toContain(textOf(en, chosenTitle));
      expect(root.textContent).not.toMatch(/\d+\s*\/\s*\d+/);
      expect(root.textContent).not.toMatch(/total score|tổng điểm/i);
    });
  });

  test('shows the parts in the order of the task: heading, stamp, timeline, results, alternatives, news, scammed line, note, language, restart', () => {
    render(<DebriefScreen store={act4Store('CHOICE_B')} />);
    const ids = [
      screen.getByRole('heading', { level: 1 }),
      screen.getByTestId('debrief-stamp'),
      screen.getByTestId('debrief-timeline'),
      screen.getByTestId('debrief-skills'),
      screen.getByTestId('debrief-alternatives'),
      screen.getByTestId('debrief-news'),
      screen.getByTestId('debrief-scammed'),
      screen.getByTestId('debrief-fiction-note'),
      screen.getByTestId('debrief-language'),
      screen.getByTestId('debrief-restart'),
    ];
    ids.slice(1).forEach((node, index) => {
      const previous = ids[index]!;
      expect(previous.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
  });

  test('keyboard focus moves onto the heading and no control has default focus', () => {
    render(<DebriefScreen store={act4Store('CHOICE_A')} />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe(uiEn[FLASHBACK_UI_KEYS.debriefHeading]);
    expect(document.activeElement).toBe(heading);
    expect(['BUTTON', 'A']).not.toContain(document.activeElement?.tagName);
  });

  test('the root has the debrief-screen marker', () => {
    render(<DebriefScreen store={act4Store('CHOICE_C')} />);
    expect(screen.getByTestId('debrief-screen').tagName).toBe('SECTION');
  });

  test('a Language switch keeps the screen and re-renders the text', () => {
    const store = act4Store('CHOICE_C');
    render(<DebriefScreen store={store} />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe(uiEn[FLASHBACK_UI_KEYS.debriefHeading]);

    act(() => store.dispatch(setLanguage('VI')));
    const view = debriefOf(store);
    expect(screen.getByTestId('debrief-screen')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 })).toBe(heading);
    expect(heading.textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefHeading]);
    expect(document.activeElement).toBe(heading);
    expect(screen.getByTestId('debrief-stamp').textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefStamp]);
    expect(screen.getAllByTestId('debrief-timeline-step').map((step) => step.textContent)).toEqual(
      view.timelineKeys.map((key) => textOf(vi, key)),
    );
    expect(screen.getByTestId('debrief-scammed').textContent).toBe(textOf(vi, view.scammedLineKey));
    expect(screen.getByTestId('debrief-download-rule-card').textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefDownload]);
    expect(screen.getByTestId('debrief-fiction-note').textContent).toBe(textOf(vi, view.fictionNoteKey));
    expect(screen.getByTestId('restart-play-again').textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefPlayAgain]);
    expect(screen.getAllByTestId('debrief-skill')).toHaveLength(5);
  });

  test('when getDebrief is null in ACT4 it shows the unavailable notice and both restart buttons', () => {
    const store = act4StoreWithoutDebrief();
    render(<DebriefScreen store={store} />);
    expect(getPhase(store.getState())).toBe('ACT4');
    expect(getDebrief(store.getState())).toBeNull();
    expect(screen.getByTestId('debrief-screen')).toBeTruthy();
    expect(screen.getByTestId('debrief-unavailable').textContent).toBe(uiEn[FLASHBACK_UI_KEYS.debriefUnavailable]);
    expect(screen.getByTestId('restart-play-again')).toBeTruthy();
    expect(screen.getByTestId('restart-to-board')).toBeTruthy();
    expect(screen.queryByTestId('debrief-download-rule-card')).toBeNull();
    expect(screen.queryByTestId('debrief-stamp')).toBeNull();
    expect(screen.queryByTestId('debrief-skills')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));

    act(() => store.dispatch(setLanguage('VI')));
    expect(screen.getByTestId('debrief-unavailable').textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefUnavailable]);
  });

  test('Rule Card failure shows the error text and leaves both Restart_Actions usable (R14.6)', async () => {
    const store = act4Store('CHOICE_C');
    render(<DebriefScreen store={store} />);

    // Heading keeps default focus; download button is not default focus (R13.7).
    const downloadButton = screen.getByTestId('debrief-download-rule-card');
    expect(document.activeElement).not.toBe(downloadButton);

    // In jsdom, FontFace is absent so ruleCardFont.load() rejects cleanly.
    fireEvent.click(downloadButton, { detail: 1 });
    const errorNotice = await screen.findByTestId('debrief-rule-card-error');
    expect(errorNotice.textContent).toBe(uiEn[FLASHBACK_UI_KEYS.debriefCardError]);

    // Both Restart buttons remain enabled and functional.
    const playAgain = screen.getByTestId('restart-play-again') as HTMLButtonElement;
    const toBoard = screen.getByTestId('restart-to-board') as HTMLButtonElement;
    expect(playAgain.disabled).toBe(false);
    expect(toBoard.disabled).toBe(false);

    fireEvent.click(playAgain, { detail: 1 });
    expect(getPhase(store.getState())).toBe('CASE_BRIEFING');
  });
});