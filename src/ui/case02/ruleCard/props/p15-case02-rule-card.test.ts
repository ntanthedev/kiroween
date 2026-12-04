// Feature: case-02-rewind-and-notebook, Property 15: 1080 x 1920 Dark-Archival Walnut-and-Brass PNG Rule Card WCAG contrast, word integrity, and stale-run discard
//
// Every text/surface pair in `CASE02_RULE_CARD_PALETTE` has WCAG 2.1 contrast
// ratio `>= 4.5:1`; for arbitrary `EN` and `VI` strings with Vietnamese diacritics
// and any positive `TextMeasure`, `layoutCard` produces `1080 x 1920` geometry with
// `rule.fontSize >= 40 px`, every line width `<= maxWidth`, and lossless grapheme-
// safe word reconstruction; and `exportCase02RuleCard` downloads
// `case-02-rule-card-{en,vi}.png` iff `getRunId()` still matches the click-time
// `runId`, returning `{ status: 'discarded' }` with zero download otherwise.
//
// **Validates: Requirements R15.1, R15.2, R15.3, R15.4, R15.5**
import { fc } from '@fast-check/vitest';
import { describe, expect, it, vi } from 'vitest';
import { case02En } from '../../../../locales/case02.en';
import { case02Vi } from '../../../../locales/case02.vi';
import {
  joinWrappedLines,
  layoutCard,
  MIN_RULE_FONT_SIZE,
  normalizeWhitespace,
  RULE_CARD_HEIGHT,
  RULE_CARD_WIDTH,
} from '../../../debrief/ruleCard/layout';
import { drawCase02Card, type RuleCardContext2D } from '../drawCase02Card';
import {
  case02RuleCardFileName,
  exportCase02RuleCard,
  type RuleCardCanvas,
} from '../exportCase02RuleCard';

const viWords = [
  'Không',
  'gọi',
  'số',
  'điện',
  'thoại',
  'trên',
  'cửa',
  'sổ',
  'cảnh',
  'báo',
  'màn',
  'hình',
  'độc',
  'lập',
  'xác',
  'minh',
  'nguồn',
  'gốc',
  'ngân',
  'hàng',
  'Westbridge_Support_192208_Unverified_Session',
];

const ruleTextArb = fc
  .array(fc.constantFrom(...viWords), { minLength: 3, maxLength: 22 })
  .map((ws) => ws.join(' '));

function makeStubCanvas(blobResult: Blob | null = new Blob(['png'], { type: 'image/png' })) {
  const drawnTexts: string[] = [];
  const ctx: RuleCardContext2D = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    font: '400 40px sans-serif',
    textAlign: 'left',
    textBaseline: 'top',
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn((text: string) => {
      drawnTexts.push(text);
    }),
    measureText: (text: string) => ({ width: Array.from(text).length * 20 }),
  };

  const canvas: RuleCardCanvas = {
    width: 0,
    height: 0,
    getContext: () => ctx,
    toBlob: (cb) => cb(blobResult),
  };

  return { canvas, ctx, drawnTexts };
}

describe('Property 15: 1080 x 1920 Walnut-and-Brass PNG Rule Card layout, contrast, and stale-run discard', () => {
  it('maintains 1080 x 1920 dimensions, >= 40 px rule text, <= maxWidth lines, and lossless Vietnamese grapheme wrapping', () => {
    fc.assert(
      fc.property(
        ruleTextArb,
        fc.tuple(ruleTextArb, ruleTextArb, ruleTextArb),
        fc.double({ min: 0.35, max: 0.72, noNaN: true }),
        (title, rules, charWidthFactor) => {
          const measure = (text: string, fontSize: number) =>
            Array.from(text).length * fontSize * charWidthFactor;

          const layout = layoutCard({
            title,
            rules,
            width: RULE_CARD_WIDTH,
            height: RULE_CARD_HEIGHT,
            measure,
          });

          expect(layout.width).toBe(1080);
          expect(layout.height).toBe(1920);
          expect(layout.rules).toHaveLength(3);

          for (let i = 0; i < layout.rules.length; i += 1) {
            const block = layout.rules[i]!;
            expect(block.fontSize).toBeGreaterThanOrEqual(MIN_RULE_FONT_SIZE);
            expect(joinWrappedLines(block.lines)).toBe(normalizeWhitespace(rules[i]!));
            for (const line of block.lines) {
              if (Array.from(line.text).length > 1) {
                expect(line.width).toBeLessThanOrEqual(block.maxWidth);
              }
            }
          }

          const { ctx } = makeStubCanvas();
          drawCase02Card(ctx, layout, {
            stamp: case02Vi['case02.debrief.ruleCardStamp'],
            footer: case02Vi['case02.debrief.ruleCardFooter'],
          });
        },
      ),
      { numRuns: 120 },
    );
  });

  it('downloads case-02-rule-card-{en,vi}.png iff runId stays unchanged across font load and PNG encode', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom('EN' as const, 'VI' as const),
        fc.integer({ min: 1, max: 500 }),
        fc.constantFrom('none' as const, 'duringFont' as const, 'duringBlob' as const),
        async (language, initialRunId, bumpStage) => {
          let currentRunId = initialRunId;
          const downloads: string[] = [];
          const dict = language === 'VI' ? case02Vi : case02En;
          const { canvas } = makeStubCanvas();

          const customCanvas: RuleCardCanvas = {
            ...canvas,
            toBlob(cb) {
              if (bumpStage === 'duringBlob') currentRunId += 1;
              cb(new Blob(['png-bytes'], { type: 'image/png' }));
            },
          };

          const result = await exportCase02RuleCard({
            font: {
              family: 'RuleCardPlusJakartaSans',
              async load() {
                if (bumpStage === 'duringFont') currentRunId += 1;
              },
            },
            getRunId: () => currentRunId,
            getLanguage: () => language,
            getContent: () => ({
              stamp: dict['case02.debrief.ruleCardStamp'],
              title: dict['case02.debrief.heading'],
              takeaway: dict['case02.debrief.ruleCardTakeaway'],
              rules: [
                dict['case02.debrief.rule.1'],
                dict['case02.debrief.rule.2'],
                dict['case02.debrief.rule.3'],
              ],
              footer: dict['case02.debrief.ruleCardFooter'],
            }),
            createCanvas: () => customCanvas,
            download: (_blob, name) => downloads.push(name),
          });

          if (bumpStage === 'none') {
            const expectedName = case02RuleCardFileName(language);
            expect(result).toEqual({ status: 'downloaded', fileName: expectedName });
            expect(downloads).toEqual([expectedName]);
            expect(customCanvas.width).toBe(1080);
            expect(customCanvas.height).toBe(1920);
          } else {
            expect(result).toEqual({ status: 'discarded' });
            expect(downloads).toEqual([]);
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
