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
    { timeout: 15_000, polling: 'raf' },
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

// ---------------------------------------------------------------------------
// Navigation (investigation-room/12.1, R10.4, R27.1): reach an Interaction_Point
// from the Spawn_Point, or from the pose of an earlier point, with keys and mouse moves
// only, until the Label_Bar names it. The route to each point is its row of the design's
// pose table (the layout test, `src/world/room/layout.test.ts`, proves the row through the
// real collision code). The last step aims at the point from wherever the walk ended, the
// way a Player does, so a stop a few decimeters off the listed pose still hits.
// ---------------------------------------------------------------------------
/** The Interaction_Points that open an Object_Screen with E (OBJ_06 opens the Deduction_Board and is not reached here). */
export type ObjId = 'OBJ_01' | 'OBJ_02' | 'OBJ_03' | 'OBJ_04' | 'OBJ_05';
/** The `data-testid` of the Object_Screen that E opens on each point. */
export const OBJECT_SCREEN_TESTID: Readonly<Record<ObjId, string>> = {
  OBJ_01: 'obj01-closeup',
  OBJ_02: 'wastebasket',
  OBJ_03: 'cabinet',
  OBJ_04: 'laptop',
  OBJ_05: 'phone',
};
/**
 * Degrees of turn per pixel of mouse movement: `LOOK_SENSITIVITY` in `src/world/PlayerRig.tsx`.
 * An e2e file does not import the app, so the helper assumes it. A wrong value makes the aim miss, and
 * `walkTo` then fails with the pose and the Label_Bar it saw.
 */
const LOOK_DEG_PER_PX = 0.12;
/** Where the walk ends (camera x, z) per point: the "Reachable pose" column of the design's pose table. */
const REACH: Readonly<Record<ObjId, { x: number; z: number }>> = {
  // The R10.6 stop: hold W from the Spawn_Point until the Desk stops the Player.
  OBJ_01: { x: -1.1, z: -0.25 },
  // 2.2 m along the Desk line; the ray passes under the top slab between the legs.
  OBJ_02: { x: -1.1, z: 0.3 },
  // +X 2.1 m, then -Z 4.8 m, to the cabinet.
  OBJ_03: { x: 1.0, z: -2.3 },
  // +X 0.45 m, then -Z 2.5 m, to the laptop zone.
  OBJ_04: { x: -0.65, z: 0.0 },
  // The phone lies on the side shelf at the Desk's +X end (task 9.1): +X 1.6 m, then -Z 2.8 m.
  OBJ_05: { x: 0.5, z: -0.3 },
};
/** Where each point sits (`OBJ_ANCHORS` in `src/world/room/layout.ts`), which the final aim turns toward. */
const ANCHOR: Readonly<Record<ObjId, { x: number; y: number; z: number }>> = {
  OBJ_01: { x: -1.1, y: 0.82, z: -1.15 },
  OBJ_02: { x: -1.1, y: 0.12, z: -0.95 },
  OBJ_03: { x: 1.9, y: 1.0, z: -2.26 },
  OBJ_04: { x: -0.65, y: 0.8, z: -0.95 },
  OBJ_05: { x: -0.2, y: 0.84, z: -0.95 },
};
const EYE_HEIGHT = 1.6;
/**
 * A sideways leg is clear of the Desk from this z on (its near face is at z = -0.55 and the body is 0.3 m wide);
 * a Player nearer the Desk first walks back to CORRIDOR_Z.
 */
const SAFE_Z = -0.15;
const CORRIDOR_Z = 0.4;
/**
 * How far from its coordinate a leg may end, in meters. The Player coasts a few decimeters after a key is released
 * (more when frames are slow), and the final aim hits from anywhere within about 0.45 m of the listed pose, so the first
 * pass accepts that much and only a missed aim asks for a tight stop.
 */
const LOOSE_TOL = 0.4;
const TIGHT_TOL = 0.1;
const FIRST_LEAD = 0.15;
/** Walk-then-aim rounds `walkTo` makes before it gives up. */
const WALK_ATTEMPTS = 6;
const MAX_LEAD = 1.5;
/**
 * A leg this short (meters) is one timed key press instead of a hold that stops on the Camera marker. A hold ends
 * one Playwright round trip after the page sees the stop: on CI (software WebGL, 500-1000 ms per call) the Player
 * walks 1.4 m in that time, more than the 0.7 m in which OBJ_02 can be aimed at from the Desk line.
 */
const PRESS_LEG = 1.0;
/** Meters walked per millisecond of a timed press, before a press has measured it: WALK_SPEED (2 m/s). */
const FIRST_PRESS_SPEED = 0.002;
const MIN_PRESS_SPEED = 0.0002;
type Cursor = { x: number; y: number };
/** The last mouse position a helper sent to each page. */
const cursors = new WeakMap<Page, Cursor>();
/** How far the Player coasts after a key is released, per page: learned from each walk. */
const leads = new WeakMap<Page, number>();
/** Meters per millisecond of a timed press, per page: learned from each press (frames are capped at 0.1 s in the game). */
const pressSpeeds = new WeakMap<Page, number>();
const wrapDeg = (deg: number): number => ((((deg + 180) % 360) + 360) % 360) - 180;
/**
 * Move the mouse by (dx, dy) pixels. Pointer Lock reports the difference between two
 * positions as movementX/Y, so the helper keeps its own copy of the last position.
 */
async function lookBy(page: Page, dxPx: number, dyPx: number): Promise<void> {
  const cursor = cursors.get(page) ?? { x: 640, y: 360 };
  cursor.x += Math.round(dxPx);
  cursor.y += Math.round(dyPx);
  cursors.set(page, cursor);
  await page.mouse.move(cursor.x, cursor.y);
}
/**
 * Put the mouse at a known position. A click elsewhere (Click_To_Continue, the X button) moves the real
 * mouse, so every walk starts from a fresh position. The jump turns the view by a few degrees,
 * and the walk reads the pose after it settles.
 */
async function syncCursor(page: Page): Promise<void> {
  cursors.set(page, { x: 640, y: 360 });
  await page.mouse.move(640, 360);
}
/** Turn to `toYawDeg` from `fromYawDeg` (the settled Camera marker). Moving the mouse right turns right: the yaw falls. */
async function turnTo(page: Page, fromYawDeg: number, toYawDeg: number): Promise<void> {
  const delta = wrapDeg(toYawDeg - fromYawDeg);
  if (Math.abs(delta) < 0.3) return;
  await lookBy(page, -delta / LOOK_DEG_PER_PX, 0);
}
/** Resolve after `count` animation frames, so the game has applied the mouse movement sent before. */
async function framesPass(page: Page, count: number): Promise<void> {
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
/**
 * Set the pitch. A mouse move far up saturates the pitch at its limit (85 degrees) in the game; the
 * move down from there is then exact, whatever the pitch was. The two moves need a frame between them,
 * or the game adds them up into one.
 */
async function pitchTo(page: Page, pitchDeg: number): Promise<void> {
  await lookBy(page, 0, -1400);
  await framesPass(page, 3);
  await lookBy(page, 0, (85 - pitchDeg) / LOOK_DEG_PER_PX);
}
type WalkStop = { axis: 'x' | 'z'; value: number; sign: 1 | -1; lead: number };
/**
 * Hold `code` until the Camera marker has come within `lead` meters of `value` (moving in `sign` along `axis`),
 * then release. The wait runs in the page on animation frames. The Player keeps moving until the release reaches
 * the browser, which is what `lead` allows for.
 */
async function holdWalk(page: Page, code: string, stop: WalkStop): Promise<void> {
  await page.keyboard.down(code);
  try {
    await page.waitForFunction(
      (s) => {
        const raw = document.querySelector('[data-testid="layer-canvas"]')?.getAttribute('data-camera');
        if (raw === null || raw === undefined) return false;
        const pose = JSON.parse(raw) as { x: number; z: number };
        return s.sign * (pose[s.axis] - s.value) >= -s.lead - 0.005;
      },
      stop,
      { timeout: 20_000, polling: 'raf' },
    );
  } finally {
    await page.keyboard.up(code);
  }
}
/**
 * Walk along one axis to within `tol` of `value`, turning to face the leg first unless the Player already faces
 * along it (then W or S does it without a turn). Returns the settled pose. With `desk`, nothing is allowed to
 * coast, because the Desk stops the Player. At most `attempts` walks are made: on a slow frame rate the Player
 * coasts about as far as a correction is long, so a caller that can try the aim from where the walk ended passes 1.
 */
async function goAxis(
  page: Page,
  axis: 'x' | 'z',
  value: number,
  from: CameraPose,
  tol: number,
  desk = false,
  attempts = 3,
): Promise<CameraPose> {
  let pose = from;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const error = value - pose[axis];
    if (Math.abs(error) <= tol) return pose;
    const sign = error > 0 ? 1 : -1;
    const heading = axis === 'z' ? (sign > 0 ? 0 : 180) : sign > 0 ? 90 : 270;
    let key = 'KeyW';
    if (Math.abs(wrapDeg(pose.yawDeg - heading)) <= 2) key = 'KeyW';
    else if (Math.abs(wrapDeg(pose.yawDeg - heading - 180)) <= 2) key = 'KeyS';
    else await turnTo(page, pose.yawDeg, heading);
    if (!desk && Math.abs(error) <= PRESS_LEG) {
      // A short leg is one real key press held for as long as the leg takes at the walk speed measured so far.
      // Playwright holds it in the browser process (`delay`), so no round trip stretches the hold.
      const speed = pressSpeeds.get(page) ?? FIRST_PRESS_SPEED;
      const delay = Math.round(Math.abs(error) / speed);
      const before = pose[axis];
      await page.keyboard.press(key, { delay });
      pose = await waitForCameraStill(page);
      const measured = Math.abs(pose[axis] - before) / delay;
      pressSpeeds.set(page, Math.min(FIRST_PRESS_SPEED, Math.max(MIN_PRESS_SPEED, (speed + measured) / 2)));
      continue;
    }
    // A key held for less than one frame moves nothing, so a short correction cannot use a long lead.
    const lead = desk ? 0 : Math.min(leads.get(page) ?? FIRST_LEAD, Math.abs(error) / 2);
    await holdWalk(page, key, { axis, value, sign, lead });
    pose = await waitForCameraStill(page);
    if (!desk) {
      // The Player coasted `lead + overshoot` meters between the trigger and the stop: use that next time.
      const coast = lead + sign * (pose[axis] - value);
      const previous = leads.get(page) ?? FIRST_LEAD;
      leads.set(page, Math.min(MAX_LEAD, Math.max(0, (previous + coast) / 2)));
    }
  }
  return pose;
}
/** Turn the view onto the point's anchor from `pose`: the yaw is the heading (sin, cos) toward it, the pitch is above the horizon. */
async function aimAt(page: Page, objId: ObjId, pose: CameraPose): Promise<void> {
  const anchor = ANCHOR[objId];
  const dx = anchor.x - pose.x;
  const dz = anchor.z - pose.z;
  const yawDeg = (Math.atan2(dx, dz) * 180) / Math.PI;
  const pitchDeg = (Math.atan2(anchor.y - EYE_HEIGHT, Math.hypot(dx, dz)) * 180) / Math.PI;
  await pitchTo(page, pitchDeg);
  await turnTo(page, pose.yawDeg, yawDeg);
}
/**
 * From wherever the Player stands (the Spawn_Point on a fresh Run), turn and walk to the reachable pose of
 * `objId` and aim at it, with keys and mouse moves, until the Label_Bar names it. Needs the Pointer Lock.
 * The route is the design's legs from the Spawn_Point (along the door side, then along the Desk side); a Player
 * standing in front of the Desk first goes back to the door side of it.
 */
export async function walkTo(page: Page, objId: ObjId): Promise<void> {
  const reach = REACH[objId];
  expect(await pointerLockHeld(page), 'walkTo needs the Pointer Lock: click Click_To_Continue first').toBe(true);
  await syncCursor(page);
  let pose = await waitForCameraStill(page);
  // One walk per leg, then the aim from wherever it ended: a pose a few decimeters off the listed one often hits
  // already (the point's volume has a radius), and on a slow frame rate a correction overshoots as far as the miss.
  for (let attempt = 0; attempt < WALK_ATTEMPTS; attempt++) {
    const tol = attempt === 0 ? LOOSE_TOL : TIGHT_TOL;
    if (Math.abs(pose.x - reach.x) > tol) {
      if (pose.z < SAFE_Z) pose = await goAxis(page, 'z', CORRIDOR_Z, pose, tol, false, 1);
      pose = await goAxis(page, 'x', reach.x, pose, tol, false, 1);
    }
    pose = await goAxis(page, 'z', reach.z, pose, tol, objId === 'OBJ_01', 1);
    await aimAt(page, objId, pose);
    try {
      await page.waitForFunction(
        (id) => document.querySelector('[data-testid="label-bar"]')?.getAttribute('data-target') === id,
        objId,
        { timeout: 3000, polling: 'raf' },
      );
      return;
    } catch {
      pose = await waitForCameraStill(page);
    }
  }
  throw new Error(
    `walkTo(${objId}): the Label_Bar never named it; pose ${JSON.stringify(pose)}, label ${await labelTarget(page)}`,
  );
}
/** `walkTo`, then E: the point's Object_Screen opens (no wait for it: the caller asserts what it expects). */
export async function openObject(page: Page, objId: ObjId): Promise<void> {
  await walkTo(page, objId);
  await page.keyboard.press('KeyE');
}

// ---------------------------------------------------------------------------
// Full investigation and ACT3_Handoff (investigation-room/17.1, R1.6, R27.5;
// rewind-and-debrief/7.1, RD-R22.1). Plays through real clicks and keys from
// START_MENU (or from CASE_BRIEFING / CASE_SELECT on a second Run) to the
// Reconstruct press, and returns at the handoff marker.
// ---------------------------------------------------------------------------

export type PlayToAct3Options = {
  /** Choose VI or EN on START_MENU before Start; omitted leaves the current Session language (EN on fresh load). */
  language?: 'VI' | 'EN';
  /** Set the Reduce effects switch on START_MENU before Start; omitted leaves the current Session value (false on fresh load). */
  reduceEffects?: boolean;
  /** Press the TRAP_01 Transfer_Button once before closing the warning and using [Close / Verify]. */
  pressTransferOnce?: boolean;
  /** Optional hook invoked immediately before clicking `reconstruct-button` (e.g., to freeze `page.clock` at ACT3 entry). */
  beforeReconstruct?: () => Promise<void>;
};

/** Centres of the Image_Magnifier hit rectangles (`EXPERT_AREAS` and `OFFICER_AREAS` in `src/ui/magnifier/hitAreas.ts`). */
const EXPERT_CERT_POINT = { x: 219, y: 240 };
const EXPERT_HAND_POINT = { x: 348, y: 266 };
const OFFICER_INSIGNIA_POINT = { x: 132, y: 178 };

const DEDUCTION_COMBINATIONS: ReadonlyArray<{
  readonly ded: 'DED_01' | 'DED_02' | 'DED_03';
  readonly clues: readonly string[];
}> = [
  { ded: 'DED_01', clues: ['CLUE_01', 'CLUE_05', 'CLUE_06'] },
  { ded: 'DED_02', clues: ['CLUE_03', 'CLUE_04'] },
  { ded: 'DED_03', clues: ['CLUE_02', 'CLUE_07'] },
];

/** Close an open Object_Screen by its X button and wait for Pointer Lock to return to Room_Mode. */
async function closeObjectByX(page: Page, testId: string): Promise<void> {
  const screen = page.getByTestId(testId);
  await screen.locator('header > button.close').click();
  await expect(screen).toHaveCount(0);
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  await expect(page.getByTestId('click-to-continue')).toHaveCount(0);
  await expect(page.getByTestId('crosshair')).toBeVisible();
}

/**
 * Enter ACT1 Room_Mode with Pointer Lock held. If the page is already on
 * CASE_BRIEFING or CASE_SELECT (for example after `restartToBriefing` or a
 * debrief replay button), continue the current Session without reloading.
 */
async function enterRoomWithOptions(page: Page, opts: PlayToAct3Options): Promise<void> {
  if (await page.getByTestId('case-briefing').isVisible()) {
    await page.getByTestId('case-briefing').getByRole('button').click();
  } else if (await page.getByTestId('case-select').isVisible()) {
    await page.locator('[data-case-id="case_01_dem_xe_so"]').click();
    await expect(page.getByTestId('case-briefing')).toBeVisible();
    await page.getByTestId('case-briefing').getByRole('button').click();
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
    await page.locator('[data-case-id="case_01_dem_xe_so"]').click();
    await expect(page.getByTestId('case-briefing')).toBeVisible();
    await page.getByTestId('case-briefing').getByRole('button').click();
  }
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
}

/**
 * Wait for and assert the ACT3_Handoff marker (IR-R1.6, IR-R27.5, RD-R22.1):
 * Deduction_Board, Reconstruct_Action and the HUD bottom bar are absent from the
 * DOM and no Pointer Lock is held. Works both before and after `rewind-and-debrief`
 * mounts ACT3 screens.
 */
export async function expectAct3Handoff(page: Page): Promise<void> {
  await expect(page.getByTestId('deduction-board')).toHaveCount(0);
  await expect(page.getByTestId('reconstruct-button')).toHaveCount(0);
  await expect(page.getByTestId('hud-bottom-bar')).toHaveCount(0);
  await expect.poll(() => pointerLockHeld(page)).toBe(false);
}

/**
 * Play the full investigation through real clicks and keys, collect all 7 clues,
 * solve all 3 Conclusions on the Deduction_Board, press Reconstruct, and return
 * at the ACT3_Handoff marker.
 */
export async function playToAct3Handoff(page: Page, opts: PlayToAct3Options = {}): Promise<void> {
  await enterRoomWithOptions(page, opts);

  // OBJ_01 -> CLUE_01 + read the 4-digit PIN from the sticky note.
  await openObject(page, 'OBJ_01');
  const obj01 = page.getByTestId('obj01-closeup');
  await expect(obj01).toBeVisible();
  const pinText = (await obj01.locator('[data-evidence="sticky-pin"]').textContent()) ?? '';
  const pin = /\d{4}/.exec(pinText)?.[0];
  expect(pin, 'OBJ_01 sticky note shows a 4-digit PIN').toBeDefined();
  await closeObjectByX(page, 'obj01-closeup');

  // OBJ_02 -> CLUE_02 (pick up the loan note).
  await openObject(page, 'OBJ_02');
  await expect(page.getByTestId('wastebasket')).toBeVisible();
  await page.getByTestId('loan-note').locator('button').click();
  await expect(page.locator('[data-evidence="loan-note-text"]')).toBeVisible();
  await closeObjectByX(page, 'wastebasket');

  // OBJ_04 -> Laptop desktop -> Web Browser -> CLUE_04 (Check Domain) and CLUE_05 (Tab 2 Magnifier on CERT_TEXT + SIX_FINGER).
  await openObject(page, 'OBJ_04');
  await expect(page.getByTestId('laptop')).toBeVisible();
  await expect(page.getByTestId('laptop-desktop')).toBeVisible();
  await page.getByTestId('laptop-notif-browser').click();
  await page.getByTestId('check-domain').click();
  await expect(page.locator('[data-evidence="domain-result"]')).toBeVisible();
  await page.getByTestId('laptop-tab-2').click();
  await expect(page.getByTestId('laptop-tab2-panel')).toBeVisible();
  await page.getByTestId('magnifier-button').click();
  await expect(page.getByTestId('image-magnifier')).toHaveAttribute('data-active', 'true');
  await page.getByTestId('magnifier-photo').click({ position: EXPERT_CERT_POINT });
  await expect(page.locator('[data-evidence="anomaly-cert-text"]')).toBeVisible();
  await page.getByTestId('magnifier-photo').click({ position: EXPERT_HAND_POINT });
  await expect(page.locator('[data-evidence="anomaly-six-finger"]')).toBeVisible();
  await closeObjectByX(page, 'laptop');

  // OBJ_05 -> unlock with PIN -> HomeScreen -> Messages -> Thread 1 X-Ray (CLUE_06), Thread 2 TRAP_01 + Magnifier (CLUE_07).
  await openObject(page, 'OBJ_05');
  const phone = page.getByTestId('phone');
  await expect(phone).toHaveAttribute('data-locked', 'true');
  await page.keyboard.type(pin ?? '');
  await expect(phone).toHaveAttribute('data-locked', 'false');
  await expect(page.getByTestId('phone-home')).toBeVisible();
  await page.getByTestId('phone-notif-messages').click();
  await expect(page.getByTestId('phone-messages')).toBeVisible();

  await page.locator('.thread-row[data-thread="1"]').click();
  await expect(page.getByTestId('phone-thread1')).toBeVisible();
  await page.getByTestId('xray-button').click();
  await expect(page.getByTestId('xray-result')).toBeVisible();
  await page.getByTestId('phone-messages').locator('button.back').click();

  await page.locator('.thread-row[data-thread="2"]').click();
  await expect(page.getByTestId('flood')).toBeVisible();
  if (opts.pressTransferOnce === true) {
    await page.getByTestId('transfer-button').click();
    await expect(page.getByTestId('trap-warning')).toBeVisible();
    await page.getByTestId('close-warning').click();
    await expect(page.getByTestId('trap-warning')).toHaveCount(0);
  }
  await page.getByTestId('close-verify').click();
  await expect(page.getByTestId('officer-messages')).toBeVisible();
  await page.getByTestId('magnifier-button').click();
  await expect(page.getByTestId('image-magnifier')).toHaveAttribute('data-active', 'true');
  await page.getByTestId('magnifier-photo').click({ position: OFFICER_INSIGNIA_POINT });
  await expect(page.getByTestId('officer-finding-INSIGNIA')).toBeVisible();
  await closeObjectByX(page, 'phone');

  // OBJ_03 -> CLUE_03 (collected on E).
  await openObject(page, 'OBJ_03');
  await expect(page.getByTestId('cabinet')).toBeVisible();
  await closeObjectByX(page, 'cabinet');

  await expect.poll(() => clueCounter(page)).toContain('7/7');

  // Open Deduction_Board (Q), solve all 3 Conclusions, press Reconstruct.
  await page.keyboard.press('KeyQ');
  await expect(page.getByTestId('deduction-board')).toBeVisible();
  for (const { ded, clues } of DEDUCTION_COMBINATIONS) {
    for (const clueId of clues) {
      await page.getByTestId(`clue-card-${clueId}`).click();
    }
    await page.getByTestId('combine-button').click();
    await expect(page.getByTestId(`conclusion-card-${ded}`)).toBeVisible();
  }
  const reconstruct = page.getByTestId('reconstruct-button');
  await expect(reconstruct).toBeVisible();
  if (opts.beforeReconstruct) {
    await opts.beforeReconstruct();
  }
  await reconstruct.click();
  await expectAct3Handoff(page);
}

/**
 * Restart the current Run without reloading the page: open the Pause_Menu
 * (via the Pause button, releasing Pointer Lock first if held in Room_Mode,
 * or Esc where no Pause button is shown), click "Play this case again" /
 * "Chơi lại vụ án này", confirm restart, and wait for CASE_BRIEFING.
 */
export async function restartToBriefing(page: Page): Promise<void> {
  const pauseMenu = page.getByTestId('pause-menu');
  if (!(await pauseMenu.isVisible())) {
    if (await pointerLockHeld(page)) {
      // Tab opens the Notebook and releases Pointer Lock cleanly through the normal UI path.
      await page.keyboard.press('Tab');
      await expect.poll(() => pointerLockHeld(page)).toBe(false);
    }
    const hudPause = page.getByTestId('hud-pause');
    if (await hudPause.isVisible()) {
      await hudPause.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await expect(pauseMenu).toBeVisible();
  }
  await page.getByTestId('pause-restart').click();
  await expect(page.getByTestId('restart-confirmation')).toBeVisible();
  await page.getByTestId('restart-confirm').click();
  await expect(page.getByTestId('case-briefing')).toBeVisible();
}
