// Headless Case #02 Milestone 1 & Penlight / Pointer-Lock Matrix E2E journey
// (`case-02-investigation-study/12.2`; R16.5, R17.1, R17.4).
// Installs `installVirtualPointerLock(page)` BEFORE `page.goto('/')` so zero native
// OS cursor capture occurs on `--project=chromium-headless`.
import { expect, test } from '@playwright/test';
import {
  CASE02_SPAWN_POINT,
  CASE02_WALKED_POSES,
} from '../../src/world/case02/case02Layout';
import {
  closeStudyOverlayByX,
  holdStudyKeyUntilStill,
  readStudyCameraPose,
  waitForStudyCameraStill,
  walkStudyTo,
} from './helpers/case02Journey';
import { holdKeyObserveCamera } from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';
import {
  expectVirtualPointerLocked,
  installVirtualPointerLock,
} from './helpers/virtualPointerLock';

test.describe.configure({ mode: 'parallel' });

test('Case #02 M1: EN default, Briefing Back-to-Board round-trip, entry glide, KeyF penlight, straight KeyW OBJ_01 walk, and Escape/X/Pause lock matrix', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(480_000);
  await installVirtualPointerLock(page);
  const network = recordNetwork(page);

  // 1. Fresh session starts in EN on START_MENU -> CASE_SELECT catalog status
  await page.goto('/');
  const startMenu = page.getByTestId('start-menu');
  await expect(startMenu).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByTestId('settings-language-EN')).toHaveAttribute('aria-pressed', 'true');

  await startMenu.locator('button.primary').click();
  const caseSelect = page.getByTestId('case-select');
  await expect(caseSelect).toBeVisible();
  await expect(caseSelect.locator('[data-case-id="case_01_dem_xe_so"]')).toHaveAttribute(
    'data-status',
    'UNLOCKED',
  );
  await expect(caseSelect.locator('[data-case-id="case_02"]')).toHaveAttribute(
    'data-status',
    'UNLOCKED',
  );
  await expect(caseSelect.locator('[data-case-id="case_03"]')).toHaveAttribute(
    'data-status',
    'LOCKED',
  );

  // 2. Case02Briefing Back-to-Board round-trip (click + Escape) -> Accept into Study
  await caseSelect.locator('[data-case-id="case_02"]').click();
  const briefing = page.getByTestId('case02-briefing');
  await expect(briefing).toBeVisible();
  await expect(briefing).toContainText('Margaret Wilson');

  await briefing.getByTestId('case02-briefing-back').click();
  await expect(caseSelect).toBeVisible();

  await caseSelect.locator('[data-case-id="case_02"]').click();
  await expect(briefing).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(caseSelect).toBeVisible();

  await caseSelect.locator('[data-case-id="case_02"]').click();
  await expect(briefing).toBeVisible();
  await briefing.getByTestId('case02-briefing-accept').click();

  // 3. Threshold-to-spawn 1500 ms glide completes -> ClickToContinue -> virtual Pointer Lock held
  const clickToContinue = page.getByTestId('click-to-continue');
  await expect(clickToContinue).toBeVisible({ timeout: 15_000 });
  await clickToContinue.click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expectVirtualPointerLocked(page, true);

  const spawnPose = await waitForStudyCameraStill(page);
  expect(spawnPose.x).toBeCloseTo(CASE02_SPAWN_POINT.x, 1);
  expect(spawnPose.z).toBeCloseTo(CASE02_SPAWN_POINT.z, 1);

  // 4. Investigator Brass Penlight `KeyF` toggle (`ON -> OFF -> ON`)
  const penlightPill = page.getByTestId('case02-hud-penlight');
  await expect(penlightPill).toBeVisible();
  await expect(penlightPill).toHaveAttribute('data-on', 'true');
  await expect(penlightPill).toContainText('ON');

  await page.keyboard.press('KeyF');
  await expect(penlightPill).toHaveAttribute('data-on', 'false');
  await expect(penlightPill).toContainText('OFF');

  await page.keyboard.press('KeyF');
  await expect(penlightPill).toHaveAttribute('data-on', 'true');
  await expect(penlightPill).toContainText('ON');

  // 5. Straight `KeyW` walk from Spawn stops cleanly against `STUDY_DESK_BOX` at `OBJ_01`
  const deskStopPose = await holdStudyKeyUntilStill(page, 'KeyW');
  expect(deskStopPose.x).toBeCloseTo(CASE02_WALKED_POSES.OBJ_01.pose.x, 1);
  expect(deskStopPose.z).toBeCloseTo(CASE02_WALKED_POSES.OBJ_01.pose.z, 1);
  await walkStudyTo(page, 'OBJ_01');
  await expect(page.getByTestId('label-bar')).toHaveAttribute('data-target', 'OBJ_01');

  // 6. Open `OBJ_01` (`KeyE`) -> `Escape` close leaves `ClickToContinue` & blocks `KeyW`
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('case02-obj01-check')).toBeVisible();
  await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'true');
  await expectVirtualPointerLocked(page, false);

  // `KeyF` is gated out while an overlay is open
  await page.keyboard.press('KeyF');
  await expect(penlightPill).toHaveAttribute('data-on', 'true');

  await page.keyboard.press('Escape');
  await expect(page.getByTestId('case02-obj01-check')).toHaveCount(0);
  await expect(clickToContinue).toBeVisible();
  await expectVirtualPointerLocked(page, false);

  const unlockedMoveAttempt = await holdKeyObserveCamera(page, 'KeyW', 220);
  expect(unlockedMoveAttempt.moved).toBe(false);

  // 7. Re-acquire lock -> reopen `OBJ_01` -> `PauseMenu` over overlay preserves overlay & unlocked state
  await clickToContinue.click();
  await expectVirtualPointerLocked(page, true);
  await walkStudyTo(page, 'OBJ_01');
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('case02-obj01-check')).toBeVisible();

  await page.getByTestId('hud-pause').click();
  const pauseMenu = page.getByTestId('pause-menu');
  await expect(pauseMenu).toBeVisible();
  await pauseMenu.getByTestId('pause-resume').click();
  await expect(pauseMenu).toHaveCount(0);
  await expect(page.getByTestId('case02-obj01-check')).toBeVisible();
  await expectVirtualPointerLocked(page, false);

  // 8. Closing via `X` button restores virtual Pointer Lock directly to `Room_Mode`
  const beforeClosePose = await readStudyCameraPose(page);
  await closeStudyOverlayByX(page);
  await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'false');
  const afterClosePose = await readStudyCameraPose(page);
  expect(afterClosePose).toEqual(beforeClosePose);

  expectSameOrigin(network, baseURL);
});
