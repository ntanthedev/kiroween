// Opt-in same-angle capture journey for `case-01-environment-art` (task 1.1, R11.1, R11.3).
// Skipped by default in CI; enable with `ART_CAPTURE=1`.
// Writes PNGs to `${ART_OUT_DIR}/<sha>/<shot>-<width>x<height>.png` (never deletes existing folders)
// and computes R3.1 (S-01 passbookPool vs laptopScreen p95 luma) and R2.2 (S-07 cabinetFront vs adjacentWall contrast).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';
import {
  cameraPose,
  holdKeyUntilStill,
  openObject,
  playToAct3Handoff,
  pointerLockHeld,
  waitForCameraStill,
  walkTo,
  type CameraPose,
} from '../helpers/journey';
import {
  act3Screen,
  advanceClock,
  confirmDeposit,
  continueBeat,
  finishRewind,
  pauseClock,
  playToBeat,
  playToConsequence,
  resumeClock,
} from '../rewind-and-debrief/helpers';
import {
  ART_VIEWPORTS,
  S01_CROPS,
  S07_CROPS,
  S14_LENS_POINTS,
  S15_LENS_POINTS,
  type CropBox,
  type ShotId,
  type ViewportKey,
  type ViewportSpec,
} from './shots';

const ENABLED = process.env.ART_CAPTURE === '1';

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

function selectedShots(): Set<ShotId> | null {
  const raw = process.env.ART_SHOTS?.trim();
  if (!raw) return null;
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0) as ShotId[],
  );
}

/** Resolve after `count` real browser animation frames (zero fixed sleeps). */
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

/** Set exact pitch & yaw under Pointer Lock using the same mouse sensitivity as `journey.ts`. */
async function aimPose(page: Page, targetYawDeg: number, targetPitchDeg: number): Promise<CameraPose> {
  let cursorX = 640;
  let cursorY = 360;
  await page.mouse.move(cursorX, cursorY);
  await waitFrames(page, 2);

  // Saturate pitch upward to +85 deg, then step down by exact delta.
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

/** Walk along a single axis using KeyW/KeyS while observing `data-camera` via rAF. */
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

/** Enter ACT1 Room in Language EN with chosen Reduce effects state and Pointer Lock held. */
async function enterEnRoom(page: Page, reduceEffects = false): Promise<void> {
  await page.goto('/');
  await expect(page.getByTestId('start-menu')).toBeVisible();
  const enBtn = page.getByTestId('settings-language-EN');
  await enBtn.click();
  await expect(enBtn).toHaveAttribute('aria-pressed', 'true');
  const reduceSwitch = page.getByTestId('settings-reduce-effects');
  if ((await reduceSwitch.getAttribute('aria-checked')) !== String(reduceEffects)) {
    await reduceSwitch.click();
  }
  await expect(reduceSwitch).toHaveAttribute('aria-checked', String(reduceEffects));
  await page.getByTestId('start-menu').locator('button.primary').click();
  await page.locator('[data-case-id="case_01_dem_xe_so"]').click();
  await page.getByTestId('case-briefing').getByRole('button').click();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
}

// ---------------------------------------------------------------------------
// Minimal pure-Node PNG decoder (node:zlib) for R2.2 & R3.1 crop luminance
// ---------------------------------------------------------------------------
type DecodedPng = { width: number; height: number; rgba: Uint8Array };

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function decodePng(filePath: string): DecodedPng {
  const buf = readFileSync(filePath);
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
  sha256?: string;
  camera?: CameraPose | null;
  note?: string;
  metrics?: Record<string, number | CropBox>;
};

async function saveShot(
  page: Page,
  outDir: string,
  name: string,
  vp: ViewportSpec,
  entries: CaptureEntry[],
  opts: { readCam?: boolean; clockPaused?: boolean } = {},
): Promise<string> {
  const { readCam = true, clockPaused = false } = opts;
  if (clockPaused) {
    // Under Playwright `page.clock.pauseAt`, real rAF is frozen; `runFor` steps frames deterministically.
    await page.clock.runFor(64);
  } else {
    await waitFrames(page, 4);
  }
  const fileName = `${name}-${vp.key}.png`;
  const filePath = path.join(outDir, fileName);
  await page.screenshot({ path: filePath });
  const sha256 = createHash('sha256').update(readFileSync(filePath)).digest('hex');
  let cam: CameraPose | null = null;
  if (readCam) {
    try {
      cam = await cameraPose(page);
    } catch {
      cam = null;
    }
  }
  entries.push({ shot: name, viewport: vp.key, file: fileName, sha256, camera: cam });
  return filePath;
}

function saveUnreachable(outDir: string, name: string, vp: ViewportSpec, reason: string, entries: CaptureEntry[]): void {
  const fileName = `${name}-${vp.key}.txt`;
  const filePath = path.join(outDir, fileName);
  writeFileSync(filePath, `not reachable: ${reason}\n`, 'utf8');
  entries.push({ shot: name, viewport: vp.key, file: fileName, note: `not reachable: ${reason}` });
}

test.describe('case-01-environment-art opt-in same-angle capture journey (1.1)', () => {
  test.skip(!ENABLED, 'Opt-in art capture journey (set ART_CAPTURE=1 to run)');

  for (const vp of ART_VIEWPORTS) {
    test(`capture Shots at ${vp.key}`, async ({ page, browser }) => {
      test.setTimeout(900_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      const sha = currentSha();
      const outDir = outputDir(sha);
      const filter = selectedShots();
      const want = (id: ShotId): boolean => filter === null || filter.has(id);
      const entries: CaptureEntry[] = [];

      // S-18: Start menu (EN)
      if (want('S-18')) {
        await page.goto('/');
        await expect(page.getByTestId('start-menu')).toBeVisible();
        await page.getByTestId('settings-language-EN').click();
        await expect(page.getByTestId('settings-language-EN')).toHaveAttribute('aria-pressed', 'true');
        await saveShot(page, outDir, 'S-18', vp, entries, { readCam: false });
      }

      // ACT1 3D Shots (S-01..S-07) + Object screens (S-14..S-17)
      const needsAct1 = (['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06', 'S-07', 'S-14', 'S-15', 'S-16', 'S-17'] as const).some(want);
      if (needsAct1) {
        await enterEnRoom(page, false);
        await waitForCameraStill(page);

        if (want('S-01')) {
          const pngPath = await saveShot(page, outDir, 'S-01', vp, entries);
          const decoded = decodePng(pngPath);
          const crops = S01_CROPS[vp.key];
          const passbook = cropLuminanceStats(decoded, crops.passbookPool);
          const laptop = cropLuminanceStats(decoded, crops.laptopScreen);
          entries.at(-1)!.metrics = {
            passbookPoolP95: passbook.p95,
            passbookPoolMean: passbook.mean,
            laptopScreenP95: laptop.p95,
            laptopScreenMean: laptop.mean,
          };
        }

        if (want('S-02') || want('S-06') || want('S-17')) {
          await holdKeyUntilStill(page, 'KeyW');
          if (want('S-02')) {
            await saveShot(page, outDir, 'S-02', vp, entries);
          }
          if (want('S-17')) {
            await page.keyboard.press('KeyE');
            await expect(page.getByTestId('obj01-closeup')).toBeVisible();
            await saveShot(page, outDir, 'S-17', vp, entries, { readCam: false });
            await page.getByTestId('obj01-closeup').locator('header > button.close').click();
            await expect(page.getByTestId('obj01-closeup')).toHaveCount(0);
            await expect.poll(() => pointerLockHeld(page)).toBe(true);
          }
          if (want('S-06')) {
            await aimPose(page, 155, -2);
            await saveShot(page, outDir, 'S-06', vp, entries);
          }
        }

        if (want('S-03')) {
          await walkTo(page, 'OBJ_02');
          await saveShot(page, outDir, 'S-03', vp, entries);
        }

        if (want('S-04') || want('S-14')) {
          await walkTo(page, 'OBJ_04');
          if (want('S-04')) {
            await saveShot(page, outDir, 'S-04', vp, entries);
          }
          if (want('S-14')) {
            await page.keyboard.press('KeyE');
            await expect(page.getByTestId('laptop')).toBeVisible();
            await expect(page.getByTestId('laptop-desktop')).toBeVisible();
            await page.getByTestId('laptop-app-browser').click();
            await page.getByTestId('laptop-tab-2').click();
            await expect(page.getByTestId('laptop-tab2-panel')).toBeVisible();
            await page.getByTestId('magnifier-button').click();
            await expect(page.getByTestId('image-magnifier')).toHaveAttribute('data-active', 'true');
            const photo = page.getByTestId('magnifier-photo');
            await photo.scrollIntoViewIfNeeded();
            for (const lens of S14_LENS_POINTS) {
              await photo.evaluate((el, relY) => {
                let parent: HTMLElement | null = el.parentElement;
                while (parent !== null) {
                  const oy = getComputedStyle(parent).overflowY;
                  if ((oy === 'auto' || oy === 'scroll') && parent.scrollHeight > parent.clientHeight) {
                    const rect = el.getBoundingClientRect();
                    const pRect = parent.getBoundingClientRect();
                    const targetY = rect.top + relY * rect.height;
                    parent.scrollTop += targetY - (pRect.top + pRect.height / 2);
                    break;
                  }
                  parent = parent.parentElement;
                }
              }, lens.point.y / 360);
              const box = await photo.boundingBox();
              if (box !== null) {
                await page.mouse.move(
                  box.x + (lens.point.x / 480) * box.width,
                  box.y + (lens.point.y / 360) * box.height,
                );
                await saveShot(page, outDir, `S-14-${lens.id}`, vp, entries, { readCam: false });
              }
            }
            await page.getByTestId('laptop').locator('header > button.close').click();
            await expect(page.getByTestId('laptop')).toHaveCount(0);
            await expect.poll(() => pointerLockHeld(page)).toBe(true);
          }
        }

        if (want('S-05')) {
          await walkTo(page, 'OBJ_05');
          await saveShot(page, outDir, 'S-05', vp, entries);
        }

        if (want('S-15')) {
          // Read PIN from OBJ_01 first so phone can unlock cleanly.
          await openObject(page, 'OBJ_01');
          const pinText = (await page.getByTestId('obj01-closeup').locator('[data-evidence="sticky-pin"]').textContent()) ?? '';
          const pin = /\d{4}/.exec(pinText)?.[0] ?? '2009';
          await page.getByTestId('obj01-closeup').locator('header > button.close').click();
          await expect.poll(() => pointerLockHeld(page)).toBe(true);

          await openObject(page, 'OBJ_05');
          const phone = page.getByTestId('phone');
          await expect(phone).toBeVisible();
          if ((await phone.getAttribute('data-locked')) === 'true') {
            await page.keyboard.type(pin);
            await expect(phone).toHaveAttribute('data-locked', 'false');
          }
          if (await page.getByTestId('phone-home').isVisible()) {
            await page.getByTestId('phone-app-messages').click();
            await expect(page.getByTestId('phone-messages')).toBeVisible();
          }
          await page.locator('.thread-row[data-thread="2"]').click();
          await expect(page.getByTestId('flood')).toBeVisible();
          await page.getByTestId('close-verify').click();
          await expect(page.getByTestId('officer-messages')).toBeVisible();
          await page.getByTestId('magnifier-button').click();
          await expect(page.getByTestId('image-magnifier')).toHaveAttribute('data-active', 'true');
          const photo = page.getByTestId('magnifier-photo');
          await photo.scrollIntoViewIfNeeded();
          for (const lens of S15_LENS_POINTS) {
            await photo.evaluate((el, relY) => {
              let parent: HTMLElement | null = el.parentElement;
              while (parent !== null) {
                const oy = getComputedStyle(parent).overflowY;
                if ((oy === 'auto' || oy === 'scroll') && parent.scrollHeight > parent.clientHeight) {
                  const rect = el.getBoundingClientRect();
                  const pRect = parent.getBoundingClientRect();
                  const targetY = rect.top + relY * rect.height;
                  parent.scrollTop += targetY - (pRect.top + pRect.height / 2);
                  break;
                }
                parent = parent.parentElement;
              }
            }, lens.point.y / 360);
            const box = await photo.boundingBox();
            if (box !== null) {
              await page.mouse.move(
                box.x + (lens.point.x / 480) * box.width,
                box.y + (lens.point.y / 360) * box.height,
              );
              await saveShot(page, outDir, `S-15-${lens.id}`, vp, entries, { readCam: false });
            }
          }
          await phone.locator('header > button.close').click();
          await expect(phone).toHaveCount(0);
          await expect.poll(() => pointerLockHeld(page)).toBe(true);
        }

        if (want('S-16')) {
          await openObject(page, 'OBJ_03');
          await expect(page.getByTestId('cabinet')).toBeVisible();
          await saveShot(page, outDir, 'S-16', vp, entries, { readCam: false });
          await page.getByTestId('cabinet').locator('header > button.close').click();
          await expect(page.getByTestId('cabinet')).toHaveCount(0);
          await expect.poll(() => pointerLockHeld(page)).toBe(true);
        }

        if (want('S-07')) {
          // Walk cleanly to Family_Corner pose (1.0, 1.6, 0.1), yaw 160, pitch -15 in EN.
          await enterEnRoom(page, false);
          await walkAxisTo(page, 'z', 0.1);
          await walkAxisTo(page, 'x', 1.0);
          await aimPose(page, 160, -15);
          const pngPath = await saveShot(page, outDir, 'S-07', vp, entries);
          const decoded = decodePng(pngPath);
          const crops = S07_CROPS[vp.key];
          const cabinet = cropLuminanceStats(decoded, crops.cabinetFront);
          const wall = cropLuminanceStats(decoded, crops.adjacentWall);
          entries.at(-1)!.metrics = {
            cabinetFrontMean: cabinet.mean,
            cabinetFrontP95: cabinet.p95,
            adjacentWallMean: wall.mean,
            adjacentWallP95: wall.p95,
            contrastRatioMean: contrastRatio(cabinet.mean, wall.mean),
            contrastRatioP95: contrastRatio(cabinet.p95, wall.p95),
          };
        }
      }

      // ACT2->ACT3 & ACT3 Shots (S-19, S-08, S-13, S-09, S-10, S-12)
      const needsAct3Normal = (['S-19', 'S-08', 'S-13', 'S-09', 'S-10', 'S-12'] as const).some(want);
      if (needsAct3Normal) {
        await playToAct3Handoff(page, {
          language: 'EN',
          reduceEffects: false,
          beforeReconstruct: async () => {
            await pauseClock(page);
          },
        });

        if (want('S-19')) {
          await expect(act3Screen(page)).toHaveAttribute('data-screen', 'rewind');
          await saveShot(page, outDir, 'S-19', vp, entries, { clockPaused: true });
        }

        if (want('S-08') || want('S-13')) {
          await finishRewind(page);
          await page.clock.runFor(900);
          if (want('S-08')) {
            await saveShot(page, outDir, 'S-08', vp, entries, { clockPaused: true });
          }
          if (want('S-13')) {
            await saveShot(page, outDir, 'S-13', vp, entries, { clockPaused: true });
          }
        }

        if (want('S-09')) {
          await playToBeat(page, 3);
          await advanceClock(page, 2_400);
          await page.clock.runFor(900);
          await saveShot(page, outDir, 'S-09', vp, entries, { clockPaused: true });
        }

        if (want('S-10')) {
          await playToBeat(page, 4);
          await advanceClock(page, 650);
          await page.clock.runFor(250);
          await saveShot(page, outDir, 'S-10', vp, entries, { clockPaused: true });
        }

        if (want('S-12')) {
          await playToConsequence(page, 'decline');
          await page.clock.runFor(900);
          await saveShot(page, outDir, 'S-12', vp, entries, { clockPaused: true });
        }
      }

      // S-11: Beat 4 arrival with Reduce effects ON
      if (want('S-11')) {
        try {
          await resumeClock(page);
          await playToAct3Handoff(page, {
            language: 'EN',
            reduceEffects: true,
            beforeReconstruct: async () => {
              await pauseClock(page);
            },
          });
          await playToBeat(page, 4);
          await advanceClock(page, 650);
          await page.clock.runFor(250);
          await saveShot(page, outDir, 'S-11', vp, entries, { clockPaused: true });
        } catch (err) {
          saveUnreachable(outDir, 'S-11', vp, err instanceof Error ? err.message : String(err), entries);
        }
      }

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
      // Avoid unused import warnings if filter skips a helper branch.
      expect(typeof confirmDeposit).toBe('function');
      expect(typeof continueBeat).toBe('function');
    });
  }
});
