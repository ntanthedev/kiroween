import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { createStore, getDebrief, setLanguage, type ChoiceId, type DebriefView } from '../../engine';
import { reachAct4 } from '../../engine/__fixtures__/reach';
import { en } from '../../locales/en';
import type { UiLanguage } from '../../locales/ui';
import { vi } from '../../locales/vi';
import { NewsLinks } from './NewsLinks';

function debriefOf(choice: ChoiceId, language: UiLanguage): DebriefView {
  const store = createStore(reachAct4({ choice }));
  store.dispatch(setLanguage(language));
  const view = getDebrief(store.getState());
  if (view === null) throw new Error('getDebrief returned null in ACT4');
  return view;
}

describe('NewsLinks', () => {
  test.each(['CHOICE_A', 'CHOICE_B', 'CHOICE_C'] as const)(
    'renders each link as a new-tab anchor with its exact url, title and description (%s)',
    (choice) => {
      const view = debriefOf(choice, 'EN');
      render(<NewsLinks language="EN" links={view.newsLinks} />);
      const anchors = screen.getAllByRole('link');
      expect(anchors).toHaveLength(2);
      expect(anchors).toHaveLength(view.newsLinks.length);
      view.newsLinks.forEach((link, index) => {
        const anchor = anchors[index]!;
        expect(anchor.getAttribute('href')).toBe(link.url);
        expect(anchor.getAttribute('target')).toBe('_blank');
        expect(anchor.getAttribute('rel')).toBe('noopener noreferrer');
        expect(anchor.textContent).toBe(en[link.titleKey as keyof typeof en]);
        const item = anchor.closest('li')!;
        expect(within(item).getByText(en[link.descriptionKey as keyof typeof en])).toBeTruthy();
      });
    },
  );

  test('no other control leads to another origin', () => {
    const view = debriefOf('CHOICE_C', 'EN');
    const { container } = render(<NewsLinks language="EN" links={view.newsLinks} />);
    expect(container.querySelectorAll('a')).toHaveLength(view.newsLinks.length);
    expect(container.querySelector('button, form, [role="button"], [onclick]')).toBeNull();
    expect(container.querySelectorAll('[href]')).toHaveLength(view.newsLinks.length);
  });

  test('the language note shows in EN beside each link and not in VI', () => {
    const inEn = debriefOf('CHOICE_C', 'EN');
    expect(inEn.newsLinks.every((link) => link.languageNoteKey !== null)).toBe(true);
    const first = render(<NewsLinks language="EN" links={inEn.newsLinks} />);
    const notes = screen.getAllByTestId('debrief-news-note');
    expect(notes.map((note) => note.textContent)).toEqual([en['debrief.news.1.languageNote'], en['debrief.news.2.languageNote']]);
    notes.forEach((note, index) => expect(note.closest('li')).toBe(screen.getAllByTestId('debrief-news-item')[index]));
    first.unmount();

    const inVi = debriefOf('CHOICE_C', 'VI');
    expect(inVi.newsLinks.every((link) => link.languageNoteKey === null)).toBe(true);
    const { container } = render(<NewsLinks language="VI" links={inVi.newsLinks} />);
    expect(screen.queryByTestId('debrief-news-note')).toBeNull();
    expect(screen.getByText(vi['debrief.news.1.title'])).toBeTruthy();
    for (const element of Array.from(container.querySelectorAll('a, p'))) {
      expect(element.hasAttribute('data-evidence')).toBe(true);
    }
  });
});
