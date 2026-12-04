// IR-M1 journey (R27.2, R27.3, R27.4, R27.8, R27.10, R10.6, R14.2-R14.4): menu -> Case
// #01 -> briefing -> Room -> hold W to the Desk -> E on OBJ_01 -> close by Esc
// and by X -> walk on. Real Chromium, real Pointer Lock, keyboard and mouse only.
import { expect, test } from '@playwright/test';
import {
  cameraPose,
  clueCounter,
  holdKeyObserveCamera,
  holdKeyUntil,
  holdKeyUntilStill,
  labelTarget,
  noClueNoticeFor,
  playToRoom,
  pointerLockHeld,
  waitForCameraStill,
} from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';

test('the first playable path: walk to the notebook, read it, close it by Esc and by X, walk on', async ({ page, baseURL }) => {
  // Margin, not a fix: CI renders WebGL in software, so each Playwright call takes 500-800 ms there.
  test.setTimeout(240_000);
  const network = recordNetwork(page);
  await playToRoom(page);
  expect(await pointerLockHeld(page)).toBe(true);

  // R10.6: hold W with no mouse movement until the Desk stops the Player (the camera stops).
  const spawn = await cameraPose(page);
  expect(spawn).toEqual({ x: -1.1, z: 2.5, yawDeg: 180 });
  const atDesk = await holdKeyUntilStill(page, 'KeyW');
  expect(atDesk.x).toBeCloseTo(-1.1, 1);
  expect(atDesk.z).toBeCloseTo(-0.25, 1);
  await expect.poll(() => labelTarget(page)).toBe('OBJ_01');

  // E opens the close-up: the PIN note, counter 1/7, one Clue_Notice.
  await page.keyboard.press('KeyE');
  const closeup = page.getByTestId('obj01-closeup');
  // The Clue_Notice lasts 3 s and CI round trips take about 0.9 s each, so the close-up and the one notice
  // are observed together in a single in-page wait before the other checks.
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="obj01-closeup"]') !== null &&
      document.querySelectorAll('[data-testid="clue-notice"]').length === 1,
    undefined,
    { polling: 'raf' },
  );
  await expect(closeup).toBeVisible();
  await expect(closeup.locator('[data-evidence="sticky-pin"]')).toContainText('2009');
  expect(await clueCounter(page)).toContain('1/7');
  expect(await pointerLockHeld(page)).toBe(false);

  // R27.4: a click on the close-up's content does not take the lock.
  await closeup.locator('[data-evidence="passbook-settlement"]').click();
  expect(await pointerLockHeld(page)).toBe(false);

  // Esc closes it (R27.10) and Click_To_Continue is shown, with no lock yet (R9.10).
  await page.keyboard.press('Escape');
  await expect(closeup).toBeHidden();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  expect(await pointerLockHeld(page)).toBe(false);

  // R27.3: with no lock, a movement key changes nothing.
  expect(await holdKeyObserveCamera(page, 'KeyS', 600)).toEqual({ moved: false });

  // The click on Click_To_Continue restores control: S now moves, until the Label_Bar hides.
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  expect(await pointerLockHeld(page)).toBe(true);
  await holdKeyUntil(page, 'KeyS', { hidden: true });
  expect((await cameraPose(page)).z).toBeGreaterThan(atDesk.z);

  // W back to the Desk until the Label_Bar names OBJ_01 again.
  await holdKeyUntil(page, 'KeyW', { target: 'OBJ_01' });
  await waitForCameraStill(page);
  await expect.poll(() => labelTarget(page)).toBe('OBJ_01');

  // E reopens: the counter is still 1/7 and no second Clue_Notice appears. Wait for the first notice to expire first.
  await expect(page.getByTestId('clue-notice')).toHaveCount(0, { timeout: 5000 });
  await page.keyboard.press('KeyE');
  await expect(closeup).toBeVisible();
  expect(await clueCounter(page)).toContain('1/7');
  expect(await noClueNoticeFor(page, 500)).toBe(true);

  // X closes it (R27.10) and, as a click, returns the lock (R27.4).
  await page.getByRole('button', { name: /^(Close|Đóng)$/ }).click();
  await expect(closeup).toBeHidden();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  if (await page.getByTestId('click-to-continue').isVisible()) {
    await page.getByTestId('click-to-continue').click();
  }

  // Walk on: S hides the Label_Bar.
  await holdKeyUntil(page, 'KeyS', { hidden: true });
  expect((await cameraPose(page)).z).toBeGreaterThan(atDesk.z);
  // R26.2, R27.8: nothing left the Static_Build's origin.
  expectSameOrigin(network, baseURL);
});
