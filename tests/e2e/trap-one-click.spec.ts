// TRAP_01 with one Transfer_Button click (R27.11, R19.5, R19.6, R19.7, R19.9): START_MENU -> read the PIN
// on the OBJ_01 close-up -> unlock the phone at OBJ_05 -> open thread 2 -> click the Transfer_Button once ->
// the warning shows -> close it -> `[Close / Verify]` -> Image_Magnifier on -> mark the rank insignia -> a
// Clue_Notice for CLUE_07 appears. Real Chromium, real Pointer Lock, keyboard and mouse only.
import { expect, test } from '@playwright/test';
import { vi } from '../../src/locales/vi';
import { uiVi } from '../../src/locales/ui.vi';
import { openObject, playToRoom } from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';

/** The text of a Text_Key in a Vietnamese dictionary (the start menu opens in Vietnamese); a missing key fails the journey instead of matching empty text. */
function text(dictionary: Record<string, string>, key: string): string {
  const value = dictionary[key];
  if (value === undefined) throw new Error(`no text for ${key}`);
  return value;
}

/** The centre of the rank insignia's hit rectangle in the officer photo (`OFFICER_AREAS.INSIGNIA` in `src/ui/magnifier/hitAreas.ts`). */
const INSIGNIA_POINT = { x: 132, y: 178 };

test('TRAP_01 with one click: Transfer_Button, warning, [Close / Verify], magnifier, CLUE_07', async ({ page, baseURL }) => {
  // Margin, not a fix: CI renders WebGL in software, so each Playwright call takes 500-800 ms there.
  test.setTimeout(240_000);
  const network = recordNetwork(page);
  await playToRoom(page);

  // OBJ_01: the close-up shows the PIN note; the PIN is read from the screen, never assumed.
  await openObject(page, 'OBJ_01');
  const sticky = page.getByTestId('obj01-closeup').locator('[data-evidence="sticky-pin"]');
  await expect(sticky).toHaveText(text(uiVi, 'ui.obj01.sticky.pin'));
  const pin = /\d{4}/.exec((await sticky.textContent()) ?? '')?.[0];
  expect(pin, 'the PIN note shows four digits').toBeDefined();
  // Esc closes the close-up with no lock; the click on Click_To_Continue gives the lock back.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('obj01-closeup')).toBeHidden();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();

  // OBJ_05: the phone opens locked; the digits typed on the keyboard unlock it.
  await openObject(page, 'OBJ_05');
  const phone = page.getByTestId('phone');
  await expect(phone).toHaveAttribute('data-locked', 'true');
  await page.keyboard.type(pin ?? '');
  await expect(phone).toHaveAttribute('data-locked', 'false');
  await expect(phone.getByTestId('phone-home')).toBeVisible();
  await phone.getByTestId('phone-notif-messages').click();
  await expect(phone.getByTestId('phone-messages')).toBeVisible();

  // Thread 2: the flood and the Transfer_Button show (R19.4) and no warning yet.
  await page.locator('.thread-row[data-thread="2"]').click();
  const transfer = page.getByTestId('transfer-button');
  await expect(transfer).toBeVisible();
  await expect(page.getByTestId('flood')).toBeVisible();
  await expect(page.getByTestId('trap-warning')).toHaveCount(0);

  // R19.5: one click on the Transfer_Button. R19.6: the warning text of `phone.trapWarning`, with a close button.
  await transfer.click();
  const warning = page.getByTestId('trap-warning');
  await expect(warning).toBeVisible();
  await expect(warning.locator('[data-evidence="trap-warning"]')).toHaveText(text(vi, 'phone.trapWarning'));
  await expect(transfer).toHaveCount(0);
  await page.getByTestId('close-warning').click();
  await expect(warning).toHaveCount(0);

  // R19.7: `[Close / Verify]` is shown and ends TRAP_01; the officer's messages are readable and the flood is gone.
  const closeVerify = page.getByTestId('close-verify');
  await expect(closeVerify).toBeVisible();
  await expect(closeVerify).toHaveText(text(uiVi, 'ui.phone.closeVerify.button'));
  await closeVerify.click();
  await expect(closeVerify).toHaveCount(0);
  await expect(page.getByTestId('officer-messages')).toBeVisible();
  await expect(page.getByTestId('flood')).toHaveCount(0);
  await expect(transfer).toHaveCount(0);

  // R19.9, R28: the magnifier on, then one click on the rank insignia marks that Officer_Finding.
  await page.getByTestId('magnifier-button').click();
  await expect(page.getByTestId('image-magnifier')).toHaveAttribute('data-active', 'true');
  await page.getByTestId('magnifier-photo').click({ position: INSIGNIA_POINT });

  // The Clue_Notice for CLUE_07 lasts 3 s and CI round trips take about 0.9 s each: wait for it inside the page.
  const notice = await page.waitForFunction(
    () => document.querySelector('[data-testid="clue-notice"][data-clue="CLUE_07"]')?.textContent ?? null,
    undefined,
    { polling: 'raf' },
  );
  expect(await notice.jsonValue()).toContain(text(vi, 'clue.CLUE_07.title'));
  await expect(page.getByTestId('officer-finding-INSIGNIA')).toHaveText(text(uiVi, 'ui.phone.finding.insignia'));

  // R26.2, R27.8: nothing left the Static_Build's origin.
  expectSameOrigin(network, baseURL);
});
