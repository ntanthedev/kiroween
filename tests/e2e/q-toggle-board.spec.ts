// investigation-board-q-toggle-fix: Q closes the board it opened (Case #01 Deduction_Board, Case #02 Evidence_Board).
// Real Chromium. Q closes by key, so no Pointer Lock is requested and Click_To_Continue is shown; a second Q reopens
// the board. With the Pause_Menu open over the board, Q does nothing.
import { expect, test, type Page } from '@playwright/test';
import { pointerLockHeld, playToRoom } from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';

async function playCase02ToRoom(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByTestId('start-menu').locator('button.primary').click();
  await page.locator('[data-case-id="case_02"]').click();
  await page.getByTestId('case02-briefing-accept').click();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
}

/** Q toggles the board closed and open again; the closing Q leaves Click_To_Continue and no lock. */
async function toggleBoard(page: Page, boardTestId: string): Promise<void> {
  const board = page.getByTestId(boardTestId);
  await page.keyboard.press('KeyQ');
  await expect(board, 'Q opens the board').toBeVisible();
  await page.keyboard.press('KeyQ');
  await expect(board, 'Q closes the board').toHaveCount(0);
  await expect(page.getByTestId('click-to-continue'), 'Click_To_Continue after Q').toBeVisible();
  expect(await pointerLockHeld(page), 'Q requests no Pointer Lock').toBe(false);
  await page.keyboard.press('KeyQ');
  await expect(board, 'Q reopens the board').toBeVisible();
}

/** With the Pause_Menu over the board, Q changes nothing; Esc closes only the Pause_Menu. */
async function qIgnoredUnderPause(page: Page, boardTestId: string): Promise<void> {
  const board = page.getByTestId(boardTestId);
  await expect(board).toBeVisible();
  await page.getByTestId('hud-pause').click();
  await expect(page.getByTestId('pause-menu')).toBeVisible();
  await page.keyboard.press('KeyQ');
  await expect(board, 'Q under the Pause_Menu leaves the board').toBeVisible();
  await expect(page.getByTestId('pause-menu'), 'Q under the Pause_Menu leaves the Pause_Menu').toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pause-menu')).toBeHidden();
  await expect(board).toBeVisible();
}

test('Case #01: Q closes the Deduction_Board to the room with Click_To_Continue, Q reopens it, and Q does nothing under the Pause_Menu', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240_000);
  const network = recordNetwork(page);
  await playToRoom(page);
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  await toggleBoard(page, 'deduction-board');
  await qIgnoredUnderPause(page, 'deduction-board');
  expectSameOrigin(network, baseURL);
});

// Skipped on `main` like the full Case #02 journey (case-02-the-other-end.spec.ts): commit f6178ce locks Case #02 as
// COMING_SOON, so App.tsx renders <CaseSelect store={store} /> without case02Store and the menu cannot start Case #02.
// This test has run and passed once, on a local build that passed case02Store back to CaseSelect (2026-12-05). Unskip it
// when Case #02 is unlocked, together with case-02-the-other-end.spec.ts.
test.skip('Case #02: Q closes the Evidence_Board to the room with Click_To_Continue, Q reopens it, and Q does nothing under the Pause_Menu', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240_000);
  const network = recordNetwork(page);
  await playCase02ToRoom(page);
  await toggleBoard(page, 'case02-board');
  await qIgnoredUnderPause(page, 'case02-board');
  expectSameOrigin(network, baseURL);
});
