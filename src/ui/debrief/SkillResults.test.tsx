import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { createStore, getDebrief, setLanguage, SKILL_IDS, type ChoiceId, type DebriefView } from '../../engine';
import { reachAct4, type ReachAct4Options } from '../../engine/__fixtures__/reach';
import { en } from '../../locales/en';
import type { UiLanguage } from '../../locales/ui';
import { vi } from '../../locales/vi';
import { SkillResults } from './SkillResults';

/** The `getDebrief` result of a real ACT4 Run, read in `language`. */
function debriefOf(options: ReachAct4Options, language: UiLanguage = 'EN'): DebriefView {
  const store = createStore(reachAct4(options));
  store.dispatch(setLanguage(language));
  const view = getDebrief(store.getState());
  if (view === null) throw new Error('getDebrief returned null in ACT4');
  return view;
}

function renderResults(view: DebriefView, language: UiLanguage = 'EN') {
  return render(
    <SkillResults
      language={language}
      results={view.skillResults}
      mistakenTransferLineKey={view.mistakenTransferLineKey}
      shareInviteKey={view.shareInviteKey}
    />,
  );
}

const CHOICES: readonly ChoiceId[] = ['CHOICE_A', 'CHOICE_B', 'CHOICE_C'];

describe('SkillResults', () => {
  test.each(CHOICES)('shows the five results in the returned order with name, level and line (%s)', (choice) => {
    const view = debriefOf({ choice });
    renderResults(view);
    const items = screen.getAllByTestId('debrief-skill');
    expect(items.map((item) => item.getAttribute('data-skill'))).toEqual(view.skillResults.map((r) => r.skill));
    expect(items.map((item) => item.getAttribute('data-skill'))).toEqual([...SKILL_IDS]);
    view.skillResults.forEach((result, index) => {
      const item = items[index]!;
      expect(within(item).getByText(en[result.skillNameKey as keyof typeof en])).toBeTruthy();
      expect(within(item).getByText(en[result.levelKey as keyof typeof en])).toBeTruthy();
      expect(within(item).getByText(en[result.lineKey as keyof typeof en])).toBeTruthy();
      expect(item.getAttribute('data-level')).toBe(result.level);
    });
  });

  test('shows no total score, no ending title and no button', () => {
    const view = debriefOf({ choice: 'CHOICE_B' });
    const { container } = renderResults(view);
    expect(container.querySelector('button')).toBeNull();
    expect(container.textContent).not.toMatch(/\d+\s*\/\s*\d+/);
    expect(container.textContent).not.toMatch(/total|tổng điểm/i);
    for (const key of ['consequence.bad.title', 'consequence.neutral.title', 'consequence.best.title'] as const) {
      expect(container.textContent).not.toContain(en[key]);
    }
  });

  test('the mistaken-transfer line sits beside Evaluate only after a Mistaken_Transfer', () => {
    const without = debriefOf({ choice: 'CHOICE_C' });
    expect(without.mistakenTransferLineKey).toBeNull();
    const first = renderResults(without);
    expect(screen.queryByText(en['debrief.mistakenTransferLine'])).toBeNull();
    first.unmount();

    const withTransfer = debriefOf({ choice: 'CHOICE_C', mistakenTransfer: true });
    expect(withTransfer.mistakenTransferLineKey).not.toBeNull();
    renderResults(withTransfer);
    const line = screen.getByText(en['debrief.mistakenTransferLine']);
    expect(screen.getAllByText(en['debrief.mistakenTransferLine'])).toHaveLength(1);
    expect(line.closest('[data-skill]')?.getAttribute('data-skill')).toBe('evaluate');
  });

  test('the share invitation sits beside Share responsibly only while that skill needs attention', () => {
    const needs = debriefOf({ choice: 'CHOICE_A' });
    expect(needs.shareInviteKey).not.toBeNull();
    const first = renderResults(needs);
    const invite = screen.getByText(en['debrief.shareInvite']);
    expect(invite.closest('[data-skill]')?.getAttribute('data-skill')).toBe('shareResponsibly');
    first.unmount();

    const good = debriefOf({ choice: 'CHOICE_C' });
    expect(good.shareInviteKey).toBeNull();
    renderResults(good);
    expect(screen.queryByText(en['debrief.shareInvite'])).toBeNull();
  });

  test('the text is Evidence_Text and follows the Language', () => {
    const view = debriefOf({ choice: 'CHOICE_A', mistakenTransfer: true }, 'VI');
    const { container } = renderResults(view, 'VI');
    expect(screen.getByText(vi['debrief.skill.evaluate.name'])).toBeTruthy();
    expect(screen.getByText(vi['debrief.mistakenTransferLine'])).toBeTruthy();
    const texts = Array.from(container.querySelectorAll('p, h3'));
    expect(texts.length).toBeGreaterThan(0);
    for (const element of texts) expect(element.hasAttribute('data-evidence')).toBe(true);
  });
});
