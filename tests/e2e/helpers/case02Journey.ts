// Shared headless Playwright navigation and investigation helpers for Case #02:
// The Other End (`case-02-investigation-study/12.1`, R17.1-R17.5).
// Uses `installVirtualPointerLock` + `virtualMouseLook` + real WASD keyboard input
// against `CASE02_WALKED_POSES` (`src/world/case02/case02Layout.ts`), with zero
// native OS cursor capture, zero `src/**` test hooks, and zero fixed timeout sleeps.
import { expect, type Page } from '@playwright/test';
import {
  CASE02_EYE_HEIGHT,
  CASE02_OBJ_ANCHORS,
  CASE02_WALKED_POSES,
  type PointId,
} from '../../../src/world/case02/case02Layout';
import {
  expectVirtualPointerLocked,
  installVirtualPointerLock,
  virtualMouseLook,
} from './virtualPointerLock';

export type Case02CameraReport = {
  readonly x: number;
  readonly z: number;
  readonly yawDeg: number;
};

export type PlayCase02Options = {
  /** Select `'EN'` or `'VI'` on `START_MENU` before starting (defaults to `'EN'` when specified, or leaves current session language when omitted). */
  readonly language?: 'EN' | 'VI';
  /** Set `Reduce effects` switch on `START_MENU` before starting. */
  readonly reduceEffects?: boolean;
  /** Exercise `H3 + SUPPORTED` single-source callout on `Case02Board` before solving `H1`-`H3`. */
  readonly triggerH3Callout?: boolean;
  /** Optional hook run immediately before clicking `[Reconstruct 19:12]` (e.g. `page.clock` pause). */
  readonly beforeReconstruct?: () => Promise<void>;
};

const LOOK_DEG_PER_PX = 0.12;
const SAFE_HUB_Z = -0.50; // Clear across x in [-3.45, +2.40] for 0.30 m player radius
const WEST_SPINE_X = -2.025; // Midpoint of (-2.25, -1.80) channel between NW_CREDENZA & STUDY_DESK
const WEST_SPINE_TOL_M = 0.09; // Strict tolerance keeping x strictly inside (-2.12, -1.93)
const SE_CLEAR_X = 0.0; // Clear across z in [-0.65, +3.90] with >1.10 m margin to SE_END_TABLE
const LOOSE_TOL_M = 0.32;
const TIGHT_TOL_M = 0.09;
const WALK_ATTEMPTS = 6;
const PRESS_LEG_M = 0.95;
const FIRST_PRESS_SPEED = 0.002;
const MIN_PRESS_SPEED = 0.0002;
const FIRST_LEAD_M = 0.14;
const MAX_LEAD_M = 1.4;

const pageLeads = new WeakMap<Page, number>();
const pagePressSpeeds = new WeakMap<Page, number>();

const wrapDeg = (deg: number): number => ((((deg + 180) % 360) + 360) % 360) - 180;

/** Reads the observation-only `data-camera` JSON marker on `layer-canvas`. */
export async function readStudyCameraPose(page: Page): Promise<Case02CameraReport> {
  const raw = await page.getByTestId('layer-canvas').getAttribute('data-camera');
  if (raw === null) {
    throw new Error('layer-canvas has no data-camera marker');
  }
  return JSON.parse(raw) as Case02CameraReport;
}

/** Resolves after `count` browser `requestAnimationFrame` ticks (zero fixed sleeps). */
export async function waitStudyFrames(page: Page, count: number): Promise<void> {
  await page.evaluate(
    (frames) =>
      new Promise<void>((resolve) => {
        let remaining = frames;
        const step = () => {
          remaining -= 1;
          if (remaining <= 0) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    count,
  );
}

/**
 * Waits inside the page until `data-camera` stays unchanged for >= 300 ms and >= 3 rAF ticks
 * so slow software-WebGL frames never masquerade as a stop.
 */
export async function waitForStudyCameraStill(page: Page): Promise<Case02CameraReport> {
  await page.waitForFunction(
    () => {
      const w = window as unknown as {
        __c2CamStill?: { value: string | null; since: number; frames: number };
      };
      const value =
        document.querySelector('[data-testid="layer-canvas"]')?.getAttribute('data-camera') ?? null;
      const now = performance.now();
      if (value === null) return false;
      if (w.__c2CamStill === undefined || w.__c2CamStill.value !== value) {
        w.__c2CamStill = { value, since: now, frames: 0 };
        return false;
      }
      w.__c2CamStill.frames += 1;
      if (now - w.__c2CamStill.since < 300 || w.__c2CamStill.frames < 3) return false;
      delete w.__c2CamStill;
      return true;
    },
    undefined,
    { timeout: 15_000, polling: 'raf' },
  );
  return readStudyCameraPose(page);
}

/** Holds `code` until `Case02PlayerRig` is stopped by a wall or furniture collider, then releases. */
export async function holdStudyKeyUntilStill(
  page: Page,
  code: string,
): Promise<Case02CameraReport> {
  await page.keyboard.down(code);
  try {
    return await waitForStudyCameraStill(page);
  } finally {
    await page.keyboard.up(code);
  }
}

/** Turns yaw to `toYawDeg` from `fromYawDeg` via `virtualMouseLook`. */
export async function turnStudyYawTo(
  page: Page,
  fromYawDeg: number,
  toYawDeg: number,
): Promise<void> {
  const delta = wrapDeg(toYawDeg - fromYawDeg);
  if (Math.abs(delta) < 0.25) return;
  await virtualMouseLook(page, Math.round(-delta / LOOK_DEG_PER_PX), 0);
  await waitStudyFrames(page, 2);
}

/** Sets exact camera pitch in degrees (`[-85, 85]`) by saturating to `+85°` then stepping down. */
export async function setStudyPitchTo(page: Page, pitchDeg: number): Promise<void> {
  await virtualMouseLook(page, 0, -1500);
  await waitStudyFrames(page, 2);
  await virtualMouseLook(page, 0, Math.round((85 - pitchDeg) / LOOK_DEG_PER_PX));
  await waitStudyFrames(page, 2);
}

/** Aims yaw and pitch cleanly at `(yawDeg, pitchDeg)` and returns the settled camera report. */
export async function aimStudyPose(
  page: Page,
  targetYawDeg: number,
  targetPitchDeg: number,
): Promise<Case02CameraReport> {
  await setStudyPitchTo(page, targetPitchDeg);
  const current = await waitForStudyCameraStill(page);
  await turnStudyYawTo(page, current.yawDeg, targetYawDeg);
  return waitForStudyCameraStill(page);
}

type AxisWalkStop = {
  readonly axis: 'x' | 'z';
  readonly value: number;
  readonly sign: 1 | -1;
  readonly lead: number;
};

async function holdStudyAxisWalk(page: Page, code: string, stop: AxisWalkStop): Promise<void> {
  await page.keyboard.down(code);
  try {
    await page.waitForFunction(
      (s) => {
        const w = window as unknown as {
          __c2AxisWatch?: { lastRaw: string; movedOnce: boolean; since: number; frames: number };
        };
        const raw = document
          .querySelector('[data-testid="layer-canvas"]')
          ?.getAttribute('data-camera');
        if (raw === null || raw === undefined) return false;
        const pose = JSON.parse(raw) as { x: number; z: number };
        if (s.sign * (pose[s.axis] - s.value) >= -s.lead - 0.005) {
          delete w.__c2AxisWatch;
          return true;
        }
        const now = performance.now();
        if (w.__c2AxisWatch === undefined) {
          w.__c2AxisWatch = { lastRaw: raw, movedOnce: false, since: now, frames: 0 };
          return false;
        }
        if (w.__c2AxisWatch.lastRaw !== raw) {
          w.__c2AxisWatch = { lastRaw: raw, movedOnce: true, since: now, frames: 0 };
          return false;
        }
        w.__c2AxisWatch.frames += 1;
        if (now - w.__c2AxisWatch.since >= 600 && w.__c2AxisWatch.frames >= 5) {
          delete w.__c2AxisWatch;
          return true;
        }
        return false;
      },
      stop,
      { timeout: 20_000, polling: 'raf' },
    );
  } finally {
    await page.keyboard.up(code);
  }
}

async function walkStudyAxis(
  page: Page,
  axis: 'x' | 'z',
  targetValue: number,
  from: Case02CameraReport,
  tol: number,
  untilColliderStop = false,
  attempts = 3,
): Promise<Case02CameraReport> {
  let pose = from;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const error = targetValue - pose[axis];
    if (Math.abs(error) <= tol) return pose;
    const sign: 1 | -1 = error > 0 ? 1 : -1;
    const heading = axis === 'z' ? (sign > 0 ? 0 : 180) : sign > 0 ? 90 : 270;
    await turnStudyYawTo(page, pose.yawDeg, heading);
    pose = await waitForStudyCameraStill(page);

    if (untilColliderStop) {
      pose = await holdStudyKeyUntilStill(page, 'KeyW');
      return pose;
    }

    if (Math.abs(error) <= PRESS_LEG_M) {
      const speed = pagePressSpeeds.get(page) ?? FIRST_PRESS_SPEED;
      const delay = Math.max(32, Math.round(Math.abs(error) / speed));
      const before = pose[axis];
      await page.keyboard.press('KeyW', { delay });
      pose = await waitForStudyCameraStill(page);
      const measured = Math.abs(pose[axis] - before) / delay;
      if (measured > 0) {
        pagePressSpeeds.set(
          page,
          Math.min(FIRST_PRESS_SPEED, Math.max(MIN_PRESS_SPEED, (speed + measured) / 2)),
        );
      }
      continue;
    }

    const lead = Math.min(pageLeads.get(page) ?? FIRST_LEAD_M, Math.abs(error) / 2);
    await holdStudyAxisWalk(page, 'KeyW', { axis, value: targetValue, sign, lead });
    pose = await waitForStudyCameraStill(page);
    const coast = lead + sign * (pose[axis] - targetValue);
    const prevLead = pageLeads.get(page) ?? FIRST_LEAD_M;
    pageLeads.set(page, Math.min(MAX_LEAD_M, Math.max(0, (prevLead + coast) / 2)));
  }
  return pose;
}

/**
 * Walks from any walkable position in Margaret's 7.6m x 8.4m study to `(x, z)` and aims
 * at `(yawDeg, pitchDeg)` via unobstructed spine corridors (`x = -2.05` & `z = -0.50`).
 */
export async function walkStudyToPose(
  page: Page,
  target: {
    readonly x: number;
    readonly z: number;
    readonly yawDeg: number;
    readonly pitchDeg: number;
  },
  opts: { readonly finalAxisStop?: 'x' | 'z' | null; readonly tol?: number } = {},
): Promise<Case02CameraReport> {
  await expectVirtualPointerLocked(page, true);
  const tol = opts.tol ?? TIGHT_TOL_M;
  let pose = await waitForStudyCameraStill(page);

  // 1. Exit tucked alcoves cleanly before crossing zones:
  // - NW Credenza pocket (`z < -1.40 && x < -2.35`): step +X to West Spine `x = -2.025`.
  if (pose.z < -1.40 && pose.x < -2.35 && (target.x > -2.35 || target.z > -1.40)) {
    pose = await walkStudyAxis(page, 'x', WEST_SPINE_X, pose, WEST_SPINE_TOL_M, false, 3);
  }
  // - SE End-Table / Wingback pocket (`z > 1.20 && x > 0.60`): step -X to `x = 0.0`.
  if (pose.z > 1.20 && pose.x > 0.60 && (target.x < 0.60 || target.z < 1.20)) {
    pose = await walkStudyAxis(page, 'x', SE_CLEAR_X, pose, LOOSE_TOL_M, false, 2);
  }
  // - Desk Chair / North Desk face (`z < -0.65`) when changing X across the desk/chair span:
  if (pose.z < -0.65 && Math.abs(pose.x - target.x) > tol) {
    if (pose.x < -2.25) {
      pose = await walkStudyAxis(page, 'x', WEST_SPINE_X, pose, WEST_SPINE_TOL_M, false, 3);
    }
    pose = await walkStudyAxis(page, 'z', SAFE_HUB_Z, pose, LOOSE_TOL_M, false, 2);
  }
  // - Foyer Clock / South Bookcase (`z > 0.15 && x < -1.80`) when crossing to East:
  if (pose.z > 0.15 && pose.x < -1.80 && target.x > -1.50) {
    pose = await walkStudyAxis(page, 'x', WEST_SPINE_X, pose, WEST_SPINE_TOL_M, false, 3);
  }

  // 2. Route to target alcove or coordinate:
  if (target.z < -2.40 && target.x < -2.35) {
    // NW Credenza (`OBJ_02`): align strictly on West Spine (`x = -2.025 +/- 0.09`) so body clears
    // both STUDY_DESK (`minX = -1.50`) and NW_CREDENZA (`maxX = -2.55`), walk north to `z = -2.78`,
    // step -X to `target.x`, then stop against credenza.
    pose = await walkStudyAxis(page, 'x', WEST_SPINE_X, pose, WEST_SPINE_TOL_M, false, 3);
    pose = await walkStudyAxis(page, 'z', -2.78, pose, 0.12, false, 3);
    pose = await walkStudyAxis(page, 'x', target.x, pose, tol, false, 3);
    await walkStudyAxis(
      page,
      'z',
      target.z,
      pose,
      tol,
      opts.finalAxisStop === 'z',
      2,
    );
  } else if (target.z > 1.20 && target.x > 0.60) {
    // SE End-Table (`OBJ_05`): travel along `x = 0.20` to `target.z`, then step +X onto end-table stop.
    if (pose.z < 0.50 && pose.x > 0.50) {
      pose = await walkStudyAxis(page, 'z', SAFE_HUB_Z, pose, LOOSE_TOL_M, false, 2);
    }
    pose = await walkStudyAxis(page, 'x', SE_CLEAR_X, pose, LOOSE_TOL_M, false, 2);
    pose = await walkStudyAxis(page, 'z', target.z, pose, tol, false, 3);
    await walkStudyAxis(
      page,
      'x',
      target.x,
      pose,
      tol,
      opts.finalAxisStop === 'x',
      2,
    );
  } else if (opts.finalAxisStop === 'x') {
    // East Hearth (`OBJ_03`): align `z` along clear parlor hub first, then walk +X into hearth stop.
    if (Math.abs(pose.z - target.z) > tol) {
      if (pose.x > 2.20 || pose.x < -2.80) {
        pose = await walkStudyAxis(page, 'x', 0.0, pose, LOOSE_TOL_M, false, 2);
      }
      pose = await walkStudyAxis(page, 'z', target.z, pose, tol, false, 3);
    }
    await walkStudyAxis(page, 'x', target.x, pose, tol, true, 2);
  } else {
    // General / North Desk (`OBJ_01`, `OBJ_04`, `OBJ_06`, `C2-S07`, `C2-S08`, `C2-S09`, `C2-S12`):
    if (Math.abs(pose.x - target.x) > tol) {
      // Ensure `z` is in clear hub `z = -0.50` whenever crossing X past furniture.
      if (pose.z < -0.65 || pose.z > 1.35) {
        if (pose.x < -2.40) {
          pose = await walkStudyAxis(page, 'x', WEST_SPINE_X, pose, LOOSE_TOL_M, false, 2);
        }
        pose = await walkStudyAxis(page, 'z', SAFE_HUB_Z, pose, LOOSE_TOL_M, false, 2);
      }
      pose = await walkStudyAxis(page, 'x', target.x, pose, tol, false, 3);
    }
    await walkStudyAxis(
      page,
      'z',
      target.z,
      pose,
      tol,
      opts.finalAxisStop === 'z',
      3,
    );
  }

  return aimStudyPose(page, target.yawDeg, target.pitchDeg);
}

async function aimAtAnchorFromPose(
  page: Page,
  pointId: PointId,
  pose: Case02CameraReport,
): Promise<void> {
  const anchor = CASE02_OBJ_ANCHORS[pointId];
  const dx = anchor.x - pose.x;
  const dz = anchor.z - pose.z;
  const yawDeg = (Math.atan2(dx, dz) * 180) / Math.PI;
  const pitchDeg = (Math.atan2(anchor.y - CASE02_EYE_HEIGHT, Math.hypot(dx, dz)) * 180) / Math.PI;
  await aimStudyPose(page, yawDeg, pitchDeg);
}

function finalStopAxisFor(pointId: PointId): 'x' | 'z' | null {
  switch (pointId) {
    case 'OBJ_01':
    case 'OBJ_02':
    case 'OBJ_04':
      return 'z';
    case 'OBJ_03':
    case 'OBJ_05':
      return 'x';
    case 'OBJ_06':
      return null;
  }
}

/**
 * Walks Margaret's study from the current pose to `pointId` (`OBJ_01`..`OBJ_06`) using
 * real WASD keys + `virtualMouseLook` until `[data-testid="label-bar"]` reports `data-target={pointId}`.
 */
export async function walkStudyTo(page: Page, pointId: PointId): Promise<void> {
  const plan = CASE02_WALKED_POSES[pointId];
  const stopAxis = finalStopAxisFor(pointId);
  await expectVirtualPointerLocked(page, true);

  for (let attempt = 0; attempt < WALK_ATTEMPTS; attempt += 1) {
    const tol = attempt === 0 ? LOOSE_TOL_M : TIGHT_TOL_M;
    const settled = await walkStudyToPose(page, plan.pose, { finalAxisStop: stopAxis, tol });
    await aimAtAnchorFromPose(page, pointId, settled);

    try {
      await page.waitForFunction(
        (id) =>
          document.querySelector('[data-testid="label-bar"]')?.getAttribute('data-target') === id,
        pointId,
        { timeout: 3_500, polling: 'raf' },
      );
      return;
    } catch {
      await waitForStudyCameraStill(page);
    }
  }

  const finalPose = await waitForStudyCameraStill(page);
  const currentTarget = await page.evaluate(
    () => document.querySelector('[data-testid="label-bar"]')?.getAttribute('data-target') ?? null,
  );
  throw new Error(
    `walkStudyTo(${pointId}) failed to acquire target; pose=${JSON.stringify(finalPose)}, label=${String(currentTarget)}`,
  );
}

/** Walks to `pointId` and presses `KeyE` to open its overlay (or `Case02Board` for `OBJ_06`). */
export async function openStudyObject(page: Page, pointId: PointId): Promise<void> {
  await walkStudyTo(page, pointId);
  await page.keyboard.press('KeyE');
}

/**
 * Closes the currently open `ACT1` Case #02 overlay via its `X` button and waits for
 * virtual Pointer Lock to return to `Room_Mode`.
 */
export async function closeStudyOverlayByX(page: Page, overlayTestId?: string): Promise<void> {
  const container =
    overlayTestId !== undefined ? page.getByTestId(overlayTestId) : page.getByTestId('overlay-layer');
  const closeButton = container
    .locator(
      [
        '[data-testid="case02-computer-close"]',
        '[data-testid="case02-phone-close"]',
        '[data-testid="case02-overlay-close"]',
        '[data-testid$="-close"]',
        'header button.close',
      ].join(', '),
    )
    .first();
  await closeButton.click();
  if (overlayTestId !== undefined) {
    await expect(page.getByTestId(overlayTestId)).toHaveCount(0);
  }
  await expectVirtualPointerLocked(page, true);
  await expect(page.getByTestId('click-to-continue')).toHaveCount(0);
  await expect(page.getByTestId('crosshair')).toBeVisible();
}

/**
 * Enters Case #02 `ACT1` Study-Parlor in headless Chromium with `installVirtualPointerLock(page)`,
 * waits out the `1500 ms` threshold-to-spawn entry glide, clicks `ClickToContinue`, and confirms
 * virtual Pointer Lock is held at `CASE02_SPAWN_POINT`.
 */
export async function playCase02ToStudy(
  page: Page,
  opts: PlayCase02Options = {},
): Promise<void> {
  await installVirtualPointerLock(page);

  if (await page.getByTestId('case02-briefing').isVisible()) {
    await page.getByTestId('case02-briefing-accept').click();
  } else if (await page.getByTestId('case-select').isVisible()) {
    await page.locator('[data-case-id="case_02"]').click();
    await expect(page.getByTestId('case02-briefing')).toBeVisible();
    await page.getByTestId('case02-briefing-accept').click();
  } else {
    await page.goto('/');
    await expect(page.getByTestId('start-menu')).toBeVisible();
    if (opts.language !== undefined) {
      const langButton = page.getByTestId(`settings-language-${opts.language}`);
      await langButton.click();
      await expect(langButton).toHaveAttribute('aria-pressed', 'true');
    }
    if (opts.reduceEffects !== undefined) {
      const reduceSwitch = page.getByTestId('settings-reduce-effects');
      const expected = String(opts.reduceEffects);
      if ((await reduceSwitch.getAttribute('aria-checked')) !== expected) {
        await reduceSwitch.click();
      }
      await expect(reduceSwitch).toHaveAttribute('aria-checked', expected);
    }
    await page.getByTestId('start-menu').locator('button.primary').click();
    await expect(page.getByTestId('case-select')).toBeVisible();
    await page.locator('[data-case-id="case_02"]').click();
    await expect(page.getByTestId('case02-briefing')).toBeVisible();
    await page.getByTestId('case02-briefing-accept').click();
  }

  const clickToContinue = page.getByTestId('click-to-continue');
  await expect(clickToContinue).toBeVisible({ timeout: 15_000 });
  await clickToContinue.click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expectVirtualPointerLocked(page, true);
  await waitForStudyCameraStill(page);
}

/**
 * Asserts the synchronous `ACT3_Handoff` cleanup invariant (`R1.1`-`R1.3`, `R17.5`):
 * `case02-board`, `case02-reconstruct`, and `hud-bottom-bar` are unmounted and virtual
 * Pointer Lock is released (`document.pointerLockElement === null`).
 */
export async function expectCase02Act3Handoff(page: Page): Promise<void> {
  await expect(page.getByTestId('case02-board')).toHaveCount(0);
  await expect(page.getByTestId('case02-reconstruct')).toHaveCount(0);
  await expect(page.getByTestId('hud-bottom-bar')).toHaveCount(0);
  await expectVirtualPointerLocked(page, false);
}

/** Collects all 6 evidence items `E1`..`E6` inside `ACT1` (starting from `Room_Mode` with lock held). */
export async function collectAllCase02Evidence(page: Page): Promise<void> {
  // 1. OBJ_01 Spiral Planner -> check handwritten notebook entry (`E3` half #1)
  await openStudyObject(page, 'OBJ_01');
  await expect(page.getByTestId('case02-obj01-check')).toBeVisible();
  await page.getByTestId('case02-obj01-check').click();
  await closeStudyOverlayByX(page);

  // 2. OBJ_02 NW Credenza Lighttable -> verify $48,500 invoice + $24,000/$24,500 wires (`E5` + `C2_SCARE_04`)
  await openStudyObject(page, 'OBJ_02');
  const verifyInvoices = page
    .locator('[data-testid="case02-obj02-verify"], [data-testid="case02-obj02-inspect"]')
    .first();
  await expect(verifyInvoices).toBeVisible();
  await verifyInvoices.click();
  await closeStudyOverlayByX(page);

  // 3. OBJ_04 Windows 11 Desktop PC -> Browser (`E1` + Guide), Comparator (`E2` + `E4`), Tracer (`E6`)
  await openStudyObject(page, 'OBJ_04');
  const appBrowser = page.getByTestId('case02-app-browser');
  if (await appBrowser.isVisible()) {
    await appBrowser.click();
  }
  await expect(page.getByTestId('case02-e1-inspect-tab')).toBeVisible();
  await page.getByTestId('case02-e1-inspect-tab').click();

  const devToolsPane = page.getByTestId('case02-devtools-pane');
  if (!(await devToolsPane.isVisible())) {
    await page.getByTestId('case02-devtools-toggle').click();
    await expect(devToolsPane).toBeVisible();
  }
  await page.getByTestId('case02-dom-flag-origin').click();
  await page.getByTestId('case02-dom-flag-trap').click();

  const guideButton = page.getByTestId('case02-e2-check-guide');
  if (!(await guideButton.isVisible())) {
    const tab2 = page
      .locator(
        '[data-testid="case02-browser-tab-guide"], [data-testid="case02-browser-tab-2"], [data-testid="case02-computer-tab-2"]',
      )
      .first();
    await tab2.click();
  }
  await expect(guideButton).toBeVisible();
  await guideButton.click();

  await page.getByTestId('case02-app-comparator').click();
  await expect(page.getByTestId('case02-e2-check-security')).toBeVisible();
  await page.getByTestId('case02-e2-check-security').click();
  await page.getByTestId('case02-e4-inspect-session').click();

  await page.getByTestId('case02-app-tracer').click();
  await expect(page.getByTestId('case02-e6-trace-articles')).toBeVisible();
  await page.getByTestId('case02-e6-trace-articles').click();
  await page.getByTestId('case02-e6-check-business').click();
  await closeStudyOverlayByX(page);

  // 4. OBJ_05 SE Portrait Smartphone -> Recents CrossMatchWidget (`E3` + `C2_SCARE_03`)
  await openStudyObject(page, 'OBJ_05');
  const checkCall = page.getByTestId('case02-obj05-check-call');
  if (!(await checkCall.isVisible())) {
    const recentsApp = page.getByTestId('case02-phone-app-recents');
    if (await recentsApp.isVisible()) {
      await recentsApp.click();
    }
  }
  await expect(checkCall).toBeVisible();
  await checkCall.click();
  await closeStudyOverlayByX(page);

  await expect
    .poll(async () => (await page.getByTestId('clue-counter').textContent()) ?? '')
    .toContain('6/6');
}

/**
 * Plays the complete Case #02 investigation from `START_MENU` (or `CASE_SELECT` / `CASE_BRIEFING`)
 * through all 6 evidence items (`E1`–`E6`), solves `H1`–`H3` on `Case02Board`, invokes
 * `opts.beforeReconstruct?.()`, clicks `[Reconstruct 19:12]`, and verifies `ACT3_Handoff`.
 */
export async function playCase02ToAct3Handoff(
  page: Page,
  opts: PlayCase02Options = {},
): Promise<void> {
  await playCase02ToStudy(page, opts);
  await collectAllCase02Evidence(page);

  await page.keyboard.press('KeyQ');
  const board = page.getByTestId('case02-board');
  await expect(board).toBeVisible();

  if (opts.triggerH3Callout === true) {
    await board.getByTestId('case02-hypothesis-H3').click();
    await board.getByTestId('case02-evidence-E5').click();
    await board.getByTestId('case02-evidence-E6').click();
    await board.getByTestId('case02-verdict-SUPPORTED').click();
    await board.getByTestId('case02-board-submit').click();
    const h3Callout = board.getByTestId('case02-h3-callout');
    await expect(h3Callout).toBeVisible();
    await h3Callout.getByTestId('case02-h3-dismiss').click();
    await expect(h3Callout).toHaveCount(0);
  }

  // H1 -> REFUTED (E1 + E2)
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

  // H2 -> SUPPORTED (E3 + E4, chronology E3 19:14 -> E4 19:22)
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

  // H3 -> INSUFFICIENT (E5 + E6)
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

  await expect(board.getByTestId('case02-board-timeline')).toBeVisible();
  const reconstruct = board.getByTestId('case02-reconstruct');
  await expect(reconstruct).toBeVisible();
  if (opts.beforeReconstruct !== undefined) {
    await opts.beforeReconstruct();
  }
  await reconstruct.click();
  await expectCase02Act3Handoff(page);
}
