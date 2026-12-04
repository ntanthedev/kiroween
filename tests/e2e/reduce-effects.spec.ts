// IR-M2 Reduce effects journey (R23.5, R27.7, R26.2, R27.8): with Reduce effects switched on from the start
// menu, the first close of the OBJ_01 close-up still starts SCARE_01. Observed through the `data-last-scare`
// marker and through a screenshot of the canvas layer that differs from the one taken before the close.
// Real Chromium, real Pointer Lock, keyboard and mouse only.
import { expect, test, type Page } from '@playwright/test';
import { cameraPose, pointerLockHeld, walkTo } from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';

/** Hides every layer but the canvas while a screenshot is taken, so only the 3D Room (its light) can make two shots differ. */
const CANVAS_ONLY = '.layer-hud, .layer-effects, .layer-overlay, .layer-top { visibility: hidden !important; }';

async function canvasShot(page: Page): Promise<Buffer> {
  return page.getByTestId('layer-canvas').screenshot({ style: CANVAS_ONLY, animations: 'disabled' });
}

/** The `data-last-scare` marker of the canvas layer, or null while no World scare has started. */
async function lastScare(page: Page): Promise<string | null> {
  return page.evaluate(() => document.querySelector('[data-testid="layer-canvas"]')?.getAttribute('data-last-scare') ?? null);
}

test('with Reduce effects on, SCARE_01 still occurs at the first close of OBJ_01', async ({ page, baseURL }) => {
  // Margin, not a fix: CI renders WebGL in software, so each Playwright call takes 500-800 ms there.
  test.setTimeout(240_000);
  const network = recordNetwork(page);

  // Reduce effects on from the start menu, then Start -> Case #01 -> Accept -> Click_To_Continue.
  await page.goto('/');
  const reduce = page.getByTestId('settings-reduce-effects');
  await expect(reduce).toHaveAttribute('aria-checked', 'false');
  await reduce.click();
  await expect(reduce).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('start-menu').locator('button.primary').click();
  await page.locator('[data-case-id="case_01_dem_xe_so"]').click();
  await page.getByTestId('case-briefing').getByRole('button').click();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  expect(await pointerLockHeld(page)).toBe(true);

  // Walk to the notebook. Nothing has been scared yet; the canvas shot taken here is the one before the close.
  await walkTo(page, 'OBJ_01');
  expect(await lastScare(page)).toBeNull();
  const poseBefore = await cameraPose(page);
  const before = await canvasShot(page);

  // First open: the close-up shows and still no scare (SCARE_01 belongs to the close, R13.1).
  await page.keyboard.press('KeyE');
  const closeup = page.getByTestId('obj01-closeup');
  await expect(closeup).toBeVisible();
  expect(await lastScare(page)).toBeNull();

  // First close, by the X button (a click, so it also returns the lock, R9.5).
  await closeup.getByRole('button', { name: /^(Close|Đóng)$/ }).click();
  await expect(closeup).toBeHidden();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  if (await page.getByTestId('click-to-continue').isVisible()) {
    await page.getByTestId('click-to-continue').click();
  }

  // SCARE_01 starts at that close, with Reduce effects on (R23.5): the marker names it. The wait runs in the page.
  await page.waitForFunction(
    () => document.querySelector('[data-testid="layer-canvas"]')?.getAttribute('data-last-scare') === 'SCARE_01',
    undefined,
    { timeout: 10_000, polling: 'raf' },
  );

  // The scare's light change (a gradual dim of the tube under Reduce effects, 0.6 s) reaches the canvas: it ends
  // dimmer than before. The Player has not moved, so the pose of the shot is the same.
  await expect
    .poll(async () => (await canvasShot(page)).equals(before), {
      message: 'the canvas still looks as it did before the close: SCARE_01 changed nothing on screen',
      timeout: 15_000,
    })
    .toBe(false);
  expect(await cameraPose(page)).toEqual(poseBefore);
  expect(await lastScare(page)).toBe('SCARE_01');

  // R26.2, R27.8: nothing left the Static_Build's origin.
  expectSameOrigin(network, baseURL);
});
