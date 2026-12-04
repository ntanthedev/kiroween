// RD-M1 language switching journey (task 7.2; R10.5, R20.2, R20.5, R22.6, R22.11, R22.13):
// Starts in VI through START_MENU, switches to EN in the Pause_Menu during Beat 2
// (keeping Beat 2 and the same group messages visible, updating text and clock to `Oct 12`),
// switches Language in the Pause_Menu during Beat 4 after the Phone_Action_Buttons are enabled
// (keeping buttons enabled and keyboard focus unchanged), then chooses and continues to
// Debrief_Screen and switches to VI there (verifying VI debrief text and `lang="vi"`).
import { expect, test, type Page } from '@playwright/test';
import { en } from '../../../src/locales/en';
import { uiEn } from '../../../src/locales/ui.en';
import { uiVi } from '../../../src/locales/ui.vi';
import { vi } from '../../../src/locales/vi';
import {
  act3Hud,
  act3Screen,
  advanceClock,
  choosePhoneAction,
  debriefScreen,
  finishJourney,
  phoneAction,
  playToBeat,
  playToDebrief,
  startJourney,
  waitForPhoneActionsEnabled,
} from './helpers';

async function switchLanguageInPause(page: Page, language: 'VI' | 'EN', openByKey: boolean): Promise<void> {
  if (openByKey) {
    await page.keyboard.press('Escape');
  } else {
    await act3Hud(page).getByTestId('hud-pause').click();
  }
  await expect(page.getByTestId('pause-menu')).toBeVisible();
  const langButton = page.getByTestId(`settings-language-${language}`);
  await langButton.click();
  await expect(langButton).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', language.toLowerCase());
  await page.getByTestId('pause-resume').click();
  await expect(page.getByTestId('pause-menu')).toHaveCount(0);
}

test('R22.6 language switches in Beat 2, Beat 4 (buttons enabled + focus kept), and Debrief', async ({
  page,
  baseURL,
}) => {
  // Margin for CI software WebGL during the real investigation phase.
  test.setTimeout(240_000);

  // 1. Start in VI through START_MENU and play to Beat 2.
  const network = await startJourney(page, { language: 'VI' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');

  await playToBeat(page, 2);
  await advanceClock(page);
  await expect(act3Screen(page)).toHaveAttribute('data-beat', '2');
  await expect(act3Hud(page).getByTestId('hud-clock')).toHaveText(vi['clock.beat2Date']!);
  await expect(page.getByTestId('beat-narration')).toHaveText(vi['beat.2.content']!);
  await expect(page.getByTestId('beat2-message')).toHaveCount(4);
  await expect(page.getByTestId('beat2-messages')).toContainText(uiVi['ui.flashback.beat2.group.1']!);

  // 2. Open Pause_Menu during Beat 2, switch to EN, close -> Beat 2 and all 4 group messages stay shown in EN.
  await switchLanguageInPause(page, 'EN', false);
  await expect(act3Screen(page)).toHaveAttribute('data-screen', 'beat');
  await expect(act3Screen(page)).toHaveAttribute('data-beat', '2');
  await expect(act3Hud(page).getByTestId('hud-clock')).toHaveText(en['clock.beat2Date']!);
  await expect(page.getByTestId('beat-narration')).toHaveText(en['beat.2.content']!);
  await expect(page.getByTestId('beat2-deposit')).toHaveText(uiEn['ui.flashback.beat2.deposit']!);
  await expect(page.getByTestId('beat2-withdrawal')).toHaveText(uiEn['ui.flashback.beat2.withdrawal']!);
  await expect(page.getByTestId('beat2-message')).toHaveCount(4);
  await expect(page.getByTestId('beat2-messages')).toContainText(uiEn['ui.flashback.beat2.group.1']!);
  await expect(page.getByTestId('beat2-messages')).toContainText(uiEn['ui.flashback.beat2.group.2']!);
  await expect(page.getByTestId('beat-explanation')).toHaveText(en['beat.2.explanation']!);

  // 3. Continue to Beat 4 and wait until the Phone_Action_Buttons are enabled.
  await playToBeat(page, 4);
  await waitForPhoneActionsEnabled(page);

  // Move keyboard focus onto a Phone_Action_Button (`Transfer`) so we verify focus is restored verbatim.
  await expect(page.getByTestId('beat4-thread')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(phoneAction(page, 'transfer')).toBeFocused();

  // Switch EN -> VI via Esc Pause_Menu: buttons stay enabled, labels update to VI, focus stays on Transfer.
  await switchLanguageInPause(page, 'VI', true);
  await expect(act3Screen(page)).toHaveAttribute('data-beat', '4');
  await expect(phoneAction(page, 'transfer')).toBeEnabled();
  await expect(phoneAction(page, 'decline')).toBeEnabled();
  await expect(phoneAction(page, 'answer')).toBeEnabled();
  await expect(phoneAction(page, 'transfer')).toContainText(uiVi['ui.flashback.phone.transfer']!);
  await expect(phoneAction(page, 'decline')).toContainText(uiVi['ui.flashback.phone.decline']!);
  await expect(phoneAction(page, 'answer')).toContainText(uiVi['ui.flashback.phone.answer']!);
  await expect(phoneAction(page, 'transfer')).toBeFocused();

  // Switch VI -> EN via Esc Pause_Menu so Debrief opens in EN before switching to VI on Debrief.
  await switchLanguageInPause(page, 'EN', true);
  await expect(phoneAction(page, 'transfer')).toBeEnabled();
  await expect(phoneAction(page, 'decline')).toBeEnabled();
  await expect(phoneAction(page, 'answer')).toBeEnabled();
  await expect(phoneAction(page, 'answer')).toContainText(uiEn['ui.flashback.phone.answer']!);
  await expect(phoneAction(page, 'transfer')).toBeFocused();

  // 4. Choose Answer and continue to Debrief_Screen (in EN), then switch to VI on Debrief_Screen.
  await choosePhoneAction(page, 'answer');
  await playToDebrief(page, 'answer');
  const debrief = debriefScreen(page);
  await expect(debrief.getByTestId('debrief-stamp')).toHaveText(uiEn['ui.debrief.stamp']!);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  const viButton = debrief.getByTestId('debrief-language-VI');
  await viButton.click();
  await expect(viButton).toHaveAttribute('aria-pressed', 'true');
  await expect(viButton).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(debrief.getByTestId('debrief-stamp')).toHaveText(uiVi['ui.debrief.stamp']!);
  await expect(page.locator('#debrief-heading')).toHaveText(uiVi['ui.debrief.heading']!);
  await expect(debrief.getByTestId('debrief-scammed')).toHaveText(vi['debrief.scammedLine']!);
  await expect(debrief.getByTestId('debrief-fiction-note')).toHaveText(vi['debrief.fictionNote']!);
  await expect(debrief.getByTestId('restart-play-again')).toHaveText(uiVi['ui.debrief.playAgain']!);

  finishJourney(network, baseURL);
});
