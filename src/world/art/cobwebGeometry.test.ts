import { describe, expect, test } from 'vitest';
import {
  ClampToEdgeWrapping,
  LinearFilter,
  SRGBColorSpace,
  type DataTexture,
} from 'three';
import { cobwebCornerTexture } from './cobwebGeometry';

const pixelAt = (tex: DataTexture, x: number, y: number): [number, number, number, number] => {
  const data = tex.image.data as Uint8Array;
  const w = tex.image.width;
  const idx = (y * w + x) * 4;
  return [data[idx]!, data[idx + 1]!, data[idx + 2]!, data[idx + 3]!];
};

describe('cobwebGeometry (deterministic 256x256 spiderweb DataTexture)', () => {
  test('returns cached 256x256 DataTexture with LinearFilter, ClampToEdgeWrapping and generateMipmaps=false', () => {
    const first = cobwebCornerTexture();
    const second = cobwebCornerTexture();
    expect(first).toBe(second);
    expect(first.image.width).toBe(256);
    expect(first.image.height).toBe(256);
    expect(first.image.data).toBeInstanceOf(Uint8Array);
    expect((first.image.data as Uint8Array).byteLength).toBe(256 * 256 * 4);
    expect(first.colorSpace).toBe(SRGBColorSpace);
    expect(first.wrapS).toBe(ClampToEdgeWrapping);
    expect(first.wrapT).toBe(ClampToEdgeWrapping);
    expect(first.minFilter).toBe(LinearFilter);
    expect(first.magFilter).toBe(LinearFilter);
    expect(first.generateMipmaps).toBe(false);
  });

  test('renders radial anchor spokes, multiple sagging catenary rings, and transparent gaps between strands', () => {
    const tex = cobwebCornerTexture();
    const { width, height } = tex.image;
    const bytes = tex.image.data as Uint8Array;

    // 1. Count distinct radial anchor spokes by checking radial ray continuity around hub (0.5, 0.54)
    const hubX = width * 0.5;
    const hubY = height * 0.54;
    const angleSteps = 360;
    let spokeCrossings = 0;
    let inSpoke = false;
    for (let i = 0; i < angleSteps; i += 1) {
      const a = (i / angleSteps) * Math.PI * 2;
      let hitCount = 0;
      const samples = 24;
      for (let s = 0; s < samples; s += 1) {
        const rPx = 10 + s * 3.5;
        const sx = Math.round(hubX + Math.cos(a) * rPx);
        const sy = Math.round(hubY + Math.sin(a) * rPx);
        if (pixelAt(tex, sx, sy)[3] > 95) hitCount += 1;
      }
      const rayCoverage = hitCount / samples;
      if (rayCoverage > 0.65 && !inSpoke) {
        spokeCrossings += 1;
        inSpoke = true;
      } else if (rayCoverage < 0.35) {
        inSpoke = false;
      }
    }
    expect(spokeCrossings).toBeGreaterThanOrEqual(7);
    expect(spokeCrossings).toBeLessThanOrEqual(9);

    // 2. Count distinct catenary ring crossings along radial sweeps between spokes
    let bestRingCrossings = 0;
    for (let angleDeg = 0; angleDeg < 360; angleDeg += 18) {
      const a = (angleDeg * Math.PI) / 180;
      let crossings = 0;
      let onStrand = false;
      for (let rPx = 14; rPx < 108; rPx += 1) {
        const sx = Math.round(hubX + Math.cos(a) * rPx);
        const sy = Math.round(hubY + Math.sin(a) * rPx);
        if (sx <= 2 || sx >= width - 2 || sy <= 2 || sy >= height - 2) break;
        const alpha = pixelAt(tex, sx, sy)[3];
        if (alpha > 65 && !onStrand) {
          crossings += 1;
          onStrand = true;
        } else if (alpha < 20) {
          onStrand = false;
        }
      }
      if (crossings > bestRingCrossings) bestRingCrossings = crossings;
    }
    expect(bestRingCrossings).toBeGreaterThanOrEqual(8);

    // 3. Verify crisp transparent gaps between silk strands & bright silver-white silk pixels
    let transparentCount = 0;
    let brightSilkCount = 0;
    const totalPixels = width * height;
    for (let i = 0; i < bytes.length; i += 4) {
      const r = bytes[i]!;
      const g = bytes[i + 1]!;
      const b = bytes[i + 2]!;
      const a = bytes[i + 3]!;
      if (a <= 8) transparentCount += 1;
      if (a > 150 && r > 180 && g > 185 && b > 190) brightSilkCount += 1;
    }
    expect(transparentCount / totalPixels).toBeGreaterThan(0.65);
    expect(brightSilkCount).toBeGreaterThan(500);
  });

  test('fades cleanly to zero alpha on outer edges with non-empty outer-margin fade', () => {
    const tex = cobwebCornerTexture();
    const { width, height } = tex.image;

    // Strictly 0 alpha on outer 2px border so quad edges never show
    for (let x = 0; x < width; x += 1) {
      expect(pixelAt(tex, x, 0)[3]).toBe(0);
      expect(pixelAt(tex, x, 1)[3]).toBe(0);
      expect(pixelAt(tex, x, height - 1)[3]).toBe(0);
      expect(pixelAt(tex, x, height - 2)[3]).toBe(0);
    }
    for (let y = 0; y < height; y += 1) {
      expect(pixelAt(tex, 0, y)[3]).toBe(0);
      expect(pixelAt(tex, 1, y)[3]).toBe(0);
      expect(pixelAt(tex, width - 1, y)[3]).toBe(0);
      expect(pixelAt(tex, width - 2, y)[3]).toBe(0);
    }

    // Outer margin band (6..24px from edge) has non-empty fading silk anchor tips
    let marginSilkPixels = 0;
    let maxMarginAlpha = 0;
    for (let y = 6; y < height - 6; y += 1) {
      for (let x = 6; x < width - 6; x += 1) {
        const isMargin = x < 24 || x >= width - 24 || y < 24 || y >= height - 24;
        if (!isMargin) continue;
        const a = pixelAt(tex, x, y)[3];
        if (a > 12) marginSilkPixels += 1;
        if (a > maxMarginAlpha) maxMarginAlpha = a;
      }
    }
    expect(marginSilkPixels).toBeGreaterThan(20);
    expect(maxMarginAlpha).toBeLessThan(220);
  });
});
