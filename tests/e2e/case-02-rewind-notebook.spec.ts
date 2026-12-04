// Headless Playwright E2E acceptance journeys for `case-02-rewind-and-notebook`
// (tasks 11.1 & 11.2; R1, R3-R10, R12-R22).
// Split into 6 atomic single-journey `test(...)` blocks so `--fully-parallel --shard=X/5`
// distributes them evenly across CI shards (`<= 2.2m` each on CPU SwiftShader).
// Runs strictly in `chromium-headless` using `installVirtualPointerLock(page)` BEFORE
// `page.goto('/')` and Playwright `page.clock` (`fastForward` / `runFor` — zero fixed sleeps,
// zero OS cursor lock).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { playCase02ToAct3Handoff, playCase02ToStudy } from './helpers/case02Journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';
import { installVirtualPointerLock } from './helpers/virtualPointerLock';
import { readPngHeader } from './rewind-and-debrief/pngHeader';

const FTC_HTTPS_URL =
  'https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams';
const MIN_RULE_CARD_BYTES = 10 * 1024;

test.describe.configure({ mode: 'parallel' });

const clockInstalled = new WeakSet<Page>();
const clockPaused = new WeakSet<Page>();

async function ensureClock(page: Page): Promise<void> {
  if (clockInstalled.has(page)) return;
  await page.clock.install();
  clockInstalled.add(page);
}

async function pauseClock(page: Page): Promise<void> {
  await ensureClock(page);
  if (clockPaused.has(page)) return;
  const target = (await page.evaluate(() => Date.now())) + 10_000;
  await page.clock.pauseAt(target);
  clockPaused.add(page);
}

async function resumeClock(page: Page): Promise<void> {
  if (!clockPaused.has(page)) return;
  await page.clock.resume();
  clockPaused.delete(page);
}

function parseClockMinutes(label: string): number {
  const match = /(\d{2}):(\d{2})/.exec(label);
  if (match === null) throw new Error(`Expected HH:MM clock label, received "${label}"`);
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Advances from `ACT3_Handoff` (`t = 0` of `rewind`) to `DECISION` (`t = 0` before `choices_ready`). */
async function stepRewindToDecisionStart(page: Page): Promise<void> {
  const rewindScreen = page.getByTestId('case02-rewind-screen');
  if (await rewindScreen.isVisible()) {
    await page.clock.fastForward(4_200);
  }
  const act3 = page.getByTestId('case02-act3');
  await expect(act3).toHaveAttribute('data-step', 'BEAT_1');
  await expect(page.getByTestId('case02-act3-disclaimer')).toContainText('$48,500');

  await page.clock.fastForward(1_250);
  const continueBtn = page.getByTestId('case02-act3-continue');
  await expect(continueBtn).toBeEnabled();
  await continueBtn.click();

  await expect(act3).toHaveAttribute('data-step', 'BEAT_2');
  await page.clock.fastForward(1_300);
  await expect(continueBtn).toBeEnabled();
  await continueBtn.click();

  await expect(act3).toHaveAttribute('data-step', 'DECISION');
}

test('11.1a: Rewind 20:45 -> 19:12, CALL_EMILY outcome, ACT4 The Notebook, 4-Pillar Review, inline 19:14 simulator, and FTC link', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(480_000);
  await installVirtualPointerLock(page);
  await ensureClock(page);
  const network = recordNetwork(page);

  await playCase02ToAct3Handoff(page, {
    language: 'EN',
    reduceEffects: false,
    beforeReconstruct: () => pauseClock(page),
  });

  // Verify `C2_SCARE_06` `rewind` screen & monotonic `20:45 -> 19:12` `SpinClock`
  const rewindScreen = page.getByTestId('case02-rewind-screen');
  await expect(rewindScreen).toBeVisible();
  const spinClock = page.getByTestId('case02-spin-clock');
  const m0 = parseClockMinutes((await spinClock.textContent()) ?? '');
  expect(m0).toBe(20 * 60 + 45);

  await page.clock.fastForward(1_500);
  await page.clock.runFor(32);
  const mMid = parseClockMinutes((await spinClock.textContent()) ?? '');
  expect(mMid).toBeLessThanOrEqual(m0);
  expect(mMid).toBeGreaterThanOrEqual(19 * 60 + 12);

  await page.clock.fastForward(2_700);
  await expect(rewindScreen).toHaveCount(0);

  const act3 = page.getByTestId('case02-act3');
  await expect(act3).toBeVisible();
  await expect(act3).toHaveAttribute('data-step', 'BEAT_1');
  await expect(act3).toHaveAttribute('data-attention', 'active');
  await expect(page.getByTestId('case02-act3-disclaimer')).toContainText('$48,500');

  // Zero-countdown `BEAT_1` -> `BEAT_2` -> `DECISION`
  const continueBtn = page.getByTestId('case02-act3-continue');
  await page.clock.fastForward(1_250);
  await expect(continueBtn).toBeEnabled();
  await continueBtn.click();

  await expect(act3).toHaveAttribute('data-step', 'BEAT_2');
  await page.clock.fastForward(1_300);
  await expect(continueBtn).toBeEnabled();
  await continueBtn.click();

  await expect(act3).toHaveAttribute('data-step', 'DECISION');
  await page.clock.fastForward(500);
  await page.getByTestId('case02-pov-CALL_EMILY').click();

  await expect(act3).toHaveAttribute('data-step', 'OUTCOME');
  await expect(act3).toHaveAttribute('data-attention', 'eased');
  await expect(page.getByTestId('case02-outcome-enactment')).toHaveAttribute(
    'data-choice',
    'CALL_EMILY',
  );
  await page.clock.fastForward(1_600);
  const proceedBtn = page.getByTestId('case02-act3-proceed');
  await expect(proceedBtn).toBeEnabled();
  await proceedBtn.click();

  // `ACT4` *The Notebook* Debrief: inscription, 4-Pillar Review, inline simulator, FTC link, 720p fit
  const debrief = page.getByTestId('case02-debrief');
  await expect(debrief).toBeVisible();
  await expect(debrief.getByTestId('case02-debrief-notebook-note')).toContainText(
    'Name given on the call. Identity unverified.',
  );
  await expect(debrief).toContainText('I thought I had to handle it myself.');
  await expect(debrief).toContainText('Calling me is enough.');

  const epistemic = debrief.getByTestId('case02-epistemic-review');
  await expect(epistemic).toBeVisible();
  for (const pillar of [
    'originVerification',
    'sequenceReconstruction',
    'sourceIndependence',
    'epistemicRestraint',
  ] as const) {
    await expect(epistemic.getByTestId(`case02-pillar-${pillar}`)).toBeVisible();
  }

  // Inline `19:14` simulator previews alternatives without mutating `primaryChoice`
  const alternatives = debrief.getByTestId('case02-debrief-alternatives');
  await expect(alternatives).toBeVisible();
  await alternatives.getByTestId('case02-debrief-alt-CALL_POPUP').click();
  await expect(debrief.getByTestId('case02-debrief-preview')).toHaveAttribute(
    'data-choice',
    'CALL_POPUP',
  );
  await alternatives.getByTestId('case02-debrief-alt-BOOKMARKED_SUPPORT').click();
  await expect(debrief.getByTestId('case02-debrief-preview')).toHaveAttribute(
    'data-choice',
    'BOOKMARKED_SUPPORT',
  );
  await expect(
    debrief
      .locator(
        '[data-testid="case02-debrief-primary-choice"], [data-testid="case02-debrief-primary-label"]',
      )
      .first(),
  ).toContainText('Emily');

  const ftcLink = debrief.getByTestId('case02-ftc-link');
  await expect(ftcLink).toHaveAttribute('href', FTC_HTTPS_URL);
  await expect(ftcLink).toHaveAttribute('target', '_blank');
  await expect(ftcLink).toHaveAttribute('rel', 'noopener noreferrer');

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(hasHorizontalOverflow).toBe(false);

  await resumeClock(page);
  expectSameOrigin(network, baseURL);
});

test('11.1b: CALL_POPUP pre-share halt outcome, NEEDS_ATTENTION pillar tier, and Play Again fresh run reset', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(480_000);
  await installVirtualPointerLock(page);
  await ensureClock(page);
  const network = recordNetwork(page);

  await playCase02ToAct3Handoff(page, {
    language: 'EN',
    reduceEffects: false,
    beforeReconstruct: () => pauseClock(page),
  });

  await stepRewindToDecisionStart(page);
  const act3 = page.getByTestId('case02-act3');
  await page.clock.fastForward(500);
  await page.getByTestId('case02-pov-CALL_POPUP').click();
  await expect(act3).toHaveAttribute('data-step', 'OUTCOME');
  await expect(act3).toHaveAttribute('data-attention', 'active');
  await expect(page.getByTestId('case02-outcome-enactment')).toHaveAttribute(
    'data-choice',
    'CALL_POPUP',
  );

  await page.clock.fastForward(1_600);
  await page.getByTestId('case02-act3-proceed').click();

  const debrief = page.getByTestId('case02-debrief');
  await expect(debrief).toBeVisible();
  await expect(debrief.getByTestId('case02-pillar-originVerification')).toHaveAttribute(
    'data-tier',
    'NEEDS_ATTENTION',
  );

  // `Play Case #02 Again` returns to `CASE_BRIEFING` and starts a clean fresh `ACT1` run (`0/6`)
  await resumeClock(page);
  await debrief.getByTestId('case02-play-again').click();
  await expect(page.getByTestId('case02-briefing')).toBeVisible();
  await playCase02ToStudy(page);
  await expect(page.getByTestId('clue-counter')).toContainText('0/6');

  expectSameOrigin(network, baseURL);
});

test('11.1c: BOOKMARKED_SUPPORT eased outcome and ACT4 debrief handoff', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(480_000);
  await installVirtualPointerLock(page);
  await ensureClock(page);
  const network = recordNetwork(page);

  await playCase02ToAct3Handoff(page, {
    language: 'EN',
    reduceEffects: false,
    beforeReconstruct: () => pauseClock(page),
  });

  await stepRewindToDecisionStart(page);
  const act3 = page.getByTestId('case02-act3');
  await page.clock.fastForward(500);
  await page.getByTestId('case02-pov-BOOKMARKED_SUPPORT').click();
  await expect(act3).toHaveAttribute('data-step', 'OUTCOME');
  await expect(act3).toHaveAttribute('data-attention', 'eased');
  await expect(page.getByTestId('case02-outcome-enactment')).toHaveAttribute(
    'data-choice',
    'BOOKMARKED_SUPPORT',
  );

  await page.clock.fastForward(1_600);
  await page.getByTestId('case02-act3-proceed').click();
  await expect(page.getByTestId('case02-debrief')).toBeVisible();

  await resumeClock(page);
  expectSameOrigin(network, baseURL);
});

test('11.2a: 450ms choices_ready carryover guard, neutral focus, and choice-once lock', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(480_000);
  await installVirtualPointerLock(page);
  await ensureClock(page);
  const network = recordNetwork(page);

  await playCase02ToAct3Handoff(page, {
    language: 'EN',
    reduceEffects: false,
    beforeReconstruct: () => pauseClock(page),
  });
  await stepRewindToDecisionStart(page);

  const act3 = page.getByTestId('case02-act3');
  const emilyBtn = page.getByTestId('case02-pov-CALL_EMILY');
  const popupBtn = page.getByTestId('case02-pov-CALL_POPUP');

  // Before `450 ms` `choices_ready`, choice buttons are disabled and `Enter` on neutral focus does nothing
  await expect(emilyBtn).toBeDisabled();
  await page.keyboard.press('Enter');
  await expect(act3).toHaveAttribute('data-step', 'DECISION');

  await page.clock.fastForward(500);
  await expect(emilyBtn).toBeEnabled();

  // Double-click `CALL_EMILY` (`detail = 2` rejected after first click) + immediate coordinate click where `CALL_POPUP` sat -> `CALL_EMILY` wins once
  const popupBox = await popupBtn.boundingBox();
  expect(popupBox, 'CALL_POPUP button has a bounding box before activation').not.toBeNull();
  await emilyBtn.dblclick();
  await page.mouse.click(popupBox!.x + popupBox!.width / 2, popupBox!.y + popupBox!.height / 2);
  await expect(act3).toHaveAttribute('data-step', 'OUTCOME');
  await expect(page.getByTestId('case02-outcome-enactment')).toHaveAttribute(
    'data-choice',
    'CALL_EMILY',
  );

  await resumeClock(page);
  expectSameOrigin(network, baseURL);
});

test('11.2b: Pause-freeze zero SpinClock drift and mid-rewind restart cancellation', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(480_000);
  await installVirtualPointerLock(page);
  await ensureClock(page);
  const network = recordNetwork(page);

  await playCase02ToAct3Handoff(page, {
    language: 'EN',
    reduceEffects: false,
    beforeReconstruct: () => pauseClock(page),
  });

  // Pause freezes `SpinClock` with 0 drift; confirming restart mid-rewind cancels stale timers
  await page.clock.fastForward(1_200);
  await page.clock.runFor(32);
  const spinClock = page.getByTestId('case02-spin-clock');
  const heldClockText = (await spinClock.textContent()) ?? '';

  await page.keyboard.press('Escape');
  const pauseMenu = page.getByTestId('pause-menu');
  await expect(pauseMenu).toBeVisible();
  await page.clock.runFor(2_000);
  await expect(spinClock).toHaveText(heldClockText);

  await pauseMenu.getByTestId('pause-restart').click();
  await expect(page.getByTestId('restart-confirmation')).toBeVisible();
  await page.getByTestId('restart-confirm').click();
  await expect(page.getByTestId('case02-briefing')).toBeVisible();

  await page.clock.fastForward(5_000);
  await expect(page.getByTestId('case02-briefing')).toBeVisible();
  await expect(page.getByTestId('case02-act3')).toHaveCount(0);
  await expect(page.getByTestId('case02-rewind-screen')).toHaveCount(0);

  await resumeClock(page);
  expectSameOrigin(network, baseURL);
});

test('11.2c: Live EN <-> VI switching, reduceEffects, 1080x1920 Walnut-and-Brass PNG Rule Cards (EN & VI), and case_03 COMING_SOON', async (
  { page, baseURL },
  testInfo,
) => {
  test.setTimeout(480_000);
  await installVirtualPointerLock(page);
  await ensureClock(page);
  const network = recordNetwork(page);

  await playCase02ToAct3Handoff(page, {
    language: 'EN',
    reduceEffects: true,
    beforeReconstruct: () => pauseClock(page),
  });

  await stepRewindToDecisionStart(page);
  const act3 = page.getByTestId('case02-act3');
  await expect(act3).toHaveAttribute('data-reduce-effects', 'true');

  // Switch `EN -> VI` inside `ACT3` `PauseMenu` without losing `DECISION` step
  await page.keyboard.press('Escape');
  const pauseMenu = page.getByTestId('pause-menu');
  await expect(pauseMenu).toBeVisible();
  await pauseMenu.getByTestId('settings-language-VI').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await pauseMenu.getByTestId('pause-resume').click();
  await expect(pauseMenu).toHaveCount(0);
  await expect(act3).toHaveAttribute('data-step', 'DECISION');

  await page.clock.fastForward(500);
  await page.getByTestId('case02-pov-BOOKMARKED_SUPPORT').click();
  await page.clock.fastForward(1_600);
  await page.getByTestId('case02-act3-proceed').click();

  const debrief = page.getByTestId('case02-debrief');
  await expect(debrief).toBeVisible();
  await expect(debrief).toHaveAttribute('data-reduce-effects', 'true');
  await expect(debrief.getByTestId('case02-debrief-notebook-note')).toContainText(
    'Danh tính chưa xác minh',
  );

  // Resume clock so async font load + Canvas `toBlob` resolves naturally during PNG export
  await resumeClock(page);

  // Download Vietnamese `1080x1920` Rule Card (`case-02-rule-card-vi.png`)
  const downloadBtn = debrief.getByTestId('case02-download-rule-card');
  const [viDownload] = await Promise.all([page.waitForEvent('download'), downloadBtn.click()]);
  expect(viDownload.suggestedFilename()).toBe('case-02-rule-card-vi.png');
  const viPath = testInfo.outputPath(viDownload.suggestedFilename());
  await viDownload.saveAs(viPath);
  const viBytes = readFileSync(viPath);
  expect(viBytes.byteLength).toBeGreaterThan(MIN_RULE_CARD_BYTES);
  expect(readPngHeader(viBytes)).toEqual({ width: 1080, height: 1920 });
  await expect(debrief.getByTestId('case02-rule-card-error')).toHaveCount(0);

  // Switch `VI -> EN` live on `ACT4` and download `case-02-rule-card-en.png`
  const debriefEnBtn = debrief
    .locator('[data-testid="case02-debrief-lang-EN"], [data-testid="settings-language-EN"]')
    .first();
  await debriefEnBtn.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(debrief.getByTestId('case02-debrief-notebook-note')).toContainText(
    'Identity unverified',
  );

  const [enDownload] = await Promise.all([page.waitForEvent('download'), downloadBtn.click()]);
  expect(enDownload.suggestedFilename()).toBe('case-02-rule-card-en.png');
  const enPath = testInfo.outputPath(enDownload.suggestedFilename());
  await enDownload.saveAs(enPath);
  const enBytes = readFileSync(enPath);
  expect(enBytes.byteLength).toBeGreaterThan(MIN_RULE_CARD_BYTES);
  expect(readPngHeader(enBytes)).toEqual({ width: 1080, height: 1920 });
  expect(Buffer.compare(viBytes, enBytes)).not.toBe(0);

  // `Back to Case Board` -> `case_03` promoted to `'COMING_SOON'`
  await debrief.getByTestId('case02-back-to-board').click();
  const caseSelect = page.getByTestId('case-select');
  await expect(caseSelect).toBeVisible();
  const case03 = caseSelect.locator('[data-case-id="case_03"]');
  await expect(case03).toHaveAttribute('data-status', 'COMING_SOON');
  await case03.click();
  await expect(page.getByTestId('coming-soon-notice')).toBeVisible();

  expectSameOrigin(network, baseURL);
});
