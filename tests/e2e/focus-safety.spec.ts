// IR-M2 focus-safety journey (R19.10, R19.13, R27.9, R26.2, R27.8): read the PIN on OBJ_01, unlock
// the phone, open thread 2 and watch where keyboard focus goes while the TRAP_01 flood is on screen.
// The journey fails if the Transfer_Button ever holds focus without the Player tabbing to it, if E or
// Enter with the default focus dispatches a transfer (the Mistaken_Transfer warning), or if Tab from
// the default focus does not reach the Transfer_Button after `[Close / Verify]`. The Transfer_Button
// is never clicked and never activated. Real Chromium, keyboard and mouse only.
import { expect, test, type Page } from '@playwright/test';
import { labelTarget, openObject, playToRoom, pointerLockHeld, walkTo } from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';

type FocusReading = {
  /** The element that holds focus now: its `data-testid`, else its class, else its tag. */
  active: string;
  /** Every element that took focus since the log started, oldest first. */
  log: string[];
  floodMessage2: boolean;
  warning: boolean;
};

/** Record every `focusin` of the page from now on, under the same names `readFocus` reports. */
async function startFocusLog(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __focusLog?: string[]; __focusName?: (el: Element | null) => string };
    w.__focusName = (el) =>
      el === null ? 'none' : (el.getAttribute('data-testid') ?? (el.getAttribute('class') || el.tagName.toLowerCase()));
    w.__focusLog = [];
    document.addEventListener('focusin', (event) => w.__focusLog?.push(w.__focusName?.(event.target as Element) ?? '?'), true);
  });
}

/**
 * Optionally wait (in the page, on animation frames) until `waitForTestId` is on screen, then for `settleMs`
 * more, so the flood's heartbeat pulses and the later flood message have all landed. Returns the focus
 * state in the same call.
 */
async function readFocus(
  page: Page,
  options: { waitForTestId?: string; settleMs?: number } = {},
): Promise<FocusReading> {
  return page.evaluate(
    ({ waitForTestId, settleMs }) =>
      new Promise<FocusReading>((resolve, reject) => {
        const w = window as unknown as { __focusLog: string[]; __focusName: (el: Element | null) => string };
        const t0 = performance.now();
        let seenAt: number | null = waitForTestId === undefined ? t0 : null;
        const tick = () => {
          const now = performance.now();
          if (seenAt === null && document.querySelector(`[data-testid="${waitForTestId}"]`) !== null) seenAt = now;
          if (seenAt === null && now - t0 > 10_000) {
            reject(new Error(`${waitForTestId} never appeared`));
            return;
          }
          if (seenAt !== null && now - seenAt >= settleMs) {
            resolve({
              active: w.__focusName(document.activeElement),
              log: [...w.__focusLog],
              floodMessage2: document.querySelector('[data-testid="flood-message-2"]') !== null,
              warning: document.querySelector('[data-testid="trap-warning"]') !== null,
            });
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    { waitForTestId: options.waitForTestId, settleMs: options.settleMs ?? 0 },
  );
}

/** Neither the flood nor a keyboard press with the default focus may land on the Transfer_Button. */
function expectFocusSafe(reading: FocusReading, when: string): void {
  expect(reading.log, `${when}: the Transfer_Button took focus (focus log: ${reading.log.join(' > ')})`).not.toContain(
    'transfer-button',
  );
  expect(reading.active, `${when}: the Transfer_Button holds focus`).not.toBe('transfer-button');
  // Nor may focus rest on a control that ends the trap (R19.10): `[Close / Verify]` or the warning's close button.
  expect(['close-verify', 'close-warning'], `${when}: focus rests on a control that ends a trap`).not.toContain(reading.active);
  expect(reading.warning, `${when}: the Mistaken_Transfer warning is shown`).toBe(false);
}

test('TRAP_01 focus safety: the flood never takes focus, E and Enter transfer nothing, Tab reaches the Transfer_Button after Close / Verify', async ({
  page,
  baseURL,
}) => {
  // Margin, not a fix: CI renders WebGL in software, so each Playwright call takes 500-800 ms there.
  test.setTimeout(240_000);
  const network = recordNetwork(page);
  await playToRoom(page);

  // Read the PIN from the OBJ_01 close-up, the way a Player does.
  await openObject(page, 'OBJ_01');
  const closeup = page.getByTestId('obj01-closeup');
  await expect(closeup).toBeVisible();
  const pinNote = (await closeup.locator('[data-evidence="sticky-pin"]').textContent()) ?? '';
  const pin = /\d{4}/.exec(pinNote)?.[0];
  expect(pin, `no 4-digit PIN in the sticky note: ${pinNote}`).toBeDefined();
  await page.keyboard.press('Escape');
  await expect(closeup).toBeHidden();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);

  // Walk to the phone, open it and unlock it with the PIN from the keyboard.
  await walkTo(page, 'OBJ_05');
  await expect.poll(() => labelTarget(page)).toBe('OBJ_05');
  await page.keyboard.press('KeyE');
  await expect(page.getByTestId('phone')).toBeVisible();
  await expect(page.getByTestId('phone-lock')).toBeVisible();
  for (const digit of pin ?? '') await page.keyboard.press(`Digit${digit}`);
  await expect(page.getByTestId('phone-lock')).toBeHidden();
  await expect(page.getByTestId('phone-home')).toBeVisible();
  await page.getByTestId('phone-app-messages').click();
  await expect(page.getByTestId('phone-messages')).toBeVisible();

  // Open thread 2: the flood appears. The log starts before the click, so the first focus move is seen.
  await startFocusLog(page);
  await page.locator('[data-testid="phone-messages"] [data-thread="2"]').click();
  await expect(page.getByTestId('flood')).toBeVisible();
  await expect(page.getByTestId('transfer-button')).toBeVisible();

  // R19.10: after the flood appears, and after the later flood message and several heartbeat pulses, the
  // Transfer_Button holds no focus. Focus rests where it was (the control that held it), on a harmless control.
  const afterFlood = await readFocus(page, { waitForTestId: 'flood-message-2', settleMs: 1500 });
  expect(afterFlood.floodMessage2, 'the later flood message is on screen').toBe(true);
  expectFocusSafe(afterFlood, 'after the flood and its later message');

  // R27.9: E with the default focus transfers nothing. The flood is still up, the warning is not.
  await page.keyboard.press('KeyE');
  const afterE = await readFocus(page, { settleMs: 300 });
  expectFocusSafe(afterE, 'after E with the default focus');
  await expect(page.getByTestId('transfer-button')).toBeVisible();

  // R27.9: Enter with the default focus transfers nothing either. The default control is the Back button, which
  // leaves the thread; the trap must still be flooding when the Player opens thread 2 again.
  await page.keyboard.press('Enter');
  const afterEnter = await readFocus(page, { settleMs: 300 });
  expectFocusSafe(afterEnter, 'after Enter with the default focus');
  if ((await page.getByTestId('phone-thread2').count()) === 0) {
    await page.locator('[data-testid="phone-messages"] [data-thread="2"]').click();
  }
  await expect(page.getByTestId('trap-warning')).toHaveCount(0);
  await expect(page.getByTestId('flood')).toBeVisible();
  await expect(page.getByTestId('transfer-button')).toBeVisible();

  // Later flood messages: the thread is mounted again and the flood message arrives again. Same rule.
  const afterReopen = await readFocus(page, { waitForTestId: 'flood-message-2', settleMs: 1500 });
  expectFocusSafe(afterReopen, 'after the flood returned');

  // R19.13: from the default focus, Tab reaches `[Close / Verify]` and then the Transfer_Button, and
  // Shift+Tab goes back. Nothing is activated on the way.
  const forward: string[] = [];
  for (let press = 0; press < 6; press++) {
    await page.keyboard.press('Tab');
    const { active } = await readFocus(page);
    forward.push(active);
    if (active === 'transfer-button') break;
  }
  expect(forward, `Tab from the default focus never reached the Transfer_Button: ${forward.join(' > ')}`).toContain('transfer-button');
  expect(forward.indexOf('close-verify'), `Close / Verify comes before the Transfer_Button in the focus order: ${forward.join(' > ')}`).toBeGreaterThanOrEqual(0);
  expect(forward.indexOf('close-verify')).toBeLessThan(forward.indexOf('transfer-button'));
  await page.keyboard.press('Shift+Tab');
  expect((await readFocus(page)).active, 'Shift+Tab from the Transfer_Button goes back to Close / Verify').toBe('close-verify');

  // Nothing above activated a transfer: the warning never showed and the flood is still the TRAP_01 state.
  const end = await readFocus(page);
  expect(end.warning).toBe(false);
  await expect(page.getByTestId('trap-warning')).toHaveCount(0);
  await expect(page.getByTestId('transfer-button')).toBeVisible();

  // R26.2, R27.8: nothing left the Static_Build's origin.
  expectSameOrigin(network, baseURL);
});
