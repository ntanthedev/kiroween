import { describe, expect, test, vi } from 'vitest';
import { createStore, getPreferences, getRunIdentity, setLanguage } from '../../../engine';
import { reachAct4 } from '../../../engine/__fixtures__/reach';
import { t, type UiLanguage } from '../../../locales/ui';
import { FLASHBACK_UI_KEYS } from '../../flashback/uiKeys';
import type { RuleCardContext2D } from './draw';
import {
  downloadBlob,
  exportRuleCard,
  ruleCardFileName,
  type RuleCardCanvas,
  type RuleCardContent,
  type RuleCardFontLoader,
} from './export';

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeFakeCanvas(opts?: {
  readonly onDraw?: () => void;
  readonly onBlob?: (type?: string) => Promise<Blob | null> | Blob | null;
  readonly nullContext?: boolean;
  readonly throwOnDraw?: Error;
  readonly throwOnToBlob?: Error;
}) {
  const drawnTexts: string[] = [];
  let recordedDraw = false;
  const ctx: RuleCardContext2D = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '400 44px sans-serif',
    textAlign: 'left',
    textBaseline: 'top',
    fillRect() {
      if (opts?.throwOnDraw !== undefined) throw opts.throwOnDraw;
      if (!recordedDraw) {
        recordedDraw = true;
        opts?.onDraw?.();
      }
    },
    strokeRect() {},
    fillText(text) {
      drawnTexts.push(text);
    },
    measureText(text) {
      const match = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
      const size = match !== null ? Number(match[1]) : 44;
      return { width: Array.from(text).length * size * 0.55 };
    },
  };

  let blobType: string | undefined;
  const canvas: RuleCardCanvas = {
    width: 0,
    height: 0,
    getContext() {
      return opts?.nullContext ? null : ctx;
    },
    toBlob(callback, type) {
      blobType = type;
      if (opts?.throwOnToBlob !== undefined) throw opts.throwOnToBlob;
      const produced = opts?.onBlob !== undefined ? opts.onBlob(type) : new Blob(['png-bytes'], { type: 'image/png' });
      if (produced instanceof Promise) {
        void produced.then((blob) => callback(blob));
      } else {
        callback(produced);
      }
    },
  };

  return {
    canvas,
    drawnTexts,
    getBlobType: () => blobType,
  };
}

const contentFor = (language: UiLanguage): RuleCardContent => ({
  title: t(language, FLASHBACK_UI_KEYS.debriefHeading),
  rules: [t(language, 'debrief.rule.1'), t(language, 'debrief.rule.2'), t(language, 'debrief.rule.3')],
});

describe('ruleCardFileName', () => {
  test('names VI and EN files distinctly with language codes (R14.2)', () => {
    expect(ruleCardFileName('VI')).toBe('family-rule-card-vi.png');
    expect(ruleCardFileName('EN')).toBe('family-rule-card-en.png');
    expect(ruleCardFileName('VI')).not.toBe(ruleCardFileName('EN'));
  });
});

describe('exportRuleCard', () => {
  test('runs in exact order: font -> draw -> blob -> run check -> download, at 1080 x 1920, with 0 dispatches and 0 network calls', async () => {
    const store = createStore(reachAct4({ choice: 'CHOICE_C' }));
    const dispatchSpy = vi.spyOn(store, 'dispatch');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    try {
      const order: string[] = [];
      let runCheckAfterBlob = false;
      let sawBlob = false;

      const fake = makeFakeCanvas({
        onDraw: () => order.push('draw'),
        onBlob: () => {
          sawBlob = true;
          order.push('blob');
          return new Blob(['fake-png'], { type: 'image/png' });
        },
      });
      const font: RuleCardFontLoader = {
        family: 'RuleCardPlusJakartaSans',
        load: async () => {
          order.push('font');
        },
      };
      const downloaded: { blob: Blob; fileName: string }[] = [];

      const result = await exportRuleCard({
        font,
        createCanvas: () => fake.canvas,
        getRunIdentity: () => {
          if (sawBlob && !runCheckAfterBlob) {
            runCheckAfterBlob = true;
            order.push('runCheck');
          }
          return getRunIdentity(store.getState());
        },
        getLanguage: () => getPreferences(store.getState()).language,
        getContent: contentFor,
        download: (blob, fileName) => {
          order.push('download');
          downloaded.push({ blob, fileName });
        },
      });

      expect(result).toEqual({ status: 'downloaded', fileName: 'family-rule-card-vi.png' });
      expect(order).toEqual(['font', 'draw', 'blob', 'runCheck', 'download']);
      expect(fake.canvas.width).toBe(1080);
      expect(fake.canvas.height).toBe(1920);
      expect(fake.getBlobType()).toBe('image/png');
      expect(downloaded).toHaveLength(1);
      expect(downloaded[0]?.fileName).toBe('family-rule-card-vi.png');
      expect(dispatchSpy).not.toHaveBeenCalled();
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('captures Language and texts at click even if Language switches during font load (R20.3)', async () => {
    const store = createStore(reachAct4({ choice: 'CHOICE_C' }));
    const gate = deferred<void>();
    const fake = makeFakeCanvas();
    const downloads: string[] = [];

    const pending = exportRuleCard({
      font: { family: 'RuleCardSans', load: () => gate.promise },
      createCanvas: () => fake.canvas,
      getRunIdentity: () => getRunIdentity(store.getState()),
      getLanguage: () => getPreferences(store.getState()).language,
      getContent: contentFor,
      download: (_blob, fileName) => downloads.push(fileName),
    });

    // Switch Language from VI to EN while font is still loading.
    store.dispatch(setLanguage('EN'));
    expect(getPreferences(store.getState()).language).toBe('EN');

    gate.resolve();
    const result = await pending;

    expect(result).toEqual({ status: 'downloaded', fileName: 'family-rule-card-vi.png' });
    expect(downloads).toEqual(['family-rule-card-vi.png']);
    expect(fake.drawnTexts.join(' ')).toContain(t('VI', FLASHBACK_UI_KEYS.debriefHeading));
    expect(fake.drawnTexts.join(' ')).not.toContain(t('EN', FLASHBACK_UI_KEYS.debriefHeading));
  });

  test('uses family-rule-card-en.png and EN rule text when Language is EN at click', async () => {
    const fake = makeFakeCanvas();
    const downloads: string[] = [];

    const result = await exportRuleCard({
      font: { family: 'RuleCardSans', load: async () => {} },
      createCanvas: () => fake.canvas,
      getRunIdentity: () => 4,
      getLanguage: () => 'EN',
      getContent: contentFor,
      download: (_blob, fileName) => downloads.push(fileName),
    });

    expect(result).toEqual({ status: 'downloaded', fileName: 'family-rule-card-en.png' });
    expect(downloads).toEqual(['family-rule-card-en.png']);
    expect(fake.drawnTexts.join(' ')).toContain(t('EN', FLASHBACK_UI_KEYS.debriefHeading));
  });

  test('discards the card and downloads nothing if Run_Identity changes during toBlob (R17.1)', async () => {
    let runId = 1;
    const blobGate = deferred<Blob | null>();
    const fake = makeFakeCanvas({ onBlob: () => blobGate.promise });
    const downloadSpy = vi.fn();

    const pending = exportRuleCard({
      font: { family: 'RuleCardSans', load: async () => {} },
      createCanvas: () => fake.canvas,
      getRunIdentity: () => runId,
      getLanguage: () => 'EN',
      getContent: contentFor,
      download: downloadSpy,
    });

    // Wait a microtask so font.load resolves and toBlob is pending.
    await Promise.resolve();
    runId = 2;
    blobGate.resolve(new Blob(['png'], { type: 'image/png' }));

    const result = await pending;
    expect(result).toEqual({ status: 'discarded' });
    expect(downloadSpy).not.toHaveBeenCalled();
  });

  test('discards early and skips drawing if Run_Identity changes during font load (R17.1)', async () => {
    let runId = 1;
    const fontGate = deferred<void>();
    const drawSpy = vi.fn();
    const downloadSpy = vi.fn();
    const fake = makeFakeCanvas({ onDraw: drawSpy });

    const pending = exportRuleCard({
      font: { family: 'RuleCardSans', load: () => fontGate.promise },
      createCanvas: () => fake.canvas,
      getRunIdentity: () => runId,
      getLanguage: () => 'VI',
      getContent: contentFor,
      download: downloadSpy,
    });

    runId = 2;
    fontGate.resolve();

    const result = await pending;
    expect(result).toEqual({ status: 'discarded' });
    expect(drawSpy).not.toHaveBeenCalled();
    expect(downloadSpy).not.toHaveBeenCalled();
  });

  test('returns a font error and draws nothing when font load rejects (R14.3, R14.6)', async () => {
    const createCanvasSpy = vi.fn();
    const downloadSpy = vi.fn();

    const result = await exportRuleCard({
      font: {
        family: 'RuleCardSans',
        load: async () => {
          throw new Error('font load failed');
        },
      },
      createCanvas: createCanvasSpy,
      getRunIdentity: () => 1,
      getLanguage: () => 'VI',
      getContent: contentFor,
      download: downloadSpy,
    });

    expect(result.status).toBe('error');
    if (result.status === 'error') expect(result.reason).toBe('font');
    expect(createCanvasSpy).not.toHaveBeenCalled();
    expect(downloadSpy).not.toHaveBeenCalled();
  });

  test('returns a context error when getContext("2d") returns null (R14.6)', async () => {
    const fake = makeFakeCanvas({ nullContext: true });
    const downloadSpy = vi.fn();

    const result = await exportRuleCard({
      font: { family: 'RuleCardSans', load: async () => {} },
      createCanvas: () => fake.canvas,
      getRunIdentity: () => 1,
      getLanguage: () => 'EN',
      getContent: contentFor,
      download: downloadSpy,
    });

    expect(result).toEqual({ status: 'error', reason: 'context' });
    expect(downloadSpy).not.toHaveBeenCalled();
  });

  test('returns a draw error and downloads nothing when drawing throws (R14.6)', async () => {
    const fake = makeFakeCanvas({ throwOnDraw: new Error('canvas boom') });
    const downloadSpy = vi.fn();

    const result = await exportRuleCard({
      font: { family: 'RuleCardSans', load: async () => {} },
      createCanvas: () => fake.canvas,
      getRunIdentity: () => 1,
      getLanguage: () => 'EN',
      getContent: contentFor,
      download: downloadSpy,
    });

    expect(result.status).toBe('error');
    if (result.status === 'error') expect(result.reason).toBe('draw');
    expect(downloadSpy).not.toHaveBeenCalled();
  });

  test('returns a blob error when toBlob yields null or throws (R14.6)', async () => {
    const nullBlobCanvas = makeFakeCanvas({ onBlob: () => null });
    const downloadSpy = vi.fn();

    const resNull = await exportRuleCard({
      font: { family: 'RuleCardSans', load: async () => {} },
      createCanvas: () => nullBlobCanvas.canvas,
      getRunIdentity: () => 1,
      getLanguage: () => 'VI',
      getContent: contentFor,
      download: downloadSpy,
    });
    expect(resNull).toEqual({ status: 'error', reason: 'blob' });

    const throwingCanvas = makeFakeCanvas({ throwOnToBlob: new Error('security error') });
    const resThrow = await exportRuleCard({
      font: { family: 'RuleCardSans', load: async () => {} },
      createCanvas: () => throwingCanvas.canvas,
      getRunIdentity: () => 1,
      getLanguage: () => 'VI',
      getContent: contentFor,
      download: downloadSpy,
    });
    expect(resThrow.status).toBe('error');
    if (resThrow.status === 'error') expect(resThrow.reason).toBe('blob');
    expect(downloadSpy).not.toHaveBeenCalled();
  });
});

describe('downloadBlob', () => {
  test('creates an object URL, clicks a download anchor, removes it, and revokes the URL', () => {
    vi.useFakeTimers();
    try {
      const createdUrl = 'blob:http://localhost/rule-card-1';
      const urlApi = {
        createObjectURL: vi.fn(() => createdUrl),
        revokeObjectURL: vi.fn(),
      };
      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
      const blob = new Blob(['png-data'], { type: 'image/png' });

      downloadBlob(blob, 'family-rule-card-en.png', urlApi, document);

      expect(urlApi.createObjectURL).toHaveBeenCalledWith(blob);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      // Anchor was cleaned up from DOM immediately.
      expect(document.querySelector('a[download="family-rule-card-en.png"]')).toBeNull();

      vi.runAllTimers();
      expect(urlApi.revokeObjectURL).toHaveBeenCalledWith(createdUrl);
      clickSpy.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });

  test('revokes the object URL immediately if anchor.click() throws', () => {
    const createdUrl = 'blob:http://localhost/rule-card-err';
    const urlApi = {
      createObjectURL: vi.fn(() => createdUrl),
      revokeObjectURL: vi.fn(),
    };
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
      throw new Error('click blocked');
    });

    try {
      expect(() => downloadBlob(new Blob(['x']), 'family-rule-card-vi.png', urlApi, document)).toThrow(/click blocked/);
      expect(urlApi.revokeObjectURL).toHaveBeenCalledWith(createdUrl);
    } finally {
      clickSpy.mockRestore();
    }
  });
});
