// Bundled Vietnamese-capable font loader for the Family Rule Card PNG
// (R14.3, R21.2, task 13.3). Imports the SIL OFL 1.1 Plus Jakarta Sans variable
// font through Vite `?url` and loads it via the browser FontFace API — zero
// `fetch` calls and zero edits to `src/app/app.css`.
import ruleCardFontUrl from '../assets/fonts/PlusJakartaSans-Variable.ttf?url';
import type { RuleCardFontLoader } from './export';

/** Distinct CSS family name registered for the bundled Rule Card font. */
export const RULE_CARD_FONT_FAMILY = 'RuleCardPlusJakartaSans';

/** Static-build asset URL emitted by Vite into `dist/assets/`. */
export const RULE_CARD_FONT_URL: string = ruleCardFontUrl;

export interface FontFaceLike {
  load(): Promise<FontFaceLike>;
}

export interface FontFaceSetLike {
  add(font: FontFaceLike): unknown;
}

export type CreateRuleCardFontDeps = {
  readonly family?: string;
  readonly url?: string;
  readonly createFontFace?: (
    family: string,
    source: string,
    descriptors?: FontFaceDescriptors,
  ) => FontFaceLike;
  readonly fontSet?: FontFaceSetLike;
};

/**
 * Create a cached FontFace loader. Once loaded, subsequent calls resolve
 * immediately without registering duplicate faces; on rejection the cache
 * clears so a retry attempt can load the font again (R14.6).
 */
export function createRuleCardFont(deps: CreateRuleCardFontDeps = {}): RuleCardFontLoader {
  const family = deps.family ?? RULE_CARD_FONT_FAMILY;
  const url = deps.url ?? RULE_CARD_FONT_URL;
  let loadedPromise: Promise<void> | null = null;

  return {
    family,
    load(): Promise<void> {
      if (loadedPromise !== null) return loadedPromise;

      const attempt = (async () => {
        const fontSet: FontFaceSetLike | undefined =
          deps.fontSet ?? (typeof document !== 'undefined' ? (document.fonts as FontFaceSetLike | undefined) : undefined);
        const buildFace =
          deps.createFontFace ??
          (typeof FontFace === 'function'
            ? (faceFamily: string, source: string, descriptors?: FontFaceDescriptors): FontFaceLike =>
                new FontFace(faceFamily, source, descriptors)
            : undefined);

        if (fontSet === undefined || buildFace === undefined) {
          throw new Error('FontFace API is unavailable in this environment.');
        }

        const face = buildFace(family, `url("${url}")`, {
          weight: '200 800',
          style: 'normal',
        });
        const loaded = await face.load();
        fontSet.add(loaded);
      })();

      loadedPromise = attempt.catch((error: unknown) => {
        loadedPromise = null;
        throw error;
      });

      return loadedPromise;
    },
  };
}

/** Default singleton loader for the shipped Plus Jakarta Sans variable font. */
export const ruleCardFont: RuleCardFontLoader = createRuleCardFont();
