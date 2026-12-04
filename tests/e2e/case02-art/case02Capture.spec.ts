// Opt-in headless 20-Shot capture and quantitative luminance/contrast verification suite
// for `case-02-environment-art` (task 4.1; R2.4, R3.1, R7.6, R12.1-R12.3, Property 3).
// Skipped by default in CI; enable with `CASE02_ART_CAPTURE=1` on `--project=chromium-headless`.
// Installs `installVirtualPointerLock(page)` BEFORE `page.goto('/')` for zero OS mouse capture.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import {
  closeStudyOverlayByX,
  collectAllCase02Evidence,
  holdStudyKeyUntilStill,
  openStudyObject,
  playCase02ToAct3Handoff,
  playCase02ToStudy,
  readStudyCameraPose,
  waitForStudyCameraStill,
  waitStudyFrames,
  walkStudyToPose,
  type Case02CameraReport,
} from '../helpers/case02Journey';
import {
  expectVirtualPointerLocked,
  installVirtualPointerLock,
} from '../helpers/virtualPointerLock';
import {
  ART_VIEWPORTS,
  C2_S01_CROPS,
  C2_S05_CROPS,
  CASE02_PERF_CEILINGS,
  CASE02_SHOTS,
  type Case02ShotId,
  type CropBox,
  type ViewportKey,
  type ViewportSpec,
} from './case02Shots';

const ENABLED = process.env.CASE02_ART_CAPTURE === '1';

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

function selectedShots(): Set<Case02ShotId> | null {
  const raw = process.env.CASE02_ART_SHOTS?.trim();
  if (!raw) return null;
  return new Set(
    raw
      .split(',')
      .map((token) => token.trim())
      .filter((token) => token.length > 0) as Case02ShotId[],
  );
}

type DecodedPng = { readonly width: number; readonly height: number; readonly rgba: Uint8Array };

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function decodePngBytes(buf: Buffer): DecodedPng {
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idatParts: Buffer[] = [];
  let pos = 8;
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9]!;
    } else if (type === 'IDAT') {
      idatParts.push(data);
    } else if (type === 'IEND') {
      break;
    }
    pos += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = inflateSync(Buffer.concat(idatParts));
  const recon = new Uint8Array(height * stride);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)]!;
    const srcOff = y * (stride + 1) + 1;
    const dstOff = y * stride;
    for (let i = 0; i < stride; i += 1) {
      const x = raw[srcOff + i]!;
      const a = i >= bpp ? recon[dstOff + i - bpp]! : 0;
      const b = y > 0 ? recon[dstOff - stride + i]! : 0;
      const c = y > 0 && i >= bpp ? recon[dstOff - stride + i - bpp]! : 0;
      let v = x;
      if (filter === 1) v = (x + a) & 0xff;
      else if (filter === 2) v = (x + b) & 0xff;
      else if (filter === 3) v = (x + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) v = (x + paeth(a, b, c)) & 0xff;
      recon[dstOff + i] = v;
    }
  }
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    rgba[i * 4] = recon[i * bpp]!;
    rgba[i * 4 + 1] = recon[i * bpp + 1]!;
    rgba[i * 4 + 2] = recon[i * bpp + 2]!;
    rgba[i * 4 + 3] = bpp === 4 ? recon[i * bpp + 3]! : 255;
  }
  return { width, height, rgba };
}

function decodePngFile(filePath: string): DecodedPng {
  return decodePngBytes(readFileSync(filePath));
}

function srgbToLinear(byte: number): number {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function cropLuminanceStats(png: DecodedPng, crop: CropBox): { mean: number; p95: number } {
  const lumas: number[] = [];
  const x0 = Math.max(0, Math.min(png.width - 1, Math.round(crop.x)));
  const y0 = Math.max(0, Math.min(png.height - 1, Math.round(crop.y)));
  const x1 = Math.max(x0 + 1, Math.min(png.width, Math.round(crop.x + crop.width)));
  const y1 = Math.max(y0 + 1, Math.min(png.height, Math.round(crop.y + crop.height)));
  let sum = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const idx = (y * png.width + x) * 4;
      const lum =
        0.2126 * srgbToLinear(png.rgba[idx]!) +
        0.7152 * srgbToLinear(png.rgba[idx + 1]!) +
        0.0722 * srgbToLinear(png.rgba[idx + 2]!);
      lumas.push(lum);
      sum += lum;
    }
  }
  lumas.sort((a, b) => a - b);
  const p95Idx = Math.min(lumas.length - 1, Math.max(0, Math.ceil(0.95 * lumas.length) - 1));
  return {
    mean: Number((sum / Math.max(1, lumas.length)).toFixed(5)),
    p95: Number((lumas[p95Idx] ?? 0).toFixed(5)),
  };
}

function contrastRatio(l1: number, l2: number): number {
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(3));
}

type CaptureEntry = {
  shot: string;
  viewport: ViewportKey;
  file: string;
  sha256: string;
  camera: Case02CameraReport | null;
  metrics?: Record<string, number | CropBox>;
};

async function saveShot(
  page: Page,
  outDir: string,
  shotLabel: string,
  vp: ViewportSpec,
  entries: CaptureEntry[],
  opts: { readonly readCam?: boolean; readonly clockPaused?: boolean } = {},
): Promise<string> {
  const { readCam = true, clockPaused = false } = opts;
  if (clockPaused) {
    await page.clock.runFor(64);
  } else {
    await waitStudyFrames(page, 4);
  }
  const fileName = `${shotLabel}-${vp.key}.png`;
  const filePath = path.join(outDir, fileName);
  await page.screenshot({ path: filePath });
  const sha256 = createHash('sha256').update(readFileSync(filePath)).digest('hex');
  let cam: Case02CameraReport | null = null;
  if (readCam) {
    try {
      cam = await readStudyCameraPose(page);
    } catch {
      cam = null;
    }
  }
  entries.push({ shot: shotLabel, viewport: vp.key, file: fileName, sha256, camera: cam });
  return filePath;
}

/** Switches session language via `PauseMenu` while preserving open overlay or board state. */
async function switchLanguageViaPause(page: Page, lang: 'EN' | 'VI'): Promise<void> {
  const hudPause = page.getByTestId('hud-pause');
  if (await hudPause.isVisible()) {
    await hudPause.click();
  } else {
    await page.keyboard.press('Escape');
  }
  const pauseMenu = page.getByTestId('pause-menu');
  await expect(pauseMenu).toBeVisible();
  const langBtn = pauseMenu.getByTestId(`settings-language-${lang}`);
  await langBtn.click();
  await expect(langBtn).toHaveAttribute('aria-pressed', 'true');
  await pauseMenu.getByTestId('pause-resume').click();
  await expect(pauseMenu).toHaveCount(0);
}

const clockInstalledPages = new WeakSet<Page>();
const clockPausedPages = new WeakSet<Page>();

async function ensureClock(page: Page): Promise<void> {
  if (clockInstalledPages.has(page)) return;
  await page.clock.install();
  clockInstalledPages.add(page);
}

async function pausePageClock(page: Page): Promise<void> {
  await ensureClock(page);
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

function shotPoseOf(id: Case02ShotId) {
  const pose = CASE02_SHOTS.find((shot) => shot.id === id)?.pose;
  if (pose === undefined) {
    throw new Error(`Expected ${id} to define a 3D pose`);
  }
  return pose;
}

async function registerCaptureSuite(): Promise<void> {
  if (process.env.VITEST) {
    const { describe } = await import('vitest');
    describe.skip('case-02-environment-art opt-in 20-Shot capture suite (Playwright E2E)', () => {});
    return;
  }

  test.describe('case-02-environment-art opt-in 20-Shot capture suite (4.1)', () => {
  test.skip(!ENABLED, 'Opt-in Case #02 art capture suite (set CASE02_ART_CAPTURE=1 to run)');

  for (const vp of ART_VIEWPORTS) {
    test(`capture C2-S01..C2-S20 at ${vp.key}`, async ({ page, browser }) => {
      test.setTimeout(900_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await installVirtualPointerLock(page);

      const sha = currentSha();
      const outDir = outputDir(sha);
      const filter = selectedShots();
      const want = (id: Case02ShotId): boolean => filter === null || filter.has(id);
      const entries: CaptureEntry[] = [];

      // C2-S19 (Briefing half in EN & VI)
      if (want('C2-S19')) {
        for (const lang of ['EN', 'VI'] as const) {
          await page.goto('/');
          await expect(page.getByTestId('start-menu')).toBeVisible();
          await page.getByTestId(`settings-language-${lang}`).click();
          await page.getByTestId('start-menu').locator('button.primary').click();
          await page.locator('[data-case-id="case_02"]').click();
          await expect(page.getByTestId('case02-briefing')).toBeVisible();
          await saveShot(page, outDir, `C2-S19-briefing-${lang}`, vp, entries, { readCam: false });
        }
      }

      // ACT1 3D & Overlay Shots (`C2-S01`..`C2-S12`, `C2-S17`..`C2-S20`)
      const needsAct1 = (
        [
          'C2-S01',
          'C2-S02',
          'C2-S03',
          'C2-S04',
          'C2-S05',
          'C2-S06',
          'C2-S07',
          'C2-S08',
          'C2-S09',
          'C2-S10',
          'C2-S11',
          'C2-S12',
          'C2-S17',
          'C2-S18',
          'C2-S19',
          'C2-S20',
        ] as const
      ).some(want);

      if (needsAct1) {
        await playCase02ToStudy(page, { language: 'EN', reduceEffects: false });

        if (want('C2-S01')) {
          const pngPath = await saveShot(page, outDir, 'C2-S01', vp, entries);
          const decoded = decodePngFile(pngPath);
          const crops = C2_S01_CROPS[vp.key];
          const plannerPool = cropLuminanceStats(decoded, crops.plannerPool);
          const monitorScreen = cropLuminanceStats(decoded, crops.monitorScreen);
          entries.at(-1)!.metrics = {
            plannerPoolP95: plannerPool.p95,
            plannerPoolMean: plannerPool.mean,
            monitorScreenP95: monitorScreen.p95,
            monitorScreenMean: monitorScreen.mean,
          };
          expect(
            plannerPool.p95,
            `${vp.key} C2-S01 R3.1: plannerPool.p95 (${plannerPool.p95}) >= monitorScreen.p95 (${monitorScreen.p95})`,
          ).toBeGreaterThanOrEqual(monitorScreen.p95);
        }

        if (want('C2-S12')) {
          const penlightPill = page.getByTestId('case02-hud-penlight');
          if ((await penlightPill.getAttribute('data-on')) === 'false') {
            await page.keyboard.press('KeyF');
            await expect(penlightPill).toHaveAttribute('data-on', 'true');
          }
          await walkStudyToPose(page, shotPoseOf('C2-S12'));
          await saveShot(page, outDir, 'C2-S12', vp, entries);
        }

        if (want('C2-S02') || want('C2-S20')) {
          await walkStudyToPose(page, shotPoseOf('C2-S02'), { finalAxisStop: 'z' });
          if (want('C2-S02')) {
            await saveShot(page, outDir, 'C2-S02', vp, entries);
          }
          if (want('C2-S20')) {
            await page.keyboard.press('KeyE');
            await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'true');
            await expect(page.getByTestId('case02-obj01-check')).toBeVisible();
            await saveShot(page, outDir, 'C2-S20', vp, entries, { readCam: false });
            await closeStudyOverlayByX(page);
          }
        }

        if (want('C2-S08')) {
          await walkStudyToPose(page, shotPoseOf('C2-S08'));
          await saveShot(page, outDir, 'C2-S08', vp, entries);
        }

        if (want('C2-S04') || want('C2-S11') || want('C2-S17')) {
          await walkStudyToPose(page, shotPoseOf('C2-S04'), { finalAxisStop: 'z' });
          if (want('C2-S04')) {
            await saveShot(page, outDir, 'C2-S04', vp, entries);
          }

          if (want('C2-S17') || want('C2-S11')) {
            await openStudyObject(page, 'OBJ_04');
            const browserApp = page.getByTestId('case02-app-browser');
            if (await browserApp.isVisible()) {
              await browserApp.click();
            }

            if (want('C2-S17')) {
              await saveShot(page, outDir, 'C2-S17-digest-EN', vp, entries, { readCam: false });
              await switchLanguageViaPause(page, 'VI');
              await saveShot(page, outDir, 'C2-S17-digest-VI', vp, entries, { readCam: false });
              await switchLanguageViaPause(page, 'EN');

              await page.getByTestId('case02-app-comparator').click();
              await saveShot(page, outDir, 'C2-S17-privacy-EN', vp, entries, { readCam: false });
              await switchLanguageViaPause(page, 'VI');
              await saveShot(page, outDir, 'C2-S17-privacy-VI', vp, entries, { readCam: false });
              await switchLanguageViaPause(page, 'EN');
              await page.getByTestId('case02-app-browser').click();
            }

            if (want('C2-S11')) {
              if (!(await page.getByTestId('case02-devtools-pane').isVisible())) {
                await page.getByTestId('case02-devtools-toggle').click();
              }
              await page.getByTestId('case02-dom-flag-origin').click();
              await closeStudyOverlayByX(page);
              await walkStudyToPose(page, shotPoseOf('C2-S04'), { finalAxisStop: 'z' });
              await saveShot(page, outDir, 'C2-S11-scare01', vp, entries);

              await openStudyObject(page, 'OBJ_04');
              await page.getByTestId('case02-app-comparator').click();
              await page.getByTestId('case02-e4-inspect-session').click();
              await closeStudyOverlayByX(page);
              await walkStudyToPose(page, shotPoseOf('C2-S04'), { finalAxisStop: 'z' });
              await saveShot(page, outDir, 'C2-S11-scare02', vp, entries);
            } else {
              await closeStudyOverlayByX(page);
            }
          }
        }

        if (want('C2-S03')) {
          await walkStudyToPose(page, shotPoseOf('C2-S03'), { finalAxisStop: 'z' });
          await saveShot(page, outDir, 'C2-S03', vp, entries);
        }

        if (want('C2-S05') || want('C2-S18')) {
          if (want('C2-S05')) {
            await walkStudyToPose(page, shotPoseOf('C2-S05'));
            const pngPath = await saveShot(page, outDir, 'C2-S05', vp, entries);
            const decoded = decodePngFile(pngPath);
            const crops = C2_S05_CROPS[vp.key];
            const mantel = cropLuminanceStats(decoded, crops.mantelFront);
            const wallpaper = cropLuminanceStats(decoded, crops.adjacentWallpaper);
            const ratioP95 = contrastRatio(mantel.p95, wallpaper.p95);
            const ratioMean = contrastRatio(mantel.mean, wallpaper.mean);
            entries.at(-1)!.metrics = {
              mantelFrontP95: mantel.p95,
              mantelFrontMean: mantel.mean,
              adjacentWallpaperP95: wallpaper.p95,
              adjacentWallpaperMean: wallpaper.mean,
              contrastRatioP95: ratioP95,
              contrastRatioMean: ratioMean,
            };
            expect(
              ratioP95,
              `${vp.key} C2-S05 R2.4: mantel contrast (${ratioP95}:1) >= ${CASE02_PERF_CEILINGS.minMantelContrast}:1`,
            ).toBeGreaterThanOrEqual(CASE02_PERF_CEILINGS.minMantelContrast);
          }

          if (want('C2-S18')) {
            await openStudyObject(page, 'OBJ_03');
            await saveShot(page, outDir, 'C2-S18-EN', vp, entries, { readCam: false });
            await switchLanguageViaPause(page, 'VI');
            await saveShot(page, outDir, 'C2-S18-VI', vp, entries, { readCam: false });
            await switchLanguageViaPause(page, 'EN');
            await closeStudyOverlayByX(page);
          }
        }

        if (want('C2-S07')) {
          await walkStudyToPose(page, shotPoseOf('C2-S07'));
          await saveShot(page, outDir, 'C2-S07', vp, entries);
        }

        if (want('C2-S09')) {
          await walkStudyToPose(page, shotPoseOf('C2-S09'));
          await saveShot(page, outDir, 'C2-S09', vp, entries);
        }

        if (want('C2-S10')) {
          await walkStudyToPose(page, shotPoseOf('C2-S10'), { finalAxisStop: 'x' });
          await saveShot(page, outDir, 'C2-S10', vp, entries);
          if (vp.key === '1280x720') {
            await openStudyObject(page, 'OBJ_05');
            const recentsTile = page.getByTestId('case02-phone-app-recents');
            if (await recentsTile.isVisible()) {
              await recentsTile.click();
            }
            await expect(page.getByTestId('case02-obj05-check-call')).toBeVisible();
            await page.screenshot({ path: path.join(outDir, 'C2-SHOWCASE-phone-1280x720.png') });
            await closeStudyOverlayByX(page);
          }
        }

        if (want('C2-S06') || want('C2-S11') || want('C2-S19')) {
          await page.goto('/');
          await playCase02ToStudy(page, { language: 'EN', reduceEffects: false });
          await collectAllCase02Evidence(page);

          if (want('C2-S06')) {
            await walkStudyToPose(page, shotPoseOf('C2-S06'));
            await saveShot(page, outDir, 'C2-S06', vp, entries);
          }

          if (want('C2-S19') || want('C2-S11')) {
            await page.keyboard.press('KeyQ');
            const board = page.getByTestId('case02-board');
            await expect(board).toBeVisible();

            if (want('C2-S19')) {
              await saveShot(page, outDir, 'C2-S19-board-EN', vp, entries, { readCam: false });
              await switchLanguageViaPause(page, 'VI');
              await saveShot(page, outDir, 'C2-S19-board-VI', vp, entries, { readCam: false });
              await switchLanguageViaPause(page, 'EN');
            }

            if (want('C2-S11')) {
              await board.getByTestId('case02-hypothesis-H3').click();
              await board.getByTestId('case02-evidence-E5').click();
              await board.getByTestId('case02-evidence-E6').click();
              await board.getByTestId('case02-verdict-SUPPORTED').click();
              await board.getByTestId('case02-board-submit').click();
              await expect(board.getByTestId('case02-h3-callout')).toBeVisible();
              await board.getByTestId('case02-h3-dismiss').click();
              await page.keyboard.press('KeyQ');
              await expect(board).toHaveCount(0);
              await page.getByTestId('click-to-continue').click();
              await expectVirtualPointerLocked(page, true);
              await walkStudyToPose(page, shotPoseOf('C2-S06'));
              await saveShot(page, outDir, 'C2-S11-scare05', vp, entries);
            }
          }
        }
      }

      // ACT2 -> ACT3 Rewind Cut (`C2-S13`), Beat 1 (`C2-S14`), & `CALL_POPUP` Outcome (`C2-S15`)
      if (want('C2-S13') || want('C2-S14') || want('C2-S15')) {
        await resumePageClock(page);
        await page.goto('/');
        await playCase02ToAct3Handoff(page, {
          language: 'EN',
          reduceEffects: false,
          beforeReconstruct: async () => {
            await pausePageClock(page);
          },
        });

        if (want('C2-S13')) {
          await expect(page.getByTestId('case02-rewind-screen')).toBeVisible();
          await saveShot(page, outDir, 'C2-S13', vp, entries, { clockPaused: true });
          const canvasPng = decodePngBytes(
            await page.locator('canvas').screenshot({
              style:
                '[data-testid="layer-overlay"], [data-testid="layer-hud"], [data-testid="layer-top"] { visibility: hidden !important; }',
            }),
          );
          const fullCanvasCrop: CropBox = {
            x: 0,
            y: 0,
            width: canvasPng.width,
            height: canvasPng.height,
          };
          const blackoutStats = cropLuminanceStats(canvasPng, fullCanvasCrop);
          entries.at(-1)!.metrics = {
            canvasBlackoutMean: blackoutStats.mean,
            canvasBlackoutP95: blackoutStats.p95,
          };
          expect(
            blackoutStats.mean,
            `${vp.key} C2-S13 R7.6: 3D canvas blackout mean luma (${blackoutStats.mean}) <= ${CASE02_PERF_CEILINGS.maxBlackoutLuma}`,
          ).toBeLessThanOrEqual(CASE02_PERF_CEILINGS.maxBlackoutLuma);
        }

        if (want('C2-S14') || want('C2-S15')) {
          // Advance past 4200 ms rewind + 1200 ms beat1 reveal
          await page.clock.fastForward(4_200);
          await page.clock.fastForward(1_250);
          const act3 = page.getByTestId('case02-act3');
          await expect(act3).toHaveAttribute('data-step', 'BEAT_1');

          if (want('C2-S14')) {
            await saveShot(page, outDir, 'C2-S14', vp, entries, { clockPaused: true });
          }

          if (want('C2-S15')) {
            await page.getByTestId('case02-act3-continue').click();
            await page.clock.fastForward(1_300);
            await expect(act3).toHaveAttribute('data-step', 'BEAT_2');
            await page.getByTestId('case02-act3-continue').click();
            await page.clock.fastForward(500);
            await expect(act3).toHaveAttribute('data-step', 'DECISION');
            await page.getByTestId('case02-pov-CALL_POPUP').click();
            await page.clock.fastForward(1_600);
            await expect(act3).toHaveAttribute('data-step', 'OUTCOME');
            await saveShot(page, outDir, 'C2-S15', vp, entries, { clockPaused: true });
          }
        }
      }

      // `C2-S16`: ACT3 `BOOKMARKED_SUPPORT` Eased Outcome with `Reduce_Effects` ON
      if (want('C2-S16')) {
        await resumePageClock(page);
        await page.goto('/');
        await playCase02ToAct3Handoff(page, {
          language: 'EN',
          reduceEffects: true,
          beforeReconstruct: async () => {
            await pausePageClock(page);
          },
        });
        await page.clock.fastForward(4_200);
        await page.clock.fastForward(1_250);
        const act3 = page.getByTestId('case02-act3');
        await expect(act3).toHaveAttribute('data-step', 'BEAT_1');
        await page.getByTestId('case02-act3-continue').click();
        await page.clock.fastForward(1_300);
        await page.getByTestId('case02-act3-continue').click();
        await page.clock.fastForward(500);
        await page.getByTestId('case02-pov-BOOKMARKED_SUPPORT').click();
        await page.clock.fastForward(1_600);
        await expect(act3).toHaveAttribute('data-step', 'OUTCOME');
        await expect(act3).toHaveAttribute('data-attention', 'eased');
        await expect(act3).toHaveAttribute('data-reduce-effects', 'true');
        await saveShot(page, outDir, 'C2-S16', vp, entries, { clockPaused: true });
        if (vp.key === '1280x720') {
          await page.getByTestId('case02-act3-proceed').click();
          await page.clock.fastForward(1_200);
          await expect(page.getByTestId('case02-debrief')).toBeVisible();
          await page.screenshot({ path: path.join(outDir, 'C2-SHOWCASE-notebook-1280x720.png') });
        }
      }

      await resumePageClock(page);

      const summaryPath = path.join(outDir, `capture-summary-${vp.key}.json`);
      const payload = {
        sha,
        viewport: vp.key,
        os: `${os.platform()} ${os.release()}`,
        browser: browser.version(),
        timestamp: new Date().toISOString(),
        entries,
      };
      writeFileSync(summaryPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
      expect(typeof holdStudyKeyUntilStill).toBe('function');
      expect(typeof waitForStudyCameraStill).toBe('function');
    });
  }
  });
}

await registerCaptureSuite();
