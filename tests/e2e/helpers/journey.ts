// Shared helpers for the browser journeys of investigation-room and
// rewind-and-debrief (design "Playwright", R27.1). Journeys play like a Player:
// keyboard and mouse only, never the Engine_Store. DOM markers (`data-testid`,
// `data-camera`, `data-target`) are read for observation and never set.
import { expect, type Page } from '@playwright/test';

export type CameraPose = { x: number; z: number; yawDeg: number };

/** Start -> Case #01 -> Accept -> the Room is shown with Click_To_Continue, then click it and wait for the lock. */
export async function playToRoom(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByTestId('start-menu').locator('button.primary').click();
  await page.locator('[data-case-id="case_01_dem_xe_so"]').click();
  await page.getByTestId('case-briefing').getByRole('button').click();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
}

/**
 * Hold `code` for `ms` milliseconds and report whether the Camera marker changed
 * meanwhile. The wait and the comparison run inside the page in one call, so a slow
 * CI round trip (software WebGL makes each Playwright call 500-800 ms) cannot stretch it.
 */
export async function holdKeyObserveCamera(page: Page, code: string, ms: number): Promise<{ moved: boolean }> {
  await page.keyboard.down(code);
  try {
    return await page.evaluate(
      (duration) =>
        new Promise<{ moved: boolean }>((resolve) => {
          const read = () => document.querySelector('[data-testid="layer-canvas"]')?.getAttribute('data-camera') ?? null;
          const start = read();
          const t0 = performance.now();
          let moved = false;
          const tick = () => {
            if (read() !== start) moved = true;
            if (performance.now() - t0 >= duration) resolve({ moved });
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
      ms,
    );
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
  return page.evaluate(() => document.querySelector('[data-testid="label-bar"]')?.getAttribute('data-target') ?? null);
}

/** The observation-only Camera marker on the canvas layer. */
export async function cameraPose(page: Page): Promise<CameraPose> {
  const raw = await page.getByTestId('layer-canvas').getAttribute('data-camera');
  if (raw === null) throw new Error('layer-canvas has no data-camera marker');
  return JSON.parse(raw) as CameraPose;
}

/**
 * Wait until the Camera marker has not changed for 300 ms and for at least 3 animation frames.
 * The frame count keeps one slow frame (software WebGL on CI runs at about 3 frames a second)
 * from passing for a stop while the Player is still walking. The comparison runs inside
 * the page on animation frames, so it costs one Playwright call instead of one per poll.
 */
export async function waitForCameraStill(page: Page): Promise<CameraPose> {
  await page.waitForFunction(
    () => {
      const w = window as unknown as { __camStill?: { value: string | null; since: number; frames: number } };
      const value = document.querySelector('[data-testid="layer-canvas"]')?.getAttribute('data-camera') ?? null;
      const now = performance.now();
      if (value === null) return false;
      if (w.__camStill === undefined || w.__camStill.value !== value) {
        w.__camStill = { value, since: now, frames: 0 };
        return false;
      }
      w.__camStill.frames += 1;
      if (now - w.__camStill.since < 300 || w.__camStill.frames < 3) return false;
      delete w.__camStill;
      return true;
    },
    undefined,
    { timeout: 8000, polling: 'raf' },
  );
  return cameraPose(page);
}
/** Resolves true when no Clue_Notice appears during `ms` milliseconds; the watch runs inside the page. */
export async function noClueNoticeFor(page: Page, ms: number): Promise<boolean> {
  return page.evaluate(
    (duration) =>
      new Promise<boolean>((resolve) => {
        const t0 = performance.now();
        const tick = () => {
          if (document.querySelector('[data-testid="clue-notice"]') !== null) resolve(false);
          else if (performance.now() - t0 >= duration) resolve(true);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );
}

/** Hold `code` until the Camera marker stops changing (the Player is stopped by the Desk), then release it. */
export async function holdKeyUntilStill(page: Page, code: string): Promise<CameraPose> {
  await page.keyboard.down(code);
  try {
    return await waitForCameraStill(page);
  } finally {
    await page.keyboard.up(code);
  }
}

/** True while the document holds a Pointer Lock. */
export async function pointerLockHeld(page: Page): Promise<boolean> {
  return page.evaluate(() => document.pointerLockElement !== null);
}

/** The clue counter text of the HUD. */
export async function clueCounter(page: Page): Promise<string> {
  return (await page.getByTestId('clue-counter').textContent()) ?? '';
}
