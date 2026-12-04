// VI and EN journeys (R25.2, R25.5, R27.6, R26.2, R27.8): the IR-M1 path played once per Language, with the Language
// chosen on the start menu. At each step the visible text is compared with the Locale_Text of that Language (imported
// from src/locales: the test reads the dictionaries, never the Engine_Store), and so is the `lang` attribute of the
// document. Over the OBJ_01 close-up the Language is then switched from the Pause_Menu to the other one: the close-up,
// the HUD and the Pause_Menu must re-render in it at once while the close-up stays open, the Camera does not move, the
// counter keeps its value and the keyboard focus stays on the control that was pressed (R25.2). Real Chromium, keyboard
// and mouse only.
import { expect, test, type Page } from '@playwright/test';
import { t, type UiLanguage } from '../../src/locales/ui';
import { holdKeyUntilStill, labelTarget } from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';

/** What to read from the page: an element's text, one of its attributes, or a page-level fact. */
type Spec = string | { sel: string; attr: string };
type Reading = Record<string, string | null>;

const CASE_ID = 'case_01_dem_xe_so';
const TESTID = (id: string): string => `[data-testid="${id}"]`;
const normalize = (text: string): string => text.replace(/\s+/g, ' ').trim();
const langAttr = (language: UiLanguage): string => language.toLowerCase();
const other = (language: UiLanguage): UiLanguage => (language === 'VI' ? 'EN' : 'VI');

/**
 * Read every spec in one call. The text is whitespace-normalized. `ready` lists selectors that must all be present
 * first: the wait runs in the page on animation frames, so a slow CI round trip cannot let a 3 s Clue_Notice expire
 * between the wait and the read. `@focus` is the `data-testid` of the focused element and `@lock` is whether the
 * document holds a Pointer Lock.
 */
async function read(page: Page, specs: Record<string, Spec>, ready: readonly string[] = []): Promise<Reading> {
  return page.evaluate(
    ({ specs: wanted, ready: required }) =>
      new Promise<Reading>((resolve) => {
        const t0 = performance.now();
        const attempt = () => {
          const missing = required.some((selector) => document.querySelector(selector) === null);
          if (missing && performance.now() - t0 < 10_000) {
            requestAnimationFrame(attempt);
            return;
          }
          const out: Reading = {};
          for (const [name, spec] of Object.entries(wanted)) {
            if (spec === '@focus') {
              out[name] = document.activeElement?.getAttribute('data-testid') ?? null;
            } else if (spec === '@lock') {
              out[name] = String(document.pointerLockElement !== null);
            } else {
              const selector = typeof spec === 'string' ? spec : spec.sel;
              const element = document.querySelector(selector);
              const raw =
                element === null ? null : typeof spec === 'string' ? element.textContent : element.getAttribute(spec.attr);
              out[name] = raw === null ? null : raw.replace(/\s+/g, ' ').trim();
            }
          }
          resolve(out);
        };
        attempt();
      }),
    { specs, ready },
  );
}

const LANG_ATTR: Spec = { sel: 'html', attr: 'lang' };

/** The settings controls (start menu and Pause_Menu): same labels in both places. */
function settingsSpecs(scope: string): Record<string, Spec> {
  return {
    [`${scope}.languageLabel`]: `${scope} .settings-label`,
    [`${scope}.languageVI`]: `${scope} ${TESTID('settings-language-VI')}`,
    [`${scope}.languageEN`]: `${scope} ${TESTID('settings-language-EN')}`,
    [`${scope}.reduceEffects`]: `${scope} ${TESTID('settings-reduce-effects')}`,
  };
}
function settingsExpected(scope: string, language: UiLanguage): Reading {
  return {
    [`${scope}.languageLabel`]: normalize(t(language, 'ui.settings.language')),
    [`${scope}.languageVI`]: normalize(t(language, 'ui.settings.language.VI')),
    [`${scope}.languageEN`]: normalize(t(language, 'ui.settings.language.EN')),
    [`${scope}.reduceEffects`]: normalize(t(language, 'ui.settings.reduceEffects')),
  };
}

/** The HUD text that always shows in the Room, with the counter at `found`/7. */
const HUD_SPECS: Record<string, Spec> = {
  hudCaseTitle: `${TESTID('hud')} .hud-case-title`,
  hudLocation: `${TESTID('hud')} .hud-location`,
  hudCounter: TESTID('clue-counter'),
  hudClock: TESTID('hud-clock'),
  hudBottomBar: TESTID('hud-bottom-bar'),
  hudPause: TESTID('hud-pause'),
  hudPauseLabel: { sel: TESTID('hud-pause'), attr: 'aria-label' },
};
function hudExpected(language: UiLanguage, found: number): Reading {
  return {
    hudCaseTitle: normalize(t(language, `case.${CASE_ID}.title`)),
    hudLocation: normalize(t(language, 'hud.location')),
    hudCounter: normalize(t(language, 'hud.clueCounter', { found, total: 7 })),
    hudClock: normalize(t(language, 'clock.present')),
    hudBottomBar: normalize(
      [t(language, 'ui.hud.bar.notebook'), t(language, 'ui.hud.bar.board'), t(language, 'ui.hud.bar.hints')].join(' | '),
    ),
    hudPause: normalize(t(language, 'ui.hud.pause')),
    hudPauseLabel: normalize(t(language, 'ui.hud.pause.label')),
  };
}

/** The OBJ_01 close-up text. */
const CLOSEUP_SPECS: Record<string, Spec> = {
  closeupHeading: `${TESTID('obj01-closeup')} h2`,
  closeupLabel: { sel: TESTID('obj01-closeup'), attr: 'aria-label' },
  closeupClose: { sel: `${TESTID('obj01-closeup')} button.close`, attr: 'aria-label' },
  passbookTitle: `${TESTID('obj01-closeup')} .passbook h3`,
  passbookSettlement: '[data-evidence="passbook-settlement"]',
  notebookTitle: `${TESTID('obj01-closeup')} .notebook h3`,
  entry1: '[data-evidence="notebook-entry-1"]',
  entry2: '[data-evidence="notebook-entry-2"]',
  entry3: '[data-evidence="notebook-entry-3"]',
  stickyPin: '[data-evidence="sticky-pin"]',
  stickyNote: '[data-evidence="sticky-note"]',
};
function closeupExpected(language: UiLanguage): Reading {
  const entry = (n: 1 | 2 | 3): string =>
    normalize(`${t(language, `ui.obj01.notebook.entry${n}.date`)} ${t(language, `ui.obj01.notebook.entry${n}.text`)}`);
  return {
    closeupHeading: normalize(t(language, 'ui.obj01.heading')),
    closeupLabel: normalize(t(language, 'ui.obj01.heading')),
    closeupClose: normalize(t(language, 'ui.overlay.close')),
    passbookTitle: normalize(t(language, 'ui.obj01.passbook.title')),
    passbookSettlement: normalize(t(language, 'ui.obj01.passbook.settlement')),
    notebookTitle: normalize(t(language, 'ui.obj01.notebook.title')),
    entry1: entry(1),
    entry2: entry(2),
    entry3: entry(3),
    stickyPin: normalize(t(language, 'ui.obj01.sticky.pin')),
    stickyNote: normalize(t(language, 'ui.obj01.sticky.note')),
  };
}

/** The Pause_Menu text. */
const PAUSE_SPECS: Record<string, Spec> = {
  pauseTitle: `${TESTID('pause-menu')} h2`,
  pauseLabel: { sel: TESTID('pause-menu'), attr: 'aria-label' },
  pauseClose: { sel: TESTID('pause-close'), attr: 'aria-label' },
  pauseRestart: TESTID('pause-restart'),
  pauseResume: TESTID('pause-resume'),
  ...settingsSpecs(TESTID('pause-menu')),
};
function pauseExpected(language: UiLanguage): Reading {
  return {
    pauseTitle: normalize(t(language, 'ui.pause.title')),
    pauseLabel: normalize(t(language, 'ui.pause.title')),
    pauseClose: normalize(t(language, 'ui.overlay.close')),
    pauseRestart: normalize(t(language, 'ui.pause.restart')),
    pauseResume: normalize(t(language, 'ui.pause.resume')),
    ...settingsExpected(TESTID('pause-menu'), language),
  };
}

/** The HUD Stage texts of every stage in `language`: the Stage shown after a clue is one of them. */
function stageTexts(language: UiLanguage, part: 'objective' | 'question'): string[] {
  return ['arrival', 'phoneLocked', 'loanNote', 'connect', 'allClues', 'reconstruct'].map((stage) =>
    normalize(t(language, `hud.stage.${stage}.${part}`)),
  );
}

/** Pick the keys of `expected` out of `actual`, so a failed comparison prints only what was compared. */
function only(actual: Reading, expected: Reading): Reading {
  return Object.fromEntries(Object.keys(expected).map((key) => [key, actual[key] ?? null]));
}

async function journey(page: Page, baseURL: string | undefined, language: UiLanguage): Promise<void> {
  const next = other(language);
  const network = recordNetwork(page);

  // START_MENU: choose the Language with its button, the way a Player does.
  await page.goto('/');
  await expect(page.getByTestId('start-menu')).toBeVisible();
  await page.getByTestId(`settings-language-${language}`).click();
  const start = await read(page, {
    lang: LANG_ATTR,
    startButton: `${TESTID('start-menu')} button.primary`,
    pressed: { sel: TESTID(`settings-language-${language}`), attr: 'aria-pressed' },
    ...settingsSpecs(TESTID('start-menu')),
  });
  expect(start, `START_MENU in ${language}`).toEqual({
    lang: langAttr(language),
    startButton: normalize(t(language, 'ui.start.button')),
    pressed: 'true',
    ...settingsExpected(TESTID('start-menu'), language),
  });
  await page.getByTestId('start-menu').locator('button.primary').click();

  // CASE_SELECT: heading, the Case #01 entry with its title and status.
  await expect(page.getByTestId('case-select')).toBeVisible();
  const select = await read(page, {
    lang: LANG_ATTR,
    heading: `${TESTID('case-select')} h1`,
    title: `[data-case-id="${CASE_ID}"] .case-title`,
    status: `[data-case-id="${CASE_ID}"] .case-status`,
  });
  expect(select, `CASE_SELECT in ${language}`).toEqual({
    lang: langAttr(language),
    heading: normalize(t(language, 'ui.caseSelect.heading')),
    title: normalize(t(language, `case.${CASE_ID}.title`)),
    status: normalize(t(language, 'ui.caseSelect.status.UNLOCKED')),
  });
  await page.locator(`[data-case-id="${CASE_ID}"]`).click();

  // CASE_BRIEFING: the call, the caller and Minh's dialogue.
  await expect(page.getByTestId('case-briefing')).toBeVisible();
  const briefing = await read(page, {
    lang: LANG_ATTR,
    heading: `${TESTID('case-briefing')} h1`,
    section: { sel: `${TESTID('case-briefing')} section`, attr: 'aria-label' },
    caller: `${TESTID('case-briefing')} .briefing-caller strong`,
    callerRole: `${TESTID('case-briefing')} .briefing-caller span`,
    dialogue: '[data-evidence="briefing-dialogue"]',
    accept: `${TESTID('case-briefing')} button.primary`,
  });
  expect(briefing, `CASE_BRIEFING in ${language}`).toEqual({
    lang: langAttr(language),
    heading: normalize(t(language, 'ui.briefing.heading')),
    section: normalize(t(language, 'ui.briefing.caller')),
    caller: normalize(t(language, 'ui.briefing.caller')),
    callerRole: normalize(t(language, 'ui.briefing.callerRole')),
    dialogue: normalize(t(language, 'ui.briefing.dialogue')),
    accept: normalize(t(language, 'ui.briefing.accept')),
  });
  await page.getByTestId('case-briefing').getByRole('button').click();

  // The Room before the lock: Click_To_Continue and the HUD with its Stage.
  await expect(page.getByTestId('click-to-continue')).toBeVisible();
  const room = await read(page, {
    lang: LANG_ATTR,
    clickToContinue: TESTID('click-to-continue'),
    objective: TESTID('hud-objective'),
    question: TESTID('hud-question'),
    ...HUD_SPECS,
  });
  expect(room, `ROOM in ${language}`).toEqual({
    lang: langAttr(language),
    clickToContinue: normalize(t(language, 'ui.hud.clickToContinue')),
    objective: normalize(t(language, 'hud.stage.arrival.objective')),
    question: normalize(t(language, 'hud.stage.arrival.question')),
    ...hudExpected(language, 0),
  });
  await page.getByTestId('click-to-continue').click();
  await expect(page.getByTestId('crosshair')).toBeVisible();

  // Hold W to the Desk: the Label_Bar names OBJ_01 in this Language.
  await holdKeyUntilStill(page, 'KeyW');
  await expect.poll(() => labelTarget(page)).toBe('OBJ_01');
  const label = await read(page, { label: TESTID('label-bar') });
  expect(label, `Label_Bar in ${language}`).toEqual({
    label: normalize(`[${t(language, 'ui.label.OBJ_01.name')} • E: ${t(language, 'ui.label.OBJ_01.action')}]`),
  });

  // E: the close-up and the one Clue_Notice (read together, the notice lasts 3 s).
  await page.keyboard.press('KeyE');
  const opened = await read(
    page,
    {
      lang: LANG_ATTR,
      notice: TESTID('clue-notice'),
      noticeClue: { sel: TESTID('clue-notice'), attr: 'data-clue' },
      lock: '@lock',
      objective: TESTID('hud-objective'),
      question: TESTID('hud-question'),
      ...CLOSEUP_SPECS,
      ...HUD_SPECS,
    },
    [TESTID('obj01-closeup'), TESTID('clue-notice')],
  );
  expect(opened.noticeClue, 'the Clue_Notice is for CLUE_01').toBe('CLUE_01');
  const expectedOpened: Reading = {
    lang: langAttr(language),
    notice: normalize(t(language, 'ui.hud.clueNotice', { title: t(language, 'clue.CLUE_01.title') })),
    noticeClue: 'CLUE_01',
    lock: 'false',
    ...closeupExpected(language),
    ...hudExpected(language, 1),
  };
  expect(only(opened, expectedOpened), `OBJ_01 close-up in ${language}`).toEqual(expectedOpened);
  expect(stageTexts(language, 'objective'), 'the Stage objective is in the current Language').toContain(opened.objective);
  expect(stageTexts(language, 'question'), 'the Stage question is in the current Language').toContain(opened.question);

  // R25.2: the Pause button opens the Pause_Menu over the close-up (the HUD's top band stays uncovered).
  const cameraSpec: Spec = { sel: TESTID('layer-canvas'), attr: 'data-camera' };
  await page.getByTestId('hud-pause').click();
  const paused = await read(
    page,
    { lang: LANG_ATTR, camera: cameraSpec, focus: '@focus', ...PAUSE_SPECS, ...CLOSEUP_SPECS },
    [TESTID('pause-menu')],
  );
  const expectedPaused: Reading = { lang: langAttr(language), ...pauseExpected(language), ...closeupExpected(language) };
  expect(only(paused, expectedPaused), `Pause_Menu over the close-up in ${language}`).toEqual(expectedPaused);

  // Switch Language from the Pause_Menu: everything visible follows at once, nothing else changes.
  const switchButton = page.getByTestId('pause-menu').getByTestId(`settings-language-${next}`);
  await switchButton.click();
  const switched = await read(
    page,
    {
      lang: LANG_ATTR,
      camera: cameraSpec,
      focus: '@focus',
      lock: '@lock',
      closeup: TESTID('obj01-closeup'),
      pressed: { sel: `${TESTID('pause-menu')} ${TESTID(`settings-language-${next}`)}`, attr: 'aria-pressed' },
      ...PAUSE_SPECS,
      ...CLOSEUP_SPECS,
      ...HUD_SPECS,
    },
    [TESTID('obj01-closeup')],
  );
  const expectedSwitched: Reading = {
    lang: langAttr(next),
    pressed: 'true',
    ...pauseExpected(next),
    ...closeupExpected(next),
    ...hudExpected(next, 1),
  };
  expect(only(switched, expectedSwitched), `after switching ${language} to ${next} in the Pause_Menu`).toEqual(expectedSwitched);
  expect(switched.closeup, 'the close-up stays open').not.toBeNull();
  expect(switched.camera, 'the Camera does not move').toBe(paused.camera);
  expect(switched.lock, 'no Pointer Lock is taken by the switch').toBe('false');
  expect(switched.focus, 'keyboard focus stays on the pressed language button').toBe(`settings-language-${next}`);
  await expect(page.getByTestId('obj01-closeup')).toBeVisible();

  // Resume closes only the Pause_Menu: the close-up stays open, now in the new Language.
  await page.getByTestId('pause-resume').click();
  await expect(page.getByTestId('pause-menu')).toHaveCount(0);
  await expect(page.getByTestId('obj01-closeup')).toBeVisible();
  // Esc closes the close-up; Click_To_Continue is shown in the new Language.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('obj01-closeup')).toBeHidden();
  const closed = await read(page, { lang: LANG_ATTR, clickToContinue: TESTID('click-to-continue'), ...HUD_SPECS }, [
    TESTID('click-to-continue'),
  ]);
  const expectedClosed: Reading = {
    lang: langAttr(next),
    clickToContinue: normalize(t(next, 'ui.hud.clickToContinue')),
    ...hudExpected(next, 1),
  };
  expect(only(closed, expectedClosed), `Room after the close-up in ${next}`).toEqual(expectedClosed);

  // R26.2, R27.8: nothing left the Static_Build's origin.
  expectSameOrigin(network, baseURL);
}

for (const language of ['VI', 'EN'] as const) {
  test(`the first path in ${language}: text matches the Locale_Text, and the Pause_Menu switches the close-up to ${other(language)}`, async ({
    page,
    baseURL,
  }) => {
    // Margin, not a fix: CI renders WebGL in software, so each Playwright call takes 500-800 ms there.
    test.slow();
    await journey(page, baseURL, language);
  });
}
