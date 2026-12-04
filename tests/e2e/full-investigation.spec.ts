// IR-M3 full-investigation journeys (R1.6, R7.6, R27.5, R27.8; RD-R22.1):
// 1. Full real-input journey in EN collecting all 7 clues through their
//    Object_Screens, 1 wrong PIN before the real PIN, TRAP_01 via [Close / Verify]
//    with 0 Transfer clicks, data-camera pose preserved across Q open/close (R7.6),
//    1 Wrong_Combination neutral feedback, all 3 Conclusions in order, and
//    Reconstruct -> stops at the ACT3_Handoff marker (checks nothing of RD).
// 2. Shared helper `playToAct3Handoff` with VI + Reduce effects + 1 Transfer click ->
//    verifies the same handoff marker and `document.documentElement.lang === 'vi'`.
// 3. Shared helper `restartToBriefing` resets a Run to CASE_BRIEFING without reload.
// Real Chromium, real Pointer Lock, keyboard and mouse only, zero `waitForTimeout`.
import { expect, test, type Page } from '@playwright/test';
import { t } from '../../src/locales/ui';
import {
  clueCounter,
  expectAct3Handoff,
  openObject,
  playToAct3Handoff,
  playToRoom,
  pointerLockHeld,
  restartToBriefing,
  waitForCameraStill,
} from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';

/** Centres of the Image_Magnifier hit rectangles (`src/ui/magnifier/hitAreas.ts`). */
const EXPERT_CERT_POINT = { x: 219, y: 240 };
const EXPERT_HAND_POINT = { x: 348, y: 266 };
const OFFICER_INSIGNIA_POINT = { x: 132, y: 178 };

async function closeByX(page: Page, testId: string): Promise<void> {
  const screen = page.getByTestId(testId);
  await screen.locator('header > button.close').click();
  await expect(screen).toHaveCount(0);
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  await expect(page.getByTestId('click-to-continue')).toHaveCount(0);
  await expect(page.getByTestId('crosshair')).toBeVisible();
}

test('full investigation in EN: 7 clues, wrong PIN, safe TRAP_01, Q pose keep, wrong combo, 3 conclusions, Reconstruct handoff', async ({
  page,
  baseURL,
}) => {
  // Margin, not a fix: CI renders WebGL in software, so each Playwright call takes 500-800 ms there.
  test.setTimeout(360_000);
  const network = recordNetwork(page);

  // START_MENU -> switch to EN -> Case #01 -> Accept -> Click_To_Continue.
  await page.goto('/');
  await expect(page.getByTestId('start-menu')).toBeVisible();
  const enButton = page.getByTestId('settings-language-EN');
  await enButton.click();
  await expect(enButton).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByTestId('start-menu').locator('button.primary').click();
  await expect(page.getByTestId('case-select')).toBeVisible();
  await page.locator('[data-case-id="case_01_dem_xe_so"]').click();
  await expect(page.getByTestId('case-briefing')).toBeVisible();
  await page.getByTestId('case-briefing').getByRole('button').click();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);

  // 1. OBJ_01 -> CLUE_01 + read the 4-digit PIN from the screen.
  await openObject(page, 'OBJ_01');
  const obj01 = page.getByTestId('obj01-closeup');
  await expect(obj01).toBeVisible();
  const pinText = (await obj01.locator('[data-evidence="sticky-pin"]').textContent()) ?? '';
  const pin = /\d{4}/.exec(pinText)?.[0];
  expect(pin, 'OBJ_01 sticky note shows four digits').toBe('2009');
  expect(await clueCounter(page)).toContain('1/7');
  await closeByX(page, 'obj01-closeup');

  // 2. OBJ_02 -> CLUE_02 (loan note).
  await openObject(page, 'OBJ_02');
  await expect(page.getByTestId('wastebasket')).toBeVisible();
  await page.getByTestId('loan-note').locator('button').click();
  await expect(page.locator('[data-evidence="loan-note-text"]')).toBeVisible();
  expect(await clueCounter(page)).toContain('2/7');
  await closeByX(page, 'wastebasket');

  // 3. OBJ_04 -> Laptop desktop -> Web Browser -> CLUE_04 (Check Domain) and CLUE_05 (Tab 2 Image_Magnifier).
  await openObject(page, 'OBJ_04');
  await expect(page.getByTestId('laptop')).toBeVisible();
  await expect(page.getByTestId('laptop-desktop')).toBeVisible();
  await page.getByTestId('laptop-app-browser').click();
  await page.getByTestId('check-domain').click();
  await expect(page.locator('[data-evidence="domain-result"]')).toBeVisible();
  expect(await clueCounter(page)).toContain('3/7');

  await page.getByTestId('laptop-tab-2').click();
  await expect(page.getByTestId('laptop-tab2-panel')).toBeVisible();
  await page.getByTestId('magnifier-button').click();
  await expect(page.getByTestId('image-magnifier')).toHaveAttribute('data-active', 'true');
  await page.getByTestId('magnifier-photo').click({ position: EXPERT_CERT_POINT });
  await expect(page.locator('[data-evidence="anomaly-cert-text"]')).toBeVisible();
  await page.getByTestId('magnifier-photo').click({ position: EXPERT_HAND_POINT });
  await expect(page.locator('[data-evidence="anomaly-six-finger"]')).toBeVisible();
  expect(await clueCounter(page)).toContain('4/7');
  await closeByX(page, 'laptop');

  // 4. OBJ_05 -> 1 wrong PIN before 2009 -> HomeScreen -> Messages -> Thread 1 X-Ray (CLUE_06), Thread 2 [Close / Verify] with 0 Transfer clicks + Magnifier (CLUE_07).
  await openObject(page, 'OBJ_05');
  const phone = page.getByTestId('phone');
  await expect(phone).toHaveAttribute('data-locked', 'true');
  await page.keyboard.type('0000');
  await expect(phone).toHaveAttribute('data-locked', 'true');
  await expect(page.getByTestId('phone-wrong-passcode')).toHaveText(t('EN', 'phone.wrongPasscode'));
  await page.keyboard.type(pin ?? '');
  await expect(phone).toHaveAttribute('data-locked', 'false');
  await expect(page.getByTestId('phone-home')).toBeVisible();
  await page.getByTestId('phone-app-messages').click();
  await expect(page.getByTestId('phone-messages')).toBeVisible();

  await page.locator('.thread-row[data-thread="1"]').click();
  await expect(page.getByTestId('phone-thread1')).toBeVisible();
  await page.getByTestId('xray-button').click();
  await expect(page.getByTestId('xray-result')).toBeVisible();
  expect(await clueCounter(page)).toContain('5/7');
  await page.getByTestId('phone-messages').locator('button.back').click();

  await page.locator('.thread-row[data-thread="2"]').click();
  await expect(page.getByTestId('flood')).toBeVisible();
  await expect(page.getByTestId('transfer-button')).toBeVisible();
  await expect(page.getByTestId('trap-warning')).toHaveCount(0);
  // Safe path: press [Close / Verify] directly with 0 Transfer clicks.
  await page.getByTestId('close-verify').click();
  await expect(page.getByTestId('flood')).toHaveCount(0);
  await expect(page.getByTestId('transfer-button')).toHaveCount(0);
  await expect(page.getByTestId('trap-warning')).toHaveCount(0);
  await expect(page.getByTestId('officer-messages')).toBeVisible();

  await page.getByTestId('magnifier-button').click();
  await expect(page.getByTestId('image-magnifier')).toHaveAttribute('data-active', 'true');
  await page.getByTestId('magnifier-photo').click({ position: OFFICER_INSIGNIA_POINT });
  await expect(page.getByTestId('officer-finding-INSIGNIA')).toBeVisible();
  expect(await clueCounter(page)).toContain('6/7');
  await closeByX(page, 'phone');

  // 5. OBJ_03 -> CLUE_03 (7/7).
  await openObject(page, 'OBJ_03');
  await expect(page.getByTestId('cabinet')).toBeVisible();
  expect(await clueCounter(page)).toContain('7/7');
  await closeByX(page, 'cabinet');

  // R7.6: `data-camera` pose before Q equals `data-camera` after closing the Deduction_Board.
  await waitForCameraStill(page);
  const cameraBeforeQ = await page.getByTestId('layer-canvas').getAttribute('data-camera');
  expect(cameraBeforeQ).not.toBeNull();
  await page.keyboard.press('KeyQ');
  const board = page.getByTestId('deduction-board');
  await expect(board).toBeVisible();
  expect(await pointerLockHeld(page)).toBe(false);
  await page.getByTestId('board-close').click();
  await expect(board).toHaveCount(0);
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  await expect(page.getByTestId('click-to-continue')).toHaveCount(0);
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await waitForCameraStill(page);
  const cameraAfterQ = await page.getByTestId('layer-canvas').getAttribute('data-camera');
  expect(cameraAfterQ, 'R7.6: camera pose is preserved across Q open/close').toBe(cameraBeforeQ);

  // Re-open Deduction_Board (Q): verify all 7 cards, 1 Wrong_Combination, all 3 Conclusions, then Reconstruct.
  await page.keyboard.press('KeyQ');
  await expect(board).toBeVisible();
  for (const id of ['CLUE_01', 'CLUE_02', 'CLUE_03', 'CLUE_04', 'CLUE_05', 'CLUE_06', 'CLUE_07']) {
    await expect(page.getByTestId(`clue-card-${id}`)).toBeVisible();
  }

  // 1 Wrong_Combination -> neutral feedback (R20.5) and selection cleared.
  await page.getByTestId('clue-card-CLUE_01').click();
  await page.getByTestId('clue-card-CLUE_02').click();
  await expect(page.getByTestId('red-string')).toBeVisible();
  await page.getByTestId('combine-button').click();
  const feedback = page.getByTestId('deduction-feedback');
  await expect(feedback).toBeVisible();
  await expect(feedback).toHaveAttribute('data-feedback', 'no-conclusion');
  await expect(feedback).toHaveText(t('EN', 'ui.board.feedback.noConclusion'));
  await expect(page.getByTestId('clue-card-CLUE_01')).toHaveAttribute('aria-pressed', 'false');

  // Solve DED_01, DED_02, DED_03 in order.
  for (const clueId of ['CLUE_01', 'CLUE_05', 'CLUE_06']) {
    await page.getByTestId(`clue-card-${clueId}`).click();
  }
  await page.getByTestId('combine-button').click();
  await expect(page.getByTestId('conclusion-card-DED_01')).toBeVisible();

  for (const clueId of ['CLUE_03', 'CLUE_04']) {
    await page.getByTestId(`clue-card-${clueId}`).click();
  }
  await page.getByTestId('combine-button').click();
  await expect(page.getByTestId('conclusion-card-DED_02')).toBeVisible();

  for (const clueId of ['CLUE_02', 'CLUE_07']) {
    await page.getByTestId(`clue-card-${clueId}`).click();
  }
  await page.getByTestId('combine-button').click();
  await expect(page.getByTestId('conclusion-chain')).toBeVisible();
  const chainOrder = await page
    .getByTestId('conclusion-chain')
    .locator('[data-ded-id]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-ded-id')));
  expect(chainOrder).toEqual(['DED_01', 'DED_02', 'DED_03']);

  // Press Reconstruct and stop at the ACT3_Handoff marker (checks nothing of rewind-and-debrief).
  const reconstruct = page.getByTestId('reconstruct-button');
  await expect(reconstruct).toBeVisible();
  await reconstruct.click();
  await expectAct3Handoff(page);

  expectSameOrigin(network, baseURL);
});

test('playToAct3Handoff helper in VI with Reduce effects on and 1 Transfer click reaches the ACT3_Handoff marker', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(360_000);
  const network = recordNetwork(page);

  await playToAct3Handoff(page, { language: 'VI', reduceEffects: true, pressTransferOnce: true });
  await expectAct3Handoff(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');

  expectSameOrigin(network, baseURL);
});

test('restartToBriefing helper resets a Run to CASE_BRIEFING without reloading the page', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const network = recordNetwork(page);

  await playToRoom(page);
  await openObject(page, 'OBJ_01');
  await expect(page.getByTestId('obj01-closeup')).toBeVisible();
  expect(await clueCounter(page)).toContain('1/7');
  await closeByX(page, 'obj01-closeup');

  // Call restartToBriefing from locked Room_Mode; accept the briefing and verify a fresh 0/7 Run.
  await restartToBriefing(page);
  await page.getByTestId('case-briefing').getByRole('button').click();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  expect(await clueCounter(page)).toContain('0/7');
  await expect(page.getByTestId('hud-clock')).toHaveText('23:40');

  expectSameOrigin(network, baseURL);
});
