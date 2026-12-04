// RD-M2 Rule Card VI and EN journey (task 14.5; R14.1, R14.2, R14.5, R20.3,
// R21.1, R22.10, R22.11, R22.13, R22.15):
// Plays to Debrief_Screen in VI, downloads `family-rule-card-vi.png`, switches
// Language to EN on the Debrief_Screen, downloads `family-rule-card-en.png`,
// verifies both are valid 1080 x 1920 PNGs larger than 10 KB with distinct
// language-coded file names and distinct byte payloads, and confirms zero
// foreign-origin network requests.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { debriefScreen, finishJourney, playToDebrief, startJourney } from './helpers';
import { readPngHeader } from './pngHeader';

const MIN_RULE_CARD_BYTES = 10 * 1024;

test('R22.15 Rule Card downloads in VI and EN are both valid 1080x1920 PNGs with different names and bytes', async (
  { page, baseURL },
  testInfo,
) => {
  test.setTimeout(240_000);

  const network = await startJourney(page, { language: 'VI' });
  await playToDebrief(page, 'answer');

  const debrief = debriefScreen(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(debrief.getByTestId('debrief-language-VI')).toHaveAttribute('aria-pressed', 'true');

  const downloadButton = debrief.getByTestId('debrief-download-rule-card');
  await expect(downloadButton).toBeVisible();
  await expect(downloadButton).toBeEnabled();

  // 1. Download Rule Card in VI.
  const [viDownload] = await Promise.all([page.waitForEvent('download'), downloadButton.click()]);
  const viFileName = viDownload.suggestedFilename();
  expect(viFileName).toBe('family-rule-card-vi.png');
  const viPath = testInfo.outputPath(viFileName);
  await viDownload.saveAs(viPath);
  const viBytes = readFileSync(viPath);

  expect(viBytes.byteLength, 'VI Rule Card PNG should exceed 10 KB').toBeGreaterThan(MIN_RULE_CARD_BYTES);
  expect(readPngHeader(viBytes)).toEqual({ width: 1080, height: 1920 });
  await expect(debrief.getByTestId('debrief-rule-card-error')).toHaveCount(0);

  // Wait for button idle before switching language and downloading again.
  await expect(downloadButton).toHaveAttribute('aria-busy', 'false');

  // 2. Switch Debrief Language control to EN and download Rule Card in EN.
  const enButton = debrief.getByTestId('debrief-language-EN');
  await enButton.click();
  await expect(enButton).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  const [enDownload] = await Promise.all([page.waitForEvent('download'), downloadButton.click()]);
  const enFileName = enDownload.suggestedFilename();
  expect(enFileName).toBe('family-rule-card-en.png');
  const enPath = testInfo.outputPath(enFileName);
  await enDownload.saveAs(enPath);
  const enBytes = readFileSync(enPath);

  expect(enBytes.byteLength, 'EN Rule Card PNG should exceed 10 KB').toBeGreaterThan(MIN_RULE_CARD_BYTES);
  expect(readPngHeader(enBytes)).toEqual({ width: 1080, height: 1920 });
  await expect(debrief.getByTestId('debrief-rule-card-error')).toHaveCount(0);

  // 3. File names and PNG payloads must differ between VI and EN.
  expect(viFileName).not.toBe(enFileName);
  expect(Buffer.compare(viBytes, enBytes)).not.toBe(0);

  finishJourney(network, baseURL);
});
