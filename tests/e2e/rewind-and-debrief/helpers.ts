// Shared helpers for the Playwright journeys of rewind-and-debrief (tasks 7.1–7.5,
// 14.1–14.5; design "Playwright (`tests/e2e/rewind-and-debrief/`)").
// Journeys drive the built game with keyboard and mouse only, read only DOM
// markers, never touch Engine_Store, contain no fixed waits, and advance
// ACT3 sequences through Playwright's `page.clock`.
import { expect, type Locator, type Page } from '@playwright/test';
import {
  clueCounter,
  expectAct3Handoff,
  playToAct3Handoff as basePlayToAct3Handoff,
  pointerLockHeld,
  restartToBriefing,
  type PlayToAct3Options,
} from '../helpers/journey';
import { expectSameOrigin, recordNetwork, type NetworkRecorder } from '../helpers/network';

export {
  clueCounter,
  expectAct3Handoff,
  expectSameOrigin,
  pointerLockHeld,
  recordNetwork,
  restartToBriefing,
  type NetworkRecorder,
  type PlayToAct3Options,
};

/**
 * Larger than the longest ACT3 sequence (`beat4` is 6000 ms in `src/presentation/sequences.ts`),
 * so one `advanceClock(page)` reliably finishes any running ACT3 sequence.
 */
export const LONGEST_SEQUENCE_MS = 7_000;

export type PhoneActionChoice = 'transfer' | 'decline' | 'answer';

/** Maps the helper's action names to the DOM `data-phone-action` marker of `PhoneActionButtons`. */
export const PHONE_ACTION_ATTR: Readonly<Record<PhoneActionChoice, 'TRANSFER' | 'DECLINE' | 'ANSWER'>> = {
  transfer: 'TRANSFER',
  decline: 'DECLINE',
  answer: 'ANSWER',
};

const ALL_PHONE_ACTIONS: readonly PhoneActionChoice[] = ['transfer', 'decline', 'answer'];

/** Tracks pages where `page.clock.install()` has already run so a second call never throws. */
const clockInstalled = new WeakSet<Page>();
/** Tracks pages where `page.clock.pauseAt()` is currently active (ACT3 deterministic stepping). */
const clockPaused = new WeakSet<Page>();

async function ensureClockInstalled(page: Page): Promise<void> {
  if (clockInstalled.has(page)) return;
  // Default running mode: `requestAnimationFrame` and `performance.now` progress
  // naturally during ACT1/ACT2, then pause right before entering ACT3 so CI
  // software-WebGL frame latency never races past the 4 s rewind sequence.
  await page.clock.install();
  clockInstalled.add(page);
}

/** Freeze `page.clock` at its current time so ACT3 sequence timers advance only via `advanceClock`. */
export async function pauseClock(page: Page): Promise<void> {
  await ensureClockInstalled(page);
  if (clockPaused.has(page)) return;
  // Offset past the IPC round-trip so `pauseAt` never lands in the past while the clock is still running.
  const target = (await page.evaluate(() => Date.now())) + 10_000;
  await page.clock.pauseAt(target);
  clockPaused.add(page);
}

/** Resume `page.clock` into real-time mode before entering ACT1 where Three.js/R3F rAF drives movement. */
export async function resumeClock(page: Page): Promise<void> {
  if (!clockPaused.has(page)) return;
  await page.clock.resume();
  clockPaused.delete(page);
}

// ---------------------------------------------------------------------------
// Marker locators (tasks 4.1, 4.3, 4.5, 5.3)
// ---------------------------------------------------------------------------

export function act3Screen(page: Page): Locator {
  return page.getByTestId('act3-screen');
}

export function act3Hud(page: Page): Locator {
  return page.getByTestId('act3-hud');
}

export function phoneActions(page: Page): Locator {
  return page.getByTestId('phone-action');
}

export function phoneAction(page: Page, action: PhoneActionChoice): Locator {
  return page.locator(`[data-testid="phone-action"][data-phone-action="${PHONE_ACTION_ATTR[action]}"]`);
}

export function continueControl(page: Page): Locator {
  return page.getByTestId('continue');
}

export function debriefScreen(page: Page): Locator {
  return page.getByTestId('debrief-screen');
}

// ---------------------------------------------------------------------------
// Journey lifecycle and fake-clock control
// ---------------------------------------------------------------------------

/**
 * Play the real investigation through `playToAct3Handoff` with real-time rAF,
 * then freeze `page.clock` right before clicking `reconstruct-button` so ACT3
 * starts deterministically at `t = 0` even on slow software-WebGL CI runners.
 */
export async function playToAct3Handoff(page: Page, opts: PlayToAct3Options = {}): Promise<void> {
  await resumeClock(page);
  await basePlayToAct3Handoff(page, {
    ...opts,
    beforeReconstruct: async () => {
      if (opts.beforeReconstruct) {
        await opts.beforeReconstruct();
      }
      await pauseClock(page);
    },
  });
}

/**
 * Install `page.clock`, attach `recordNetwork` before first navigation, play the
 * real investigation through `playToAct3Handoff`, and return at the handoff marker
 * with `page.clock` paused at `t = 0` of the Rewind_Effect.
 */
export async function startJourney(page: Page, opts?: PlayToAct3Options): Promise<NetworkRecorder> {
  await ensureClockInstalled(page);
  const recorder = recordNetwork(page);
  await playToAct3Handoff(page, opts);
  return recorder;
}

/** Assert that the journey made zero requests to any origin other than `baseURL`. */
export function finishJourney(recorder: NetworkRecorder, baseURL: string | undefined): void {
  expectSameOrigin(recorder, baseURL);
}

/**
 * Jump the page clock forward by `ms` milliseconds using `page.clock.fastForward`.
 * Fires pending ACT3 sequence timers at most once without spinning R3F's rAF loop.
 */
export async function advanceClock(page: Page, ms = LONGEST_SEQUENCE_MS): Promise<void> {
  await page.clock.fastForward(ms);
}

// ---------------------------------------------------------------------------
// ACT3 / ACT4 play helpers
// ---------------------------------------------------------------------------

/** Advance past the Rewind_Effect if it is still playing and wait for Beat 1. */
export async function finishRewind(page: Page): Promise<void> {
  const screen = act3Screen(page);
  await expect(screen).toBeVisible();
  if ((await screen.getAttribute('data-screen')) === 'rewind') {
    await advanceClock(page);
  }
  await expect(screen).toHaveAttribute('data-screen', 'beat');
  await expect(screen).toHaveAttribute('data-beat', '1');
}

/** On Beat 1, click `[Confirm]`, advance past `beat1Result`, and wait for explanation + Continue. */
export async function confirmDeposit(page: Page): Promise<void> {
  const screen = act3Screen(page);
  await expect(screen).toHaveAttribute('data-screen', 'beat');
  await expect(screen).toHaveAttribute('data-beat', '1');
  const confirm = page.getByTestId('beat1-confirm');
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(page.getByTestId('beat1-result')).toBeVisible();
  if (!(await continueControl(page).isVisible())) {
    await advanceClock(page);
  }
  await expect(page.getByTestId('beat-explanation')).toBeVisible();
  await expect(continueControl(page)).toBeVisible();
}

/**
 * Reveal Continue (advancing the clock if the current Beat/Consequence sequence
 * is still running), click it, and wait for the next screen to mount.
 * When moving from Beat 3 to Beat 4, returns right when Beat 4 mounts without
 * advancing Beat 4's message sequence.
 */
export async function continueBeat(page: Page): Promise<void> {
  const screen = act3Screen(page);
  await expect(screen).toBeVisible();
  const currentKind = await screen.getAttribute('data-screen');
  const currentBeat = await screen.getAttribute('data-beat');
  const next = continueControl(page);
  if (!(await next.isVisible())) {
    await advanceClock(page);
  }
  await expect(next).toBeVisible();
  await next.click();
  if (currentKind === 'consequence') {
    await expect(debriefScreen(page)).toBeVisible();
    return;
  }
  if (currentBeat === '1' || currentBeat === '2' || currentBeat === '3') {
    await expect(screen).toHaveAttribute('data-screen', 'beat');
    await expect(screen).toHaveAttribute('data-beat', String(Number(currentBeat) + 1));
  }
}

/**
 * Play from the handoff marker (or an earlier Beat) to the start of `targetBeat`.
 * Leaves `targetBeat`'s own sequence un-advanced so callers can observe its steps
 * (for example Beat 4 while the Phone_Action_Buttons are still disabled).
 */
export async function playToBeat(page: Page, targetBeat: 1 | 2 | 3 | 4): Promise<void> {
  const screen = act3Screen(page);
  await expect(screen).toBeVisible();
  if ((await screen.getAttribute('data-screen')) === 'rewind') {
    await finishRewind(page);
  }
  while ((await screen.getAttribute('data-screen')) === 'beat') {
    const currentBeat = Number(await screen.getAttribute('data-beat'));
    if (currentBeat >= targetBeat) break;
    if (currentBeat === 1 && (await page.getByTestId('beat1-confirm').isEnabled())) {
      await confirmDeposit(page);
    }
    await continueBeat(page);
  }
  await expect(screen).toHaveAttribute('data-screen', 'beat');
  await expect(screen).toHaveAttribute('data-beat', String(targetBeat));
}

/** On Beat 4, advance past `beat4` if needed and wait until Minh's call shows and all 3 buttons are enabled. */
export async function waitForPhoneActionsEnabled(page: Page): Promise<void> {
  const screen = act3Screen(page);
  await expect(screen).toHaveAttribute('data-screen', 'beat');
  await expect(screen).toHaveAttribute('data-beat', '4');
  if (!(await phoneAction(page, 'answer').isEnabled())) {
    await advanceClock(page);
  }
  await expect(page.getByTestId('beat4-call')).toBeVisible();
  for (const action of ALL_PHONE_ACTIONS) {
    const button = phoneAction(page, action);
    await expect(button).toBeVisible();
    await expect(button).toBeEnabled();
  }
}

/** On Beat 4, wait until the Phone_Action_Buttons are enabled, click `action`, and wait for Consequence_Screen. */
export async function choosePhoneAction(page: Page, action: PhoneActionChoice): Promise<void> {
  await waitForPhoneActionsEnabled(page);
  await phoneAction(page, action).click();
  await expect(act3Screen(page)).toHaveAttribute('data-screen', 'consequence');
  await expect(page.getByTestId('consequence-screen')).toBeVisible();
}

/** Play from the handoff marker (or any earlier Beat) through `action` to the settled Consequence_Screen. */
export async function playToConsequence(page: Page, action: PhoneActionChoice): Promise<void> {
  const screen = act3Screen(page);
  await expect(screen).toBeVisible();
  if ((await screen.getAttribute('data-screen')) !== 'consequence') {
    await playToBeat(page, 4);
    await choosePhoneAction(page, action);
  }
  if (!(await continueControl(page).isVisible())) {
    await advanceClock(page);
  }
  await expect(page.getByTestId('consequence-screen')).toBeVisible();
  await expect(continueControl(page)).toBeVisible();
}

/** Play from the handoff marker (or any earlier Beat) through `action` to the Debrief_Screen. */
export async function playToDebrief(page: Page, action: PhoneActionChoice): Promise<void> {
  await playToConsequence(page, action);
  await continueBeat(page);
  await expect(debriefScreen(page)).toBeVisible();
}
