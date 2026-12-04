// RD-M2 Reduce effects journey (task 14.3; R18.2, R18.3, R18.4, R19.3, R21.1,
// R22.5, R22.11, R22.13):
// Starts with Reduce effects ON at START_MENU and plays through ACT3 to Debrief:
// - Rewind starts at Reconstruct with `vhs-noise[data-variant="still"]` and
//   `spin-clock` changing <= 3 times in any 1-second window of the page clock.
// - Beat 1 `[Confirm]` shows the deposit result with `green-flash[data-variant="tint"]`
//   (>= 500 ms, no flash) and `fireworks[data-variant="still"]` (no bursts).
// - Beat 2/4 message arrivals use motionless highlight (`data-variant="still"`).
// - Beat 3 across `frozen` keeps Evidence_Text bounding boxes identical, keeps
//   `canvas[data-shake="off"]`, and shows zero camera jitter on the canvas.
// - Beat 4 renders `red-border[data-steady="true"]` with identical screenshots
//   taken half a pulse period apart, enables all three Phone_Action_Buttons, and
//   completes cleanly through Consequence to Debrief.
import { expect, test, type Page } from '@playwright/test';
import { en } from '../../../src/locales/en';
import {
  act3Screen,
  advanceClock,
  choosePhoneAction,
  continueBeat,
  debriefScreen,
  finishJourney,
  playToDebrief,
  startJourney,
  waitForPhoneActionsEnabled,
} from './helpers';

/** Hide non-canvas layers when screenshotting the 3D canvas for jitter checks. */
const CANVAS_ONLY = '.layer-hud, .layer-effects, .layer-overlay, .layer-top { visibility: hidden !important; }';
/** Hide non-effect layers when screenshotting the steady red border. */
const EFFECTS_ONLY = '.layer-canvas, .layer-hud, .layer-overlay, .layer-top { visibility: hidden !important; }';
/**
 * Static opaque desk/passbook/laptop-base region in the `beat3` Seat_View framing
 * (1280x720): completely occludes the distant rain and swaying curtain behind the
 * desk so any pixel delta directly reflects camera jitter rather than background rain.
 */
const BEAT3_DESK_CLIP = { x: 180, y: 500, width: 500, height: 200 } as const;

type Box = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };

function parseClockMinutes(label: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(label.trim());
  if (match === null) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function maxEventsInOneSecond(timestampsMs: readonly number[]): number {
  let best = 0;
  let start = 0;
  for (let end = 0; end < timestampsMs.length; end += 1) {
    while (timestampsMs[end]! - timestampsMs[start]! >= 1000) {
      start += 1;
    }
    best = Math.max(best, end - start + 1);
  }
  return best;
}

async function readEvidenceBoxes(page: Page, selectors: readonly string[]): Promise<Record<string, Box>> {
  const boxes: Record<string, Box> = {};
  for (const selector of selectors) {
    const loc = page.locator(selector);
    await expect(loc).toBeVisible();
    const box = await loc.boundingBox();
    expect(box, `Expected visible bounding box for ${selector}`).not.toBeNull();
    boxes[selector] = {
      x: Math.round(box!.x * 10) / 10,
      y: Math.round(box!.y * 10) / 10,
      width: Math.round(box!.width * 10) / 10,
      height: Math.round(box!.height * 10) / 10,
    };
  }
  return boxes;
}

async function renderTwoFrames(page: Page): Promise<void> {
  // While `page.clock` is paused, `runFor(32)` ticks two 16 ms animation frames
  // so R3F's `useFrame` (CameraRig + FlashbackLights) commits to the WebGL canvas.
  await page.clock.runFor(32);
}

test('R22.5 Reduce effects journey: still VHS, <=3Hz spin clock, green tint, no Beat 3 shake, steady Beat 4 red border, completes to Debrief', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240_000);

  // 1. Start with Reduce effects ON at START_MENU and play to ACT3 handoff (t = 0 of rewind).
  const network = await startJourney(page, { language: 'EN', reduceEffects: true });

  const screen = act3Screen(page);
  await expect(screen).toBeVisible();
  await expect(screen).toHaveAttribute('data-screen', 'rewind');

  // 2. Rewind: still VHS noise variant at `noise` (300 ms) and <= 3 spin-clock updates per second.
  const spinClock = page.getByTestId('spin-clock');
  await expect(spinClock).toHaveAttribute('data-variant', 'reduced');
  await expect(spinClock).toHaveAttribute('data-step-ms', '334');

  const initialLabel = (await spinClock.textContent())?.trim() ?? '';
  expect(initialLabel).toBe('23:40');

  let prevLabel = initialLabel;
  let prevMinutes = parseClockMinutes(initialLabel)!;
  const changeTimestamps: number[] = [];
  let sawStillVhs = false;

  // Sample every 100 ms across the 3400 ms spin interval using the page's fake clock.
  for (let elapsed = 100; elapsed <= 3400; elapsed += 100) {
    await advanceClock(page, 100);
    if (elapsed === 300) {
      const vhs = page.getByTestId('vhs-noise');
      await expect(vhs).toBeVisible();
      await expect(vhs).toHaveAttribute('data-variant', 'still');
      const vhsAnim = await vhs.evaluate((node) => getComputedStyle(node).animationName);
      expect(vhsAnim).toBe('none');
      sawStillVhs = true;
    }
    const nextLabel = (await spinClock.textContent())?.trim() ?? '';
    const nextMinutes = parseClockMinutes(nextLabel);
    if (nextMinutes !== null) {
      expect(nextMinutes, `spin clock must only count down at ${elapsed} ms`).toBeLessThanOrEqual(prevMinutes);
      if (nextLabel !== prevLabel) {
        changeTimestamps.push(elapsed);
        prevLabel = nextLabel;
        prevMinutes = nextMinutes;
      }
    }
  }

  expect(sawStillVhs).toBe(true);
  expect(changeTimestamps.length, 'reduced spin clock should still visibly count down').toBeGreaterThanOrEqual(5);
  expect(
    maxEventsInOneSecond(changeTimestamps),
    `reduced spin clock changed more than 3 times in a 1s window: ${JSON.stringify(changeTimestamps)}`,
  ).toBeLessThanOrEqual(3);

  // Finish the rewind (remaining 600 ms -> 4000 ms) into Beat 1.
  await advanceClock(page, 1000);
  await expect(screen).toHaveAttribute('data-screen', 'beat');
  await expect(screen).toHaveAttribute('data-beat', '1');
  await expect(page.getByTestId('vhs-noise')).toHaveCount(0);

  // 3. Beat 1: Confirm shows deposit result with gradual green tint (>= 500 ms) and still highlight (no flash/burst).
  await page.getByTestId('beat1-confirm').click();
  await expect(page.getByTestId('beat1-result')).toHaveText(en['beat.1.depositResult']!);

  const greenFlash = page.getByTestId('green-flash');
  await expect(greenFlash).toBeVisible();
  await expect(greenFlash).toHaveAttribute('data-variant', 'tint');
  const tintDuration = Number(await greenFlash.getAttribute('data-duration-ms'));
  expect(tintDuration).toBeGreaterThanOrEqual(500);

  const fireworks = page.getByTestId('fireworks');
  await expect(fireworks).toBeVisible();
  await expect(fireworks).toHaveAttribute('data-variant', 'still');
  await expect(fireworks.locator('.fireworks-burst')).toHaveCount(0);
  const fireworksAnim = await fireworks.evaluate((node) => getComputedStyle(node).animationName);
  expect(fireworksAnim).toBe('none');

  // Continue through Beat 1 -> Beat 2 (verify motionless arrival highlight) -> Beat 3.
  await continueBeat(page);
  await expect(screen).toHaveAttribute('data-beat', '2');
  await advanceClock(page, 400);
  const firstGroupMsg = page.getByTestId('beat2-message').first();
  await expect(firstGroupMsg).toBeVisible();
  await expect(firstGroupMsg).toHaveAttribute('data-arrival', 'active');
  await expect(firstGroupMsg).toHaveAttribute('data-variant', 'still');
  await continueBeat(page);

  // 4. Beat 3: across `frozen` (2200 ms) and the shake window [2200, 2700), Evidence_Text
  // bounding boxes never move, canvas stays `data-shake="off"`, and canvas shows no jitter.
  await expect(screen).toHaveAttribute('data-beat', '3');
  const canvasEl = page.locator('[data-testid="layer-canvas"] canvas');
  await expect(canvasEl).toHaveAttribute('data-shake', 'off');

  // Tick initial Beat 3 frames so CameraRig starts and completes its 800 ms framing ease
  // before `frozen` (2200 ms) arrives (total elapsed ~964 ms).
  await renderTwoFrames(page);
  await advanceClock(page, 900);
  await renderTwoFrames(page);

  // Advance into `frozen` (2200 ms; elapsed ~2230 ms, inside shake window [2200, 2700)).
  await advanceClock(page, 1250);
  await page.clock.runFor(16);
  await expect(page.getByTestId('laptop-screen')).toHaveAttribute('data-tone', 'alert');
  await expect(page.getByTestId('beat3-balance')).toHaveAttribute('data-arrival', 'active');
  await expect(page.getByTestId('beat3-balance')).toHaveAttribute('data-variant', 'still');
  await expect(canvasEl).toHaveAttribute('data-shake', 'off');

  const beat3Selectors = [
    '[data-testid="beat-narration"]',
    '[data-testid="beat3-last-slot"]',
    '[data-testid="beat3-balance"]',
    '[data-testid="beat3-frozen"]',
  ] as const;
  const boxesAtFrozen = await readEvidenceBoxes(page, beat3Selectors);

  // Step through the full shake window [2200, 2700): `data-shake` stays "off" and DOM text stays still.
  for (const stepMs of [150, 150, 100]) {
    await advanceClock(page, stepMs);
    await page.clock.runFor(16);
    await expect(canvasEl).toHaveAttribute('data-shake', 'off');
    const boxesNow = await readEvidenceBoxes(page, beat3Selectors);
    expect(boxesNow).toEqual(boxesAtFrozen);
  }

  // Advance past the 600 ms reduced light fade (t ~ 2910 ms, still before `gone` at 4000 ms)
  // and confirm two screenshots of the opaque desk/laptop foreground show zero camera jitter.
  await advanceClock(page, 200);
  await expect(canvasEl).toHaveAttribute('data-shake', 'off');
  await renderTwoFrames(page);
  const canvasShot1 = await page.screenshot({
    clip: BEAT3_DESK_CLIP,
    style: CANVAS_ONLY,
    animations: 'disabled',
  });
  await advanceClock(page, 150);
  await expect(canvasEl).toHaveAttribute('data-shake', 'off');
  await renderTwoFrames(page);
  const canvasShot2 = await page.screenshot({
    clip: BEAT3_DESK_CLIP,
    style: CANVAS_ONLY,
    animations: 'disabled',
  });
  expect(canvasShot2.equals(canvasShot1), 'Beat 3 canvas should not jitter under Reduce effects').toBe(true);

  // 5. Beat 4: steady red border (equal screenshots half a pulse period apart), motionless
  // message arrival, Phone_Action_Buttons enabled, and clean completion to Debrief.
  await continueBeat(page);
  await expect(screen).toHaveAttribute('data-beat', '4');

  const redBorder = page.getByTestId('red-border');
  await expect(redBorder).toBeVisible();
  await expect(redBorder).toHaveAttribute('data-playback', 'running');
  await expect(redBorder).toHaveAttribute('data-steady', 'true');
  await expect(page.getByTestId('red-border-steady')).toBeVisible();
  const pulseVisibility = await page
    .getByTestId('red-border-pulse')
    .evaluate((node) => getComputedStyle(node).visibility);
  expect(pulseVisibility).toBe('hidden');

  const borderShot1 = await page.getByTestId('layer-effects').screenshot({ style: EFFECTS_ONLY });
  // Half a Beat 4 pulse period (periodMs = 450 ms -> 225 ms) with animations NOT disabled.
  await advanceClock(page, 225);
  const borderShot2 = await page.getByTestId('layer-effects').screenshot({ style: EFFECTS_ONLY });
  expect(borderShot2.equals(borderShot1), 'Beat 4 red border must stay steady under Reduce effects').toBe(true);

  // Officer message arrival at 600 ms uses the motionless highlight variant.
  await advanceClock(page, 375);
  const firstOfficerMsg = page.getByTestId('beat4-message').first();
  await expect(firstOfficerMsg).toBeVisible();
  await expect(firstOfficerMsg).toHaveAttribute('data-arrival', 'active');
  await expect(firstOfficerMsg).toHaveAttribute('data-variant', 'still');

  // Phone_Action_Buttons become enabled cleanly, and Beat 4 completes through Consequence to Debrief.
  await waitForPhoneActionsEnabled(page);
  await choosePhoneAction(page, 'answer');
  await expect(page.getByTestId('red-border')).toHaveCount(0);
  await expect(page.getByTestId('consequence-scene')).toHaveAttribute('data-variant', 'still');

  await playToDebrief(page, 'answer');
  await expect(debriefScreen(page)).toBeVisible();

  finishJourney(network, baseURL);
});
