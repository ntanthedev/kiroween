// RD-M1 choice-once journey (task 7.3; R10.2, R10.3, R10.4, R10.5, R10.6, R10.7,
// R12.2, R22.7, R22.11, R22.13):
// Real player clicks and key presses only (no store access, no test hooks):
// Run 1: clicking disabled `Transfer 20,000,000 VND` -> no Consequence; once enabled,
// pressing Enter on default focus (message thread) -> no Consequence; double-clicking
// `Answer` then trying to click `Decline` -> Best Consequence, unchanged across
// Pause_Menu open/close & Language switch, debrief shows "Act correctly" Good.
// Run 2 (via "Play Case #01 again"): play to Beat 4, focus `Decline` by keyboard and
// press Enter rapidly including held-key repeats -> Neutral Consequence, unchanged
// after reopening Pause_Menu.
import { expect, test } from '@playwright/test';
import { en } from '../../../src/locales/en';
import { vi } from '../../../src/locales/vi';
import {
  act3Hud,
  act3Screen,
  continueBeat,
  debriefScreen,
  finishJourney,
  phoneAction,
  phoneActions,
  playToAct3Handoff,
  playToBeat,
  startJourney,
  waitForPhoneActionsEnabled,
} from './helpers';

test('R22.7 choice-once journey: disabled click, default focus Enter, double-click Answer, and Run 2 held Enter on Decline', async ({
  page,
  baseURL,
}) => {
  // Two full real-input runs (Run 1 + Run 2 after "Play Case #01 again"); allow extra CI WebGL margin.
  test.setTimeout(360_000);

  // --- Run 1: Beat 4 disabled click, default-focus Enter, double-click Answer -> Best Consequence ---
  const network = await startJourney(page, { language: 'EN' });
  await playToBeat(page, 4);

  // 1. Default focus lands on the message thread (R10.6); clicking disabled `Transfer 20,000,000 VND` -> no Consequence.
  await expect(page.getByTestId('beat4-thread')).toBeFocused();
  const transferButton = phoneAction(page, 'transfer');
  await expect(transferButton).toBeDisabled();
  const transferBox = await transferButton.boundingBox();
  expect(transferBox, 'Transfer button has a bounding box while disabled').not.toBeNull();
  await page.mouse.click(transferBox!.x + transferBox!.width / 2, transferBox!.y + transferBox!.height / 2);
  await expect(act3Screen(page)).toHaveAttribute('data-screen', 'beat');
  await expect(act3Screen(page)).toHaveAttribute('data-beat', '4');
  await expect(page.getByTestId('consequence-screen')).toHaveCount(0);

  // 2. Once enabled, no Phone_Action_Button holds default focus and pressing Enter shows no Consequence.
  await waitForPhoneActionsEnabled(page);
  await expect(phoneAction(page, 'transfer')).not.toBeFocused();
  await expect(phoneAction(page, 'decline')).not.toBeFocused();
  await expect(phoneAction(page, 'answer')).not.toBeFocused();
  await page.keyboard.press('Enter');
  await expect(act3Screen(page)).toHaveAttribute('data-screen', 'beat');
  await expect(act3Screen(page)).toHaveAttribute('data-beat', '4');
  await expect(page.getByTestId('consequence-screen')).toHaveCount(0);
  await expect(phoneAction(page, 'answer')).toBeEnabled();

  // 3. Double-click `Answer`, then immediately try to click `Decline` -> Best Consequence stays locked in.
  const declineBox = await phoneAction(page, 'decline').boundingBox();
  expect(declineBox, 'Decline button has a bounding box before Answer').not.toBeNull();
  await phoneAction(page, 'answer').dblclick();
  await page.mouse.click(declineBox!.x + declineBox!.width / 2, declineBox!.y + declineBox!.height / 2);

  await expect(act3Screen(page)).toHaveAttribute('data-screen', 'consequence');
  await expect(page.getByTestId('consequence-screen')).toHaveAttribute('data-outcome', 'best');
  await expect(page.getByTestId('consequence-title')).toHaveText(en['consequence.best.title']!);
  await expect(phoneActions(page)).toHaveCount(0);

  // 4. Open/close Pause_Menu and switch Language -> same Best Consequence remains, no return to Beat 4.
  await act3Hud(page).getByTestId('hud-pause').click();
  await expect(page.getByTestId('pause-menu')).toBeVisible();
  await page.getByTestId('settings-language-VI').click();
  await expect(page.getByTestId('settings-language-VI')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('pause-resume').click();
  await expect(page.getByTestId('pause-menu')).toHaveCount(0);
  await expect(act3Screen(page)).toHaveAttribute('data-screen', 'consequence');
  await expect(page.getByTestId('consequence-screen')).toHaveAttribute('data-outcome', 'best');
  await expect(page.getByTestId('consequence-title')).toHaveText(vi['consequence.best.title']!);
  await expect(phoneActions(page)).toHaveCount(0);

  // Switch back to EN via Pause_Menu before checking Debrief in EN.
  await act3Hud(page).getByTestId('hud-pause').click();
  await expect(page.getByTestId('pause-menu')).toBeVisible();
  await page.getByTestId('settings-language-EN').click();
  await expect(page.getByTestId('settings-language-EN')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('pause-resume').click();
  await expect(page.getByTestId('pause-menu')).toHaveCount(0);
  await expect(page.getByTestId('consequence-screen')).toHaveAttribute('data-outcome', 'best');
  await expect(page.getByTestId('consequence-title')).toHaveText(en['consequence.best.title']!);

  // 5. Continue to Debrief -> "Act correctly" is Good.
  await continueBeat(page);
  const debrief = debriefScreen(page);
  await expect(debrief).toBeVisible();
  const actCorrectly = debrief.locator('[data-testid="debrief-skill"][data-skill="actCorrectly"]');
  await expect(actCorrectly.locator('[data-evidence="debrief-skill-actCorrectly-name"]')).toHaveText(
    en['debrief.skill.actCorrectly.name']!,
  );
  await expect(actCorrectly.locator('[data-evidence="debrief-skill-actCorrectly-level"]')).toHaveText(
    en['debrief.level.good']!,
  );

  // --- Run 2: start via "Play Case #01 again", focus Decline by keyboard, rapid + held Enter -> Neutral ---
  await debrief.getByTestId('restart-play-again').click();
  await expect(page.getByTestId('case-briefing')).toBeVisible();
  await playToAct3Handoff(page);
  await playToBeat(page, 4);
  await waitForPhoneActionsEnabled(page);

  // Default focus on Beat 4 is the message thread: Enter there records no choice (R10.6).
  await expect(page.getByTestId('beat4-thread')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(act3Screen(page)).toHaveAttribute('data-screen', 'beat');
  await expect(page.getByTestId('consequence-screen')).toHaveCount(0);

  // Navigate to `Decline` using Tab from the default thread focus.
  const declineButton = phoneAction(page, 'decline');
  for (let step = 0; step < 5; step++) {
    const focused = await declineButton.evaluate((node) => document.activeElement === node);
    if (focused) break;
    await page.keyboard.press('Tab');
  }
  await expect(declineButton).toBeFocused();

  // Rapid Enter presses including repeated keydown events while Enter is held down.
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');

  await expect(act3Screen(page)).toHaveAttribute('data-screen', 'consequence');
  await expect(page.getByTestId('consequence-screen')).toHaveAttribute('data-outcome', 'neutral');
  await expect(page.getByTestId('consequence-title')).toHaveText(en['consequence.neutral.title']!);
  await expect(phoneActions(page)).toHaveCount(0);

  // Reopen and close Pause_Menu -> Neutral Consequence stays unchanged.
  await act3Hud(page).getByTestId('hud-pause').click();
  await expect(page.getByTestId('pause-menu')).toBeVisible();
  await page.getByTestId('pause-resume').click();
  await expect(page.getByTestId('pause-menu')).toHaveCount(0);
  await expect(act3Screen(page)).toHaveAttribute('data-screen', 'consequence');
  await expect(page.getByTestId('consequence-screen')).toHaveAttribute('data-outcome', 'neutral');
  await expect(page.getByTestId('consequence-title')).toHaveText(en['consequence.neutral.title']!);
  await expect(phoneActions(page)).toHaveCount(0);

  finishJourney(network, baseURL);
});
