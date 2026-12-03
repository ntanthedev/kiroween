// Shared helpers for the browser journeys of investigation-room and
// rewind-and-debrief (design "Playwright", R27.1). Journeys play like a Player:
// keyboard and mouse only, never the Engine_Store. DOM markers (`data-testid`,
// `data-camera`, `data-target`) are read for observation and never set.
import { expect, type Page } from '@playwright/test';

export type CameraPose = { x: number; z: number; yawDeg: number };

/** Start -> Case #01 -> Accept -> the Room is shown with Click_To_Continue, then click it and wait for the lock. */
export async function playToRoom(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByTestId('start-menu').getByRole('button').click();
  await page.locator('[data-case-id="case_01_dem_xe_so"]').click();
  await page.getByTestId('case-briefing').getByRole('button').click();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
}

/** Hold `code` for `ms` milliseconds. */
export async function holdKey(page: Page, code: string, ms: number): Promise<void> {
  await page.keyboard.down(code);
  try {
    await page.waitForTimeout(ms);
  } finally {
    await page.keyboard.up(code);
  }
}

/** A condition on the Label_Bar, evaluated inside the page. */
export type LabelCondition = { hidden: true } | { target: string };

/**
 * Hold `code` until the Label_Bar meets `until` (or `timeoutMs` passes), then
 * release it. The wait runs inside the page on animation frames, so no
 * round trip to the browser sits between a frame and the check.
 */
export async function holdKeyUntil(
  page: Page,
  code: string,
  until: LabelCondition,
  timeoutMs = 8000,
): Promise<void> {
  await page.keyboard.down(code);
  try {
    await page.waitForFunction(
      (condition) => {
        const bar = document.querySelector('[data-testid="label-bar"]');
        return 'hidden' in condition ? bar === null : bar?.getAttribute('data-target') === condition.target;
      },
      until,
      { timeout: timeoutMs, polling: 'raf' },
    );
  } finally {
    await page.keyboard.up(code);
  }
}
/** The Label_Bar's text, or null while it is hidden. */
export async function labelBar(page: Page): Promise<string | null> {
  const bar = page.getByTestId('label-bar');
  return (await bar.count()) === 0 ? null : await bar.textContent();
}

/** The Interaction_Point the Label_Bar names (`data-target`), or null. */
export async function labelTarget(page: Page): Promise<string | null> {
  const bar = page.getByTestId('label-bar');
  return (await bar.count()) === 0 ? null : await bar.getAttribute('data-target');
}

/** The observation-only Camera marker on the canvas layer. */
export async function cameraPose(page: Page): Promise<CameraPose> {
  const raw = await page.getByTestId('layer-canvas').getAttribute('data-camera');
  if (raw === null) throw new Error('layer-canvas has no data-camera marker');
  return JSON.parse(raw) as CameraPose;
}

/** Wait until the Camera marker stops changing (two reads 300 ms apart agree). */
export async function waitForCameraStill(page: Page): Promise<CameraPose> {
  let previous = JSON.stringify(await cameraPose(page));
  await expect
    .poll(
      async () => {
        await page.waitForTimeout(300);
        const current = JSON.stringify(await cameraPose(page));
        const still = current === previous;
        previous = current;
        return still;
      },
      { timeout: 8000 },
    )
    .toBe(true);
  return cameraPose(page);
}

/** True while the document holds a Pointer Lock. */
export async function pointerLockHeld(page: Page): Promise<boolean> {
  return page.evaluate(() => document.pointerLockElement !== null);
}

/** The clue counter text of the HUD. */
export async function clueCounter(page: Page): Promise<string> {
  return (await page.getByTestId('clue-counter').textContent()) ?? '';
}
