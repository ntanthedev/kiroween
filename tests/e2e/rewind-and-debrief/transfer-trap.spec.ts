// RD-M2 Transfer ending with TRAP_01 mistaken transfer and Case #03 Coming Soon
// journey (task 14.2; R13.3, R16.2, R16.5, R21.1, R22.4, R22.11, R22.13):
// Presses the TRAP_01 Transfer_Button once during the phone flood
// (`pressTransferOnce: true`), finishes the investigation and chooses
// `Transfer 20,000,000 VND` in Beat 4, verifies the Bad Ending, the Debrief
// "Evaluate" Needs attention level with the non-blaming mistaken-transfer line
// (plus "Act correctly" and "Share responsibly" Needs attention), then presses
// "Back to the case board", verifies Case #02 is UNLOCKED and Case #03 is
// COMING_SOON, selects Case #03, and verifies the Coming_Soon_Notice.
import { expect, test } from '@playwright/test';
import { case02En } from '../../../src/locales/case02.en';
import { en } from '../../../src/locales/en';
import { uiEn } from '../../../src/locales/ui.en';
import {
  act3Screen,
  continueBeat,
  debriefScreen,
  finishJourney,
  playToConsequence,
  startJourney,
} from './helpers';

test('R22.4 Transfer ending with TRAP_01 press: Evaluate Needs attention + mistaken-transfer line, then Case #02 Unlocked & Case #03 Coming Soon', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240_000);

  // 1. Play investigation with one Transfer_Button press during TRAP_01 (sets mistakenTransfer).
  const network = await startJourney(page, { language: 'EN', pressTransferOnce: true });

  // 2. Choose `Transfer 20,000,000 VND` in Beat 4 -> Bad Ending Consequence.
  await playToConsequence(page, 'transfer');
  await expect(page.getByTestId('consequence-screen')).toHaveAttribute('data-outcome', 'bad');
  await expect(page.getByTestId('consequence-title')).toHaveText(en['consequence.bad.title']!);
  await expect(page.getByTestId('consequence-scene')).toHaveAttribute('data-outcome', 'bad');
  await expect(page.getByTestId('consequence-money')).toHaveText(en['consequence.bad.money']!);

  // 3. Continue to Debrief -> verify Evaluate = Needs attention + mistakenTransferLine.
  await continueBeat(page);
  const debrief = debriefScreen(page);
  await expect(debrief).toBeVisible();
  await expect(act3Screen(page)).toHaveCount(0);

  const evaluateSkill = debrief.locator('[data-testid="debrief-skill"][data-skill="evaluate"]');
  await expect(evaluateSkill).toHaveAttribute('data-level', 'needsAttention');
  await expect(evaluateSkill.locator('[data-evidence="debrief-skill-evaluate-name"]')).toHaveText(
    en['debrief.skill.evaluate.name']!,
  );
  await expect(evaluateSkill.locator('[data-evidence="debrief-skill-evaluate-level"]')).toHaveText(
    en['debrief.level.needsAttention']!,
  );
  await expect(evaluateSkill.locator('[data-evidence="debrief-skill-evaluate-line"]')).toHaveText(
    en['debrief.line.evaluate.needsAttention']!,
  );
  await expect(evaluateSkill.getByTestId('debrief-skill-extra')).toHaveText(en['debrief.mistakenTransferLine']!);

  const actSkill = debrief.locator('[data-testid="debrief-skill"][data-skill="actCorrectly"]');
  await expect(actSkill).toHaveAttribute('data-level', 'needsAttention');
  await expect(actSkill.locator('[data-evidence="debrief-skill-actCorrectly-level"]')).toHaveText(
    en['debrief.level.needsAttention']!,
  );

  const shareSkill = debrief.locator('[data-testid="debrief-skill"][data-skill="shareResponsibly"]');
  await expect(shareSkill).toHaveAttribute('data-level', 'needsAttention');
  await expect(shareSkill.locator('[data-evidence="debrief-skill-shareResponsibly-level"]')).toHaveText(
    en['debrief.level.needsAttention']!,
  );
  await expect(shareSkill.getByTestId('debrief-skill-extra')).toHaveText(en['debrief.shareInvite']!);

  // 4. Press "Back to the case board" -> CASE_SELECT -> Case #02 UNLOCKED & Case #03 COMING_SOON -> Coming_Soon_Notice.
  const backToBoard = debrief.getByTestId('restart-to-board');
  await expect(backToBoard).toHaveText(uiEn['ui.debrief.backToBoard']!);
  await backToBoard.click();

  const caseSelect = page.getByTestId('case-select');
  await expect(caseSelect).toBeVisible();
  await expect(debrief).toHaveCount(0);

  const case02 = caseSelect.locator('[data-case-id="case_02"]');
  await expect(case02).toBeVisible();
  await expect(case02).toHaveAttribute('data-status', 'UNLOCKED');

  const case03 = caseSelect.locator('[data-case-id="case_03"]');
  await expect(case03).toBeVisible();
  await expect(case03).toHaveAttribute('data-status', 'COMING_SOON');
  await case03.click();

  const notice = page.getByTestId('coming-soon-notice');
  await expect(notice).toBeVisible();
  await expect(notice.locator('#coming-soon-text')).toHaveText(case02En['caseSelect.case03ComingSoonNotice']!);

  // Dismissing the notice returns cleanly to the case board.
  await notice.getByRole('button').click();
  await expect(notice).toHaveCount(0);
  await expect(caseSelect).toBeVisible();

  finishJourney(network, baseURL);
});
