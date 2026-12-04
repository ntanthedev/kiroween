// RD-M2 Rule Card PNG size journey (task 14.4; R13.9, R14.1, R14.2, R14.5,
// R21.1, R22.10, R22.11, R22.13):
// Plays through to Debrief_Screen, activates `[Download Family Rule Card]`,
// captures the real browser download, validates its PNG signature and IHDR
// dimensions (`1080 x 1920`), verifies the payload exceeds 10 KB, and confirms
// zero foreign-origin network requests.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { debriefScreen, finishJourney, playToDebrief, startJourney } from './helpers';
import { readPngHeader } from './pngHeader';

const MIN_RULE_CARD_BYTES = 10 * 1024;

test('R22.10 Rule Card download produces a valid 1080x1920 PNG larger than 10 KB', async (
  { page, baseURL },
  testInfo,
) => {
  test.setTimeout(240_000);

  const network = await startJourney(page, { language: 'EN' });
  await playToDebrief(page, 'answer');

  const debrief = debriefScreen(page);
  const downloadButton = debrief.getByTestId('debrief-download-rule-card');
  await expect(downloadButton).toBeVisible();
  await expect(downloadButton).toBeEnabled();

  const [download] = await Promise.all([page.waitForEvent('download'), downloadButton.click()]);
  expect(download.suggestedFilename()).toBe('family-rule-card-en.png');

  const savedPath = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(savedPath);
  const bytes = readFileSync(savedPath);

  expect(bytes.byteLength, 'Downloaded Rule Card PNG should exceed 10 KB').toBeGreaterThan(MIN_RULE_CARD_BYTES);
  expect(readPngHeader(bytes)).toEqual({ width: 1080, height: 1920 });
  await expect(debrief.getByTestId('debrief-rule-card-error')).toHaveCount(0);

  finishJourney(network, baseURL);
});
