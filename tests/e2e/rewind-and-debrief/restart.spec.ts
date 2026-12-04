// RD-M1 restart journeys (task 7.4; R5.6, R9.15, R16.4, R17.1–R17.5, R22.8,
// R22.11, R22.13):
// Two fresh-page tests verifying that confirming Restart from the Pause_Menu
// mid-rewind or mid-Beat-4 discards every pending ACT3 timer and screen so
// nothing from the old Run appears in CASE_BRIEFING or the new ACT1.
import { expect, test, type Page } from '@playwright/test';
import { en } from '../../../src/locales/en';
import { uiEn } from '../../../src/locales/ui.en';
import { SPAWN_POINT } from '../../../src/world/room/layout';
import {
  act3Hud,
  act3Screen,
  advanceClock,
  clueCounter,
  finishJourney,
  phoneAction,
  phoneActions,
  playToBeat,
  pointerLockHeld,
  restartToBriefing,
  resumeClock,
  startJourney,
} from './helpers';

const BEAT4_FORBIDDEN_TEXTS = [
  en['beat.4.officerMessage']!,
  uiEn['ui.flashback.beat4.followup.1']!,
  uiEn['ui.flashback.beat4.followup.2']!,
  en['beat.4.incomingCall']!,
] as const;

/** Assert no ACT3 rewind screen, Beat_Panel, HUD, or Beat 4 elements exist in the DOM. */
async function expectNoAct3Ui(page: Page): Promise<void> {
  await expect(page.getByTestId('rewind-screen')).toHaveCount(0);
  await expect(act3Screen(page)).toHaveCount(0);
  await expect(act3Hud(page)).toHaveCount(0);
  await expect(page.getByTestId('beat-panel')).toHaveCount(0);
  await expect(page.getByTestId('beat4-thread')).toHaveCount(0);
  await expect(page.getByTestId('beat4-message')).toHaveCount(0);
  await expect(page.getByTestId('beat4-call')).toHaveCount(0);
  await expect(phoneActions(page)).toHaveCount(0);
}

/** Accept Case #01 from CASE_BRIEFING and enter the new ACT1 room with Pointer Lock held. */
async function acceptIntoNewAct1(page: Page): Promise<void> {
  await resumeClock(page);
  await expect(page.getByTestId('case-briefing')).toBeVisible();
  await page.getByTestId('case-briefing').getByRole('button').click();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
}

/** Assert the new ACT1 is in clean Present state (23:40, 0/7, Spawn_Point, no ACT3/Flashback). */
async function expectCleanPresentAct1(page: Page): Promise<void> {
  await expectNoAct3Ui(page);
  const hud = page.getByTestId('hud');
  await expect(hud.getByTestId('hud-top-left')).toBeVisible();
  await expect(hud.getByTestId('hud-clock')).toBeVisible();
  await expect(hud.getByTestId('hud-clock')).toHaveText(en['clock.present']!);
  await expect(hud.getByTestId('clue-counter')).toBeVisible();
  await expect.poll(() => clueCounter(page)).toContain('0/7');
  await expect(page.getByTestId('hud-bottom-bar')).toBeVisible();

  const canvasLayer = page.getByTestId('layer-canvas');
  await expect(canvasLayer).toBeVisible();
  expect(await canvasLayer.getAttribute('data-last-scare')).toBeNull();
  const rawPose = await canvasLayer.getAttribute('data-camera');
  expect(rawPose).not.toBeNull();
  const pose = JSON.parse(rawPose!) as { x: number; z: number; yawDeg: number };
  expect(Math.abs(pose.x - SPAWN_POINT.x)).toBeLessThan(0.25);
  expect(Math.abs(pose.z - SPAWN_POINT.z)).toBeLessThan(0.25);
}

test('R22.8 mid-rewind restart: Pause -> Play this case again -> Confirm discards rewind across CASE_BRIEFING and new ACT1', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240_000);

  const network = await startJourney(page, { language: 'EN' });

  // Open Pause_Menu immediately during Rewind_Effect so the rewind sequence is held before completion.
  const screen = act3Screen(page);
  await expect(screen).toBeVisible();
  await expect(screen).toHaveAttribute('data-screen', 'rewind');
  await act3Hud(page).getByTestId('hud-pause').click();
  await expect(page.getByTestId('pause-menu')).toBeVisible();
  await expect(screen).toHaveAttribute('data-screen', 'rewind');
  await expect(screen).toHaveAttribute('data-step-status', 'held');
  await expect(page.getByTestId('rewind-screen')).toBeVisible();
  await expect(page.getByTestId('beat-panel')).toHaveCount(0);

  // Confirm restart ("Play this case again" -> Restart_Confirmation -> Confirm -> CASE_BRIEFING).
  await restartToBriefing(page);
  await expect(page.getByTestId('pause-menu')).toHaveCount(0);
  await expect(page.getByTestId('restart-confirmation')).toHaveCount(0);

  // Advance the page clock past the rewind duration (4000 ms) while in CASE_BRIEFING.
  await advanceClock(page);
  await expect(page.getByTestId('case-briefing')).toBeVisible();
  await expectNoAct3Ui(page);
  await expect(page.getByTestId('layer-canvas')).toHaveCount(0);

  // Accept the case into the new ACT1 and advance the clock again: Present state (23:40, 0/7), no rewind or Flashback_State.
  await acceptIntoNewAct1(page);
  await advanceClock(page);
  await expectCleanPresentAct1(page);

  finishJourney(network, baseURL);
});

test('R22.8 mid-Beat-4 restart: restarting after officer message and before Minh call discards remaining Beat 4 messages', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240_000);

  const network = await startJourney(page, { language: 'EN' });
  await playToBeat(page, 4);

  const screen = act3Screen(page);
  await expect(screen).toHaveAttribute('data-screen', 'beat');
  await expect(screen).toHaveAttribute('data-beat', '4');

  // Advance past the `officer` step (600 ms) while staying well before `call` (5400 ms).
  if ((await page.getByTestId('beat4-message').count()) === 0) {
    await advanceClock(page, 700);
  }
  await expect(page.getByTestId('beat4-message').first()).toBeVisible();

  // Pause immediately so the Beat 4 sequence is held after `officer` and before `call`.
  await act3Hud(page).getByTestId('hud-pause').click();
  await expect(page.getByTestId('pause-menu')).toBeVisible();
  await expect(screen).toHaveAttribute('data-screen', 'beat');
  await expect(screen).toHaveAttribute('data-beat', '4');
  await expect(screen).toHaveAttribute('data-step-status', 'held');
  await expect(page.getByTestId('beat4-message').first()).toContainText(en['beat.4.officerMessage']!);
  await expect(page.getByTestId('beat4-call')).toHaveCount(0);
  await expect(phoneAction(page, 'transfer')).toBeDisabled();
  await expect(phoneAction(page, 'decline')).toBeDisabled();
  await expect(phoneAction(page, 'answer')).toBeDisabled();

  // Confirm restart to CASE_BRIEFING and advance the page clock past the full Beat 4 sequence (6000 ms).
  await restartToBriefing(page);
  await advanceClock(page);

  await expect(page.getByTestId('case-briefing')).toBeVisible();
  await expectNoAct3Ui(page);
  await expect(page.getByTestId('layer-canvas')).toHaveCount(0);
  const briefingBody = (await page.locator('body').textContent()) ?? '';
  for (const text of BEAT4_FORBIDDEN_TEXTS) {
    expect(briefingBody).not.toContain(text);
  }

  // Enter the new ACT1, advance the clock again, and verify no Beat 4 message appears.
  await acceptIntoNewAct1(page);
  await advanceClock(page);
  await expectCleanPresentAct1(page);
  const act1Body = (await page.locator('body').textContent()) ?? '';
  for (const text of BEAT4_FORBIDDEN_TEXTS) {
    expect(act1Body).not.toContain(text);
  }

  finishJourney(network, baseURL);
});
