// End-to-end Chromium journey for Case #02: The Other End.
// Plays from Start Menu -> Case Select -> Case #02 -> Briefing -> 3D room walk
// to OBJ_01..OBJ_05 collecting E1..E6 -> ACT2 Hypothesis Board (H3 single-source
// callout, H1-H3, H2 19:14 -> 19:22 chronology, 5-step timeline, Reconstruct) ->
// ACT3 Margaret POV -> ACT4 The Notebook Debrief (alternative POV preview, FTC
// link, 1080x1920 PNG Rule Card download) -> Back to Case Board (case_03 COMING_SOON)
// and verifies zero cross-origin requests.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { case02En } from '../../src/locales/case02.en';
import {
  clueCounter,
  openObject,
  pointerLockHeld,
} from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';
import { readPngHeader } from './rewind-and-debrief/pngHeader';

const MIN_RULE_CARD_BYTES = 10 * 1024;
const FTC_URL = 'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams';

async function closeCase02Overlay(page: Page, screenTestId: string): Promise<void> {
  const overlay = page.getByTestId(screenTestId);
  await overlay.getByTestId('case02-overlay-close').click();
  await expect(overlay).toHaveCount(0);
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  await expect(page.getByTestId('click-to-continue')).toHaveCount(0);
  await expect(page.getByTestId('crosshair')).toBeVisible();
}

// Skipped on Production (`main`): Case #02 is locked as LOCKED / COMING_SOON
// until the clean-slate Kiro specification overhaul is completed.
test.skip('Case #02: full investigation, 3-verdict board, Margaret POV, Notebook debrief, and case_03 unlock', async (
  { page, baseURL },
  testInfo,
) => {
  test.setTimeout(240_000);
  const network = recordNetwork(page);

  // 1. Start Menu (switch to EN) -> Case Select
  await page.goto('/');
  await expect(page.getByTestId('start-menu')).toBeVisible();
  const enBtn = page.getByTestId('settings-language-EN');
  await enBtn.click();
  await expect(enBtn).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('start-menu').locator('button.primary').click();

  const caseSelect = page.getByTestId('case-select');
  await expect(caseSelect).toBeVisible();
  await expect(caseSelect.locator('[data-case-id="case_01_dem_xe_so"]')).toHaveAttribute('data-status', 'UNLOCKED');
  await expect(caseSelect.locator('[data-case-id="case_02"]')).toHaveAttribute('data-status', 'UNLOCKED');
  await expect(caseSelect.locator('[data-case-id="case_03"]')).toHaveAttribute('data-status', 'LOCKED');

  // 2. Select Case #02 -> Margaret Wilson briefing -> Enter 3D Room
  await caseSelect.locator('[data-case-id="case_02"]').click();
  const briefing = page.getByTestId('case02-briefing');
  await expect(briefing).toBeVisible();
  await expect(briefing).toContainText(case02En['case02.briefing.caller']!);
  await briefing.getByTestId('case02-briefing-accept').click();

  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  await expect.poll(() => clueCounter(page)).toContain('0/6');

  // 3. Walk 3D room to OBJ_01..OBJ_05 collecting E1..E6
  await openObject(page, 'OBJ_01');
  await expect(page.getByTestId('case02-obj01-screen')).toBeVisible();
  await page.getByTestId('case02-obj01-check').click();
  await closeCase02Overlay(page, 'case02-obj01-screen');

  await openObject(page, 'OBJ_02');
  await expect(page.getByTestId('case02-obj02-screen')).toBeVisible();
  await page.getByTestId('case02-obj02-inspect').click();
  await closeCase02Overlay(page, 'case02-obj02-screen');

  await openObject(page, 'OBJ_04');
  await expect(page.getByTestId('case02-obj04-screen')).toBeVisible();
  await expect(page.getByTestId('case02-simulated-badge')).toHaveText(case02En['case02.simulatedBadge']!);
  await page.getByTestId('case02-obj04-tab1-action').click();
  await page.getByTestId('case02-computer-tab-2').click();
  await page.getByTestId('case02-obj04-tab2-action').click();
  await page.getByTestId('case02-computer-tab-session').click();
  await page.getByTestId('case02-obj04-session-action').click();
  await page.getByTestId('case02-computer-tab-3').click();
  await page.getByTestId('case02-obj04-trace-action').click();
  await page.getByTestId('case02-obj04-business-action').click();
  await closeCase02Overlay(page, 'case02-obj04-screen');

  await openObject(page, 'OBJ_05');
  await expect(page.getByTestId('case02-obj05-screen')).toBeVisible();
  await page.getByTestId('case02-obj05-check').click();
  await closeCase02Overlay(page, 'case02-obj05-screen');

  await openObject(page, 'OBJ_03');
  await expect(page.getByTestId('case02-obj03-screen')).toBeVisible();
  await closeCase02Overlay(page, 'case02-obj03-screen');

  await expect.poll(() => clueCounter(page)).toContain('6/6');

  // 4. Open Hypothesis Board (Q), trigger H3 single-source highlight, solve H1-H3 + chronology
  await page.keyboard.press('KeyQ');
  const board = page.getByTestId('case02-board');
  await expect(board).toBeVisible();

  await board.getByTestId('case02-hypothesis-H3').click();
  await board.getByTestId('case02-evidence-E5').click();
  await board.getByTestId('case02-evidence-E6').click();
  await board.getByTestId('case02-verdict-SUPPORTED').click();
  await board.getByTestId('case02-board-submit').click();
  const h3Callout = board.getByTestId('case02-h3-callout');
  await expect(h3Callout).toBeVisible();
  await expect(h3Callout).toContainText('According to the announcement');
  await h3Callout.getByTestId('case02-h3-dismiss').click();
  await expect(h3Callout).toHaveCount(0);

  // Solve H1 (REFUTED: E1, E2)
  await board.getByTestId('case02-hypothesis-H1').click();
  await board.getByTestId('case02-evidence-E1').click();
  await board.getByTestId('case02-evidence-E2').click();
  await board.getByTestId('case02-verdict-REFUTED').click();
  await board.getByTestId('case02-board-submit').click();
  await expect(board.getByTestId('case02-hypothesis-H1')).toHaveAttribute('data-solved', 'true');

  // Solve H2 (SUPPORTED: E3, E4 + chronology E3 -> E4)
  await board.getByTestId('case02-hypothesis-H2').click();
  await board.getByTestId('case02-evidence-E3').click();
  await board.getByTestId('case02-evidence-E4').click();
  await board.getByTestId('case02-verdict-SUPPORTED').click();
  await board.getByTestId('case02-chronology-earlier').selectOption('E3');
  await board.getByTestId('case02-chronology-later').selectOption('E4');
  await board.getByTestId('case02-board-submit').click();
  await expect(board.getByTestId('case02-hypothesis-H2')).toHaveAttribute('data-solved', 'true');

  // Solve H3 (INSUFFICIENT: E5, E6)
  await board.getByTestId('case02-hypothesis-H3').click();
  await board.getByTestId('case02-evidence-E5').click();
  await board.getByTestId('case02-evidence-E6').click();
  await board.getByTestId('case02-verdict-INSUFFICIENT').click();
  await board.getByTestId('case02-board-submit').click();
  await expect(board.getByTestId('case02-hypothesis-H3')).toHaveAttribute('data-solved', 'true');

  await expect(board.getByTestId('case02-board-timeline')).toBeVisible();
  const reconstruct = board.getByTestId('case02-reconstruct');
  await expect(reconstruct).toBeVisible();
  await reconstruct.click();

  // 5. ACT3 Margaret POV Reconstruction
  await expect(board).toHaveCount(0);
  await expect.poll(() => pointerLockHeld(page)).toBe(false);
  const act3 = page.getByTestId('case02-act3');
  await expect(act3).toBeVisible();
  await expect(act3).toHaveAttribute('data-step', 'BEAT_1');
  await expect(act3.getByTestId('case02-act3-clock')).toHaveText(case02En['case02.clock.beat1']!);
  await expect(act3.getByTestId('case02-act3-disclaimer')).toHaveText(case02En['case02.act3.historicalDisclaimer']!);

  await act3.getByTestId('case02-act3-continue').click();
  await expect(act3).toHaveAttribute('data-step', 'BEAT_2');
  await expect(act3.getByTestId('case02-act3-clock')).toHaveText(case02En['case02.clock.beat2']!);

  await act3.getByTestId('case02-act3-continue').click();
  await expect(act3).toHaveAttribute('data-step', 'DECISION');
  await expect(act3.getByTestId('case02-act3-clock')).toHaveText(case02En['case02.clock.decision']!);

  await act3.getByTestId('case02-pov-CALL_EMILY').click();
  await expect(act3).toHaveAttribute('data-step', 'OUTCOME');
  await expect(act3).toHaveAttribute('data-attention', 'eased');
  await expect(act3.getByTestId('case02-act3-reaction')).toHaveText(case02En['case02.pov.CALL_EMILY.reaction']!);
  await act3.getByTestId('case02-act3-proceed').click();

  // 6. ACT4 The Notebook Debrief
  const debrief = page.getByTestId('case02-debrief');
  await expect(debrief).toBeVisible();
  await expect(debrief.getByTestId('case02-debrief-notebook-note')).toHaveText(case02En['case02.debrief.notebookNote']!);
  await expect(debrief.getByTestId('case02-debrief-margaret')).toHaveText(case02En['case02.debrief.margaretLine']!);
  await expect(debrief.getByTestId('case02-debrief-emily')).toHaveText(case02En['case02.debrief.emilyLine']!);

  // Preview alternative POV choice without erasing primary choice
  await debrief.getByTestId('case02-debrief-alt-CALL_POPUP').click();
  const preview = debrief.getByTestId('case02-debrief-preview');
  await expect(preview).toBeVisible();
  await expect(preview).toHaveAttribute('data-choice', 'CALL_POPUP');
  await expect(debrief.getByTestId('case02-debrief-primary-label')).toHaveText(case02En['case02.pov.CALL_EMILY.label']!);

  // Verify real FTC link
  const ftcLink = debrief.getByTestId('case02-ftc-link');
  await expect(ftcLink).toHaveAttribute('href', FTC_URL);
  await expect(ftcLink).toHaveAttribute('target', '_blank');
  await expect(ftcLink).toHaveAttribute('rel', 'noopener noreferrer');

  // Verify 1080x1920 PNG Rule Card download
  const downloadBtn = debrief.getByTestId('case02-download-rule-card');
  const [download] = await Promise.all([page.waitForEvent('download'), downloadBtn.click()]);
  const savedPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(savedPath);
  const bytes = readFileSync(savedPath);
  expect(bytes.byteLength).toBeGreaterThan(MIN_RULE_CARD_BYTES);
  expect(readPngHeader(bytes)).toEqual({ width: 1080, height: 1920 });
  await expect(debrief.getByTestId('case02-rule-card-error')).toHaveCount(0);

  // 7. Back to Case Board -> verify case_03 is COMING_SOON & zero cross-origin requests
  await debrief.getByTestId('case02-back-to-board').click();
  await expect(caseSelect).toBeVisible();
  const case03 = caseSelect.locator('[data-case-id="case_03"]');
  await expect(case03).toHaveAttribute('data-status', 'COMING_SOON');
  await case03.click();
  const notice = page.getByTestId('coming-soon-notice');
  await expect(notice).toBeVisible();
  await expect(notice.locator('#coming-soon-text')).toHaveText(case02En['caseSelect.case03ComingSoonNotice']!);
  await notice.getByRole('button').click();
  await expect(notice).toHaveCount(0);

  expectSameOrigin(network, baseURL);
});
