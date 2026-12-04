// case-01-environment-art/1.2 (R6.4, IR-R17.6, IR-R17.7, IR-R19.9, IR-R28.2):
// Magnifier hit journey at 1280x720 and 1920x1080. Plays with keyboard and mouse
// only: reads the PIN on OBJ_01, inspects Master Quang on laptop tab 2 (outside
// click (20, 20), CERT_TEXT and SIX_FINGER centres), unlocks the phone, goes
// through TRAP_01 via Transfer -> close warning -> [Close / Verify], and inspects
// the officer ID photo in thread 2 (outside click (20, 20), INSIGNIA, NAMEPLATE
// and ACCOUNT centres). No fixed waits; every request stays same-origin.
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  EXPERT_AREAS,
  OFFICER_AREAS,
  PHOTO_HEIGHT,
  PHOTO_WIDTH,
  type HitRect,
} from '../../../src/ui/magnifier/hitAreas';
import { clueCounter, openObject, playToRoom, pointerLockHeld } from '../helpers/journey';
import { expectSameOrigin, recordNetwork } from '../helpers/network';

const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
] as const;

const OUTSIDE_POINT = { x: 20, y: 20 } as const;

function centreOf(rect: HitRect): { x: number; y: number } {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

/** Click a photo-local coordinate scaled to the photo element's rendered bounding box. */
async function clickPhotoPoint(photo: Locator, point: { x: number; y: number }): Promise<void> {
  await photo.scrollIntoViewIfNeeded();
  const box = await photo.boundingBox();
  expect(box, 'magnifier photo must be laid out with non-zero dimensions').not.toBeNull();
  const x = (point.x * box!.width) / PHOTO_WIDTH;
  const y = (point.y * box!.height) / PHOTO_HEIGHT;
  await photo.click({ position: { x, y } });
}

/** Close an open Object_Screen by its X button and wait for Pointer Lock to return. */
async function closeByX(page: Page, testId: string): Promise<void> {
  const screen = page.getByTestId(testId);
  await screen.locator('header > button.close').click();
  await expect(screen).toHaveCount(0);
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  if (await page.getByTestId('click-to-continue').isVisible()) {
    await page.getByTestId('click-to-continue').click();
    await expect.poll(() => pointerLockHeld(page)).toBe(true);
  }
  await expect(page.getByTestId('crosshair')).toBeVisible();
}

for (const viewport of VIEWPORTS) {
  test(`magnifier hits on all 5 signs and outside (20, 20) at ${viewport.width}x${viewport.height}`, async ({
    page,
    baseURL,
  }) => {
    // Margin for headless software WebGL frames (1920x1080 rasterizes 2.25x pixels per frame on 2-core CI runners).
    test.setTimeout(600_000);
    await page.setViewportSize(viewport);
    const network = recordNetwork(page);

    await playToRoom(page);
    expect(page.viewportSize()).toEqual(viewport);

    // Read the 4-digit PIN from OBJ_01 so the phone unlocks through the normal play path.
    await openObject(page, 'OBJ_01');
    const obj01 = page.getByTestId('obj01-closeup');
    await expect(obj01).toBeVisible();
    const pinText = (await obj01.locator('[data-evidence="sticky-pin"]').textContent()) ?? '';
    const pin = /\d{4}/.exec(pinText)?.[0];
    expect(pin, 'OBJ_01 sticky note displays a 4-digit PIN').toBeDefined();
    await closeByX(page, 'obj01-closeup');

    // Laptop desktop -> Web Browser tab 2: Master Quang photo (CERT_TEXT, SIX_FINGER, and outside (20, 20)).
    await openObject(page, 'OBJ_04');
    const laptop = page.getByTestId('laptop');
    await expect(laptop).toBeVisible();
    await expect(laptop.getByTestId('laptop-desktop')).toBeVisible();
    await laptop.getByTestId('laptop-app-browser').click();
    await laptop.getByTestId('laptop-tab-2').click();
    await expect(laptop.getByTestId('laptop-tab2-panel')).toBeVisible();

    await laptop.getByTestId('magnifier-button').click();
    await expect(laptop.getByTestId('image-magnifier')).toHaveAttribute('data-active', 'true');

    const expertPhoto = laptop.getByTestId('magnifier-photo');
    await expect(expertPhoto).toBeVisible();
    const cluesBeforeExpert = await clueCounter(page);

    // Outside click (20, 20): no anomaly marked and clue counter unchanged (IR-R17.7).
    await clickPhotoPoint(expertPhoto, OUTSIDE_POINT);
    await expect(laptop.getByTestId('laptop-anomalies').locator('li')).toHaveCount(0);
    expect(await clueCounter(page)).toBe(cluesBeforeExpert);

    // Click rectangle centres of CERT_TEXT and SIX_FINGER (R6.4, IR-R17.6).
    await clickPhotoPoint(expertPhoto, centreOf(EXPERT_AREAS.CERT_TEXT));
    await expect(laptop.locator('[data-evidence="anomaly-cert-text"]')).toBeVisible();
    await clickPhotoPoint(expertPhoto, centreOf(EXPERT_AREAS.SIX_FINGER));
    await expect(laptop.locator('[data-evidence="anomaly-six-finger"]')).toBeVisible();
    await page.waitForFunction(
      () => document.querySelector('[data-testid="glitch"]') === null,
      undefined,
      { polling: 'raf' },
    );

    await expect(laptop.getByTestId('laptop-anomalies').locator('li')).toHaveCount(2);
    const cluesAfterExpert = await clueCounter(page);
    expect(cluesAfterExpert).toContain('2/7');

    // Second outside click after both signs are marked changes nothing.
    await clickPhotoPoint(expertPhoto, OUTSIDE_POINT);
    await expect(laptop.getByTestId('laptop-anomalies').locator('li')).toHaveCount(2);
    expect(await clueCounter(page)).toBe(cluesAfterExpert);
    await closeByX(page, 'laptop');

    // Phone thread 2: unlock with PIN, go through TRAP_01 steps (trap-one-click), then mark all 3 officer signs.
    await openObject(page, 'OBJ_05');
    const phone = page.getByTestId('phone');
    await expect(phone).toBeVisible();
    await expect(phone).toHaveAttribute('data-locked', 'true');
    await page.keyboard.type(pin ?? '');
    await expect(phone).toHaveAttribute('data-locked', 'false');
    await expect(phone.getByTestId('phone-home')).toBeVisible();
    await phone.getByTestId('phone-app-messages').click();
    await expect(phone.getByTestId('phone-messages')).toBeVisible();

    await phone.locator('.thread-row[data-thread="2"]').click();
    await expect(phone.getByTestId('flood')).toBeVisible();
    await phone.getByTestId('transfer-button').click();
    await expect(phone.getByTestId('trap-warning')).toBeVisible();
    await phone.getByTestId('close-warning').click();
    await expect(phone.getByTestId('trap-warning')).toHaveCount(0);
    await phone.getByTestId('close-verify').click();
    await expect(phone.getByTestId('close-verify')).toHaveCount(0);
    await expect(phone.getByTestId('officer-messages')).toBeVisible();

    // Activate Image Magnifier via M key shortcut (IR-R28.2).
    await page.keyboard.press('KeyM');
    await expect(phone.getByTestId('image-magnifier')).toHaveAttribute('data-active', 'true');

    const officerPhoto = phone.getByTestId('magnifier-photo');
    await expect(officerPhoto).toBeVisible();
    const cluesBeforeOfficer = await clueCounter(page);

    // Outside click (20, 20): no finding marked and clue counter unchanged.
    await clickPhotoPoint(officerPhoto, OUTSIDE_POINT);
    await expect(phone.getByTestId('officer-findings')).toHaveCount(0);
    expect(await clueCounter(page)).toBe(cluesBeforeOfficer);

    // Click rectangle centres of INSIGNIA, NAMEPLATE, and ACCOUNT (R6.4, IR-R19.9).
    await clickPhotoPoint(officerPhoto, centreOf(OFFICER_AREAS.INSIGNIA));
    await expect(phone.getByTestId('officer-finding-INSIGNIA')).toBeVisible();
    await clickPhotoPoint(officerPhoto, centreOf(OFFICER_AREAS.NAMEPLATE));
    await expect(phone.getByTestId('officer-finding-NAMEPLATE')).toBeVisible();
    await clickPhotoPoint(officerPhoto, centreOf(OFFICER_AREAS.ACCOUNT));
    await expect(phone.getByTestId('officer-finding-ACCOUNT')).toBeVisible();

    await expect(phone.getByTestId('officer-findings').locator('li')).toHaveCount(3);
    const cluesAfterOfficer = await clueCounter(page);
    expect(cluesAfterOfficer).toContain('3/7');

    // Second outside click changes nothing.
    await clickPhotoPoint(officerPhoto, OUTSIDE_POINT);
    await expect(phone.getByTestId('officer-findings').locator('li')).toHaveCount(3);
    expect(await clueCounter(page)).toBe(cluesAfterOfficer);

    expectSameOrigin(network, baseURL);
  });
}
