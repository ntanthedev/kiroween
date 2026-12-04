// Opt-in headless WebGL `perfProbe` suite for `case-02-environment-art`
// (task 4.1; R3.4, R5.1, R12.2-R12.4, Property 10).
// Skipped by default in CI; enable with `CASE02_ART_PERF=1` on `--project=chromium-headless`.
// Installs `installVirtualPointerLock(page)` and `installPerfProbe(page)` BEFORE `page.goto('/')`.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  installPerfProbe,
  sampleShotPerf,
  type PerfShotSummary,
} from '../environment-art/perfProbe';
import {
  collectAllCase02Evidence,
  expectCase02Act3Handoff,
  playCase02ToStudy,
  waitForStudyCameraStill,
  waitStudyFrames,
  walkStudyToPose,
} from '../helpers/case02Journey';
import { installVirtualPointerLock } from '../helpers/virtualPointerLock';
import {
  ART_VIEWPORTS,
  CASE02_PERF_CEILINGS,
  CASE02_PERF_SHOT_IDS,
  CASE02_SHOTS,
  type Case02ShotId,
} from './case02Shots';

const ENABLED = process.env.CASE02_ART_PERF === '1';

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
  const dir = path.join(base, `case02-${sha}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function shotPoseOf(id: Case02ShotId) {
  const pose = CASE02_SHOTS.find((shot) => shot.id === id)?.pose;
  if (pose === undefined) {
    throw new Error(`Expected ${id} to define a 3D pose`);
  }
  return pose;
}

const clockInstalledPages = new WeakSet<Page>();
const clockPausedPages = new WeakSet<Page>();

async function pausePageClock(page: Page): Promise<void> {
  if (!clockInstalledPages.has(page)) {
    await page.clock.install();
    clockInstalledPages.add(page);
  }
  if (clockPausedPages.has(page)) return;
  const target = (await page.evaluate(() => Date.now())) + 10_000;
  await page.clock.pauseAt(target);
  clockPausedPages.add(page);
}

async function resumePageClock(page: Page): Promise<void> {
  if (!clockPausedPages.has(page)) return;
  await page.clock.resume();
  clockPausedPages.delete(page);
}

async function registerPerfSuite(): Promise<void> {
  if (process.env.VITEST) {
    const { describe } = await import('vitest');
    describe.skip('case-02-environment-art opt-in WebGL perfProbe suite (Playwright E2E)', () => {});
    return;
  }

  test.describe('case-02-environment-art opt-in WebGL perfProbe suite (4.1)', () => {
  test.skip(!ENABLED, 'Opt-in Case #02 art performance probe (set CASE02_ART_PERF=1 to run)');

  for (const vp of ART_VIEWPORTS) {
    test(`measure WebGL budgets across 10 perfTarget Shots at ${vp.key}`, async ({
      page,
      browser,
    }) => {
      test.setTimeout(900_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await installVirtualPointerLock(page);
      await installPerfProbe(page);

      const discardFrames = Number(process.env.CASE02_ART_PERF_DISCARD ?? '60');
      const recordFrames = Number(process.env.CASE02_ART_PERF_FRAMES ?? '600');
      const repeats = Number(process.env.CASE02_ART_PERF_REPEATS ?? '3');
      const sampleOpts = { discardFrames, recordFrames, repeats };

      const results: Partial<Record<Case02ShotId, PerfShotSummary>> = {};

      // 1. Enter ACT1 Study-Parlor (`C2-S01`, `C2-S12`, `C2-S02`, `C2-S04`, `C2-S08`, `C2-S05`, `C2-S07`)
      await playCase02ToStudy(page, { language: 'EN', reduceEffects: false });
      await waitForStudyCameraStill(page);
      results['C2-S01'] = await sampleShotPerf(page, sampleOpts);

      const penlightPill = page.getByTestId('case02-hud-penlight');
      if ((await penlightPill.getAttribute('data-on')) === 'false') {
        await page.keyboard.press('KeyF');
        await expect(penlightPill).toHaveAttribute('data-on', 'true');
      }
      await walkStudyToPose(page, shotPoseOf('C2-S12'));
      results['C2-S12'] = await sampleShotPerf(page, sampleOpts);

      await walkStudyToPose(page, shotPoseOf('C2-S02'), { finalAxisStop: 'z' });
      results['C2-S02'] = await sampleShotPerf(page, sampleOpts);

      await walkStudyToPose(page, shotPoseOf('C2-S04'), { finalAxisStop: 'z' });
      results['C2-S04'] = await sampleShotPerf(page, sampleOpts);

      await walkStudyToPose(page, shotPoseOf('C2-S08'));
      results['C2-S08'] = await sampleShotPerf(page, sampleOpts);

      await walkStudyToPose(page, shotPoseOf('C2-S05'));
      results['C2-S05'] = await sampleShotPerf(page, sampleOpts);

      await walkStudyToPose(page, shotPoseOf('C2-S07'));
      results['C2-S07'] = await sampleShotPerf(page, sampleOpts);

      // 2. Collect `E1`..`E6` and measure West 3D Catenary Pinboard (`C2-S06`)
      await collectAllCase02Evidence(page);
      await walkStudyToPose(page, shotPoseOf('C2-S06'));
      results['C2-S06'] = await sampleShotPerf(page, sampleOpts);

      // 3. Transition directly on the same `<Canvas>` (`ACT1 -> ACT2 -> ACT3`) to Beat 1 `19:12` Seated POV (`C2-S14`)
      await page.keyboard.press('KeyQ');
      const board = page.getByTestId('case02-board');
      await expect(board).toBeVisible();

      await board.getByTestId('case02-hypothesis-H1').click();
      if ((await board.getByTestId('case02-evidence-E1').getAttribute('aria-pressed')) !== 'true') {
        await board.getByTestId('case02-evidence-E1').click();
      }
      if ((await board.getByTestId('case02-evidence-E2').getAttribute('aria-pressed')) !== 'true') {
        await board.getByTestId('case02-evidence-E2').click();
      }
      await board.getByTestId('case02-verdict-REFUTED').click();
      await board.getByTestId('case02-board-submit').click();
      await expect(board.getByTestId('case02-hypothesis-H1')).toHaveAttribute('data-solved', 'true');

      await board.getByTestId('case02-hypothesis-H2').click();
      if ((await board.getByTestId('case02-evidence-E3').getAttribute('aria-pressed')) !== 'true') {
        await board.getByTestId('case02-evidence-E3').click();
      }
      if ((await board.getByTestId('case02-evidence-E4').getAttribute('aria-pressed')) !== 'true') {
        await board.getByTestId('case02-evidence-E4').click();
      }
      await board.getByTestId('case02-verdict-SUPPORTED').click();
      await board.getByTestId('case02-chronology-earlier').selectOption('E3');
      await board.getByTestId('case02-chronology-later').selectOption('E4');
      await board.getByTestId('case02-board-submit').click();
      await expect(board.getByTestId('case02-hypothesis-H2')).toHaveAttribute('data-solved', 'true');

      await board.getByTestId('case02-hypothesis-H3').click();
      if ((await board.getByTestId('case02-evidence-E5').getAttribute('aria-pressed')) !== 'true') {
        await board.getByTestId('case02-evidence-E5').click();
      }
      if ((await board.getByTestId('case02-evidence-E6').getAttribute('aria-pressed')) !== 'true') {
        await board.getByTestId('case02-evidence-E6').click();
      }
      await board.getByTestId('case02-verdict-INSUFFICIENT').click();
      await board.getByTestId('case02-board-submit').click();
      await expect(board.getByTestId('case02-hypothesis-H3')).toHaveAttribute('data-solved', 'true');

      await pausePageClock(page);
      await board.getByTestId('case02-reconstruct').click();
      await expectCase02Act3Handoff(page);
      await page.clock.fastForward(4_200);
      await page.clock.fastForward(1_250);
      await expect(page.getByTestId('case02-act3')).toHaveAttribute('data-step', 'BEAT_1');
      await resumePageClock(page);
      await waitStudyFrames(page, 6);
      results['C2-S14'] = await sampleShotPerf(page, sampleOpts);

      // 4. Enable `Reduce_Effects` live via `PauseMenu` on the same `<Canvas>` and advance to `BOOKMARKED_SUPPORT` (`C2-S16`)
      await page.keyboard.press('Escape');
      const pauseMenu = page.getByTestId('pause-menu');
      await expect(pauseMenu).toBeVisible();
      const reduceSwitch = pauseMenu.getByTestId('settings-reduce-effects');
      if ((await reduceSwitch.getAttribute('aria-checked')) !== 'true') {
        await reduceSwitch.click();
      }
      await expect(reduceSwitch).toHaveAttribute('aria-checked', 'true');
      await pauseMenu.getByTestId('pause-resume').click();
      await expect(pauseMenu).toHaveCount(0);
      await expect(page.getByTestId('case02-act3')).toHaveAttribute('data-reduce-effects', 'true');

      await pausePageClock(page);
      await page.getByTestId('case02-act3-continue').click();
      await page.clock.fastForward(1_300);
      await page.getByTestId('case02-act3-continue').click();
      await page.clock.fastForward(500);
      await page.getByTestId('case02-pov-BOOKMARKED_SUPPORT').click();
      await page.clock.fastForward(1_600);
      await expect(page.getByTestId('case02-act3')).toHaveAttribute('data-attention', 'eased');
      await resumePageClock(page);
      await waitStudyFrames(page, 12);
      results['C2-S16'] = await sampleShotPerf(page, sampleOpts);

      const sha = currentSha();
      const outDir = outputDir(sha);
      const summaryPath = path.join(outDir, `perf-summary-${vp.key}.json`);
      const payload = {
        sha,
        viewport: vp.key,
        os: `${os.platform()} ${os.release()}`,
        browser: browser.version(),
        sampleOpts,
        ceilings: CASE02_PERF_CEILINGS,
        timestamp: new Date().toISOString(),
        results,
      };
      writeFileSync(summaryPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

      for (const shotId of CASE02_PERF_SHOT_IDS) {
        const row = results[shotId];
        expect(row, `${shotId} perf summary recorded`).toBeDefined();
        expect(row!.drawCalls, `${shotId} drawCalls > 0`).toBeGreaterThan(0);
        expect(
          row!.drawCalls,
          `${shotId} drawCalls (${row!.drawCalls}) <= ${CASE02_PERF_CEILINGS.maxDrawCalls}`,
        ).toBeLessThanOrEqual(CASE02_PERF_CEILINGS.maxDrawCalls);
        expect(row!.triangles, `${shotId} triangles > 0`).toBeGreaterThan(0);
        expect(
          row!.triangles,
          `${shotId} triangles (${row!.triangles}) <= ${CASE02_PERF_CEILINGS.maxTriangles}`,
        ).toBeLessThanOrEqual(CASE02_PERF_CEILINGS.maxTriangles);
        expect(
          row!.programsLinked,
          `${shotId} programsLinked (${row!.programsLinked}) <= ${CASE02_PERF_CEILINGS.maxProgramsLinked}`,
        ).toBeLessThanOrEqual(CASE02_PERF_CEILINGS.maxProgramsLinked);
      }
    });
  }
  });
}

await registerPerfSuite();
