// IR-M2 navigation journeys (R7.4, R10.4, R27.1, R27.10, R26.2, R27.8): from the Spawn_Point, reach
// OBJ_01 to OBJ_05 in turn with keys and mouse moves, open each one's Object_Screen with E and
// close it once by Esc and once by the X button. Real Chromium, real Pointer Lock. The five points
// are split over two Runs so that each test stays well inside its time limit on a CI runner that
// renders WebGL in software (the Player then walks at a fraction of its speed).
import { expect, test, type Page } from '@playwright/test';
import {
  labelTarget,
  OBJECT_SCREEN_TESTID,
  openObject,
  playToRoom,
  pointerLockHeld,
  type ObjId,
} from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';
/** The click that restores control after a key close (R9.10): Click_To_Continue is shown and takes the lock. */
async function takeControlBack(page: Page): Promise<void> {
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  expect(await pointerLockHeld(page)).toBe(false);
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
}
/** Reach `id`, open its Object_Screen, close it by Esc, open it again and close it by the X button. */
async function reachOpenAndClose(page: Page, id: ObjId): Promise<void> {
  const screen = page.getByTestId(OBJECT_SCREEN_TESTID[id]);
  // Walk to the point and press E: the Object_Screen opens and the lock is released (R9.4).
  await openObject(page, id);
  await expect(screen, `${id}: E opens its Object_Screen`).toBeVisible();
  expect(await pointerLockHeld(page)).toBe(false);
  // Esc closes it (R27.10); control comes back by the click on Click_To_Continue.
  await page.keyboard.press('Escape');
  await expect(screen, `${id}: Esc closes it`).toBeHidden();
  await takeControlBack(page);
  // Control is back at the same pose, so the Label_Bar names the point again: open it again and close it by the
  // X button, which also returns the lock (R27.4).
  await expect.poll(() => labelTarget(page), { message: `${id}: still in reach after Esc` }).toBe(id);
  await page.keyboard.press('KeyE');
  await expect(screen).toBeVisible();
  await screen.getByRole('button', { name: /^(Close|Đóng)$/ }).click();
  await expect(screen, `${id}: X closes it`).toBeHidden();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  if (await page.getByTestId('click-to-continue').isVisible()) {
    await page.getByTestId('click-to-continue').click();
    await expect.poll(() => pointerLockHeld(page)).toBe(true);
  }
}
const RUNS: ReadonlyArray<readonly ObjId[]> = [
  ['OBJ_01', 'OBJ_02', 'OBJ_03'],
  ['OBJ_04', 'OBJ_05'],
];
for (const points of RUNS) {
  test(`reach ${points.join(', ')} on foot, open each Object_Screen, close it by Esc and by X`, async ({ page, baseURL }) => {
    // CI renders WebGL in software, so each Playwright call takes 500-800 ms there: allow 240 s instead of the default 30 s.
    test.setTimeout(240_000);
    const network = recordNetwork(page);
    await playToRoom(page);
    expect(await pointerLockHeld(page)).toBe(true);
    for (const id of points) await reachOpenAndClose(page, id);
    // R26.2, R27.8: nothing left the Static_Build's origin.
    expectSameOrigin(network, baseURL);
  });
}
