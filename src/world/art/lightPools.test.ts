import { describe, expect, test } from 'vitest';
import {
  ClampToEdgeWrapping,
  LinearFilter,
  SRGBColorSpace,
  type DataTexture,
} from 'three';
import {
  coldPoolShadeTexture,
  contactCoreTexture,
  glassStreakTexture,
  phoneGlowSpotTexture,
  warmPoolShadeTexture,
  withOffset,
} from './lightPools';

const pixelAt = (tex: DataTexture, x: number, y: number): [number, number, number, number] => {
  const data = tex.image.data as Uint8Array;
  const w = tex.image.width;
  const idx = (y * w + x) * 4;
  return [data[idx]!, data[idx + 1]!, data[idx + 2]!, data[idx + 3]!];
};

describe('lightPools (deterministic shade pools, contact cores, and rainy glass)', () => {
  test('every getter returns a cached singleton DataTexture with ClampToEdgeWrapping and SRGBColorSpace', () => {
    const entries = [
      ['coldPoolShade', coldPoolShadeTexture(), coldPoolShadeTexture(), 128],
      ['warmPoolShade', warmPoolShadeTexture(), warmPoolShadeTexture(), 128],
      ['contactCore', contactCoreTexture(), contactCoreTexture(), 64],
      ['glassStreak', glassStreakTexture(), glassStreakTexture(), 128],
      ['phoneGlowSpot', phoneGlowSpotTexture(), phoneGlowSpotTexture(), 64],
    ] as const;

    for (const [name, first, second, expectedSize] of entries) {
      expect(first, name).toBe(second);
      expect(first.image.width, name).toBe(expectedSize);
      expect(first.image.height, name).toBe(expectedSize);
      expect(first.image.data, name).toBeInstanceOf(Uint8Array);
      expect((first.image.data as Uint8Array).byteLength, name).toBe(expectedSize * expectedSize * 4);
      expect(first.colorSpace, name).toBe(SRGBColorSpace);
      expect(first.wrapS, name).toBe(ClampToEdgeWrapping);
      expect(first.wrapT, name).toBe(ClampToEdgeWrapping);
      expect(first.minFilter, name).toBe(LinearFilter);
      expect(first.magFilter, name).toBe(LinearFilter);
      expect(first.generateMipmaps, name).toBe(false);
    }
  });

  test('coldPoolShadeTexture and warmPoolShadeTexture are transparent at the centre and dark toward the edge', () => {
    for (const [name, tex] of [
      ['cold', coldPoolShadeTexture()],
      ['warm', warmPoolShadeTexture()],
    ] as const) {
      const { width, height } = tex.image;
      const cx = Math.floor(width / 2);
      const cy = Math.floor(height / 2);

      // Lit centre is strictly transparent so the pool does not dim the focal area.
      expect(pixelAt(tex, cx, cy)[3], `${name} centre alpha`).toBe(0);

      // Outer edges and corners darken strongly without glowing.
      const edgeMid = pixelAt(tex, 1, cy);
      const corner = pixelAt(tex, 0, 0);
      expect(edgeMid[3], `${name} edge alpha`).toBeGreaterThan(170);
      expect(corner[3], `${name} corner alpha`).toBeGreaterThan(200);
      expect(Math.max(corner[0], corner[1], corner[2]), `${name} dark RGB`).toBeLessThan(24);
    }

    // Cold shade leans cool blue (B > R), warm shade leans warm umber (R > B).
    const coldCorner = pixelAt(coldPoolShadeTexture(), 0, 0);
    const warmCorner = pixelAt(warmPoolShadeTexture(), 0, 0);
    expect(coldCorner[2]).toBeGreaterThan(coldCorner[0]);
    expect(warmCorner[0]).toBeGreaterThan(warmCorner[2]);
  });

  test('contactCoreTexture has a tight dark opaque core and zero alpha on all four outer borders', () => {
    const tex = contactCoreTexture();
    const { width, height } = tex.image;
    const center = pixelAt(tex, width / 2, height / 2);
    expect(center[3]).toBeGreaterThan(215);
    expect(Math.max(center[0], center[1], center[2])).toBeLessThan(16);

    for (let x = 0; x < width; x += 1) {
      expect(pixelAt(tex, x, 0)[3]).toBe(0);
      expect(pixelAt(tex, x, height - 1)[3]).toBe(0);
    }
    for (let y = 0; y < height; y += 1) {
      expect(pixelAt(tex, 0, y)[3]).toBe(0);
      expect(pixelAt(tex, width - 1, y)[3]).toBe(0);
    }
  });

  test('glassStreakTexture stays translucent overall with higher-alpha rain rivulets and beads', () => {
    const tex = glassStreakTexture();
    const bytes = tex.image.data as Uint8Array;
    let sumAlpha = 0;
    let maxAlpha = 0;
    let minAlpha = 255;
    let streakPixels = 0;
    const pixels = tex.image.width * tex.image.height;

    for (let i = 0; i < bytes.length; i += 4) {
      const a = bytes[i + 3]!;
      sumAlpha += a;
      if (a > maxAlpha) maxAlpha = a;
      if (a < minAlpha) minAlpha = a;
      if (a > 90) streakPixels += 1;
    }

    const meanAlpha = sumAlpha / pixels;
    expect(meanAlpha).toBeGreaterThan(22);
    expect(meanAlpha).toBeLessThan(95);
    expect(minAlpha).toBeLessThan(40);
    expect(maxAlpha).toBeGreaterThan(120);
    expect(streakPixels).toBeGreaterThan(150);

    // Upgraded stormy glass contains crisp specular droplet/rivulet highlights
    let brightBeads = 0;
    for (let i = 0; i < bytes.length; i += 4) {
      if (bytes[i + 3]! > 130 && bytes[i + 2]! > 220) brightBeads += 1;
    }
    expect(brightBeads).toBeGreaterThan(25);
  });

  test('withOffset returns a cached variant without mutating the base singleton', () => {
    const base = coldPoolShadeTexture();
    const shifted = withOffset(base, 0.14, -0.067);
    expect(shifted).not.toBe(base);
    expect(shifted).toBe(withOffset(base, 0.14, -0.067));
    expect(base.offset.x).toBe(0);
    expect(base.offset.y).toBe(0);
    expect(shifted.offset.x).toBeCloseTo(0.14, 6);
    expect(shifted.offset.y).toBeCloseTo(-0.067, 6);
    expect(withOffset(base, 0, 0)).toBe(base);
  });
});
