// Headless Bilingual (`EN`/`VI`), `Reduce_Effects`, `data-compact` HUD, and WCAG
// `1280x720` / `1920x1080` Readability E2E Suite (`case-02-investigation-study/12.4`;
// R15.5, R15.6, R16.1-R16.5, R17.1, R17.6).
// Installs `installVirtualPointerLock(page)` BEFORE `page.goto('/')` on `--project=chromium-headless`.
import { expect, test, type Page } from '@playwright/test';
import {
  closeStudyOverlayByX,
  openStudyObject,
  playCase02ToStudy,
} from './helpers/case02Journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';
import {
  expectVirtualPointerLocked,
  installVirtualPointerLock,
} from './helpers/virtualPointerLock';

test.describe.configure({ mode: 'parallel' });

const SMALL_VP = { width: 1280, height: 720 } as const;
const LARGE_VP = { width: 1920, height: 1080 } as const;
const MIN_FONT_PX = 16;
const MIN_CONTRAST = 4.5;

type EvidenceAuditInput = {
  readonly minFontPx: number;
  readonly minContrast: number;
};

type EvidenceAuditResult = {
  readonly viewport: { readonly width: number; readonly height: number };
  readonly checked: readonly string[];
  readonly violations: readonly string[];
  readonly worst: { readonly fontPx: number; readonly contrast: number };
};

/**
 * In-page WCAG & DOM stacking audit across visible `[data-evidence]` nodes:
 * - DOM text (never inside `<svg>`, `<canvas>`, or `<img>`);
 * - Effective rendered `fontSize >= 16 CSS px`;
 * - Effective WCAG 2.1 contrast ratio `>= 4.5:1` across composited backdrops;
 * - Zero painting overlay/effect elements covering `[data-evidence]` text rects.
 */
function auditCase02Evidence(input: EvidenceAuditInput): EvidenceAuditResult {
  type Rgb = { r: number; g: number; b: number };
  type Rgba = Rgb & { a: number };

  const violations: string[] = [];
  const checked: string[] = [];
  const worst = { fontPx: Number.POSITIVE_INFINITY, contrast: Number.POSITIVE_INFINITY };

  const parseColor = (value: string): Rgba | null => {
    const match = /^rgba?\((.*)\)$/.exec(value.trim());
    if (match === null) return null;
    const nums = (match[1] ?? '')
      .split(/[\s,/]+/)
      .filter((part) => part !== '')
      .map(Number);
    if (nums.length < 3 || nums.some((n) => Number.isNaN(n))) return null;
    return { r: nums[0]!, g: nums[1]!, b: nums[2]!, a: nums.length > 3 ? nums[3]! : 1 };
  };

  const describeEl = (el: Element): string => {
    const tid = el.getAttribute('data-testid');
    const cls =
      typeof el.className === 'string' && el.className !== '' ? ` class="${el.className}"` : '';
    return `<${el.tagName.toLowerCase()}${tid === null ? '' : ` data-testid="${tid}"`}${cls}>`;
  };

  const effectiveOpacity = (el: Element): number => {
    let prod = 1;
    for (let node: Element | null = el; node !== null; node = node.parentElement) {
      prod *= Number(getComputedStyle(node).opacity);
    }
    return prod;
  };

  const effectiveScale = (el: Element): number => {
    let scale = 1;
    for (let node: Element | null = el; node !== null; node = node.parentElement) {
      const transform = getComputedStyle(node).transform;
      if (transform === 'none' || transform === '') continue;
      const match = /^matrix(3d)?\((.*)\)$/.exec(transform);
      if (match === null) return Number.NaN;
      const v = (match[2] ?? '').split(',').map(Number);
      const [a, b, c, d] =
        match[1] === undefined ? [v[0]!, v[1]!, v[2]!, v[3]!] : [v[0]!, v[1]!, v[4]!, v[5]!];
      scale *= Math.min(Math.hypot(a, b), Math.hypot(c, d));
    }
    return scale;
  };

  const toLinear = (channel: number): number => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };

  const luminance = (c: Rgb): number =>
    0.2126 * toLinear(c.r) + 0.7152 * toLinear(c.g) + 0.0722 * toLinear(c.b);

  const contrastRatio = (x: Rgb, y: Rgb): number => {
    const hi = Math.max(luminance(x), luminance(y));
    const lo = Math.min(luminance(x), luminance(y));
    return (hi + 0.05) / (lo + 0.05);
  };

  const compose = (top: readonly Rgba[], below: readonly Rgb[]): Rgb[] => {
    const out: Rgb[] = [];
    for (const t of top) {
      for (const b of below) {
        out.push({
          r: t.r * t.a + b.r * (1 - t.a),
          g: t.g * t.a + b.g * (1 - t.a),
          b: t.b * t.a + b.b * (1 - t.a),
        });
      }
    }
    return out;
  };

  const unknownBackdrop = document.querySelector('canvas') !== null;

  const resolveBackdrops = (el: Element): { set: Rgb[]; error: string | null } => {
    const chain: Element[] = [];
    for (let node: Element | null = el; node !== null; node = node.parentElement) chain.push(node);
    chain.reverse();
    let set: Rgb[] = unknownBackdrop
      ? [
          { r: 0, g: 0, b: 0 },
          { r: 255, g: 255, b: 255 },
        ]
      : [{ r: 255, g: 255, b: 255 }];
    for (const node of chain) {
      if (unknownBackdrop && (node === document.body || node === document.documentElement)) {
        continue;
      }
      const cs = getComputedStyle(node);
      const opacity = effectiveOpacity(node);
      const color = parseColor(cs.backgroundColor);
      if (color === null) {
        return {
          set,
          error: `background-color "${cs.backgroundColor}" of ${describeEl(node)} is not readable`,
        };
      }
      if (color.a > 0) set = compose([{ ...color, a: color.a * opacity }], set);
      const image = cs.backgroundImage;
      if (image !== 'none') {
        if (!image.includes('gradient(')) {
          return {
            set,
            error: `background image of ${describeEl(node)} cannot be resolved: ${image}`,
          };
        }
        const stops = (image.match(/rgba?\([^)]*\)/g) ?? []).map(parseColor);
        if (stops.length === 0 || stops.some((stop) => stop === null)) {
          return {
            set,
            error: `gradient stops of ${describeEl(node)} are not readable: ${image}`,
          };
        }
        set = compose(
          stops.map((stop) => ({ ...stop!, a: stop!.a * opacity })),
          set,
        );
      }
      if (set.length > 64) set = set.slice(0, 64);
    }
    return { set, error: null };
  };

  const paints = (el: Element): boolean => {
    if (el instanceof SVGElement) return true;
    if (['IMG', 'CANVAS', 'VIDEO', 'PICTURE', 'OBJECT', 'EMBED', 'IFRAME'].includes(el.tagName)) {
      return true;
    }
    const cs = getComputedStyle(el);
    if (cs.visibility !== 'visible' || Number(cs.opacity) === 0) return false;
    const bg = parseColor(cs.backgroundColor);
    if (bg === null || bg.a > 0) return true;
    if (cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || cs.filter !== 'none') {
      return true;
    }
    const backdrop = cs.getPropertyValue('backdrop-filter');
    if (backdrop !== '' && backdrop !== 'none') return true;
    return Array.from(el.childNodes).some(
      (child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? '').trim() !== '',
    );
  };

  const coveringAt = (target: Element, x: number, y: number): string => {
    const stack = document.elementsFromPoint(x, y);
    const index = stack.findIndex((el) => target.contains(el));
    if (index < 0) {
      return `is not on top at (${Math.round(x)}, ${Math.round(y)}): ${
        stack.slice(0, 3).map(describeEl).join(' > ') || 'outside viewport'
      }`;
    }
    const above = stack.slice(0, index).filter(paints);
    return above.length === 0
      ? ''
      : `is covered at (${Math.round(x)}, ${Math.round(y)}) by ${above.map(describeEl).join(' > ')}`;
  };

  const isDisplayed = (el: Element): boolean => {
    for (let node: Element | null = el; node !== null; node = node.parentElement) {
      const cs = getComputedStyle(node);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    }
    return true;
  };

  const forcePointerEvents = document.createElement('style');
  forcePointerEvents.textContent = '*, *::before, *::after { pointer-events: auto !important; }';
  document.head.appendChild(forcePointerEvents);
  try {
    for (const element of Array.from(document.querySelectorAll('[data-evidence]'))) {
      if (!isDisplayed(element)) continue;
      const id = element.getAttribute('data-evidence') ?? '';
      checked.push(id);
      const where = `[data-evidence="${id}"]`;

      if (
        element.closest('svg, canvas') !== null ||
        ['IMG', 'CANVAS', 'VIDEO', 'PICTURE', 'OBJECT', 'EMBED', 'IFRAME'].includes(element.tagName)
      ) {
        violations.push(`${where} is not DOM text (${element.tagName.toLowerCase()})`);
        continue;
      }

      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const texts: Text[] = [];
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        if ((node.textContent ?? '').trim() !== '') texts.push(node as Text);
      }
      if (texts.length === 0) {
        violations.push(`${where} has no rendered text node`);
        continue;
      }

      element.scrollIntoView({ block: 'center' });
      const owners = new Set<Element>();
      for (const text of texts) {
        if (text.parentElement !== null) owners.add(text.parentElement);
      }

      for (const owner of owners) {
        const cs = getComputedStyle(owner);
        const opacity = effectiveOpacity(owner);
        if (cs.display === 'none' || cs.visibility !== 'visible' || !(opacity > 0)) {
          violations.push(`${where} text is not visible`);
          continue;
        }
        const fontPx = parseFloat(cs.fontSize) * effectiveScale(owner);
        worst.fontPx = Math.min(worst.fontPx, fontPx);
        if (!(fontPx >= input.minFontPx - 0.01)) {
          violations.push(`${where} text is ${fontPx.toFixed(2)}px (< ${input.minFontPx}px)`);
        }

        const fill =
          parseColor(cs.getPropertyValue('-webkit-text-fill-color')) ?? parseColor(cs.color);
        const backdrops = resolveBackdrops(owner);
        if (fill === null) {
          violations.push(`${where} text color "${cs.color}" is not parseable`);
        } else if (backdrops.error !== null) {
          violations.push(`${where} ${backdrops.error}`);
        } else {
          const alpha = fill.a * opacity;
          let lowest = Number.POSITIVE_INFINITY;
          for (const backdrop of backdrops.set) {
            const [composited] = compose([{ ...fill, a: alpha }], [backdrop]);
            lowest = Math.min(lowest, contrastRatio(composited!, backdrop));
          }
          worst.contrast = Math.min(worst.contrast, lowest);
          if (!(lowest >= input.minContrast)) {
            violations.push(
              `${where} contrast is ${lowest.toFixed(2)}:1 (< ${input.minContrast}:1 on ${describeEl(owner)})`,
            );
          }
        }
      }

      for (const text of texts) {
        const range = document.createRange();
        range.selectNodeContents(text);
        for (const rect of Array.from(range.getClientRects())) {
          if (rect.width < 1 || rect.height < 1) continue;
          const midY = rect.top + rect.height / 2;
          if (midY < 2 || midY > window.innerHeight - 2) continue;
          for (const frac of [0.15, 0.5, 0.85]) {
            const x = rect.left + rect.width * frac;
            if (x < 2 || x > window.innerWidth - 2) continue;
            const problem = coveringAt(element, x, midY);
            if (problem !== '') violations.push(`${where} ${problem}`);
          }
        }
      }
    }
  } finally {
    forcePointerEvents.remove();
  }

  return {
    viewport: { width: window.innerWidth, height: window.innerHeight },
    checked,
    violations: Array.from(new Set(violations)),
    worst,
  };
}

async function auditScreenAtBothViewports(page: Page, label: string): Promise<void> {
  for (const vp of [SMALL_VP, LARGE_VP]) {
    if (page.viewportSize()?.width !== vp.width) {
      await page.setViewportSize(vp);
    }
    const result = await page.evaluate(auditCase02Evidence, {
      minFontPx: MIN_FONT_PX,
      minContrast: MIN_CONTRAST,
    });
    const ctx = `${label} @ ${vp.width}x${vp.height}`;
    expect(result.viewport, `${ctx} viewport`).toEqual(vp);
    expect(result.checked.length, `${ctx} has [data-evidence] elements`).toBeGreaterThan(0);
    expect(
      result.violations,
      `${ctx} WCAG readability violations (worst=${JSON.stringify(result.worst)})`,
    ).toEqual([]);
  }
  if (page.viewportSize()?.width !== SMALL_VP.width) {
    await page.setViewportSize(SMALL_VP);
  }
}

async function switchLanguageOverOverlay(page: Page, lang: 'EN' | 'VI'): Promise<void> {
  await page.getByTestId('hud-pause').click();
  const pauseMenu = page.getByTestId('pause-menu');
  await expect(pauseMenu).toBeVisible();
  const langBtn = pauseMenu.getByTestId(`settings-language-${lang}`);
  await langBtn.click();
  await expect(langBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', lang.toLowerCase());
  await pauseMenu.getByTestId('pause-resume').click();
  await expect(pauseMenu).toHaveCount(0);
}

test('Case #02 Readability: EN/VI parity, data-compact HUD, Simulated_Dossier_Badge, and >= 16px / >= 4.5:1 WCAG across 720p & 1080p', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(600_000);
  await installVirtualPointerLock(page);
  const network = recordNetwork(page);

  // 1. Briefing readability in EN & VI
  await page.goto('/');
  await expect(page.getByTestId('start-menu')).toBeVisible();
  await page.getByTestId('settings-language-EN').click();
  await page.getByTestId('start-menu').locator('button.primary').click();
  await page.locator('[data-case-id="case_02"]').click();
  await expect(page.getByTestId('case02-briefing')).toBeVisible();
  await auditScreenAtBothViewports(page, 'Case02Briefing (EN)');

  await page.getByTestId('case02-briefing-accept').click();
  const clickToContinue = page.getByTestId('click-to-continue');
  await expect(clickToContinue).toBeVisible({ timeout: 15_000 });
  await clickToContinue.click();
  await expectVirtualPointerLocked(page, true);
  await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'false');

  // 2. OBJ_01 Spiral Planner (`EN` & `VI`, `data-compact="true"`)
  await openStudyObject(page, 'OBJ_01');
  await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'true');
  await auditScreenAtBothViewports(page, 'OBJ_01 NotebookCloseup (EN)');
  await switchLanguageOverOverlay(page, 'VI');
  await auditScreenAtBothViewports(page, 'OBJ_01 NotebookCloseup (VI)');
  await switchLanguageOverOverlay(page, 'EN');
  await closeStudyOverlayByX(page);
  await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'false');

  // 3. OBJ_02 Lighttable (`Simulated_Dossier_Badge` + `EN`/`VI`)
  await openStudyObject(page, 'OBJ_02');
  await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'true');
  await expect(page.getByTestId('simulated-dossier-badge').first()).toContainText(
    'Simulated dossier material',
  );
  await auditScreenAtBothViewports(page, 'OBJ_02 Lighttable (EN)');
  await switchLanguageOverOverlay(page, 'VI');
  await expect(page.getByTestId('simulated-dossier-badge').first()).toContainText(
    'Tư liệu mô phỏng',
  );
  await auditScreenAtBothViewports(page, 'OBJ_02 Lighttable (VI)');
  await switchLanguageOverOverlay(page, 'EN');
  await closeStudyOverlayByX(page);

  // 4. OBJ_03 Mantel Keepsakes (`EN` & `VI`)
  await openStudyObject(page, 'OBJ_03');
  await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'true');
  await auditScreenAtBothViewports(page, 'OBJ_03 MantelKeepsakeOverlay (EN)');
  await switchLanguageOverOverlay(page, 'VI');
  await auditScreenAtBothViewports(page, 'OBJ_03 MantelKeepsakeOverlay (VI)');
  await switchLanguageOverOverlay(page, 'EN');
  await closeStudyOverlayByX(page);

  // 5. OBJ_04 Desktop Forensic Tools (`Browser`, `Comparator` post-`C2_SCARE_02`, `Tracer`)
  await openStudyObject(page, 'OBJ_04');
  await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'true');
  const browserApp = page.getByTestId('case02-app-browser');
  if (await browserApp.isVisible()) {
    await browserApp.click();
  }
  await expect(page.getByTestId('simulated-dossier-badge').first()).toBeVisible();
  await auditScreenAtBothViewports(page, 'OBJ_04 BrowserDevToolsInspector (EN)');

  await page.getByTestId('case02-app-comparator').click();
  await page.getByTestId('case02-e4-inspect-session').click();
  await auditScreenAtBothViewports(page, 'OBJ_04 TimelineSyncComparator (EN)');
  await switchLanguageOverOverlay(page, 'VI');
  await auditScreenAtBothViewports(page, 'OBJ_04 TimelineSyncComparator (VI)');
  await switchLanguageOverOverlay(page, 'EN');

  await page.getByTestId('case02-app-tracer').click();
  await auditScreenAtBothViewports(page, 'OBJ_04 SourceDiffTracer (EN)');
  await closeStudyOverlayByX(page);

  // 6. OBJ_05 Portrait Phone (`EN` & `VI`) + ACT2 `Case02Board` `data-compact="true"`
  await openStudyObject(page, 'OBJ_05');
  await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'true');
  const recentsApp = page.getByTestId('case02-phone-app-recents');
  if (await recentsApp.isVisible()) {
    await recentsApp.click();
  }
  await auditScreenAtBothViewports(page, 'OBJ_05 MargaretPhone Recents (EN)');
  await switchLanguageOverOverlay(page, 'VI');
  await auditScreenAtBothViewports(page, 'OBJ_05 MargaretPhone Recents (VI)');
  await switchLanguageOverOverlay(page, 'EN');
  await closeStudyOverlayByX(page);

  await page.keyboard.press('KeyQ');
  await expect(page.getByTestId('case02-board')).toBeVisible();
  await expect(page.getByTestId('hud-top-left')).toHaveAttribute('data-compact', 'true');

  expectSameOrigin(network, baseURL);
});

test('Case #02 Reduce_Effects Scare Parity: C2_SCARE_01 and C2_SCARE_04 fire cleanly under reduceEffects=true with full readability', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(480_000);
  await installVirtualPointerLock(page);
  const network = recordNetwork(page);

  await playCase02ToStudy(page, { language: 'EN', reduceEffects: true });

  // Trigger `C2_SCARE_01` in `BrowserDevToolsInspector`
  await openStudyObject(page, 'OBJ_04');
  const browserApp = page.getByTestId('case02-app-browser');
  if (await browserApp.isVisible()) {
    await browserApp.click();
  }
  if (!(await page.getByTestId('case02-devtools-pane').isVisible())) {
    await page.getByTestId('case02-devtools-toggle').click();
  }
  await page.getByTestId('case02-dom-flag-origin').click();
  await expect(page.getByTestId('layer-canvas')).toHaveAttribute('data-last-scare', 'C2_SCARE_01');
  await auditScreenAtBothViewports(page, 'OBJ_04 Reduce_Effects C2_SCARE_01');
  await closeStudyOverlayByX(page);

  // Trigger `C2_SCARE_04` in `DocumentForensicsLighttable` (`OBJ_02`)
  await openStudyObject(page, 'OBJ_02');
  await page.getByTestId('case02-obj02-verify').click();
  await expect(page.getByTestId('layer-canvas')).toHaveAttribute('data-last-scare', 'C2_SCARE_04');
  await auditScreenAtBothViewports(page, 'OBJ_02 Reduce_Effects C2_SCARE_04');
  await closeStudyOverlayByX(page);

  expectSameOrigin(network, baseURL);
});
