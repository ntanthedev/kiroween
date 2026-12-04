// Rule Card PNG export pipeline (R14.1 to R14.6, R17.1, R20.3, task 13.2).
// Captures Language and Run_Identity at click, awaits the shipped font, draws
// the 1080 x 1920 Canvas 2D image, encodes a PNG Blob, re-checks Run_Identity,
// and triggers a browser download with object-URL cleanup. Makes zero network
// calls and dispatches zero store Actions.
import type { UiLanguage } from '../../../locales/ui';
import { RULE_CARD_PALETTE, type RuleCardPalette } from './contrast';
import { createContextMeasure, drawCard, type RuleCardContext2D } from './draw';
import { RULE_CARD_HEIGHT, RULE_CARD_WIDTH, layoutCard } from './layout';

export type RuleCardContent = {
  readonly title: string;
  readonly rules: readonly string[];
};

export type RuleCardFontLoader = {
  readonly family: string;
  load(): Promise<void>;
};

export interface RuleCardCanvas {
  width: number;
  height: number;
  getContext(contextId: '2d'): RuleCardContext2D | null;
  toBlob(callback: (blob: Blob | null) => void, type?: string): void;
}

export type RuleCardDownload = (blob: Blob, fileName: string) => void;

export type ExportRuleCardErrorReason = 'font' | 'context' | 'draw' | 'blob' | 'download';

export type ExportRuleCardResult =
  | { readonly status: 'downloaded'; readonly fileName: string }
  | { readonly status: 'discarded' }
  | { readonly status: 'error'; readonly reason: ExportRuleCardErrorReason; readonly error?: unknown };

export type ExportRuleCardDeps = {
  readonly font: RuleCardFontLoader;
  readonly getRunIdentity: () => number;
  readonly getLanguage: () => UiLanguage;
  readonly getContent: (language: UiLanguage) => RuleCardContent;
  readonly createCanvas?: () => RuleCardCanvas;
  readonly download?: RuleCardDownload;
  readonly palette?: RuleCardPalette;
};

/** Language-specific download filename (R14.2). */
export function ruleCardFileName(language: UiLanguage): string {
  return language === 'VI' ? 'family-rule-card-vi.png' : 'family-rule-card-en.png';
}

const DEFAULT_REVOKE_DELAY_MS = 1000;

function defaultScheduleRevoke(fn: () => void): void {
  setTimeout(fn, DEFAULT_REVOKE_DELAY_MS);
}

/**
 * Trigger a browser download for `blob` using a temporary `<a download>` and
 * revoke the object URL afterwards. Deferring revocation onto a timer prevents
 * Chromium from cancelling the blob navigation before the download starts; on a
 * synchronous throw the URL is revoked immediately so nothing leaks.
 */
export function downloadBlob(
  blob: Blob,
  fileName: string,
  urlApi: Pick<typeof URL, 'createObjectURL' | 'revokeObjectURL'> = URL,
  doc: Pick<Document, 'createElement' | 'body'> = document,
  scheduleRevoke: (fn: () => void) => void = defaultScheduleRevoke,
): void {
  const objectUrl = urlApi.createObjectURL(blob);
  const anchor = doc.createElement('a');
  let clicked = false;
  try {
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    doc.body?.appendChild(anchor);
    anchor.click();
    clicked = true;
  } finally {
    anchor.remove();
    if (!clicked) {
      urlApi.revokeObjectURL(objectUrl);
    }
  }
  scheduleRevoke(() => {
    urlApi.revokeObjectURL(objectUrl);
  });
}

function defaultCreateCanvas(): RuleCardCanvas {
  return document.createElement('canvas');
}

function canvasToPngBlob(canvas: RuleCardCanvas): Promise<Blob | null> {
  return new Promise<Blob | null>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Generate and download the 1080 x 1920 Family Rule Card PNG.
 *
 * Order:
 * 1. Capture `language`, its localized texts, and `runId` synchronously at click.
 * 2. Wait for the shipped font to load; reject -> `{ status: 'error', reason: 'font' }`.
 * 3. Create 1080 x 1920 canvas, lay out text with real font metrics, draw card.
 * 4. Encode via `toBlob('image/png')`; `null` or throw -> `{ status: 'error', reason: 'blob' }`.
 * 5. Re-check `getRunIdentity() === capturedRunId`; mismatch -> discard without downloading.
 * 6. Trigger download as `family-rule-card-vi.png` or `family-rule-card-en.png`.
 */
export async function exportRuleCard(deps: ExportRuleCardDeps): Promise<ExportRuleCardResult> {
  const capturedRunId = deps.getRunIdentity();
  const capturedLanguage = deps.getLanguage();
  const capturedContent = deps.getContent(capturedLanguage);
  const palette = deps.palette ?? RULE_CARD_PALETTE;
  const createCanvas = deps.createCanvas ?? defaultCreateCanvas;
  const download = deps.download ?? ((blob: Blob, fileName: string) => downloadBlob(blob, fileName));

  // 1. Await shipped font before measuring or drawing (R14.3)
  try {
    await deps.font.load();
  } catch (error) {
    return { status: 'error', reason: 'font', error };
  }

  // Stop early if the Run already changed while the font was loading (R17.1)
  if (deps.getRunIdentity() !== capturedRunId) {
    return { status: 'discarded' };
  }

  // 2. Create 1080 x 1920 canvas and draw
  let canvas: RuleCardCanvas;
  let ctx: RuleCardContext2D | null;
  try {
    canvas = createCanvas();
    canvas.width = RULE_CARD_WIDTH;
    canvas.height = RULE_CARD_HEIGHT;
    ctx = canvas.getContext('2d');
  } catch (error) {
    return { status: 'error', reason: 'draw', error };
  }
  if (ctx === null) {
    return { status: 'error', reason: 'context' };
  }

  try {
    const measure = createContextMeasure(ctx, deps.font.family);
    const layout = layoutCard({
      title: capturedContent.title,
      rules: capturedContent.rules,
      width: RULE_CARD_WIDTH,
      height: RULE_CARD_HEIGHT,
      measure,
    });
    drawCard(ctx, layout, palette, deps.font.family);
  } catch (error) {
    return { status: 'error', reason: 'draw', error };
  }

  // 3. Encode PNG blob
  let blob: Blob | null;
  try {
    blob = await canvasToPngBlob(canvas);
  } catch (error) {
    return { status: 'error', reason: 'blob', error };
  }
  if (blob === null) {
    return { status: 'error', reason: 'blob' };
  }

  // 4. Re-check Run_Identity before downloading (R17.1)
  if (deps.getRunIdentity() !== capturedRunId) {
    return { status: 'discarded' };
  }

  // 5. Download with Language-coded file name (R14.2, R20.3)
  const fileName = ruleCardFileName(capturedLanguage);
  try {
    download(blob, fileName);
  } catch (error) {
    return { status: 'error', reason: 'download', error };
  }

  return { status: 'downloaded', fileName };
}
