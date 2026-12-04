// Feature: case-02-environment-art, Property 1: Deterministic, Cached, Border-Clean, Glyph-Free DataTexture Synthesis
// Feature: case-02-environment-art, Property 2: Screen & Dock Follow-Factor Clamping and Blackout Safety
//
// **Validates: Requirements 3.1, 4.1, 4.2, 4.3, 4.4, 4.5, 7.2, 7.4, 7.6, 8.2**
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  ClampToEdgeWrapping,
  LinearFilter,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type DataTexture,
} from 'three';
import {
  CASE02_SCREEN_TEXTURE_HEIGHT,
  bankersLampPoolTexture,
  bayWindowStreakLeafTexture,
  case02ScreenFollowFactor,
  createCase02Prng,
  fireplaceBrickAlbedoTexture,
  fireplaceMortarReliefTexture,
  floorLampPoolTexture,
  getAllCase02Textures,
  getCase02DecalTextures,
  hearthEmberMaskTexture,
  honeyOakAlbedoTexture,
  honeyOakRoughnessTexture,
  kashanCarpetAlbedoTexture,
  kashanCarpetRoughnessTexture,
  linenCorkPinboardTexture,
  monitorScreenPeakLuma,
  monitorScreenTexture,
  phoneDockEdgeGlowTexture,
  quarterSawnWalnutTexture,
  redMahoganySatinTexture,
  shakerWainscotCreamTexture,
  studyContactCoreTexture,
  studyContactShadowTexture,
  williamMorrisWallpaperTexture,
  withCase02Repeat,
  type MonitorScreenKind,
} from './case02Textures';

const SCREEN_KINDS: readonly MonitorScreenKind[] = [
  'desktop2045',
  'privacyCurtain1922',
  'popupAlert1912',
  'calmGuide1914',
];

function hasNonZeroVariance(tex: DataTexture): boolean {
  const bytes = tex.image.data as Uint8Array;
  const r0 = bytes[0]!;
  const g0 = bytes[1]!;
  const b0 = bytes[2]!;
  const a0 = bytes[3]!;
  for (let i = 4; i < bytes.length; i += 4) {
    if (bytes[i] !== r0 || bytes[i + 1] !== g0 || bytes[i + 2] !== b0 || bytes[i + 3] !== a0) {
      return true;
    }
  }
  return false;
}

describe('case02Textures — Property 1 & Property 2', () => {
  test.prop([fc.integer({ min: 0, max: 0x7fffffff })], { numRuns: 100 })(
    'Property 1a: createCase02Prng is deterministic per seed and stays in [0, 1)',
    (seed) => {
      const a = createCase02Prng(seed);
      const b = createCase02Prng(seed);
      for (let i = 0; i < 16; i += 1) {
        const va = a();
        const vb = b();
        expect(va).toBe(vb);
        expect(va).toBeGreaterThanOrEqual(0);
        expect(va).toBeLessThan(1);
      }
    },
  );

  test(
    'Property 1b: all canonical PBR/decal/screen factories return cached singletons with exact colorSpace and dimensions',
    () => {
      const firstPass = getAllCase02Textures();
      const secondPass = getAllCase02Textures();
      expect(firstPass.length).toBeGreaterThanOrEqual(18);
      firstPass.forEach((tex, idx) => {
        expect(tex).toBe(secondPass[idx]);
        const { width, height, data } = tex.image;
        expect(data).toBeInstanceOf(Uint8Array);
        expect((data as Uint8Array).byteLength).toBe(width * height * 4);
        expect(hasNonZeroVariance(tex), `${tex.name} must not be flat uniform`).toBe(true);
      });

      // Matched albedo (SRGB) vs linear roughness/relief (NoColorSpace) pairs
      expect(honeyOakAlbedoTexture().colorSpace).toBe(SRGBColorSpace);
      expect(honeyOakRoughnessTexture().colorSpace).toBe(NoColorSpace);
      expect(quarterSawnWalnutTexture().colorSpace).toBe(SRGBColorSpace);
      expect(redMahoganySatinTexture().colorSpace).toBe(SRGBColorSpace);
      expect(kashanCarpetAlbedoTexture().colorSpace).toBe(SRGBColorSpace);
      expect(kashanCarpetRoughnessTexture().colorSpace).toBe(NoColorSpace);
      expect(williamMorrisWallpaperTexture('clean').colorSpace).toBe(SRGBColorSpace);
      expect(williamMorrisWallpaperTexture('northRainLine')).not.toBe(williamMorrisWallpaperTexture('clean'));
      expect(shakerWainscotCreamTexture().colorSpace).toBe(SRGBColorSpace);
      expect(fireplaceBrickAlbedoTexture().colorSpace).toBe(SRGBColorSpace);
      expect(fireplaceMortarReliefTexture().colorSpace).toBe(NoColorSpace);
      expect(linenCorkPinboardTexture().colorSpace).toBe(SRGBColorSpace);

      // Repeat clone preserves base singleton untouched
      const baseOak = honeyOakAlbedoTexture();
      const tiledOak = withCase02Repeat(baseOak, 6, 8);
      expect(tiledOak).toBe(withCase02Repeat(baseOak, 6, 8));
      expect(baseOak.repeat.x).toBe(1);
      expect(tiledOak.repeat.x).toBe(6);
      expect(tiledOak.wrapS).toBe(RepeatWrapping);
    },
    20_000,
  );

  test('Property 1c: every ClampToEdge decal and shade-pool texture enforces alpha === 0 on all 4 outer borders and generateMipmaps === false (R4.4)', () => {
    const decals = getCase02DecalTextures();
    expect(decals).toEqual([
      hearthEmberMaskTexture(),
      bayWindowStreakLeafTexture(),
      studyContactShadowTexture(),
      studyContactCoreTexture(),
      bankersLampPoolTexture(),
      floorLampPoolTexture(),
      phoneDockEdgeGlowTexture(),
    ]);

    for (const tex of decals) {
      expect(tex.wrapS, tex.name).toBe(ClampToEdgeWrapping);
      expect(tex.wrapT, tex.name).toBe(ClampToEdgeWrapping);
      expect(tex.minFilter, tex.name).toBe(LinearFilter);
      expect(tex.magFilter, tex.name).toBe(LinearFilter);
      expect(tex.generateMipmaps, tex.name).toBe(false);

      const { width, height, data } = tex.image;
      const bytes = data as Uint8Array;
      for (let x = 0; x < width; x += 1) {
        const topAlpha = bytes[(0 * width + x) * 4 + 3];
        const botAlpha = bytes[((height - 1) * width + x) * 4 + 3];
        expect(topAlpha, `${tex.name} top border x=${x}`).toBe(0);
        expect(botAlpha, `${tex.name} bottom border x=${x}`).toBe(0);
      }
      for (let y = 0; y < height; y += 1) {
        const leftAlpha = bytes[(y * width + 0) * 4 + 3];
        const rightAlpha = bytes[(y * width + (width - 1)) * 4 + 3];
        expect(leftAlpha, `${tex.name} left border y=${y}`).toBe(0);
        expect(rightAlpha, `${tex.name} right border y=${y}`).toBe(0);
      }
    }
  });

  test.prop(
    [
      fc.constantFrom(...SCREEN_KINDS),
      fc.double({ min: 0.5, max: 3.0, noNaN: true }),
    ],
    { numRuns: 100 },
  )(
    'Property 1d: monitorScreenTexture scales width deterministically with aspect and caches per rounded width',
    (kind, aspect) => {
      const texA = monitorScreenTexture(kind, aspect);
      const texB = monitorScreenTexture(kind, aspect);
      expect(texA).toBe(texB);
      expect(texA.image.height).toBe(CASE02_SCREEN_TEXTURE_HEIGHT);
      expect(texA.image.width).toBe(Math.max(16, Math.round(CASE02_SCREEN_TEXTURE_HEIGHT * aspect)));
      expect(texA.colorSpace).toBe(SRGBColorSpace);
      expect(texA.wrapS).toBe(ClampToEdgeWrapping);
    },
    20_000,
  );

  test('Property 2a: desktop2045 peak luma stays <= 0.28 and strictly below popupAlert1912 for C2-S01 focal dominance (R3.1)', () => {
    const lumaDesktop = monitorScreenPeakLuma('desktop2045');
    const lumaCurtain = monitorScreenPeakLuma('privacyCurtain1922');
    const lumaPopup = monitorScreenPeakLuma('popupAlert1912');
    const lumaCalm = monitorScreenPeakLuma('calmGuide1914');

    expect(lumaDesktop).toBeGreaterThan(0.05);
    expect(lumaDesktop).toBeLessThanOrEqual(0.28);
    expect(lumaPopup).toBeGreaterThan(lumaDesktop);
    expect(lumaCurtain).toBeGreaterThan(0.05);
    expect(lumaCalm).toBeGreaterThan(0.2);
  });

  test.prop(
    [
      fc.double({ min: -5, max: 10, noNaN: true }),
      fc.double({ min: -5, max: 10, noNaN: true }),
      fc.boolean(),
    ],
    { numRuns: 150 },
  )(
    'Property 2b: case02ScreenFollowFactor clamps to [0, 1], zeroes on blackout or invalid base, and rejects non-emissive materials',
    (emissiveIntensity, baseIntensity, useStandard) => {
      const mat = useStandard
        ? new MeshStandardMaterial({ emissiveIntensity })
        : new MeshLambertMaterial({ emissiveIntensity });
      const factor = case02ScreenFollowFactor(mat, baseIntensity);

      expect(Number.isFinite(factor)).toBe(true);
      expect(factor).toBeGreaterThanOrEqual(0);
      expect(factor).toBeLessThanOrEqual(1);

      if (baseIntensity <= 0 || emissiveIntensity <= 0) {
        expect(factor).toBe(0);
      } else if (emissiveIntensity >= baseIntensity) {
        expect(factor).toBe(1);
      }

      // Blackout safety: emissiveIntensity === 0 always yields 0
      mat.emissiveIntensity = 0;
      expect(case02ScreenFollowFactor(mat, Math.max(0.5, baseIntensity))).toBe(0);
    },
  );

  test('Property 2c: case02ScreenFollowFactor returns 0 for null, undefined, arrays, and MeshBasicMaterial', () => {
    const basic = new MeshBasicMaterial();
    const lambert = new MeshLambertMaterial({ emissiveIntensity: 1.0 });
    expect(case02ScreenFollowFactor(null, 1)).toBe(0);
    expect(case02ScreenFollowFactor(undefined, 1)).toBe(0);
    expect(case02ScreenFollowFactor([lambert], 1)).toBe(0);
    expect(case02ScreenFollowFactor(basic, 1)).toBe(0);
    expect(case02ScreenFollowFactor(lambert, Number.NaN)).toBe(0);
  });
});
