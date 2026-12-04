// Opt-in performance probe journey for `case-01-environment-art` (task 1.1, R11.2, design "Measurement").
// Skipped by default in CI; enable with `ART_PERF=1`.
// Measures p50/p95 frame time, spread, draw calls, triangles, and shader programs linked across
// S-01, S-02, S-06, S-07, S-08, S-09 at 1280x720 and 1920x1080.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  holdKeyUntilStill,
  playToAct3Handoff,
  pointerLockHeld,
  waitForCameraStill,
  type CameraPose,
} from '../helpers/journey';
import { advanceClock, finishRewind, pauseClock, playToBeat, resumeClock } from '../rewind-and-debrief/helpers';
import { installPerfProbe, sampleShotPerf, type PerfShotSummary } from './perfProbe';
import { ART_VIEWPORTS, PERF_SHOT_IDS, type ShotId } from './shots';

const ENABLED = process.env.ART_PERF === '1';
const LOOK_DEG_PER_PX = 0.12;
const wrapDeg = (deg: number): number => ((((deg + 180) % 360) + 360) % 360) - 180;

function currentSha(): string {
  if (process.env.ART_SHA) return process.env.ART_SHA;
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

function outputDir(sha: string): string {
  const base = process.env.ART_OUT_DIR
    ? path.resolve(process.env.ART_OUT_DIR)
    : path.resolve(process.cwd(), '../kiroween-art-captures');
  const dir = path.join(base, sha);
  mkdirSync(dir, { recursive: true });
  return dir;
}

async function waitFrames(page: Page, count: number): Promise<void> {
  await page.evaluate(
    (frames) =>
      new Promise<void>((resolve) => {
        let left = frames;
        const tick = () => {
          left -= 1;
          if (left <= 0) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    count,
  );
}

async function aimPose(page: Page, targetYawDeg: number, targetPitchDeg: number): Promise<CameraPose> {
  let cursorX = 640;
  let cursorY = 360;
  await page.mouse.move(cursorX, cursorY);
  await waitFrames(page, 2);
  cursorY -= 1400;
  await page.mouse.move(cursorX, cursorY);
  await waitFrames(page, 3);
  cursorY += Math.round((85 - targetPitchDeg) / LOOK_DEG_PER_PX);
  await page.mouse.move(cursorX, cursorY);
  await waitFrames(page, 3);
  const pose = await waitForCameraStill(page);
  const deltaYaw = wrapDeg(targetYawDeg - pose.yawDeg);
  if (Math.abs(deltaYaw) >= 0.3) {
    cursorX += Math.round(-deltaYaw / LOOK_DEG_PER_PX);
    await page.mouse.move(cursorX, cursorY);
    await waitFrames(page, 3);
  }
  return waitForCameraStill(page);
}

async function walkAxisTo(page: Page, axis: 'x' | 'z', target: number): Promise<CameraPose> {
  let pose = await waitForCameraStill(page);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const err = target - pose[axis];
    if (Math.abs(err) <= 0.08) return pose;
    const sign: 1 | -1 = err > 0 ? 1 : -1;
    const heading = axis === 'z' ? (sign > 0 ? 0 : 180) : sign > 0 ? 90 : 270;
    await aimPose(page, heading, 0);
    await page.keyboard.down('KeyW');
    try {
      await page.waitForFunction(
        (s) => {
          const raw = document.querySelector('[data-testid="layer-canvas"]')?.getAttribute('data-camera');
          if (!raw) return false;
          const p = JSON.parse(raw) as { x: number; z: number };
          return s.sign * (p[s.axis] - s.target) >= -0.06;
        },
        { axis, target, sign },
        { timeout: 15_000, polling: 'raf' },
      );
    } finally {
      await page.keyboard.up('KeyW');
    }
    pose = await waitForCameraStill(page);
  }
  return pose;
}

async function enterEnRoom(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByTestId('start-menu')).toBeVisible();
  await page.getByTestId('settings-language-EN').click();
  await expect(page.getByTestId('settings-language-EN')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('start-menu').locator('button.primary').click();
  await page.locator('[data-case-id="case_01_dem_xe_so"]').click();
  await page.getByTestId('case-briefing').getByRole('button').click();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
}

test.describe('case-01-environment-art opt-in performance probe (1.1)', () => {
  test.skip(!ENABLED, 'Opt-in art performance probe (set ART_PERF=1 to run)');

  for (const vp of ART_VIEWPORTS) {
    test(`measure performance across 3D Shots at ${vp.key}`, async ({ page, browser }) => {
      test.setTimeout(480_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await installPerfProbe(page);

      const discardFrames = Number(process.env.ART_PERF_DISCARD ?? '60');
      const recordFrames = Number(process.env.ART_PERF_FRAMES ?? '600');
      const repeats = Number(process.env.ART_PERF_REPEATS ?? '3');
      const sampleOpts = { discardFrames, recordFrames, repeats };

      const results: Partial<Record<ShotId, PerfShotSummary>> = {};

      // S-01 Spawn
      await enterEnRoom(page);
      await waitForCameraStill(page);
      results['S-01'] = await sampleShotPerf(page, sampleOpts);

      // S-02 Desk stop
      await holdKeyUntilStill(page, 'KeyW');
      results['S-02'] = await sampleShotPerf(page, sampleOpts);

      // S-06 Work_Corner and window
      await aimPose(page, 155, -2);
      results['S-06'] = await sampleShotPerf(page, sampleOpts);

      // S-07 Family_Corner
      await walkAxisTo(page, 'z', 0.1);
      await walkAxisTo(page, 'x', 1.0);
      await aimPose(page, 160, -15);
      results['S-07'] = await sampleShotPerf(page, sampleOpts);

      // S-08 Seat_View Beat 1 & S-09 Seat_View Beat 3 frozen
      await playToAct3Handoff(page, {
        language: 'EN',
        reduceEffects: false,
        beforeReconstruct: async () => {
          await pauseClock(page);
        },
      });
      await finishRewind(page);
      await page.clock.runFor(900);
      await resumeClock(page);
      await waitForCameraStill(page);
      results['S-08'] = await sampleShotPerf(page, sampleOpts);

      await pauseClock(page);
      await playToBeat(page, 3);
      await advanceClock(page, 5_500);
      await page.clock.runFor(900);
      await resumeClock(page);
      await waitForCameraStill(page);
      results['S-09'] = await sampleShotPerf(page, sampleOpts);

      for (const id of PERF_SHOT_IDS) {
        const row = results[id];
        expect(row, id).toBeDefined();
        expect(row!.drawCalls, `${id} drawCalls`).toBeGreaterThan(0);
        expect(row!.triangles, `${id} triangles`).toBeGreaterThan(0);
      }

      const sha = currentSha();
      const outDir = outputDir(sha);
      const summaryPath = path.join(outDir, `perf-summary-${vp.key}.json`);
      const payload = {
        sha,
        viewport: vp.key,
        os: `${os.platform()} ${os.release()}`,
        browser: browser.version(),
        sampleOpts,
        timestamp: new Date().toISOString(),
        results,
      };
      writeFileSync(summaryPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    });
  }
});
