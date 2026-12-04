// RD-M2 one-journey-per-Phone_Action tests (task 14.1; R11.2, R11.3, R11.4,
// R13.2, R13.3, R13.4, R16.1, R16.5, R21.1, R22.3, R22.11, R22.13):
// Three fresh-page journeys, one per Phone_Action (`Transfer 20,000,000 VND`,
// `Decline`, `Answer`), verifying each Consequence title, scene marker, money
// line (300M lost before 23:15 in all three; 20M lost on Transfer and kept on
// Decline/Answer), Debrief `actCorrectly` and `shareResponsibly` levels, share
// invitation presence/absence, the two read-only Alternative_Consequences, and
// clean Replay from Debrief back into Room 2 with active Pointer Lock.
import { expect, test, type Page } from '@playwright/test';
import { en } from '../../../src/locales/en';
import { uiEn } from '../../../src/locales/ui.en';
import {
  act3Screen,
  choosePhoneAction,
  clueCounter,
  continueBeat,
  debriefScreen,
  finishJourney,
  playToBeat,
  playToConsequence,
  pointerLockHeld,
  resumeClock,
  startJourney,
  type PhoneActionChoice,
} from './helpers';

type Outcome = 'bad' | 'neutral' | 'best';
type SkillLevel = 'needsAttention' | 'pass' | 'good';

type EndingExpectation = {
  readonly action: PhoneActionChoice;
  readonly outcome: Outcome;
  readonly moneyKept: boolean;
  readonly actCorrectly: SkillLevel;
  readonly shareResponsibly: SkillLevel;
  readonly expectShareInvite: boolean;
  readonly alternatives: readonly [Outcome, Outcome];
};

const ENDINGS: readonly EndingExpectation[] = [
  {
    action: 'transfer',
    outcome: 'bad',
    moneyKept: false,
    actCorrectly: 'needsAttention',
    shareResponsibly: 'needsAttention',
    expectShareInvite: true,
    alternatives: ['neutral', 'best'],
  },
  {
    action: 'decline',
    outcome: 'neutral',
    moneyKept: true,
    actCorrectly: 'pass',
    shareResponsibly: 'needsAttention',
    expectShareInvite: true,
    alternatives: ['bad', 'best'],
  },
  {
    action: 'answer',
    outcome: 'best',
    moneyKept: true,
    actCorrectly: 'good',
    shareResponsibly: 'good',
    expectShareInvite: false,
    alternatives: ['bad', 'neutral'],
  },
];

async function assertEndingJourney(page: Page, spec: EndingExpectation): Promise<void> {
  await playToBeat(page, 4);
  await choosePhoneAction(page, spec.action);

  // Consequence screen: title, text, matching scene marker, and accurate money lines.
  const consequence = page.getByTestId('consequence-screen');
  await expect(consequence).toBeVisible();
  await expect(consequence).toHaveAttribute('data-outcome', spec.outcome);
  await expect(page.getByTestId('consequence-title')).toHaveText(en[`consequence.${spec.outcome}.title`]!);
  await expect(page.getByTestId('consequence-text')).toHaveText(en[`consequence.${spec.outcome}.text`]!);

  const scene = page.getByTestId('consequence-scene');
  await expect(scene).toBeVisible();
  await expect(scene).toHaveAttribute('data-outcome', spec.outcome);
  await expect(page.getByTestId('consequence-scene-caption')).toHaveText(uiEn[`ui.flashback.scene.${spec.outcome}`]!);

  const moneyLine = page.getByTestId('consequence-money');
  await expect(moneyLine).toHaveText(en[`consequence.${spec.outcome}.money`]!);
  await expect(moneyLine).toContainText('300,000,000 VND');
  await expect(moneyLine).toContainText('before 23:15');
  await expect(moneyLine).toContainText('20,000,000 VND');
  if (spec.moneyKept) {
    await expect(moneyLine).toContainText('is kept');
  } else {
    await expect(moneyLine).toContainText('lost another 20,000,000 VND');
  }

  // Advance consequence sequence to Continue and proceed to Debrief.
  await playToConsequence(page, spec.action);
  await continueBeat(page);

  const debrief = debriefScreen(page);
  await expect(debrief).toBeVisible();
  await expect(act3Screen(page)).toHaveCount(0);

  // Skill_Results: "Act correctly" and "Share responsibly" levels + share invitation.
  const actSkill = debrief.locator('[data-testid="debrief-skill"][data-skill="actCorrectly"]');
  await expect(actSkill).toHaveAttribute('data-level', spec.actCorrectly);
  await expect(actSkill.locator('[data-evidence="debrief-skill-actCorrectly-name"]')).toHaveText(
    en['debrief.skill.actCorrectly.name']!,
  );
  await expect(actSkill.locator('[data-evidence="debrief-skill-actCorrectly-level"]')).toHaveText(
    en[`debrief.level.${spec.actCorrectly}`]!,
  );
  await expect(actSkill.locator('[data-evidence="debrief-skill-actCorrectly-line"]')).toHaveText(
    en[`debrief.line.actCorrectly.${spec.actCorrectly}`]!,
  );

  const shareSkill = debrief.locator('[data-testid="debrief-skill"][data-skill="shareResponsibly"]');
  await expect(shareSkill).toHaveAttribute('data-level', spec.shareResponsibly);
  await expect(shareSkill.locator('[data-evidence="debrief-skill-shareResponsibly-name"]')).toHaveText(
    en['debrief.skill.shareResponsibly.name']!,
  );
  await expect(shareSkill.locator('[data-evidence="debrief-skill-shareResponsibly-level"]')).toHaveText(
    en[`debrief.level.${spec.shareResponsibly}`]!,
  );
  await expect(shareSkill.locator('[data-evidence="debrief-skill-shareResponsibly-line"]')).toHaveText(
    en[`debrief.line.shareResponsibly.${spec.shareResponsibly}`]!,
  );

  const shareExtra = shareSkill.getByTestId('debrief-skill-extra');
  if (spec.expectShareInvite) {
    await expect(shareExtra).toBeVisible();
    await expect(shareExtra).toHaveText(en['debrief.shareInvite']!);
  } else {
    await expect(shareExtra).toHaveCount(0);
  }

  // Alternative_Consequences: exactly the other two outcomes, read-only.
  const alternatives = debrief.getByTestId('debrief-alternative');
  await expect(alternatives).toHaveCount(2);
  const altOutcomes = await alternatives.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-outcome')));
  expect(altOutcomes).toEqual([...spec.alternatives]);
  await expect(debrief.getByTestId('debrief-alternatives').getByRole('button')).toHaveCount(0);

  for (const altOutcome of spec.alternatives) {
    const card = debrief.locator(`[data-testid="debrief-alternative"][data-outcome="${altOutcome}"]`);
    await expect(card.locator(`[data-evidence="debrief-alternative-${altOutcome}-title"]`)).toHaveText(
      en[`consequence.${altOutcome}.title`]!,
    );
    await expect(card.locator(`[data-evidence="debrief-alternative-${altOutcome}-text"]`)).toHaveText(
      en[`consequence.${altOutcome}.text`]!,
    );
    await expect(card.locator(`[data-evidence="debrief-alternative-${altOutcome}-money"]`)).toHaveText(
      en[`consequence.${altOutcome}.money`]!,
    );
  }
}

test('R22.3 Branch A (Transfer): Bad Ending consequence, debrief skills, share invite, and alternatives', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240_000);
  const network = await startJourney(page, { language: 'EN' });
  await assertEndingJourney(page, ENDINGS[0]!);
  finishJourney(network, baseURL);
});

test('R22.3 Branch B (Decline): Neutral Ending consequence, debrief skills, share invite, and alternatives', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240_000);
  const network = await startJourney(page, { language: 'EN' });
  await assertEndingJourney(page, ENDINGS[1]!);
  finishJourney(network, baseURL);
});

test('R22.3 Branch C (Answer): Best Ending consequence, debrief skills, alternatives, and clean Replay into Room 2', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240_000);
  const network = await startJourney(page, { language: 'EN' });
  await assertEndingJourney(page, ENDINGS[2]!);

  // Replay from Debrief into a clean second Run in Room_Mode (23:40, 0/7, active Pointer Lock).
  const debrief = debriefScreen(page);
  await debrief.getByTestId('restart-play-again').click();
  await expect(page.getByTestId('case-briefing')).toBeVisible();
  await expect(debrief).toHaveCount(0);

  await resumeClock(page);
  await page.getByTestId('case-briefing').getByRole('button').click();
  await expect(page.getByTestId('click-to-continue')).toBeVisible();

  // Internal CDP activation so headless Chromium holds document focus for Pointer Lock after Replay.
  await page.bringToFront();
  await page.getByTestId('click-to-continue').click();

  await expect(page.getByTestId('crosshair')).toBeVisible();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  await expect(act3Screen(page)).toHaveCount(0);
  await expect(page.getByTestId('hud').getByTestId('hud-clock')).toHaveText(en['clock.present']!);
  await expect.poll(() => clueCounter(page)).toContain('0/7');

  finishJourney(network, baseURL);
});
