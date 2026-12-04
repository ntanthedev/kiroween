import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SRGBColorSpace,
  type DataTexture,
} from 'three';
import {
  DEFAULT_SCREEN_ASPECT,
  SCREEN_TEXTURE_HEIGHT,
  laptopScreenTexture,
  screenFollowFactor,
  screenPeakLuma,
  type ScreenKind,
} from './laptopScreens';

const pixelAt = (tex: DataTexture, x: number, y: number): [number, number, number, number] => {
  const data = tex.image.data as Uint8Array;
  const w = tex.image.width;
  const idx = (y * w + x) * 4;
  return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
};

/** Minimal RGBA->PNG encoder built on `node:zlib` (no external package), flipping DataTexture bottom-up rows. */
function encodePng(tex: DataTexture): Buffer {
  const { width, height } = tex.image;
  const src = tex.image.data as Uint8Array;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let py = 0; py < height; py += 1) {
    const srcY = height - 1 - py; // DataTexture has flipY = false (y = 0 at bottom)
    const dstOff = py * (width * 4 + 1);
    raw[dstOff] = 0; // filter type None
    raw.set(src.subarray(srcY * width * 4, (srcY + 1) * width * 4), dstOff + 1);
  }
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf: Buffer): number => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i += 1) c = crcTable[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, body: Buffer): Buffer => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, 4, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
    return Buffer.concat([head, body, crcBuf]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

describe('laptopScreens (glyph-free Screen_Graphics & screenFollowFactor)', () => {
  test('returns cached deterministic DataTextures with expected dimensions, aspect width and SRGBColorSpace', () => {
    const kinds: readonly ScreenKind[] = ['redText', 'greenProfit', 'redFrozen'];
    for (const kind of kinds) {
      const a = laptopScreenTexture(kind, DEFAULT_SCREEN_ASPECT);
      const b = laptopScreenTexture(kind, DEFAULT_SCREEN_ASPECT);
      expect(a, kind).toBe(b);
      expect(a.image.height, kind).toBe(SCREEN_TEXTURE_HEIGHT);
      expect(a.image.width, kind).toBe(256);
      expect(a.image.data, kind).toBeInstanceOf(Uint8Array);
      expect((a.image.data as Uint8Array).byteLength, kind).toBe(256 * SCREEN_TEXTURE_HEIGHT * 4);
      expect(a.colorSpace, kind).toBe(SRGBColorSpace);
      expect(a.wrapS, kind).toBe(ClampToEdgeWrapping);
      expect(a.wrapT, kind).toBe(ClampToEdgeWrapping);
      expect(a.minFilter, kind).toBe(LinearMipmapLinearFilter);
      expect(a.magFilter, kind).toBe(LinearFilter);
      expect(a.generateMipmaps, kind).toBe(true);
    }

    // Width follows aspect for both the 23:40 (0.30/0.20 = 1.5) and 23:15 (0.30/0.225 = 4/3) screens.
    expect(laptopScreenTexture('redText', 0.3 / 0.2).image.width).toBe(Math.round(SCREEN_TEXTURE_HEIGHT * 1.5));
    expect(laptopScreenTexture('greenProfit', 0.3 / 0.225).image.width).toBe(
      Math.round(SCREEN_TEXTURE_HEIGHT * (0.3 / 0.225)),
    );
    expect(laptopScreenTexture('redFrozen', 0.3 / 0.225).image.width).toBe(
      Math.round(SCREEN_TEXTURE_HEIGHT * (0.3 / 0.225)),
    );
  });

  test('greenProfit is predominantly green while redText and redFrozen are predominantly red', () => {
    const channelMeans = (kind: ScreenKind) => {
      const tex = laptopScreenTexture(kind, DEFAULT_SCREEN_ASPECT);
      const bytes = tex.image.data as Uint8Array;
      const pixels = tex.image.width * tex.image.height;
      let r = 0;
      let g = 0;
      let b = 0;
      for (let i = 0; i < bytes.length; i += 4) {
        r += bytes[i]!;
        g += bytes[i + 1]!;
        b += bytes[i + 2]!;
      }
      return { r: r / pixels, g: g / pixels, b: b / pixels };
    };

    const green = channelMeans('greenProfit');
    expect(green.g).toBeGreaterThan(green.r * 2);
    expect(green.g).toBeGreaterThan(green.b * 1.4);

    for (const kind of ['redText', 'redFrozen'] as const) {
      const red = channelMeans(kind);
      expect(red.r, kind).toBeGreaterThan(red.g * 1.8);
      expect(red.r, kind).toBeGreaterThan(red.b * 1.6);
    }
  });

  test('redText and redFrozen share one frozen layout, with redText peak luma capped below redFrozen', () => {
    const texText = laptopScreenTexture('redText', DEFAULT_SCREEN_ASPECT);
    const texFrozen = laptopScreenTexture('redFrozen', DEFAULT_SCREEN_ASPECT);
    const a = texText.image.data as Uint8Array;
    const b = texFrozen.image.data as Uint8Array;

    // Bright icon pixels (padlock + warning badge) occupy the exact same texels in both layouts.
    let brightFrozen = 0;
    let brightBoth = 0;
    for (let i = 0; i < a.length; i += 4) {
      const isBrightB = b[i]! > 180 && b[i + 1]! > 150 && b[i + 2]! > 150;
      const isBrightA = a[i]! > 115 && a[i + 1]! > 95 && a[i + 2]! > 95;
      if (isBrightB) {
        brightFrozen += 1;
        if (isBrightA) brightBoth += 1;
      }
    }
    expect(brightFrozen).toBeGreaterThan(1000);
    expect(brightBoth / brightFrozen).toBeGreaterThan(0.98);

    // Padlock body center is bright white, with a dark crimson keyhole at its center.
    const w = texFrozen.image.width;
    const h = texFrozen.image.height;
    const lockX = Math.round(w * (0.5 - 0.135));
    const keyhole = pixelAt(texFrozen, lockX, Math.round(h * 0.53));
    const lockWall = pixelAt(texFrozen, lockX + 10, Math.round(h * 0.53));
    expect(lockWall[0]).toBeGreaterThan(200);
    expect(lockWall[1]).toBeGreaterThan(190);
    expect(keyhole[0]).toBeLessThan(90);

    // Peak relative luminance: redText strictly capped below redFrozen and <= 0.36 for R3.1.
    const lumaText = screenPeakLuma('redText');
    const lumaFrozen = screenPeakLuma('redFrozen');
    const lumaGreen = screenPeakLuma('greenProfit');
    expect(lumaText).toBeGreaterThan(0.15);
    expect(lumaText).toBeLessThanOrEqual(0.36);
    expect(lumaFrozen).toBeGreaterThan(lumaText + 0.25);
    expect(lumaGreen).toBeGreaterThan(0.5);
  });

  test('screenFollowFactor clamps to [0, 1] and returns 0 for missing, non-Lambert or non-positive base', () => {
    const lambert = new MeshLambertMaterial({ emissive: '#ff3040', emissiveIntensity: 0.62 });
    expect(screenFollowFactor(lambert, 0.62)).toBeCloseTo(1, 6);

    lambert.emissiveIntensity = 0.31;
    expect(screenFollowFactor(lambert, 0.62)).toBeCloseTo(0.5, 6);

    lambert.emissiveIntensity = 0;
    expect(screenFollowFactor(lambert, 0.62)).toBe(0);

    lambert.emissiveIntensity = -0.4;
    expect(screenFollowFactor(lambert, 0.62)).toBe(0);

    lambert.emissiveIntensity = 2.0;
    expect(screenFollowFactor(lambert, 0.62)).toBe(1);

    expect(screenFollowFactor(lambert, 0)).toBe(0);
    expect(screenFollowFactor(lambert, -1)).toBe(0);
    expect(screenFollowFactor(undefined, 0.62)).toBe(0);
    expect(screenFollowFactor(null, 0.62)).toBe(0);
    expect(screenFollowFactor([lambert], 0.62)).toBe(0);
    expect(screenFollowFactor(new MeshBasicMaterial({ color: '#ffffff' }), 0.62)).toBe(0);
  });

  test('optional PNG dump when ART_OUT_DIR is set (node:zlib encoder)', () => {
    const outDir = process.env.ART_OUT_DIR;
    if (!outDir) return;
    const targetDir = path.resolve(outDir, 'laptop-screens');
    mkdirSync(targetDir, { recursive: true });
    for (const kind of ['redText', 'greenProfit', 'redFrozen'] as const) {
      const png = encodePng(laptopScreenTexture(kind, DEFAULT_SCREEN_ASPECT));
      expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      writeFileSync(path.join(targetDir, `${kind}.png`), png);
    }
  });
});
