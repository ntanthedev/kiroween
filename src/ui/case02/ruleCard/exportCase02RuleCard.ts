// 1080 x 1920 Walnut-and-Brass PNG Rule Card export pipeline for Case #02
// (case-02-rewind-and-notebook/8.3; design §6.2, Property 15, R15.1–R15.5,
// R17.3, R20.1, R21.1).
//
// Reuses bundled `PlusJakartaSans-Variable.ttf` (`ruleCardFont`) and `layoutCard`
// (`>= 40 px` rule font floor), checks `runId` before draw and after PNG encoding,
// downloads `case-02-rule-card-en.png` or `case-02-rule-card-vi.png`, and makes
// zero network calls.
import type { Case02Language } from '../../../engine/case02';
import {
  downloadBlob,
  type ExportRuleCardResult,
  type RuleCardCanvas,
  type RuleCardDownload,
  type RuleCardFontLoader,
} from '../../debrief/ruleCard/export';
import {
  layoutCard,
  RULE_CARD_HEIGHT,
  RULE_CARD_WIDTH,
} from '../../debrief/ruleCard/layout';
import {
  createContextMeasure,
  drawCase02Card,
  type RuleCardContext2D,
} from './drawCase02Card';
import {
  CASE02_RULE_CARD_PALETTE,
  type Case02RuleCardPalette,
} from './palette';

export type {
  ExportRuleCardResult,
  RuleCardCanvas,
  RuleCardDownload,
  RuleCardFontLoader,
};

export type Case02RuleCardContent = {
  readonly stamp?: string;
  readonly title: string;
  readonly takeaway?: string;
  readonly rules: readonly string[];
  readonly footer?: string;
};

export type ExportCase02RuleCardDeps = {
  readonly font: RuleCardFontLoader;
  readonly getRunId?: () => number;
  /** Alias accepted for backwards compatibility with shared `ExportRuleCardDeps` test doubles. */
  readonly getRunIdentity?: () => number;
  readonly getLanguage: () => Case02Language;
  readonly getContent: (language: Case02Language) => Case02RuleCardContent;
  readonly createCanvas?: () => RuleCardCanvas;
  readonly download?: RuleCardDownload;
  readonly palette?: Case02RuleCardPalette;
};

export function case02RuleCardFileName(language: Case02Language): string {
  return language === 'VI' ? 'case-02-rule-card-vi.png' : 'case-02-rule-card-en.png';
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

function readRunId(deps: ExportCase02RuleCardDeps): number {
  const reader = deps.getRunId ?? deps.getRunIdentity;
  if (reader === undefined) {
    throw new Error('exportCase02RuleCard requires getRunId (or getRunIdentity).');
  }
  return reader();
}

export async function exportCase02RuleCard(
  deps: ExportCase02RuleCardDeps,
): Promise<ExportRuleCardResult> {
  const capturedRunId = readRunId(deps);
  const capturedLanguage = deps.getLanguage();
  const capturedContent = deps.getContent(capturedLanguage);
  const palette = deps.palette ?? CASE02_RULE_CARD_PALETTE;
  const createCanvas = deps.createCanvas ?? defaultCreateCanvas;
  const download =
    deps.download ?? ((blob: Blob, fileName: string) => downloadBlob(blob, fileName));

  // 1. Await bundled Plus Jakarta Sans font
  try {
    await deps.font.load();
  } catch (error) {
    return { status: 'error', reason: 'font', error };
  }

  // Pre-draw stale-run guard (R15.4, R17.3)
  if (readRunId(deps) !== capturedRunId) {
    return { status: 'discarded' };
  }

  // 2. Measure & draw 1080 x 1920 Walnut-and-Brass card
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
    drawCase02Card(
      ctx,
      layout,
      {
        stamp: capturedContent.stamp,
        takeaway: capturedContent.takeaway,
        footer: capturedContent.footer,
      },
      palette,
      deps.font.family,
    );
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

  // 4. Post-encode stale-run guard before triggering download (R15.4, R17.3)
  if (readRunId(deps) !== capturedRunId) {
    return { status: 'discarded' };
  }

  const fileName = case02RuleCardFileName(capturedLanguage);
  try {
    download(blob, fileName);
  } catch (error) {
    return { status: 'error', reason: 'download', error };
  }

  return { status: 'downloaded', fileName };
}
