// IR-M2 & IR-M3 Overlay and Pointer Lock matrix (R9.3, R9.5, R9.10, R11.3, R11.4, R13.4, R20.8, R22.6, R27.4, R27.10).
// For each Object_Screen, the Notebook and the Deduction_Board: a click on its content (or a clue card) takes no lock;
// Esc closes it with no lock and Click_To_Continue shown; X closes it and holds the lock; Tab closes the Notebook with
// no lock. With the Pause_Menu open over an Overlay, X, Resume and Esc close only the Pause_Menu, leave the Overlay open
// and request no lock; Resume and X from Room_Mode hold the lock. Real Chromium, real Pointer Lock.
//
// The lock is read through `document.pointerLockElement`. A grant that the Game hands back at once (R9.12)
// would escape a read taken at one instant, so the page also counts the browser's own `pointerlockchange`
// (to an element) and `pointerlockerror` events: a request leaves one or the other behind. The counter only
// listens; it sets nothing in the game.
import { expect, test, type Page } from '@playwright/test';
import {
  holdKeyUntilStill,
  labelTarget,
  OBJECT_SCREEN_TESTID,
  openObject,
  playToRoom,
  type ObjId,
} from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';
type OverlayId = ObjId | 'NOTEBOOK' | 'BOARD';
/** A piece of content on each Overlay whose click must not request Pointer Lock. */
const CONTENT: Readonly<Record<OverlayId, string>> = {
  OBJ_01: '[data-evidence="passbook-settlement"]',
  OBJ_02: '[data-evidence="leaflet-title"]',
  OBJ_03: '[data-evidence="cabinet-photo"]',
  OBJ_04: '[data-testid="laptop-desktop-clock"]',
  OBJ_05: '[data-testid="phone-missed-calls"]',
  NOTEBOOK: '[data-evidence="notebook-empty"]',
  BOARD: '[data-testid="clue-card-CLUE_01"]',
};
const OVERLAY_TESTID: Readonly<Record<OverlayId, string>> = {
  ...OBJECT_SCREEN_TESTID,
  NOTEBOOK: 'notebook',
  BOARD: 'deduction-board',
};
const CLOSE_NAME = /^(Close|Đóng)$/;
type Probe = {
  /** `document.pointerLockElement !== null`. */
  lock: boolean;
  /** Lock requests seen so far: grants plus refusals reported by the browser. */
  requests: number;
  /** `data-testid` of the Overlay in the Overlay layer, or null. */
  overlay: string | null;
  pause: boolean;
  clickToContinue: boolean;
  crosshair: boolean;
};
/** Count the browser's lock events from the first document on. Call before the first navigation. */
async function countLockEvents(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __lockEvents: number };
    w.__lockEvents = 0;
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== null) w.__lockEvents += 1;
    });
    document.addEventListener('pointerlockerror', () => {
      w.__lockEvents += 1;
    });
  });
}
/**
 * Everything the matrix checks, in one page call, read after `frames` animation frames so that a request
 * made by the step just taken has been answered by the browser.
 */
async function probe(page: Page, frames = 2): Promise<Probe> {
  return page.evaluate(
    (count) =>
      new Promise<Probe>((resolve) => {
        let left = count;
        const read = () => {
          const testids = (selector: string) => document.querySelectorAll(selector).length;
          resolve({
            lock: document.pointerLockElement !== null,
            requests: (window as unknown as { __lockEvents: number }).__lockEvents,
            overlay:
              document
                .querySelector(
                  '[data-testid="overlay-layer"] > *, [data-testid="layer-overlay"] > :not([data-testid="overlay-layer"])',
                )
                ?.getAttribute('data-testid') ?? null,
            pause: testids('[data-testid="pause-menu"]') > 0,
            clickToContinue: testids('[data-testid="click-to-continue"]') > 0,
            crosshair: testids('[data-testid="crosshair"]') > 0,
          });
        };
        const tick = () => {
          left -= 1;
          if (left <= 0) read();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    frames,
  );
}
/** A step that requests no lock: no lock event, none held afterwards. Returns the state after the step. */
async function expectNoLockRequest(page: Page, label: string, before: Probe): Promise<Probe> {
  const after = await probe(page);
  expect(after.requests - before.requests, `${label}: requested a Pointer Lock`).toBe(0);
  expect(after.lock, `${label}: holds a Pointer Lock`).toBe(false);
  return after;
}
/** The one click that requests the lock: exactly one request, the lock is held, and the HUD shows the crosshair. */
async function expectLockTaken(page: Page, label: string, before: Probe): Promise<Probe> {
  await expect.poll(async () => (await probe(page)).lock, { message: `${label}: the lock is held` }).toBe(true);
  const after = await probe(page);
  expect(after.requests - before.requests, `${label}: requests`).toBe(1);
  expect(after.clickToContinue, `${label}: Click_To_Continue still shown`).toBe(false);
  expect(after.crosshair, `${label}: crosshair`).toBe(true);
  return after;
}
/** Esc closes the Overlay by key: it is gone from the DOM, no lock was requested and Click_To_Continue is shown (R9.10, R27.10). */
async function closeByEsc(page: Page, id: OverlayId, before: Probe): Promise<void> {
  await page.keyboard.press('Escape');
  await expect(page.getByTestId(OVERLAY_TESTID[id]), `${id}: Esc closes it`).toHaveCount(0);
  const after = await expectNoLockRequest(page, `${id}: Esc`, before);
  expect(after.overlay, `${id}: an Overlay is left open by Esc`).toBeNull();
  expect(after.clickToContinue, `${id}: Click_To_Continue after Esc`).toBe(true);
}
/** Click Click_To_Continue and wait for the lock. */
async function takeControlBack(page: Page, label: string): Promise<Probe> {
  const before = await probe(page);
  await page.bringToFront();
  await page.getByTestId('click-to-continue').click();
  return expectLockTaken(page, label, before);
}
/** X closes the Overlay by click (absent from the DOM) and, with no other Overlay open, holds the lock (R9.5, R27.4, R27.10). */
async function closeByX(page: Page, id: OverlayId): Promise<void> {
  const before = await probe(page);
  await page.getByTestId(OVERLAY_TESTID[id]).getByRole('button', { name: CLOSE_NAME }).click();
  await expect(page.getByTestId(OVERLAY_TESTID[id]), `${id}: X closes it`).toHaveCount(0);
  const after = await expectLockTaken(page, `${id}: X`, before);
  expect(after.overlay, `${id}: an Overlay is left open by X`).toBeNull();
}
/** A click on the Overlay's content takes no lock and leaves the Overlay open (R9.3, R27.4). */
async function clickContent(page: Page, id: OverlayId): Promise<void> {
  const before = await probe(page);
  expect(before.overlay, `${id}: open`).toBe(OVERLAY_TESTID[id]);
  expect(before.lock, `${id}: opening released the lock`).toBe(false);
  await page.getByTestId(OVERLAY_TESTID[id]).locator(CONTENT[id]).click();
  const after = await expectNoLockRequest(page, `${id}: a click on its content`, before);
  expect(after.overlay, `${id}: still open after a content click`).toBe(OVERLAY_TESTID[id]);
}
type PauseClose = 'x' | 'resume' | 'esc';
async function closePause(page: Page, how: PauseClose): Promise<void> {
  if (how === 'x') await page.getByTestId('pause-close').click();
  else if (how === 'resume') await page.getByTestId('pause-resume').click();
  else await page.keyboard.press('Escape');
  await expect(page.getByTestId('pause-menu'), `Pause_Menu closed by ${how}`).toBeHidden();
}
/**
 * The Pause button opens the Pause_Menu above the Overlay; X, Resume and Esc each close only the Pause_Menu:
 * the Overlay stays open, no lock is requested (R9.3, R9.10, R22.6, R11.4).
 */
async function pauseOverOverlay(page: Page, id: OverlayId): Promise<void> {
  for (const how of ['x', 'resume', 'esc'] as const) {
    await page.getByTestId('hud-pause').click();
    await expect(page.getByTestId('pause-menu'), `${id}: the Pause button opens the Pause_Menu`).toBeVisible();
    const before = await probe(page);
    expect(before.overlay, `${id}: the Overlay is below the Pause_Menu`).toBe(OVERLAY_TESTID[id]);
    await closePause(page, how);
    const after = await expectNoLockRequest(page, `${id}: ${how} on the Pause_Menu over it`, before);
    expect(after.overlay, `${id}: ${how} on the Pause_Menu closed the Overlay`).toBe(OVERLAY_TESTID[id]);
    await expect(page.getByTestId(OVERLAY_TESTID[id])).toBeVisible();
  }
}
/** The matrix of one Overlay that is open and has not been touched. */
async function overlayMatrix(page: Page, id: OverlayId, reopen: () => Promise<void>): Promise<void> {
  await clickContent(page, id);
  // Esc: closed, no lock, Click_To_Continue shown; the click on it takes the lock.
  await closeByEsc(page, id, await probe(page));
  await takeControlBack(page, `${id}: Click_To_Continue`);
  // Open it again, put the Pause_Menu over it three ways, then close it by X.
  await reopen();
  await expect(page.getByTestId(OVERLAY_TESTID[id])).toBeVisible();
  await pauseOverOverlay(page, id);
  await closeByX(page, id);
}
const POINTS: ReadonlyArray<readonly ObjId[]> = [['OBJ_01', 'OBJ_02', 'OBJ_03'], ['OBJ_04', 'OBJ_05']];
for (const points of POINTS) {
  test(`Esc, X, content click and Pause_Menu on ${points.join(', ')}: lock only from the closing X`, async ({ page, baseURL }) => {
    // Margin, not a fix: CI renders WebGL in software, so each Playwright call takes 500-800 ms there.
    test.setTimeout(360_000);
    const network = recordNetwork(page);
    await countLockEvents(page);
    await playToRoom(page);
    expect((await probe(page)).lock).toBe(true);
    for (const id of points) {
      await openObject(page, id);
      await expect(page.getByTestId(OVERLAY_TESTID[id]), `${id}: E opens its Object_Screen`).toBeVisible();
      await overlayMatrix(page, id, async () => {
        // Control is back at the same pose, so the Label_Bar names the point again.
        await expect.poll(() => page.evaluate(() => document.querySelector('[data-testid="label-bar"]')?.getAttribute('data-target') ?? null)).toBe(id);
        await page.keyboard.press('KeyE');
      });
    }
    expectSameOrigin(network, baseURL);
  });
}
test('the Notebook: Tab, Esc and X close it, and the Pause_Menu from Room_Mode returns the lock only on X or Resume', async ({ page, baseURL }) => {
  test.setTimeout(360_000);
  const network = recordNetwork(page);
  await countLockEvents(page);
  await playToRoom(page);
  expect((await probe(page)).lock).toBe(true);
  const notebook = page.getByTestId('notebook');
  // Tab opens it and releases the lock (R9.4); the matrix then runs as for an Object_Screen.
  await page.keyboard.press('Tab');
  await expect(notebook).toBeVisible();
  await overlayMatrix(page, 'NOTEBOOK', () => page.keyboard.press('Tab'));
  // Tab closes it with no lock and Click_To_Continue shown (R13.4, R9.10).
  await page.keyboard.press('Tab');
  await expect(notebook).toBeVisible();
  await closeByTab(page);
  // Room_Mode without the lock: the Pause button opens the Pause_Menu; Esc closes it with no lock request.
  await page.getByTestId('hud-pause').click();
  await expect(page.getByTestId('pause-menu')).toBeVisible();
  let before = await probe(page);
  await closePause(page, 'esc');
  const after = await expectNoLockRequest(page, 'Esc on the Pause_Menu in Room_Mode', before);
  expect(after.clickToContinue, 'Click_To_Continue after Esc on the Pause_Menu').toBe(true);
  // Resume and X, the click that returns the Game to Room_Mode, hold the lock (R9.5, R27.4).
  for (const how of ['resume', 'x'] as const) {
    await page.getByTestId('hud-pause').click();
    await expect(page.getByTestId('pause-menu')).toBeVisible();
    before = await probe(page);
    await closePause(page, how);
    await expectLockTaken(page, `${how} on the Pause_Menu in Room_Mode`, before);
    // Tab twice leaves Room_Mode without the lock again, ready for the next round.
    await page.keyboard.press('Tab');
    await expect(notebook).toBeVisible();
    await closeByTab(page);
  }
  expectSameOrigin(network, baseURL);
});
/** Tab closes the open Notebook: it is gone, no lock is requested and Click_To_Continue is shown (R13.4, R9.10). */
async function closeByTab(page: Page): Promise<void> {
  const before = await probe(page);
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('notebook'), 'NOTEBOOK: Tab closes it').toHaveCount(0);
  const after = await expectNoLockRequest(page, 'NOTEBOOK: Tab', before);
  expect(after.overlay, 'NOTEBOOK: an Overlay is left open by Tab').toBeNull();
  expect(after.clickToContinue, 'NOTEBOOK: Click_To_Continue after Tab').toBe(true);
}
test('the Deduction_Board: Q opens with no lock, card click requests no lock, Esc shows Click_To_Continue, and X holds the lock', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(360_000);
  const network = recordNetwork(page);
  await countLockEvents(page);
  await playToRoom(page);
  expect((await probe(page)).lock).toBe(true);
  // Collect CLUE_01 via straight W -> E -> X so the Deduction_Board has a clickable clue card (R10.6).
  await holdKeyUntilStill(page, 'KeyW');
  await expect.poll(() => labelTarget(page)).toBe('OBJ_01');
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('obj01-closeup')).toBeVisible();
  await closeByX(page, 'OBJ_01');
  const board = page.getByTestId('deduction-board');
  // Q opens the Deduction_Board in ACT2 and releases Pointer Lock with no lock request (R20.8).
  const beforeOpen = await probe(page);
  expect(beforeOpen.lock).toBe(true);
  await page.keyboard.press('KeyQ');
  await expect(board, 'BOARD: Q opens the Deduction_Board').toBeVisible();
  const afterOpen = await expectNoLockRequest(page, 'BOARD: Q opens it', beforeOpen);
  expect(afterOpen.overlay, 'BOARD: open in overlay layer').toBe('deduction-board');
  // Clicking a collected clue card selects it and requests no Pointer Lock (R20.3, R20.8, R27.4).
  const clueCard = board.getByTestId('clue-card-CLUE_01');
  await expect(clueCard, 'BOARD: collected clue card is visible').toBeVisible();
  await expect(clueCard).toHaveAttribute('aria-pressed', 'false');
  await clueCard.click();
  await expect(clueCard, 'BOARD: clicking a clue card selects it').toHaveAttribute('aria-pressed', 'true');
  await expect(clueCard).toHaveAttribute('data-selected', 'true');
  const afterCardClick = await expectNoLockRequest(page, 'BOARD: clicking a clue card', afterOpen);
  expect(afterCardClick.overlay, 'BOARD: still open after clicking a clue card').toBe('deduction-board');
  // Esc closes the Deduction_Board (absent from DOM), requests no lock and shows Click_To_Continue (R11.3, R27.4, R27.10).
  await closeByEsc(page, 'BOARD', afterCardClick);
  // Re-enter Room_Mode via Click_To_Continue, reopen with Q, check Pause_Menu stacking, then close by X (R11.3, R27.4, R27.10).
  await takeControlBack(page, 'BOARD: Click_To_Continue');
  const beforeReopen = await probe(page);
  await page.keyboard.press('KeyQ');
  await expect(board, 'BOARD: Q reopens the Deduction_Board').toBeVisible();
  const afterReopen = await expectNoLockRequest(page, 'BOARD: Q reopens it', beforeReopen);
  expect(afterReopen.overlay, 'BOARD: reopened in overlay layer').toBe('deduction-board');
  await pauseOverOverlay(page, 'BOARD');
  await closeByX(page, 'BOARD');
  expectSameOrigin(network, baseURL);
});
