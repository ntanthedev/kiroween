// RD-M1 acceptance journey (task 7.1; R1.1, R1.3, R1.4, R3.4, R3.5, R9.2, R10.2,
// R10.9, R11.5, R11.8, R13.2, R13.4, R13.5, R13.7, R13.8, R16.1, R16.5, R19.4,
// R21.1, R22.1, R22.2, R22.11, R22.13):
// Plays the real investigation to the ACT3_Handoff marker, then verifies the full
// Branch C (`Answer`) path through Rewind -> Beats 1..4 -> Best Consequence ->
// Debrief_Screen -> "Play Case #01 again" -> CASE_BRIEFING, plus 1280x720
// non-clipping and non-coverage checks on Beat 4 captions and Consequence texts.
import { expect, test, type Page } from '@playwright/test';
import { en } from '../../../src/locales/en';
import { uiEn } from '../../../src/locales/ui.en';
import {
  act3Hud,
  act3Screen,
  advanceClock,
  choosePhoneAction,
  confirmDeposit,
  continueBeat,
  continueControl,
  debriefScreen,
  expectAct3Handoff,
  finishJourney,
  phoneAction,
  phoneActions,
  pointerLockHeld,
  startJourney,
  waitForPhoneActionsEnabled,
} from './helpers';

const VIEWPORT = { width: 1280, height: 720 } as const;

type GeometryAudit = {
  readonly checkedCount: number;
  readonly violations: readonly string[];
};

/**
 * Checks at 1280x720 that every matched element lies inside the viewport, has no
 * horizontal overflow clipping (`scrollWidth <= clientWidth`), is not overlapped by
 * another checked sibling item, and is not covered by any painting element above it
 * (with `pointer-events` forced on so effect layers participate in `elementsFromPoint`,
 * matching R10.9, R19.2 and R19.4).
 */
async function assertUnclippedAndUncovered(
  page: Page,
  selectors: readonly string[],
  label: string,
  checkPairwiseOverlap = false,
): Promise<void> {
  const result: GeometryAudit = await page.evaluate(
    ({ selList, pairwise }) => {
      const violations: string[] = [];
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      type BoxItem = { desc: string; el: Element; rect: DOMRect };
      const items: BoxItem[] = [];
      for (const selector of selList) {
        const matched = Array.from(document.querySelectorAll(selector));
        if (matched.length === 0) {
          violations.push(`selector "${selector}" matched 0 elements`);
          continue;
        }
        matched.forEach((el, idx) => {
          const rect = el.getBoundingClientRect();
          const desc = `${selector}[${idx}]`;
          items.push({ desc, el, rect });
          if (rect.width <= 0 || rect.height <= 0) {
            violations.push(`${desc} has empty bounding box (${rect.width}x${rect.height})`);
          }
          if (el.scrollWidth > el.clientWidth + 1) {
            violations.push(`${desc} clipped horizontally: scrollWidth=${el.scrollWidth} > clientWidth=${el.clientWidth}`);
          }
          if (rect.left < -0.5 || rect.top < -0.5 || rect.right > vw + 0.5 || rect.bottom > vh + 0.5) {
            violations.push(
              `${desc} lies outside viewport ${vw}x${vh}: [${Math.round(rect.left)},${Math.round(rect.top)},${Math.round(rect.right)},${Math.round(rect.bottom)}]`,
            );
          }
        });
      }

      if (pairwise) {
        for (let i = 0; i < items.length; i++) {
          for (let j = i + 1; j < items.length; j++) {
            const a = items[i]!;
            const b = items[j]!;
            if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
            const overlapX = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
            const overlapY = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
            if (overlapX > 1 && overlapY > 1) {
              violations.push(`${a.desc} overlaps ${b.desc} by ${Math.round(overlapX)}x${Math.round(overlapY)}px`);
            }
          }
        }
      }

      const paints = (element: Element): boolean => {
        if (element instanceof SVGElement) return true;
        if (['IMG', 'CANVAS', 'VIDEO', 'PICTURE', 'OBJECT', 'EMBED', 'IFRAME'].includes(element.tagName)) return true;
        const cs = getComputedStyle(element);
        if (cs.visibility !== 'visible' || Number(cs.opacity) === 0) return false;
        const bg = cs.backgroundColor;
        const rgba = /^rgba?\((.*)\)$/.exec(bg.trim());
        if (rgba === null) return true;
        const parts = (rgba[1] ?? '')
          .split(/[\s,/]+/)
          .filter((p) => p !== '')
          .map(Number);
        const alpha = parts.length > 3 ? (parts[3] ?? 1) : 1;
        if (alpha > 0) return true;
        if (cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || cs.filter !== 'none') return true;
        const backdrop = cs.getPropertyValue('backdrop-filter');
        if (backdrop !== '' && backdrop !== 'none') return true;
        return Array.from(element.childNodes).some(
          (child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? '').trim() !== '',
        );
      };

      const style = document.createElement('style');
      style.textContent = '*, *::before, *::after { pointer-events: auto !important; }';
      document.head.appendChild(style);
      try {
        for (const { desc, el, rect } of items) {
          if (rect.width <= 0 || rect.height <= 0) continue;
          const x = Math.min(vw - 1, Math.max(1, rect.left + rect.width / 2));
          const y = Math.min(vh - 1, Math.max(1, rect.top + rect.height / 2));
          const stack = document.elementsFromPoint(x, y);
          const idx = stack.findIndex((node) => el.contains(node));
          if (idx < 0) {
            violations.push(`${desc} is not hit-testable at (${Math.round(x)}, ${Math.round(y)})`);
            continue;
          }
          const blockers = stack.slice(0, idx).filter((node) => !node.contains(el) && paints(node));
          if (blockers.length > 0) {
            const names = blockers.map((b) => b.getAttribute('data-testid') ?? b.tagName.toLowerCase()).join(' > ');
            violations.push(`${desc} is covered at (${Math.round(x)}, ${Math.round(y)}) by ${names}`);
          }
        }
      } finally {
        style.remove();
      }

      return { checkedCount: items.length, violations };
    },
    { selList: selectors, pairwise: checkPairwiseOverlap },
  );

  expect(result.checkedCount, `${label}: checked at least one element`).toBeGreaterThan(0);
  expect(result.violations, `${label}: 1280x720 non-clipping and non-coverage violations`).toEqual([]);
}

test('R22.2 acceptance journey (Branch C): handoff -> rewind -> Beats 1-4 -> Answer -> Best Consequence -> Debrief -> replay', async ({
  page,
  baseURL,
}) => {
  // Margin for CI software WebGL during the real investigation phase.
  test.setTimeout(240_000);
  expect(page.viewportSize()).toEqual(VIEWPORT);

  const network = await startJourney(page, { language: 'EN' });

  // 1. Immediately after handoff: RewindScreen shows with no Beat_Panel and no IR HUD (R1.1, R1.3, R1.4, R3.4, R22.1).
  const screen = act3Screen(page);
  await expect(screen).toBeVisible();
  await expect(screen).toHaveAttribute('data-screen', 'rewind');
  await expect(page.getByTestId('rewind-screen')).toBeVisible();
  await expect(page.getByTestId('beat-panel')).toHaveCount(0);
  await expect(continueControl(page)).toHaveCount(0);
  await expect(page.getByTestId('beat1-confirm')).toHaveCount(0);
  await expect(phoneActions(page)).toHaveCount(0);

  await expectAct3Handoff(page);
  for (const irTestId of ['hud', 'crosshair', 'label-bar', 'clue-notice', 'hint-panel', 'click-to-continue']) {
    await expect(page.getByTestId(irTestId), `IR element ${irTestId} removed at ACT3 handoff`).toHaveCount(0);
  }
  await expect(act3Hud(page)).toBeVisible();
  await expect(act3Hud(page).getByTestId('hud-clock')).toHaveText('23:40');
  await expect(act3Hud(page).getByTestId('hud-pause')).toBeVisible();

  // 2. Advance clock past rewind -> Beat 1 (R3.5, R6.1–R6.7).
  await advanceClock(page);
  await expect(screen).toHaveAttribute('data-screen', 'beat');
  await expect(screen).toHaveAttribute('data-beat', '1');
  await expect(page.getByTestId('rewind-screen')).toHaveCount(0);
  await expect(act3Hud(page).getByTestId('hud-clock')).toHaveText(en['clock.beat1Date']!);
  await expect(page.getByTestId('beat-panel')).toBeVisible();
  await expect(page.getByTestId('beat1-ad')).toHaveText(uiEn['ui.flashback.beat1.ad']!);
  await expect(page.getByTestId('beat1-order')).toHaveText(uiEn['ui.flashback.beat1.order']!);
  await expect(page.getByTestId('beat1-result')).toHaveCount(0);
  await expect(page.getByTestId('beat-explanation')).toHaveCount(0);
  await expect(continueControl(page)).toHaveCount(0);

  await confirmDeposit(page);
  await expect(page.getByTestId('beat1-result')).toHaveText(en['beat.1.depositResult']!);
  await expect(page.getByTestId('beat-explanation')).toHaveText(en['beat.1.explanation']!);
  await expect(continueControl(page)).toBeVisible();

  // 3. Continue -> Beat 2 (R7.1, R7.3–R7.5).
  await continueBeat(page);
  await expect(act3Hud(page).getByTestId('hud-clock')).toHaveText(en['clock.beat2Date']!);
  await expect(page.getByTestId('beat2-deposit')).toHaveText(uiEn['ui.flashback.beat2.deposit']!);
  await expect(page.getByTestId('beat2-withdrawal')).toHaveText(uiEn['ui.flashback.beat2.withdrawal']!);
  await advanceClock(page);
  await expect(page.getByTestId('beat2-message')).toHaveCount(4);
  await expect(page.getByTestId('beat2-messages')).toContainText(uiEn['ui.flashback.beat2.group.1']!);
  await expect(page.getByTestId('beat2-messages')).toContainText(uiEn['ui.flashback.beat2.group.2']!);
  await expect(page.getByTestId('beat-explanation')).toHaveText(en['beat.2.explanation']!);
  await expect(continueControl(page)).toBeVisible();

  // 4. Continue -> Beat 3 (R8.1–R8.5).
  await continueBeat(page);
  await expect(act3Hud(page).getByTestId('hud-clock')).toHaveText(en['clock.beat3Date']!);
  await advanceClock(page);
  await expect(page.getByTestId('laptop-screen')).toHaveAttribute('data-tone', 'alert');
  await expect(page.getByTestId('beat3-balance')).toHaveText(uiEn['ui.flashback.beat3.balance']!);
  await expect(page.getByTestId('beat3-frozen')).toHaveText(uiEn['ui.flashback.beat3.frozen']!);
  await expect(page.getByTestId('beat3-gone')).toHaveText(uiEn['ui.flashback.beat3.gone']!);
  await expect(page.getByTestId('beat-explanation')).toHaveText(en['beat.3.explanation']!);
  await expect(continueControl(page)).toBeVisible();

  // 5. Continue -> Beat 4 (R9.1, R9.2, R9.7, R10.1, R10.2, R10.6, R10.9, R19.4).
  await continueBeat(page);
  await expect(act3Hud(page).getByTestId('hud-clock')).toHaveText(en['clock.decision']!);
  await expect(page.getByTestId('beat-explanation')).toHaveCount(0);
  await expect(continueControl(page)).toHaveCount(0);
  await expect(phoneActions(page)).toHaveCount(3);

  // Before the Beat 4 message sequence ends, all 3 Phone_Action_Buttons are disabled and Minh's call is not shown yet.
  await expect(page.getByTestId('beat4-call')).toHaveCount(0);
  await expect(phoneAction(page, 'transfer')).toBeDisabled();
  await expect(phoneAction(page, 'decline')).toBeDisabled();
  await expect(phoneAction(page, 'answer')).toBeDisabled();

  // Once the sequence ends and Minh's incoming call shows, all 3 Phone_Action_Buttons become enabled.
  await waitForPhoneActionsEnabled(page);
  await expect(page.getByTestId('beat4-message')).toHaveCount(3);
  await expect(page.getByTestId('beat4-messages')).toContainText(en['beat.4.officerMessage']!);
  await expect(page.getByTestId('beat4-call')).toHaveText(en['beat.4.incomingCall']!);

  // R10.9 & R19.4 at 1280x720: captions and Beat 4 items lie unclipped inside the viewport and uncovered.
  await assertUnclippedAndUncovered(
    page,
    [
      '[data-testid="beat4-thread-title"]',
      '[data-testid="beat4-message"]',
      '[data-testid="beat4-call"]',
      '[data-testid="phone-action"]',
      '[data-testid="phone-action-caption"]',
    ],
    'Beat 4 phone panel and captions',
    true,
  );

  // 6. Choose Answer -> Best Consequence (R10.5, R11.1, R11.5–R11.8, R19.4).
  await choosePhoneAction(page, 'answer');
  await expect(phoneActions(page)).toHaveCount(0);
  await expect(page.getByTestId('consequence-screen')).toHaveAttribute('data-outcome', 'best');
  await expect(page.getByTestId('consequence-title')).toHaveText(en['consequence.best.title']!);
  await expect(page.getByTestId('consequence-text')).toHaveText(en['consequence.best.text']!);
  const moneyLine = page.getByTestId('consequence-money');
  await expect(moneyLine).toHaveText(en['consequence.best.money']!);
  await expect(moneyLine).toContainText('300,000,000 VND');
  await expect(moneyLine).toContainText('before 23:15');
  await expect(moneyLine).toContainText('20,000,000 VND');
  await expect(moneyLine).toContainText('is kept');

  await assertUnclippedAndUncovered(
    page,
    ['[data-testid="consequence-title"]', '[data-testid="consequence-text"]', '[data-testid="consequence-money"]'],
    'Consequence screen texts',
    true,
  );

  await advanceClock(page);
  await expect(continueControl(page)).toBeVisible();

  // 7. Continue -> Debrief_Screen (R1.3, R13.2, R13.4, R13.5, R13.7, R13.8, R15.1).
  await continueBeat(page);
  const debrief = debriefScreen(page);
  await expect(debrief).toBeVisible();
  await expect(act3Screen(page)).toHaveCount(0);
  expect(await pointerLockHeld(page)).toBe(false);

  await expect(debrief.getByTestId('debrief-stamp')).toHaveText(uiEn['ui.debrief.stamp']!);
  await expect(debrief.getByTestId('debrief-timeline-step')).toHaveCount(4);
  await expect(debrief.getByTestId('debrief-skill')).toHaveCount(5);
  const skillOrder = await debrief
    .getByTestId('debrief-skill')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-skill')));
  expect(skillOrder).toEqual(['findSource', 'analyze', 'evaluate', 'actCorrectly', 'shareResponsibly']);

  await expect(debrief.getByTestId('debrief-alternative')).toHaveCount(2);
  const altOutcomes = await debrief
    .getByTestId('debrief-alternative')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-outcome')));
  expect(altOutcomes).toEqual(['bad', 'neutral']);
  await expect(debrief.getByTestId('debrief-alternatives').getByRole('button')).toHaveCount(0);

  await expect(debrief.getByTestId('debrief-news-link')).toHaveCount(2);
  await expect(debrief.getByTestId('debrief-scammed')).toHaveText(en['debrief.scammedLine']!);
  await expect(debrief.getByTestId('debrief-fiction-note')).toHaveText(en['debrief.fictionNote']!);

  // R13.7: keyboard focus lands on the Debrief_Screen heading.
  await expect(page.locator('#debrief-heading')).toBeFocused();

  // 8. "Play Case #01 again" -> CASE_BRIEFING (R16.1, R16.5).
  const playAgain = debrief.getByTestId('restart-play-again');
  await expect(playAgain).toHaveText(uiEn['ui.debrief.playAgain']!);
  await playAgain.click();
  await expect(page.getByTestId('case-briefing')).toBeVisible();
  await expect(debrief).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  // R21.1 & R22.11: zero foreign-origin network requests across the entire journey.
  finishJourney(network, baseURL);
});
