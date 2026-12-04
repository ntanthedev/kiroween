// IR-M2 readable-evidence journey (R24.1, R24.2, R24.3, R24.5, R24.6, R26.2, R27.8): walk to each
// Object_Screen like a Player, open it (and the Notebook with Tab) and, at 1280 x 720 and at
// 1920 x 1080, check every `[data-evidence]` element in the DOM through `getComputedStyle`:
//   - R24.1  it is DOM text (not a canvas, image or svg) with a rendered text node;
//   - R24.5  every text-bearing element in it is at least 16 CSS px (transforms included);
//   - R24.6  its text colour has a contrast ratio of at least 4.5:1 against the background;
//   - R24.2  at every sampled point of its text, no element that paints anything sits above it
//            (`elementsFromPoint`, with `pointer-events` forced on so the effect layers, which are
//            all `pointer-events: none`, take part in the hit test).
// The same stacking check runs over the whole open Object_Screen, so it also covers the TRAP_01
// flood state, where the red border is on and no officer message is readable by design (R19.4).
// R24.3 is the check after an effect ends: the SCARE_03 laptop glitch is waited out, then the
// laptop text is checked again.
//
// How the background of text is resolved (this is the part a reader should know):
//   - Colour layers are composited from the root down to the text's own element, each alpha
//     scaled by the element's own and its ancestors' `opacity`.
//   - A gradient background is not sampled at the text position: every colour stop of every
//     gradient on the element is taken as a possible background and the WORST contrast over
//     the stops counts. A `url()` image cannot be resolved and is reported as a failure.
//   - Behind the Object_Screen the page shows the 3D Canvas, whose pixels the DOM cannot read.
//     While a canvas exists the `html` and `body` backgrounds are ignored and the layers that
//     are still translucent are composited over both pure black and pure white; the worse
//     contrast counts.
import { expect, test, type Page } from '@playwright/test';
import { openObject, OBJECT_SCREEN_TESTID, playToRoom, pointerLockHeld } from './helpers/journey';
import { expectSameOrigin, recordNetwork } from './helpers/network';

const SMALL = { width: 1280, height: 720 } as const;
const LARGE = { width: 1920, height: 1080 } as const;
/** R24.5 and R24.6. */
const MIN_FONT_PX = 16;
const MIN_CONTRAST = 4.5;

type AuditInput = { minFontPx: number; minContrast: number };
type AuditResult = {
  viewport: { width: number; height: number };
  /** The `data-evidence` values found, in document order. */
  checked: string[];
  /** One line per failed check. Empty when everything holds. */
  violations: string[];
  /** The smallest font size and contrast seen, for the failure message and the report. */
  worst: { fontPx: number; contrast: number };
  redBorderPresent: boolean;
};

/**
 * Runs inside the page (`page.evaluate`), so it uses nothing from this module. It changes the page
 * in two harmless ways: it scrolls each evidence element into view, and it adds a style that is
 * removed before it returns.
 */
function auditEvidence(input: AuditInput): AuditResult {
  type Rgb = { r: number; g: number; b: number };
  type Rgba = Rgb & { a: number };
  const violations: string[] = [];
  const checked: string[] = [];
  const worst = { fontPx: Number.POSITIVE_INFINITY, contrast: Number.POSITIVE_INFINITY };

  const parseColor = (value: string): Rgba | null => {
    const match = /^rgba?\((.*)\)$/.exec(value.trim());
    if (match === null) return null;
    const numbers = (match[1] ?? '')
      .split(/[\s,/]+/)
      .filter((part) => part !== '')
      .map(Number);
    if (numbers.length < 3 || numbers.some((n) => Number.isNaN(n))) return null;
    return { r: numbers[0]!, g: numbers[1]!, b: numbers[2]!, a: numbers.length > 3 ? numbers[3]! : 1 };
  };
  const describe = (element: Element): string => {
    const testId = element.getAttribute('data-testid');
    const cls = typeof element.className === 'string' && element.className !== '' ? ` class="${element.className}"` : '';
    return `<${element.tagName.toLowerCase()}${testId === null ? '' : ` data-testid="${testId}"`}${cls} z-index:${getComputedStyle(element).zIndex}>`;
  };
  /** The product of `opacity` over the element and all its ancestors. */
  const effectiveOpacity = (element: Element): number => {
    let product = 1;
    for (let node: Element | null = element; node !== null; node = node.parentElement) {
      product *= Number(getComputedStyle(node).opacity);
    }
    return product;
  };
  /** The product of the scale of every `transform` from the element up (NaN when one cannot be read). */
  const effectiveScale = (element: Element): number => {
    let scale = 1;
    for (let node: Element | null = element; node !== null; node = node.parentElement) {
      const transform = getComputedStyle(node).transform;
      if (transform === 'none' || transform === '') continue;
      const match = /^matrix(3d)?\((.*)\)$/.exec(transform);
      if (match === null) return Number.NaN;
      const v = (match[2] ?? '').split(',').map(Number);
      const [a, b, c, d] = match[1] === undefined ? [v[0]!, v[1]!, v[2]!, v[3]!] : [v[0]!, v[1]!, v[4]!, v[5]!];
      scale *= Math.min(Math.hypot(a, b), Math.hypot(c, d));
    }
    return scale;
  };
  const toLinear = (channel: number): number => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const luminance = (c: Rgb): number => 0.2126 * toLinear(c.r) + 0.7152 * toLinear(c.g) + 0.0722 * toLinear(c.b);
  const contrast = (x: Rgb, y: Rgb): number => {
    const hi = Math.max(luminance(x), luminance(y));
    const lo = Math.min(luminance(x), luminance(y));
    return (hi + 0.05) / (lo + 0.05);
  };
  /** Every colour in `top` laid over every colour in `below` (all `below` colours are opaque). */
  const compose = (top: readonly Rgba[], below: readonly Rgb[]): Rgb[] => {
    const out: Rgb[] = [];
    for (const t of top) {
      for (const b of below) {
        out.push({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a) });
      }
    }
    return out;
  };

  // The Canvas paints between the page background and the Object_Screen, and the DOM cannot read it.
  const unknownBackdrop = document.querySelector('canvas') !== null;
  /** The possible opaque backgrounds under the text of `element`, or an error line. */
  const resolveBackdrops = (element: Element): { set: Rgb[]; error: string | null } => {
    const chain: Element[] = [];
    for (let node: Element | null = element; node !== null; node = node.parentElement) chain.push(node);
    chain.reverse();
    let set: Rgb[] = unknownBackdrop
      ? [{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }]
      : [{ r: 255, g: 255, b: 255 }];
    for (const node of chain) {
      if (unknownBackdrop && (node === document.body || node === document.documentElement)) continue;
      const cs = getComputedStyle(node);
      const opacity = effectiveOpacity(node);
      const color = parseColor(cs.backgroundColor);
      if (color === null) return { set, error: `background-color "${cs.backgroundColor}" of ${describe(node)} is not readable` };
      if (color.a > 0) set = compose([{ ...color, a: color.a * opacity }], set);
      const image = cs.backgroundImage;
      if (image !== 'none') {
        if (!image.includes('gradient(')) return { set, error: `background image of ${describe(node)} cannot be resolved: ${image}` };
        const stops = (image.match(/rgba?\([^)]*\)/g) ?? []).map(parseColor);
        if (stops.length === 0 || stops.some((stop) => stop === null)) {
          return { set, error: `gradient colour stops of ${describe(node)} are not readable: ${image}` };
        }
        set = compose(stops.map((stop) => ({ ...stop!, a: stop!.a * opacity })), set);
      }
      if (set.length > 64) set = set.slice(0, 64);
    }
    return { set, error: null };
  };

  /** True when the element puts something visible on the screen by itself (so it can hide text below it). */
  const paints = (element: Element): boolean => {
    if (element instanceof SVGElement) return true;
    if (['IMG', 'CANVAS', 'VIDEO', 'PICTURE', 'OBJECT', 'EMBED', 'IFRAME'].includes(element.tagName)) return true;
    const cs = getComputedStyle(element);
    if (cs.visibility !== 'visible' || Number(cs.opacity) === 0) return false;
    const background = parseColor(cs.backgroundColor);
    if (background === null || background.a > 0) return true;
    if (cs.backgroundImage !== 'none' || cs.boxShadow !== 'none') return true;
    if (cs.filter !== 'none') return true;
    const backdrop = cs.getPropertyValue('backdrop-filter');
    if (backdrop !== '' && backdrop !== 'none') return true;
    for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
      const style = cs.getPropertyValue(`border-${side.toLowerCase()}-style`);
      const width = parseFloat(cs.getPropertyValue(`border-${side.toLowerCase()}-width`));
      const color = parseColor(cs.getPropertyValue(`border-${side.toLowerCase()}-color`));
      if (style !== 'none' && style !== 'hidden' && width > 0 && (color === null || color.a > 0)) return true;
    }
    if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) return true;
    return Array.from(element.childNodes).some((child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? '').trim() !== '');
  };
  /** Elements above `target`'s subtree at a point that paint something. */
  const coveringAt = (target: Element, x: number, y: number): string => {
    const stack = document.elementsFromPoint(x, y);
    const index = stack.findIndex((element) => target.contains(element));
    if (index < 0) {
      return `is not on top at (${Math.round(x)}, ${Math.round(y)}): ${stack.slice(0, 3).map(describe).join(' > ') || 'nothing there (outside the viewport)'}`;
    }
    const above = stack.slice(0, index).filter(paints);
    return above.length === 0 ? '' : `is covered at (${Math.round(x)}, ${Math.round(y)}) by ${above.map(describe).join(' > ')}`;
  };

  // The effect layers are `pointer-events: none`, which `elementsFromPoint` skips. Force them in.
  const forcePointerEvents = document.createElement('style');
  forcePointerEvents.textContent = '*, *::before, *::after { pointer-events: auto !important; }';
  document.head.appendChild(forcePointerEvents);
  try {
    for (const element of Array.from(document.querySelectorAll('[data-evidence]'))) {
      const id = element.getAttribute('data-evidence') ?? '';
      checked.push(id);
      const where = `[data-evidence="${id}"]`;
      // R24.1: DOM text.
      if (element.closest('svg, canvas') !== null || ['IMG', 'CANVAS', 'VIDEO', 'PICTURE', 'OBJECT', 'EMBED', 'IFRAME'].includes(element.tagName)) {
        violations.push(`${where} is not DOM text (${element.tagName.toLowerCase()})`);
        continue;
      }
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const texts: Text[] = [];
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        if ((node.textContent ?? '').trim() !== '') texts.push(node as Text);
      }
      if (texts.length === 0) {
        violations.push(`${where} has no text node`);
        continue;
      }
      element.scrollIntoView({ block: 'center' });
      const owners = new Set<Element>();
      for (const text of texts) if (text.parentElement !== null) owners.add(text.parentElement);
      for (const owner of owners) {
        const cs = getComputedStyle(owner);
        const opacity = effectiveOpacity(owner);
        if (cs.display === 'none' || cs.visibility !== 'visible' || !(opacity > 0)) {
          violations.push(`${where} text is not rendered (display ${cs.display}, visibility ${cs.visibility}, opacity ${opacity})`);
          continue;
        }
        // R24.5.
        const fontPx = parseFloat(cs.fontSize) * effectiveScale(owner);
        worst.fontPx = Math.min(worst.fontPx, fontPx);
        if (!(fontPx >= input.minFontPx - 0.01)) violations.push(`${where} text is ${fontPx}px, below ${input.minFontPx}px`);
        // R24.6.
        const fill = parseColor(cs.getPropertyValue('-webkit-text-fill-color')) ?? parseColor(cs.color);
        const backdrops = resolveBackdrops(owner);
        if (fill === null) {
          violations.push(`${where} text colour "${cs.color}" is not readable`);
        } else if (backdrops.error !== null) {
          violations.push(`${where} ${backdrops.error}`);
        } else {
          const alpha = fill.a * opacity;
          let lowest = Number.POSITIVE_INFINITY;
          for (const backdrop of backdrops.set) {
            const [text] = compose([{ ...fill, a: alpha }], [backdrop]);
            lowest = Math.min(lowest, contrast(text!, backdrop));
          }
          worst.contrast = Math.min(worst.contrast, lowest);
          if (!(lowest >= input.minContrast)) {
            violations.push(`${where} contrast is ${lowest.toFixed(2)}:1, below ${input.minContrast}:1 (text ${cs.color} on ${describe(owner)})`);
          }
        }
      }
      // R24.2: nothing that paints sits above the text, on any of its lines.
      for (const text of texts) {
        const range = document.createRange();
        range.selectNodeContents(text);
        for (const rect of Array.from(range.getClientRects())) {
          if (rect.width < 1 || rect.height < 1) continue;
          for (const fraction of [0.1, 0.5, 0.9]) {
            const problem = coveringAt(element, rect.left + rect.width * fraction, rect.top + rect.height / 2);
            if (problem !== '') violations.push(`${where} ${problem}`);
          }
        }
      }
    }
    // R24.2 for the whole open Object_Screen: no effect layer is above any part of it.
    const screen = document.querySelector('.object-screen');
    if (screen === null) {
      violations.push('no .object-screen is open');
    } else {
      const box = screen.getBoundingClientRect();
      const left = Math.max(box.left, 0) + 12;
      const right = Math.min(box.right, window.innerWidth) - 12;
      const top = Math.max(box.top, 0) + 12;
      const bottom = Math.min(box.bottom, window.innerHeight) - 12;
      for (let row = 0; row < 5; row++) {
        for (let column = 0; column < 5; column++) {
          const problem = coveringAt(screen, left + ((right - left) * column) / 4, top + ((bottom - top) * row) / 4);
          if (problem !== '') violations.push(`.object-screen ${problem}`);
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
    redBorderPresent: document.querySelector('[data-testid="red-border"]') !== null,
  };
}

type Expectation = {
  /** `data-evidence` values that must be present (so a state that lost its text cannot pass by being empty). */
  ids?: readonly string[];
  /** At least `count` values that start with `prefix`. */
  prefix?: { prefix: string; count: number };
  /** The TRAP_01 red border must be on while the check runs. */
  redBorder?: boolean;
};

/**
 * Check the open screen at both viewport sizes. It starts at the size the page has and then switches once,
 * so a run of states costs one resize each; the caller puts the page back to 1280 x 720 before it walks.
 */
async function auditBothViewports(page: Page, label: string, expectation: Expectation = {}): Promise<void> {
  const first = page.viewportSize()?.width === LARGE.width ? LARGE : SMALL;
  const second = first === SMALL ? LARGE : SMALL;
  for (const size of [first, second]) {
    if (page.viewportSize()?.width !== size.width) await page.setViewportSize(size);
    const result = await page.evaluate(auditEvidence, { minFontPx: MIN_FONT_PX, minContrast: MIN_CONTRAST });
    const where = `${label} at ${size.width}x${size.height}`;
    expect(result.viewport, `${where}: viewport size`).toEqual(size);
    expect(result.violations, `${where}: readable evidence (worst ${JSON.stringify(result.worst)})`).toEqual([]);
    if (expectation.ids !== undefined) expect(result.checked, `${where}: evidence present`).toEqual(expect.arrayContaining([...expectation.ids]));
    if (expectation.prefix !== undefined) {
      const { prefix, count } = expectation.prefix;
      expect(result.checked.filter((id) => id.startsWith(prefix)).length, `${where}: ${prefix}* present`).toBeGreaterThanOrEqual(count);
    }
    if (expectation.redBorder === true) expect(result.redBorderPresent, `${where}: red border is on`).toBe(true);
    if (expectation.ids !== undefined || expectation.prefix !== undefined) {
      expect(result.checked.length, `${where}: some evidence was checked`).toBeGreaterThan(0);
    }
  }
}

/** Put the page back to 1280 x 720, where the walking helpers are tuned. */
async function backToSmall(page: Page): Promise<void> {
  if (page.viewportSize()?.width !== SMALL.width) await page.setViewportSize(SMALL);
}

/** Close a screen by its X button, which also returns the Pointer Lock (R27.4). */
async function closeByButton(page: Page, testId: string): Promise<void> {
  await backToSmall(page);
  const screen = page.getByTestId(testId);
  await screen.getByRole('button', { name: /^(Close|Đóng)$/ }).click();
  await expect(screen, `${testId}: X closes it`).toBeHidden();
  await expect.poll(() => pointerLockHeld(page)).toBe(true);
  if (await page.getByTestId('click-to-continue').isVisible()) {
    await page.getByTestId('click-to-continue').click();
    await expect.poll(() => pointerLockHeld(page)).toBe(true);
  }
}

/** Tab opens the Notebook from the Room; it must already hold `cards` Clue_Cards (0: the empty message). */
async function openNotebookAndAudit(page: Page, cards: number): Promise<void> {
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('notebook')).toBeVisible();
  await auditBothViewports(
    page,
    cards === 0 ? 'Notebook (empty)' : `Notebook (${cards} cards)`,
    cards === 0 ? { ids: ['notebook-empty'] } : { prefix: { prefix: 'notebook-card-', count: cards } },
  );
  await closeByButton(page, 'notebook');
}

test('readable evidence: the Notebook, the OBJ_01 close-up and the wastebasket at 1280x720 and 1920x1080', async ({ page, baseURL }) => {
  // Margin, not a fix: CI renders WebGL in software, so each Playwright call takes 500-800 ms there.
  test.setTimeout(240_000);
  const network = recordNetwork(page);
  await playToRoom(page);
  expect(page.viewportSize()).toEqual(SMALL);

  await openNotebookAndAudit(page, 0);

  await openObject(page, 'OBJ_01');
  await expect(page.getByTestId(OBJECT_SCREEN_TESTID.OBJ_01)).toBeVisible();
  await auditBothViewports(page, 'OBJ_01 close-up', {
    ids: ['passbook-settlement', 'notebook-entry-1', 'notebook-entry-2', 'notebook-entry-3', 'sticky-pin', 'sticky-note'],
  });
  await closeByButton(page, OBJECT_SCREEN_TESTID.OBJ_01);

  await openObject(page, 'OBJ_02');
  const wastebasket = page.getByTestId(OBJECT_SCREEN_TESTID.OBJ_02);
  await expect(wastebasket).toBeVisible();
  await auditBothViewports(page, 'wastebasket (closed)', { ids: ['leaflet-title', 'leaflet-crumpled', 'loan-note-title'] });
  await wastebasket.getByTestId('leaflet').getByRole('button').click();
  await wastebasket.getByTestId('loan-note').getByRole('button').click();
  await expect(wastebasket.locator('[data-evidence="loan-note-text"]')).toBeVisible();
  await auditBothViewports(page, 'wastebasket (leaflet unfolded, note picked up)', {
    ids: ['leaflet-title', 'leaflet-text', 'loan-note-title', 'loan-note-text'],
  });
  await closeByButton(page, OBJECT_SCREEN_TESTID.OBJ_02);

  await openNotebookAndAudit(page, 2);
  expectSameOrigin(network, baseURL);
});

test('readable evidence: the cabinet and the Notebook at 1280x720 and 1920x1080', async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  const network = recordNetwork(page);
  await playToRoom(page);

  await openObject(page, 'OBJ_03');
  await expect(page.getByTestId(OBJECT_SCREEN_TESTID.OBJ_03)).toBeVisible();
  await auditBothViewports(page, 'cabinet', {
    ids: ['cabinet-photo', 'cabinet-roof-notice', 'cabinet-bills', 'cabinet-note-label', 'cabinet-note'],
  });
  await closeByButton(page, OBJECT_SCREEN_TESTID.OBJ_03);

  await openNotebookAndAudit(page, 1);
  expectSameOrigin(network, baseURL);
});

test('readable evidence: the laptop, before and after the SCARE_03 glitch, at 1280x720 and 1920x1080', async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  const network = recordNetwork(page);
  await playToRoom(page);

  await openObject(page, 'OBJ_04');
  const laptop = page.getByTestId(OBJECT_SCREEN_TESTID.OBJ_04);
  await expect(laptop).toBeVisible();
  await expect(laptop.getByTestId('laptop-desktop')).toBeVisible();
  await laptop.getByTestId('laptop-notif-browser').click();
  await auditBothViewports(page, 'laptop tab 1', { ids: ['address', 'system-error'] });

  await laptop.getByTestId('check-domain').click();
  await expect(laptop.locator('[data-evidence="domain-result"]')).toBeVisible();
  await auditBothViewports(page, 'laptop tab 1 (domain checked)', { ids: ['address', 'system-error', 'domain-result'] });

  await backToSmall(page);
  await laptop.getByTestId('laptop-tab-2').click();
  await expect(laptop.getByTestId('laptop-tab2-panel')).toBeVisible();
  await auditBothViewports(page, 'laptop tab 2', { ids: ['expert-name', 'expert-ad'] });

  // The six-finger mark plays the SCARE_03 glitch (at most 0.3 s). Once it has ended the text is checked again (R24.3).
  await backToSmall(page);
  await laptop.getByTestId('magnifier-button').click();
  const photo = laptop.getByTestId('magnifier-photo');
  await photo.click({ position: { x: 348, y: 266 } });
  await photo.click({ position: { x: 219, y: 240 } });
  await expect(laptop.locator('[data-evidence="anomaly-six-finger"]')).toBeVisible();
  await expect(laptop.locator('[data-evidence="anomaly-cert-text"]')).toBeVisible();
  await page.waitForFunction(() => document.querySelector('[data-testid="glitch"]') === null, undefined, { polling: 'raf' });
  await auditBothViewports(page, 'laptop tab 2 (both anomalies marked, glitch over)', {
    ids: ['expert-name', 'expert-ad', 'anomaly-six-finger', 'anomaly-cert-text'],
  });
  expectSameOrigin(network, baseURL);
});

test('readable evidence: the phone, through the TRAP_01 flood, at 1280x720 and 1920x1080', async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  const network = recordNetwork(page);
  await playToRoom(page);

  await openObject(page, 'OBJ_05');
  const phone = page.getByTestId(OBJECT_SCREEN_TESTID.OBJ_05);
  await expect(phone).toBeVisible();
  // The PIN of the sticky note, typed with the digit keys (R18.1).
  await page.keyboard.type('2009');
  await expect(phone).toHaveAttribute('data-locked', 'false');
  await expect(phone.getByTestId('phone-home')).toBeVisible();
  await phone.getByTestId('phone-app-messages').click();
  await expect(phone.getByTestId('phone-messages')).toBeVisible();

  const thread = (n: 1 | 2) => phone.locator(`button.thread-row[data-thread="${n}"]`);
  const back = phone.getByTestId('phone-messages').locator('button.back');

  await thread(1).click();
  await expect(phone.getByTestId('phone-thread1')).toBeVisible();
  await auditBothViewports(page, 'phone thread 1', {
    ids: ['thread1-message-1', 'thread1-message-2', 'thread1-message-3', 'thread1-message-4'],
  });
  await backToSmall(page);
  await phone.getByTestId('xray-button').click();
  await expect(phone.locator('[data-evidence="xray-result"]')).toBeVisible();
  await auditBothViewports(page, 'phone thread 1 (X-Ray result)', { ids: ['thread1-message-1', 'xray-result'] });

  // Thread 2 opens TRAP_01: the flood, the flashing Transfer_Button and the red border. No officer message is readable now (R19.4).
  await backToSmall(page);
  await back.click();
  await thread(2).click();
  await expect(phone.getByTestId('flood')).toBeVisible();
  await expect(page.getByTestId('red-border')).toBeAttached();
  await auditBothViewports(page, 'phone thread 2 (flood, red border on)', { redBorder: true });

  // The Transfer_Button shows the Mistaken_Transfer warning, which is Evidence_Text.
  await backToSmall(page);
  await phone.getByTestId('transfer-button').click();
  await expect(phone.locator('[data-evidence="trap-warning"]')).toBeVisible();
  await auditBothViewports(page, 'phone thread 2 (warning)', { ids: ['trap-warning'] });

  // Closing the warning leaves the officer messages readable.
  await backToSmall(page);
  await phone.getByTestId('close-warning').click();
  await expect(phone.locator('[data-evidence="thread2-msg1"]')).toBeVisible();
  await auditBothViewports(page, 'phone thread 2 (messages)', { ids: ['thread2-msg1', 'thread2-msg2', 'thread2-msg3'] });

  // [Close / Verify] enables marking: mark the insignia, the name plate and the account with the Image_Magnifier.
  await backToSmall(page);
  await phone.getByTestId('close-verify').click();
  await phone.getByTestId('magnifier-button').click();
  const photo = phone.getByTestId('magnifier-photo');
  await photo.click({ position: { x: 132, y: 178 } });
  await photo.click({ position: { x: 264, y: 214 } });
  await photo.click({ position: { x: 240, y: 314 } });
  await expect(phone.getByTestId('officer-findings').locator('li')).toHaveCount(3);
  await auditBothViewports(page, 'phone thread 2 (findings marked)', {
    ids: ['thread2-msg1', 'thread2-msg2', 'thread2-msg3', 'finding-INSIGNIA', 'finding-NAMEPLATE', 'finding-ACCOUNT'],
  });
  expectSameOrigin(network, baseURL);
});
