// Full 5-Tool Investigation, Cyber-Intrusion Scares (`C2_SCARE_01`-`05`),
// 3-Verdict SVG-Yarn Corkboard, and Synchronous `ACT3_Handoff` Headless E2E Journey
// (`case-02-investigation-study/12.3`; R16.5, R17.1, R17.5).
// Installs `installVirtualPointerLock(page)` BEFORE `page.goto('/')` on `--project=chromium-headless`.
import { expect, test, type Page } from '@playwright/test';
import {
  closeStudyOverlayByX,
  expectCase02Act3Handoff,
  openStudyObject,
  playCase02ToStudy,
  walkStudyTo,
} from './helpers/case02Journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';
import {
  expectVirtualPointerLocked,
  installVirtualPointerLock,
} from './helpers/virtualPointerLock';

test.describe.configure({ mode: 'parallel' });

async function clueCountText(page: Page): Promise<string> {
  return (await page.getByTestId('clue-counter').textContent()) ?? '';
}

test('Case #02 Study Investigation: all 6 points, 5 forensic tools (E1-E6), C2_SCARE_01-05, H3 callout, H2 chronology, and ACT3_Handoff', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(600_000);
  await installVirtualPointerLock(page);
  const network = recordNetwork(page);

  await playCase02ToStudy(page, { language: 'EN', reduceEffects: false });
  await expect.poll(() => clueCountText(page)).toContain('0/6');

  // 1. OBJ_03 East Hearth Mantel Keepsakes — warm biographical anchor, dispatches zero clues (`0/6`)
  await openStudyObject(page, 'OBJ_03');
  await expect(page.getByTestId('overlay-layer')).toContainText('Maple Grove Elementary');
  await closeStudyOverlayByX(page);
  await expect.poll(() => clueCountText(page)).toContain('0/6');

  // 2. OBJ_04 Windows 11 Workspace -> BrowserDevToolsInspector (`E1` + `C2_SCARE_01`),
  //    TimelineSyncComparator (`E2` + `E4` + `C2_SCARE_02`), SourceDiffTracer (`E6`)
  await openStudyObject(page, 'OBJ_04');

  // Optional life-context apps (`planner` & `mail`) remain non-gating (`0/6`)
  const plannerApp = page.getByTestId('case02-app-planner');
  if (await plannerApp.isVisible()) {
    await plannerApp.click();
    await expect.poll(() => clueCountText(page)).toContain('0/6');
  }

  const browserApp = page.getByTestId('case02-app-browser');
  if (await browserApp.isVisible()) {
    await browserApp.click();
  }
  await expect(page.getByTestId('simulated-dossier-badge').first()).toBeVisible();
  await page.getByTestId('case02-e1-inspect-tab').click();

  const devToolsPane = page.getByTestId('case02-devtools-pane');
  if (!(await devToolsPane.isVisible())) {
    await page.getByTestId('case02-devtools-toggle').click();
    await expect(devToolsPane).toBeVisible();
  }
  await page.getByTestId('case02-dom-flag-origin').click();
  await expect(page.getByTestId('layer-canvas')).toHaveAttribute('data-last-scare', 'C2_SCARE_01');
  await page.getByTestId('case02-dom-flag-trap').click();
  await expect.poll(() => clueCountText(page)).toContain('1/6');

  // Tab 2: Bookmarked Official OS Support Guide (`E2` half #1)
  const checkGuide = page.getByTestId('case02-e2-check-guide');
  if (!(await checkGuide.isVisible())) {
    await page
      .locator(
        '[data-testid="case02-browser-tab-guide"], [data-testid="case02-browser-tab-2"], [data-testid="case02-computer-tab-2"]',
      )
      .first()
      .click();
  }
  await expect(checkGuide).toBeVisible();
  await checkGuide.click();

  // Comparator app: OS Event Viewer (`E2`) + 19:22:08 Privacy Curtain Session Audit (`E4` + `C2_SCARE_02`)
  await page.getByTestId('case02-app-comparator').click();
  await page.getByTestId('case02-e2-check-security').click();
  await expect.poll(() => clueCountText(page)).toContain('2/6');

  await page.getByTestId('case02-e4-inspect-session').click();
  await expect.poll(() => clueCountText(page)).toContain('3/6');
  await expect(page.getByTestId('layer-canvas')).toHaveAttribute('data-last-scare', 'C2_SCARE_02');

  // Tracer app: Shared `"According to the announcement…"` clause + dissolved LLC (`E6`)
  await page.getByTestId('case02-app-tracer').click();
  await page.getByTestId('case02-e6-trace-articles').click();
  await page.getByTestId('case02-e6-check-business').click();
  await expect.poll(() => clueCountText(page)).toContain('4/6');
  await closeStudyOverlayByX(page);

  // 3. OBJ_01 Spiral Planner + OBJ_05 Smartphone CrossMatchWidget -> `E3` + `C2_SCARE_03`
  await openStudyObject(page, 'OBJ_01');
  await expect(page.getByTestId('overlay-layer')).toContainText('Daniel — Westbridge Support');
  await page.getByTestId('case02-obj01-check').click();
  await closeStudyOverlayByX(page);

  await openStudyObject(page, 'OBJ_05');
  const checkCall = page.getByTestId('case02-obj05-check-call');
  if (!(await checkCall.isVisible())) {
    const recentsBtn = page.getByTestId('case02-phone-app-recents');
    if (await recentsBtn.isVisible()) {
      await recentsBtn.click();
    }
  }
  await expect(checkCall).toBeVisible();
  await checkCall.click();
  await expect.poll(() => clueCountText(page)).toContain('5/6');
  await expect(page.getByTestId('layer-canvas')).toHaveAttribute('data-last-scare', 'C2_SCARE_03');
  await closeStudyOverlayByX(page);

  // 4. OBJ_02 DocumentForensicsLighttable -> `$48,500` wires (`$24,000` + `$24,500`) -> `E5` + `C2_SCARE_04`
  await openStudyObject(page, 'OBJ_02');
  await expect(page.getByTestId('simulated-dossier-badge').first()).toBeVisible();
  await expect(page.getByTestId('overlay-layer')).toContainText('$48,500');
  await page.getByTestId('case02-obj02-verify').click();
  await expect.poll(() => clueCountText(page)).toContain('6/6');
  await expect(page.getByTestId('layer-canvas')).toHaveAttribute('data-last-scare', 'C2_SCARE_04');
  await closeStudyOverlayByX(page);

  // 5. `Tab` opens `Case02Journal` listing `E1`..`E6` and `Tab` closes it cleanly
  await page.keyboard.press('Tab');
  await expectVirtualPointerLocked(page, false);
  const overlayLayer = page.getByTestId('overlay-layer');
  for (const id of ['E1', 'E2', 'E3', 'E4', 'E5', 'E6'] as const) {
    await expect(overlayLayer).toContainText(id);
  }
  await page.keyboard.press('Tab');
  await page.getByTestId('click-to-continue').click();
  await expectVirtualPointerLocked(page, true);

  // 6. Walk to West Wall Corkboard (`OBJ_06`) and press `KeyE` -> `ACT2` `Case02Board`
  await walkStudyTo(page, 'OBJ_06');
  await page.keyboard.press('KeyE');
  const board = page.getByTestId('case02-board');
  await expect(board).toBeVisible();
  await expectVirtualPointerLocked(page, false);

  // Trigger `H3 + SUPPORTED` non-punitive Echo Chamber callout + `C2_SCARE_05`
  await board.getByTestId('case02-hypothesis-H3').click();
  await board.getByTestId('case02-evidence-E5').click();
  await board.getByTestId('case02-evidence-E6').click();
  await board.getByTestId('case02-verdict-SUPPORTED').click();
  await board.getByTestId('case02-board-submit').click();

  const h3Callout = board.getByTestId('case02-h3-callout');
  await expect(h3Callout).toBeVisible();
  await expect(h3Callout).toContainText('According to the announcement');
  await expect(page.getByTestId('layer-canvas')).toHaveAttribute('data-last-scare', 'C2_SCARE_05');
  await expect(board.getByTestId('case02-board-evidence-counter')).toContainText('6/6');
  await h3Callout.getByTestId('case02-h3-dismiss').click();
  await expect(h3Callout).toHaveCount(0);

  // Test `H2` reversed chronology (`E4 -> E3`) feedback, then solve `19:14 -> 19:22` (`E3 -> E4`)
  await board.getByTestId('case02-hypothesis-H2').click();
  await board.getByTestId('case02-evidence-E3').click();
  await board.getByTestId('case02-evidence-E4').click();
  await board.getByTestId('case02-verdict-SUPPORTED').click();
  await board.getByTestId('case02-chronology-earlier').selectOption('E4');
  await board.getByTestId('case02-chronology-later').selectOption('E3');
  await board.getByTestId('case02-board-submit').click();
  await expect(board.getByTestId('case02-board-feedback')).toBeVisible();
  await expect(board.getByTestId('case02-hypothesis-H2')).not.toHaveAttribute('data-solved', 'true');

  await board.getByTestId('case02-chronology-earlier').selectOption('E3');
  await board.getByTestId('case02-chronology-later').selectOption('E4');
  await board.getByTestId('case02-board-submit').click();
  await expect(board.getByTestId('case02-hypothesis-H2')).toHaveAttribute('data-solved', 'true');

  // Solve `H1` (`REFUTED`) and `H3` (`INSUFFICIENT`)
  await board.getByTestId('case02-hypothesis-H1').click();
  await board.getByTestId('case02-evidence-E1').click();
  await board.getByTestId('case02-evidence-E2').click();
  await board.getByTestId('case02-verdict-REFUTED').click();
  await board.getByTestId('case02-board-submit').click();
  await expect(board.getByTestId('case02-hypothesis-H1')).toHaveAttribute('data-solved', 'true');

  await board.getByTestId('case02-hypothesis-H3').click();
  if ((await board.getByTestId('case02-evidence-E5').getAttribute('aria-pressed')) !== 'true') {
    await board.getByTestId('case02-evidence-E5').click();
  }
  if ((await board.getByTestId('case02-evidence-E6').getAttribute('aria-pressed')) !== 'true') {
    await board.getByTestId('case02-evidence-E6').click();
  }
  await board.getByTestId('case02-verdict-INSUFFICIENT').click();
  await board.getByTestId('case02-board-submit').click();
  await expect(board.getByTestId('case02-hypothesis-H3')).toHaveAttribute('data-solved', 'true');

  // Verify 5-step `Causal_Timeline` and trigger `[Reconstruct]` -> `ACT3_Handoff`
  await expect(board.getByTestId('case02-board-timeline')).toBeVisible();
  for (let step = 1; step <= 5; step += 1) {
    await expect(board.getByTestId(`case02-timeline-step-${step}`)).toBeVisible();
  }

  const reconstruct = board.getByTestId('case02-reconstruct');
  await expect(reconstruct).toBeVisible();
  await reconstruct.click();
  await expectCase02Act3Handoff(page);

  expectSameOrigin(network, baseURL);
});
