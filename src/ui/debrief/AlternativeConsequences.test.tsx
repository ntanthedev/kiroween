import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  createStore,
  getDebrief,
  setLanguage,
  type Action,
  type ChoiceId,
  type DebriefView,
  type EngineStore,
} from '../../engine';
import { reachAct4 } from '../../engine/__fixtures__/reach';
import { en } from '../../locales/en';
import type { UiLanguage } from '../../locales/ui';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { vi } from '../../locales/vi';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { AlternativeConsequences } from './AlternativeConsequences';

/** A real ACT4 store whose dispatches are recorded, and its `getDebrief` result. */
function act4(choice: ChoiceId, language: UiLanguage = 'EN') {
  const real = createStore(reachAct4({ choice }));
  const actions: Action[] = [];
  const store: EngineStore = {
    ...real,
    dispatch: (action) => {
      actions.push(action);
      real.dispatch(action);
    },
  };
  store.dispatch(setLanguage(language));
  actions.length = 0;
  const view: DebriefView | null = getDebrief(store.getState());
  if (view === null) throw new Error('getDebrief returned null in ACT4');
  return { view, actions };
}

const OUTCOME_OF: Record<ChoiceId, 'bad' | 'neutral' | 'best'> = {
  CHOICE_A: 'bad',
  CHOICE_B: 'neutral',
  CHOICE_C: 'best',
};

describe('AlternativeConsequences', () => {
  test.each(['CHOICE_A', 'CHOICE_B', 'CHOICE_C'] as const)(
    'shows the two outcomes the player did not choose, with title, text and money (%s)',
    (choice) => {
      const { view } = act4(choice);
      render(<AlternativeConsequences language="EN" alternatives={view.alternativeConsequences} />);
      expect(screen.getByRole('heading', { name: uiEn[FLASHBACK_UI_KEYS.debriefAlternatives] })).toBeTruthy();
      const items = screen.getAllByTestId('debrief-alternative');
      expect(items).toHaveLength(2);
      const shown = items.map((item) => item.getAttribute('data-outcome'));
      expect(shown).not.toContain(OUTCOME_OF[choice]);
      expect(new Set(shown).size).toBe(2);
      view.alternativeConsequences.forEach((alternative, index) => {
        const item = items[index]!;
        expect(within(item).getByText(en[alternative.titleKey as keyof typeof en])).toBeTruthy();
        expect(within(item).getByText(en[alternative.textKey as keyof typeof en])).toBeTruthy();
        expect(within(item).getByText(en[alternative.moneyKey as keyof typeof en])).toBeTruthy();
      });
      expect(screen.queryByText(en[`consequence.${OUTCOME_OF[choice]}.title`])).toBeNull();
    },
  );

  test('is read-only: no button and no dispatch', () => {
    const { view, actions } = act4('CHOICE_A');
    const { container } = render(<AlternativeConsequences language="EN" alternatives={view.alternativeConsequences} />);
    expect(container.querySelector('button, [role="button"]')).toBeNull();
    expect(actions).toEqual([]);
  });

  test('the text is Evidence_Text and follows the Language', () => {
    const { view } = act4('CHOICE_B', 'VI');
    const { container } = render(<AlternativeConsequences language="VI" alternatives={view.alternativeConsequences} />);
    expect(screen.getByRole('heading', { name: uiVi[FLASHBACK_UI_KEYS.debriefAlternatives] })).toBeTruthy();
    expect(screen.getByText(vi['consequence.bad.title'])).toBeTruthy();
    for (const element of Array.from(container.querySelectorAll('h3, p'))) {
      expect(element.hasAttribute('data-evidence')).toBe(true);
    }
  });
});
