// Procedural Craftsman PBR, decal, shade-pool, and glyph-free device screen textures for Case #02.
// 100% deterministic Mulberry32 math -> Uint8Array RGBA -> cached THREE.DataTexture singletons.
// Zero CanvasTexture, zero external image URLs, zero letters/digits/glyphs (R4.1-R4.5, D-1).
import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshLambertMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  UnsignedByteType,
  type Material,
  type Wrapping,
} from 'three';

export type MonitorScreenKind =
  | 'desktop2045'
  | 'privacyCurtain1922'
  | 'popupAlert1912'
  | 'calmGuide1914';

export type WallpaperVariant = 'clean' | 'northRainLine';

export const CASE02_SCREEN_TEXTURE_HEIGHT = 160;
export const CASE02_DEFAULT_SCREEN_ASPECT = 16 / 10; // 256 x 160 texels

/** Deterministic 32-bit PRNG (Mulberry32). Returns values in [0, 1). */
export function createCase02Prng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clampByte = (v: number): number => (v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v));
const clamp01 = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

function hash2D(ix: number, iy: number, periodX: number, periodY: number, seed: number): number {
  const wx = ((ix % periodX) + periodX) % periodX;
  const wy = ((iy % periodY) + periodY) % periodY;
  let h = (Math.imul(wx, 374761393) + Math.imul(wy, 668265263) + Math.imul(seed, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function tileableNoise(u: number, v: number, freqX: number, freqY: number, seed: number): number {
  const x = u * freqX;
  const y = v * freqY;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smoothstep(0, 1, x - x0);
  const ty = smoothstep(0, 1, y - y0);
  const n00 = hash2D(x0, y0, freqX, freqY, seed);
  const n10 = hash2D(x0 + 1, y0, freqX, freqY, seed);
  const n01 = hash2D(x0, y0 + 1, freqX, freqY, seed);
  const n11 = hash2D(x0 + 1, y0 + 1, freqX, freqY, seed);
  return lerp(lerp(n00, n10, tx), lerp(n01, n11, tx), ty);
}

function fbmTileable(
  u: number,
  v: number,
  baseFreqX: number,
  baseFreqY: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = baseFreqX;
  let fy = baseFreqY;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * tileableNoise(u, v, fx, fy, seed + i * 103);
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return sum / norm;
}

function sdRoundedBox(
  px: number,
  py: number,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  radius: number,
): number {
  const qx = Math.abs(px - cx) - (halfW - radius);
  const qy = Math.abs(py - cy) - (halfH - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

function sdSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay;
  const h = denom > 1e-12 ? clamp01((pax * bax + pay * bay) / denom) : 0;
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function sdTriangle(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): number {
  const d0 = sdSegment(px, py, ax, ay, bx, by);
  const d1 = sdSegment(px, py, bx, by, cx, cy);
  const d2 = sdSegment(px, py, cx, cy, ax, ay);
  const dist = Math.min(d0, d1, d2);
  const c0 = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
  const c1 = (cx - bx) * (py - by) - (cy - by) * (px - bx);
  const c2 = (ax - cx) * (py - cy) - (ay - cy) * (px - cx);
  const inside = (c0 >= 0 && c1 >= 0 && c2 >= 0) || (c0 <= 0 && c1 <= 0 && c2 <= 0);
  return inside ? -dist : dist;
}

type Rgb = readonly [number, number, number];

function blendRgb(dst: [number, number, number], src: Rgb, alpha: number): void {
  const a = clamp01(alpha);
  dst[0] = lerp(dst[0], src[0], a);
  dst[1] = lerp(dst[1], src[1], a);
  dst[2] = lerp(dst[2], src[2], a);
}

function srgbByteToLinear(byte: number): number {
  const c = clamp01(byte / 255);
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * srgbByteToLinear(r) + 0.7152 * srgbByteToLinear(g) + 0.0722 * srgbByteToLinear(b);
}

type BuildOptions = {
  readonly width: number;
  readonly height: number;
  readonly srgb?: boolean;
  readonly wrapS?: Wrapping;
  readonly wrapT?: Wrapping;
  readonly mipmaps?: boolean;
};

const CACHE = new Map<string, DataTexture>();
const PEAK_LUMA_CACHE = new Map<MonitorScreenKind, number>();

function getOrBuildTexture(
  key: string,
  options: BuildOptions,
  fill: (data: Uint8Array, width: number, height: number) => void,
): DataTexture {
  const existing = CACHE.get(key);
  if (existing !== undefined) return existing;

  const {
    width,
    height,
    srgb = true,
    wrapS = RepeatWrapping,
    wrapT = RepeatWrapping,
    mipmaps = false,
  } = options;
  const data = new Uint8Array(width * height * 4);
  fill(data, width, height);

  const texture = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType);
  texture.name = key;
  texture.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  texture.wrapS = wrapS;
  texture.wrapT = wrapT;
  texture.minFilter = mipmaps ? LinearMipmapLinearFilter : LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = mipmaps;
  texture.needsUpdate = true;

  CACHE.set(key, texture);
  return texture;
}

function writePixel(
  data: Uint8Array,
  width: number,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a = 255,
): void {
  const idx = (y * width + x) * 4;
  data[idx] = clampByte(r);
  data[idx + 1] = clampByte(g);
  data[idx + 2] = clampByte(b);
  data[idx + 3] = clampByte(a);
}

/** Returns a cached UV-repeat clone sharing the underlying RGBA buffer without mutating `base`. */
export function withCase02Repeat(
  base: DataTexture,
  repeatX: number,
  repeatY: number,
  wrap: Wrapping = RepeatWrapping,
): DataTexture {
  if (repeatX === 1 && repeatY === 1 && base.wrapS === wrap && base.wrapT === wrap) {
    return base;
  }
  const key = `${base.name}@rep(${repeatX.toFixed(3)},${repeatY.toFixed(3)},${String(wrap)})`;
  const existing = CACHE.get(key);
  if (existing !== undefined) return existing;

  const clone = base.clone();
  clone.name = key;
  clone.wrapS = wrap;
  clone.wrapT = wrap;
  clone.repeat.set(repeatX, repeatY);
  clone.needsUpdate = true;
  CACHE.set(key, clone);
  return clone;
}

/** T-01: Warm quartered honey-oak planks (128x128, sRGB, staggered 4-board joints & medullary flecks). */
export function honeyOakAlbedoTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-honey-oak-albedo',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping, mipmaps: true },
    (data, width, height) => {
      const rand = createCase02Prng(0xc2010a41);
      const plankCount = 4;
      const buttOffsets = [0.18, 0.67, 0.41, 0.86] as const;
      const plankTints = [0, -8, 6, -4] as const;

      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const plankF = u * plankCount;
          const pIdx = Math.min(plankCount - 1, Math.floor(plankF));
          const localU = plankF - pIdx;
          const jointDistU = Math.min(localU, 1 - localU);
          const localV = (v + buttOffsets[pIdx]!) % 1;
          const buttDistV = Math.min(localV, 1 - localV);

          const warp = (fbmTileable(u, v, 4, 8, 2, 111) - 0.5) * 0.14;
          const grain = fbmTileable(u + warp * 0.25, v, 24, 4, 3, 137);
          const ring = Math.sin((localU * 5.2 + warp * 9.0) * Math.PI * 2) * 0.5 + 0.5;
          const fleck = smoothstep(0.74, 0.9, fbmTileable(u, v, 8, 32, 2, 173));
          const traffic = 1 - 0.08 * smoothstep(0.25, 0.75, fbmTileable(u, v, 2, 2, 2, 191));
          const fine = (rand() - 0.5) * 5;

          const isSeam = jointDistU < 0.032 || buttDistV < 0.012;
          if (isSeam) {
            writePixel(data, width, x, y, 56 + fine, 36 + fine * 0.7, 20 + fine * 0.5, 255);
            continue;
          }

          const fiber = grain * 0.68 + ring * 0.32;
          const tint = plankTints[pIdx]!;
          const r = (lerp(156, 190, fiber) + fleck * 14 + tint) * traffic + fine;
          const g = (lerp(107, 138, fiber) + fleck * 10 + tint * 0.8) * traffic + fine * 0.8;
          const b = (lerp(59, 82, fiber) + fleck * 5 + tint * 0.5) * traffic + fine * 0.6;
          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/** T-02: Matched linear woodgrain roughness map for `honeyOakAlbedoTexture` (128x128, NoColorSpace). */
export function honeyOakRoughnessTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-honey-oak-roughness',
    { width: 128, height: 128, srgb: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping, mipmaps: false },
    (data, width, height) => {
      const rand = createCase02Prng(0xc2020a42);
      const plankCount = 4;
      const buttOffsets = [0.18, 0.67, 0.41, 0.86] as const;

      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const plankF = u * plankCount;
          const pIdx = Math.min(plankCount - 1, Math.floor(plankF));
          const localU = plankF - pIdx;
          const jointDistU = Math.min(localU, 1 - localU);
          const localV = (v + buttOffsets[pIdx]!) % 1;
          const buttDistV = Math.min(localV, 1 - localV);

          const pore = fbmTileable(u, v, 24, 6, 3, 211);
          const polish = 1 - smoothstep(0.08, 0.48, Math.abs(localU - 0.5));
          const jitter = (rand() - 0.5) * 6;
          const rough =
            jointDistU < 0.036 || buttDistV < 0.014
              ? 224
              : lerp(156, 98, polish) + (pore - 0.5) * 34 + jitter;
          writePixel(data, width, x, y, rough, rough, rough, 255);
        }
      }
    },
  );
}

/** T-03: Dark quarter-sawn American walnut coffered beam & Grandfather Clock case grain (128x128). */
export function quarterSawnWalnutTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-quarter-sawn-walnut',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping, mipmaps: true },
    (data, width, height) => {
      const rand = createCase02Prng(0xc2038a17);
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const warp = (fbmTileable(u, v, 3, 6, 2, 307) - 0.5) * 0.16;
          const grain = fbmTileable(u + warp * 0.3, v, 28, 4, 3, 331);
          const cathedral = Math.sin((u * 9 + warp * 12) * Math.PI * 2) * 0.5 + 0.5;
          const edgeRub = smoothstep(0.0, 0.12, Math.min(u, 1 - u));
          const fine = (rand() - 0.5) * 4;

          const mix = grain * 0.65 + cathedral * 0.35;
          const shade = 0.78 + 0.22 * edgeRub;
          const r = lerp(59, 89, mix) * shade + fine;
          const g = lerp(36, 56, mix) * shade + fine * 0.75;
          const b = lerp(22, 34, mix) * shade + fine * 0.55;
          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/** T-04: Satin red-mahogany credenza & wingback leg ribbon finish (128x128). */
export function redMahoganySatinTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-red-mahogany-satin',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping, mipmaps: true },
    (data, width, height) => {
      const rand = createCase02Prng(0xc2049a60);
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const ribbon = Math.sin((u * 12 + v * 2) * Math.PI * 2) * 0.5 + 0.5;
          const fiber = fbmTileable(u, v, 6, 28, 3, 409);
          const sheen = 0.88 + 0.12 * ribbon;
          const fine = (rand() - 0.5) * 4;

          const r = lerp(94, 130, fiber) * sheen + fine;
          const g = lerp(35, 53, fiber) * sheen + fine * 0.6;
          const b = lerp(28, 42, fiber) * sheen + fine * 0.5;
          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/** T-05: Symmetrical crimson, antique gold & indigo Kashan woven carpet albedo (256x256). */
export function kashanCarpetAlbedoTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-kashan-carpet-albedo',
    { width: 256, height: 256, srgb: true, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, mipmaps: true },
    (data, width, height) => {
      const rand = createCase02Prng(0xc205ca5a);
      for (let y = 0; y < height; y += 1) {
        const v = (y + 0.5) / height;
        const sy = Math.abs(v - 0.5);
        for (let x = 0; x < width; x += 1) {
          const u = (x + 0.5) / width;
          const sx = Math.abs(u - 0.5);
          const box = Math.max(sx, sy);
          const rad = Math.hypot(sx * 1.12, sy * 0.92);
          const angle = Math.atan2(sy, sx);
          const weave = ((x + y) % 2 === 0 ? 3 : -3) + (rand() - 0.5) * 5;
          const wear = 1 - 0.1 * smoothstep(0.55, 0.85, fbmTileable(u, v, 5, 5, 2, 503));

          // Base deep crimson field (#7d1e26)
          let r = 125;
          let g = 30;
          let b = 38;

          // Navy-indigo outer main border & guard rules (#1d293d / #c49a45)
          if (box > 0.465) {
            r = 196;
            g = 154;
            b = 69;
          } else if (box > 0.385 && box <= 0.452) {
            r = 29;
            g = 41;
            b = 61;
            const vine = Math.sin((sx + sy) * 44 * Math.PI) * Math.cos((sx - sy) * 28 * Math.PI);
            if (vine > 0.38) {
              r = 196;
              g = 154;
              b = 69;
            }
          } else if (box > 0.365 && box <= 0.385) {
            r = 192;
            g = 148;
            b = 66;
          } else if (sx + sy > 0.58 && box <= 0.365) {
            // Spandrel corner arabesques
            r = 34;
            g = 48;
            b = 68;
          }

          // Central lobed Kashan floral medallion
          const lobeR = 0.185 + 0.048 * Math.cos(8 * angle);
          if (rad < lobeR) {
            if (rad > lobeR - 0.024) {
              r = 198;
              g = 156;
              b = 72;
            } else if (rad > 0.072) {
              r = 27;
              g = 39;
              b = 58;
              if (Math.cos(12 * angle) > 0.55 && rad > 0.1) {
                r = 178;
                g = 62;
                b = 54;
              }
            } else {
              r = 194;
              g = 150;
              b = 68;
            }
          }

          writePixel(data, width, x, y, r * wear + weave, g * wear + weave, b * wear + weave, 255);
        }
      }
    },
  );
}

/** T-06: Woven wool knot & fiber roughness map for `kashanCarpetAlbedoTexture` (256x256, NoColorSpace). */
export function kashanCarpetRoughnessTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-kashan-carpet-roughness',
    { width: 256, height: 256, srgb: false, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, mipmaps: false },
    (data, width, height) => {
      const rand = createCase02Prng(0xc206fb34);
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const knot = ((x % 3) + (y % 3)) * 3.5;
          const nap = fbmTileable(u, v, 16, 16, 2, 607);
          const rough = 204 + knot + (nap - 0.5) * 24 + (rand() - 0.5) * 8;
          writePixel(data, width, x, y, rough, rough, rough, 255);
        }
      }
    },
  );
}

/** T-07: Sage-botanical William Morris wallpaper with optional localized North rain-line peel (192x192). */
export function williamMorrisWallpaperTexture(variant: WallpaperVariant = 'clean'): DataTexture {
  return getOrBuildTexture(
    `c2-william-morris-wallpaper-${variant}`,
    { width: 192, height: 192, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping, mipmaps: true },
    (data, width, height) => {
      const rand = createCase02Prng(variant === 'clean' ? 0xc207b07a : 0xc207b07b);
      for (let y = 0; y < height; y += 1) {
        const v = y / height; // 0 = bottom, 1 = ceiling frieze edge
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const fine = (rand() - 0.5) * 4;
          const paperGrain = fbmTileable(u, v, 24, 24, 2, 701);

          // Sage-celadon ground (#6d7d6e)
          let r = 109 + (paperGrain - 0.5) * 10 + fine;
          let g = 125 + (paperGrain - 0.5) * 10 + fine;
          let b = 110 + (paperGrain - 0.5) * 9 + fine;

          // Symmetrical ogee botanical willow stems & acanthus leaves
          const cellU = ((u * 3) % 1 + 1) % 1;
          const cellV = ((v * 3) % 1 + 1) % 1;
          const stemWave = Math.abs(Math.sin(cellV * Math.PI * 2) * 0.28 + 0.5 - cellU);
          const leafA = Math.hypot((cellU - 0.34) * 1.3, (cellV - 0.42) * 1.9);
          const leafB = Math.hypot((cellU - 0.66) * 1.3, (cellV - 0.72) * 1.9);

          if (stemWave < 0.032 || leafA < 0.16 || leafB < 0.16) {
            // Soft olive-sage botanical foliage (#8c9678)
            r = lerp(r, 140, 0.72);
            g = lerp(g, 150, 0.72);
            b = lerp(b, 120, 0.72);
          }
          const floret = Math.hypot(cellU - 0.5, cellV - 0.25);
          if (floret < 0.065) {
            // Muted warm ochre blossom accent (#b5a476)
            r = lerp(r, 181, 0.76);
            g = lerp(g, 164, 0.76);
            b = lerp(b, 118, 0.76);
          }

          if (variant === 'northRainLine') {
            const dampLine = 0.84 + (fbmTileable(u, 0.5, 8, 1, 3, 739) - 0.5) * 0.1;
            if (v > dampLine) {
              const t = smoothstep(dampLine, 1.0, v);
              r = lerp(r, 74, t * 0.68);
              g = lerp(g, 82, t * 0.68);
              b = lerp(b, 70, t * 0.68);
            } else if (Math.abs(v - dampLine) < 0.014) {
              // Subtle lifted paper curl highlight & shadow rule (R2.3)
              r += 18;
              g += 18;
              b += 14;
            }
          }

          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/** T-08: Warm cream painted Shaker wainscot enamel & recessed panel rules (128x128). */
export function shakerWainscotCreamTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-shaker-wainscot-cream',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping, mipmaps: false },
    (data, width, height) => {
      const rand = createCase02Prng(0xc2085a4e);
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const brush = fbmTileable(u, v, 6, 32, 2, 809);
          const fine = (rand() - 0.5) * 3;
          let r = 223 + (brush - 0.5) * 10 + fine;
          let g = 214 + (brush - 0.5) * 10 + fine;
          let b = 195 + (brush - 0.5) * 9 + fine;

          // Shaker recessed panel bevel shadow & highlight
          const inPanelU = u > 0.14 && u < 0.86;
          const inPanelV = v > 0.16 && v < 0.82;
          if (inPanelU && inPanelV) {
            const bevelDist = Math.min(u - 0.14, 0.86 - u, v - 0.16, 0.82 - v);
            if (bevelDist < 0.03) {
              const shadow = v > 0.78 || u < 0.17 ? -22 : 12;
              r += shadow;
              g += shadow;
              b += shadow * 0.9;
            } else {
              r -= 6;
              g -= 6;
              b -= 5;
            }
          }
          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/** T-09: Weathered Ohio red clay masonry running-bond fireplace brick albedo (192x192). */
export function fireplaceBrickAlbedoTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-fireplace-brick-albedo',
    { width: 192, height: 192, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping, mipmaps: true },
    (data, width, height) => {
      const rand = createCase02Prng(0xc209b41c);
      const rows = 8;
      const cols = 4;
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        const rowF = v * rows;
        const rIdx = Math.floor(rowF);
        const ly = rowF - rIdx;
        const soot = 1 - 0.22 * (1 - smoothstep(0.0, 0.35, v));
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const colF = u * cols + (rIdx % 2 === 0 ? 0 : 0.5);
          const cIdx = Math.floor(colF);
          const lx = colF - cIdx;
          const wobble = (fbmTileable(u, v, 16, 16, 2, 911) - 0.5) * 0.035;
          const grit = (rand() - 0.5) * 8;

          const isMortar = ly < 0.11 + wobble || ly > 0.91 + wobble || lx < 0.05 + wobble || lx > 0.95 + wobble;
          if (isMortar) {
            writePixel(data, width, x, y, 191 * soot + grit, 179 * soot + grit, 156 * soot + grit, 255);
          } else {
            const tone = hash2D(cIdx, rIdx, 16, 16, 929);
            const mottle = fbmTileable(u, v, 12, 12, 3, 947);
            const r = (lerp(141, 168, tone) + (mottle - 0.5) * 18 + grit) * soot;
            const g = (lerp(58, 75, tone) + (mottle - 0.5) * 12 + grit * 0.6) * soot;
            const b = (lerp(44, 57, tone) + (mottle - 0.5) * 10 + grit * 0.5) * soot;
            writePixel(data, width, x, y, r, g, b, 255);
          }
        }
      }
    },
  );
}

/** T-10: Linear mortar depth & clay surface relief map for `fireplaceBrickAlbedoTexture` (192x192, NoColorSpace). */
export function fireplaceMortarReliefTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-fireplace-mortar-relief',
    { width: 192, height: 192, srgb: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping, mipmaps: false },
    (data, width, height) => {
      const rand = createCase02Prng(0xc210907a);
      const rows = 8;
      const cols = 4;
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        const rowF = v * rows;
        const rIdx = Math.floor(rowF);
        const ly = rowF - rIdx;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const colF = u * cols + (rIdx % 2 === 0 ? 0 : 0.5);
          const lx = colF - Math.floor(colF);
          const wobble = (fbmTileable(u, v, 16, 16, 2, 911) - 0.5) * 0.035;
          const isMortar = ly < 0.11 + wobble || ly > 0.91 + wobble || lx < 0.05 + wobble || lx > 0.95 + wobble;
          const clay = fbmTileable(u, v, 20, 20, 2, 977);
          const val = isMortar ? 46 + (rand() - 0.5) * 8 : 196 + (clay - 0.5) * 42 + (rand() - 0.5) * 8;
          writePixel(data, width, x, y, val, val, val, 255);
        }
      }
    },
  );
}

/** T-11: Breathing charcoal hearth ash & glowing orange-amber ember mask (128x128, alpha=0 border). */
export function hearthEmberMaskTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-hearth-ember-mask',
    { width: 128, height: 128, srgb: true, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, mipmaps: false },
    (data, width, height) => {
      const rand = createCase02Prng(0xc211e9be);
      for (let y = 0; y < height; y += 1) {
        const v = y / (height - 1);
        for (let x = 0; x < width; x += 1) {
          const u = x / (width - 1);
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }
          const radial = Math.hypot((u - 0.5) * 1.9, (v - 0.5) * 2.1);
          const mask = 1 - smoothstep(0.45, 0.94, radial);
          if (mask <= 0) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }
          const crack = Math.abs(fbmTileable(u, v, 7, 7, 3, 1103) - 0.5);
          const ember = (1 - smoothstep(0.01, 0.09, crack)) * mask;
          const fine = (rand() - 0.5) * 6;
          const r = lerp(26, 250, ember) + fine;
          const g = lerp(23, 128, ember * ember) + fine * 0.5;
          const b = lerp(22, 34, ember) + fine * 0.4;
          writePixel(data, width, x, y, r, g, b, mask * 248);
        }
      }
    },
  );
}

/** T-12: Natural cross-weave oatmeal linen-cork pinboard backing (128x128, zero glyphs). */
export function linenCorkPinboardTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-linen-cork-pinboard',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping, mipmaps: false },
    (data, width, height) => {
      const rand = createCase02Prng(0xc212c04b);
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const warpThread = Math.sin(u * 64 * Math.PI) * 0.5 + 0.5;
          const weftThread = Math.sin(v * 64 * Math.PI) * 0.5 + 0.5;
          const weave = (x + y) % 2 === 0 ? warpThread : weftThread;
          const cork = fbmTileable(u, v, 16, 16, 3, 1213);
          const fleck = rand() > 0.92 ? -18 : (rand() - 0.5) * 6;

          const r = lerp(179, 200, weave * 0.55 + cork * 0.45) + fleck;
          const g = lerp(152, 175, weave * 0.55 + cork * 0.45) + fleck * 0.9;
          const b = lerp(116, 140, weave * 0.55 + cork * 0.45) + fleck * 0.8;
          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/** Signed silhouette mask in [0, 1] for a stylized 5-lobed wet autumn sugar-maple leaf. */
function mapleLeafMask(u: number, v: number, cx: number, cy: number, scale: number, rotRad: number): number {
  const dx = (u - cx) / scale;
  const dy = (v - cy) / scale;
  const lx = dx * Math.cos(rotRad) + dy * Math.sin(rotRad);
  const ly = -dx * Math.sin(rotRad) + dy * Math.cos(rotRad);
  const r = Math.hypot(lx, ly);
  if (r > 1.15) return 0;
  const theta = Math.atan2(ly, lx);
  // 5-lobed sugar-maple polar contour + slender petiole stem
  const lobe = 0.52 + 0.34 * Math.max(0, Math.cos(5 * (theta - Math.PI / 2))) + 0.14 * Math.sin(theta);
  const blade = ly > -0.45 ? 1 - smoothstep(lobe - 0.08, lobe + 0.06, r) : 0;
  const stem = ly <= 0 && ly > -0.95 && Math.abs(lx) < 0.045 ? 1 : 0;
  return Math.max(blade, stem);
}

/**
 * T-13: Wet storm bay window glass streak & clinging autumn maple-leaf decal (192x192, renderOrder={2}).
 * Strict alpha=0 on outer 1px border ring (R4.4).
 */
export function bayWindowStreakLeafTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-bay-window-streak-leaf',
    { width: 192, height: 192, srgb: true, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, mipmaps: false },
    (data, width, height) => {
      const rand = createCase02Prng(0xc2131eaf);
      const rivulets = Array.from({ length: 28 }, () => ({
        u0: 0.06 + rand() * 0.88,
        topV: 0.42 + rand() * 0.52,
        len: 0.24 + rand() * 0.52,
        halfW: 0.003 + rand() * 0.0032,
        amp: (rand() - 0.5) * 0.015,
        freq: 3.0 + rand() * 4.0,
        slant: -0.02 - rand() * 0.02,
        phase: rand() * Math.PI * 2,
      }));
      const droplets = Array.from({ length: 84 }, () => ({
        u: 0.05 + rand() * 0.9,
        v: 0.05 + rand() * 0.9,
        r: 0.005 + rand() * 0.0085,
      }));

      for (let y = 0; y < height; y += 1) {
        const v = y / (height - 1);
        for (let x = 0; x < width; x += 1) {
          const u = x / (width - 1);
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }
          const borderFade =
            smoothstep(0.005, 0.05, u) *
            smoothstep(0.005, 0.05, 1 - u) *
            smoothstep(0.005, 0.05, v) *
            smoothstep(0.005, 0.05, 1 - v);

          // Cool storm-mist base + warm amber streetlamp bokeh disc
          let r = 136;
          let g = 162;
          let b = 194;
          let alpha = 26;

          const bokehDist = Math.hypot(u - 0.72, v - 0.64);
          if (bokehDist < 0.09) {
            const bMask = 1 - smoothstep(0.02, 0.09, bokehDist);
            r = lerp(r, 238, bMask * 0.42);
            g = lerp(g, 192, bMask * 0.36);
            b = lerp(b, 126, bMask * 0.24);
            alpha += bMask * 22;
          }

          for (const riv of rivulets) {
            const botV = Math.max(0.04, riv.topV - riv.len);
            if (v < botV - 0.02 || v > riv.topV + 0.01) continue;
            const t = clamp01((riv.topV - v) / Math.max(0.01, riv.topV - botV));
            const cu = riv.u0 + riv.slant * t + Math.sin(v * riv.freq * Math.PI * 2 + riv.phase) * riv.amp;
            const du = Math.abs(u - cu);
            if (du < riv.halfW * 2.2) {
              const m = (1 - smoothstep(riv.halfW * 0.3, riv.halfW * 1.9, du)) * (0.3 + 0.7 * t);
              r = lerp(r, 214, m * 0.65);
              g = lerp(g, 232, m * 0.65);
              b = lerp(b, 250, m * 0.65);
              alpha += m * 88;
            }
          }

          for (const drop of droplets) {
            const d = Math.hypot(u - drop.u, v - drop.v);
            if (d < drop.r) {
              const dm = 1 - smoothstep(drop.r * 0.3, drop.r, d);
              r = lerp(r, 216, dm * 0.7);
              g = lerp(g, 234, dm * 0.7);
              b = lerp(b, 250, dm * 0.7);
              alpha += dm * 80;
            }
          }

          // Two wet russet-gold autumn sugar-maple leaves pressed against exterior lower glass
          const leaf1 = mapleLeafMask(u, v, 0.24, 0.22, 0.085, 0.42);
          const leaf2 = mapleLeafMask(u, v, 0.79, 0.17, 0.068, -0.58);
          const leaf = Math.max(leaf1, leaf2);
          if (leaf > 0) {
            r = lerp(r, leaf1 >= leaf2 ? 158 : 182, leaf * 0.88);
            g = lerp(g, leaf1 >= leaf2 ? 64 : 108, leaf * 0.88);
            b = lerp(b, 32, leaf * 0.88);
            alpha = Math.max(alpha, leaf * 218);
          }

          const noise = (rand() - 0.5) * 4;
          writePixel(
            data,
            width,
            x,
            y,
            r + noise,
            g + noise,
            b + noise,
            Math.min(220, alpha) * borderFade,
          );
        }
      }
    },
  );
}

/** T-14a: Wide soft study ambient-occlusion contact shadow (128x128, strict alpha=0 border). */
export function studyContactShadowTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-study-contact-shadow',
    { width: 128, height: 128, srgb: true, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, mipmaps: false },
    (data, width, height) => {
      const rand = createCase02Prng(0xc2145ad0);
      for (let y = 0; y < height; y += 1) {
        const dy = (y + 0.5) / height - 0.5;
        for (let x = 0; x < width; x += 1) {
          const dx = (x + 0.5) / width - 0.5;
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }
          const r = Math.hypot(dx, dy) * 2;
          const falloff = r >= 0.94 ? 0 : (1 - smoothstep(0.12, 0.94, r)) ** 1.5;
          const dither = (rand() - 0.5) * 3;
          writePixel(data, width, x, y, 10, 8, 7, falloff === 0 ? 0 : falloff * 212 + dither);
        }
      }
    },
  );
}

/** T-14b: Sharp leg/plinth contact-shadow core (64x64, strict alpha=0 border). */
export function studyContactCoreTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-study-contact-core',
    { width: 64, height: 64, srgb: true, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, mipmaps: false },
    (data, width, height) => {
      const rand = createCase02Prng(0xc214c04e);
      for (let y = 0; y < height; y += 1) {
        const dy = (y + 0.5) / height - 0.5;
        for (let x = 0; x < width; x += 1) {
          const dx = (x + 0.5) / width - 0.5;
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }
          const r = Math.hypot(dx, dy) * 2;
          const mask = r >= 0.84 ? 0 : 1 - smoothstep(0.44, 0.8, r);
          const dither = (rand() - 0.5) * 3;
          writePixel(data, width, x, y, 6, 5, 5, mask === 0 ? 0 : mask * 238 + dither);
        }
      }
    },
  );
}

function fillShadeRingPool(
  data: Uint8Array,
  width: number,
  height: number,
  seed: number,
  shadeRgb: Rgb,
  maxAlpha: number,
): void {
  const rand = createCase02Prng(seed);
  for (let y = 0; y < height; y += 1) {
    const v = y / (height - 1);
    const dy = (y + 0.5) / height - 0.5;
    for (let x = 0; x < width; x += 1) {
      const u = x / (width - 1);
      const dx = (x + 0.5) / width - 0.5;
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        writePixel(data, width, x, y, 0, 0, 0, 0);
        continue;
      }
      // Transparent in the bright lit focal center, shading smoothly in the mid-annulus,
      // and tapering cleanly back to alpha=0 at quad edges so zero rectangular seams appear (R4.4).
      const r = Math.hypot(dx, dy) * 2;
      const innerRise = smoothstep(0.22, 0.68, r);
      const outerFeather = 1 - smoothstep(0.76, 0.98, r);
      const borderGuard =
        smoothstep(0.01, 0.08, u) *
        smoothstep(0.01, 0.08, 1 - u) *
        smoothstep(0.01, 0.08, v) *
        smoothstep(0.01, 0.08, 1 - v);
      const mask = innerRise * outerFeather * borderGuard;
      const dither = (rand() - 0.5) * 3;
      writePixel(
        data,
        width,
        x,
        y,
        shadeRgb[0] + dither * 0.4,
        shadeRgb[1] + dither * 0.4,
        shadeRgb[2] + dither * 0.4,
        mask <= 0.002 ? 0 : mask * maxAlpha + dither,
      );
    }
  }
}

/** T-15a: Emerald banker's lamp desk shade-pool decal (128x128, non-emissive, alpha=0 border). */
export function bankersLampPoolTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-bankers-lamp-pool',
    { width: 128, height: 128, srgb: true, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, mipmaps: false },
    (data, width, height) => {
      fillShadeRingPool(data, width, height, 0xc215ba9c, [6, 16, 12], 216);
    },
  );
}

/** T-15b: Pleated floor-lamp parlor shade-pool decal (128x128, non-emissive, alpha=0 border). */
export function floorLampPoolTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-floor-lamp-pool',
    { width: 128, height: 128, srgb: true, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, mipmaps: false },
    (data, width, height) => {
      fillShadeRingPool(data, width, height, 0xc215f100, [14, 9, 6], 204);
    },
  );
}

/** Glyph-free radial charging/notification edge halo for `OBJ_05` smartphone dock (64x64, alpha=0 border). */
export function phoneDockEdgeGlowTexture(): DataTexture {
  return getOrBuildTexture(
    'c2-phone-dock-edge-glow',
    { width: 64, height: 64, srgb: true, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, mipmaps: false },
    (data, width, height) => {
      for (let y = 0; y < height; y += 1) {
        const dy = (y + 0.5) / height - 0.5;
        for (let x = 0; x < width; x += 1) {
          const dx = (x + 0.5) / width - 0.5;
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }
          const r = Math.hypot(dx, dy) * 2;
          const falloff = r >= 0.9 ? 0 : (1 - smoothstep(0.06, 0.9, r)) ** 1.65;
          writePixel(data, width, x, y, 184, 218, 255, falloff * 245);
        }
      }
    },
  );
}

function fillMonitorScreen(
  data: Uint8Array,
  width: number,
  height: number,
  kind: MonitorScreenKind,
): void {
  const aspect = width / height;
  const aa = 1.4 / height;
  const midX = aspect * 0.5;

  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    const scanline = y % 2 === 0 ? 1.0 : 0.965;
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const px = u * aspect;
      const py = v;

      if (kind === 'desktop2045') {
        // T-16: Muted slate-indigo desktop (#121926), taskbar & subdued amber lock card (peak luma <= 0.28)
        const glow = 1 - smoothstep(0.08, 0.85, Math.hypot(u - 0.5, v - 0.52));
        const pixel: [number, number, number] = [
          lerp(14, 28, glow),
          lerp(20, 38, glow),
          lerp(32, 58, glow),
        ];
        if (v < 0.08) blendRgb(pixel, [10, 14, 22], 0.95);
        const dCard = sdRoundedBox(px, py, midX, 0.52, aspect * 0.24, 0.22, 0.025);
        if (dCard < aa) {
          blendRgb(pixel, [24, 31, 46], 1 - smoothstep(-aa, aa, dCard));
          const border = (1 - smoothstep(-aa, aa, dCard)) * smoothstep(-0.014 - aa, -0.014 + aa, dCard);
          blendRgb(pixel, [138, 102, 52], border);
        }
        // Subdued lock body + shackle (capped well below 0.28 relative luminance)
        const dLock = sdRoundedBox(px, py, midX, 0.49, 0.055, 0.046, 0.012);
        if (dLock < aa) blendRgb(pixel, [142, 128, 104], 1 - smoothstep(-aa, aa, dLock));
        const shR = Math.hypot(px - midX, py - 0.545);
        if (py >= 0.545 && shR <= 0.038 + aa && shR >= 0.022 - aa) {
          const m = (1 - smoothstep(0.038 - aa, 0.038 + aa, shR)) * smoothstep(0.022 - aa, 0.022 + aa, shR);
          blendRgb(pixel, [142, 128, 104], m);
        }
        writePixel(data, width, x, y, pixel[0] * scanline, pixel[1] * scanline, pixel[2] * scanline, 255);
      } else if (kind === 'privacyCurtain1922') {
        // T-17: Pitch-black Privacy Curtain (#050608) bisected by cold slate ribbon & cyan waveform stripe
        const pixel: [number, number, number] = [5, 6, 9];
        const dRibbon = Math.abs(py - 0.52) - 0.11;
        if (dRibbon < aa) {
          blendRgb(pixel, [18, 26, 36], 1 - smoothstep(-aa, aa, dRibbon));
          const waveY = 0.535 + Math.sin(u * Math.PI * 12) * 0.032 * Math.sin(u * Math.PI);
          const dWave = Math.abs(py - waveY) - 0.006;
          if (dWave < aa) blendRgb(pixel, [112, 214, 232], 1 - smoothstep(-aa, aa, dWave));
          const dBar = sdRoundedBox(px, py, midX, 0.455, aspect * 0.28, 0.012, 0.005);
          if (dBar < aa) blendRgb(pixel, [44, 66, 84], 1 - smoothstep(-aa, aa, dBar));
          const dProg = sdRoundedBox(px, py, midX - aspect * 0.08, 0.455, aspect * 0.19, 0.01, 0.004);
          if (dProg < aa) blendRgb(pixel, [214, 86, 68], 1 - smoothstep(-aa, aa, dProg));
        }
        writePixel(data, width, x, y, pixel[0] * scanline, pixel[1] * scanline, pixel[2] * scanline, 255);
      } else if (kind === 'popupAlert1912') {
        // T-18a: Hijacked cream news columns covered by pulsing crimson modal + bright warning triangle
        const pixel: [number, number, number] = [212, 204, 188];
        if (v > 0.86) blendRgb(pixel, [118, 46, 36], 0.92);
        // Dimmed background overlay
        blendRgb(pixel, [28, 8, 12], 0.72);
        const dModal = sdRoundedBox(px, py, midX, 0.48, aspect * 0.36, 0.31, 0.026);
        if (dModal < aa) {
          blendRgb(pixel, [168, 24, 36], 1 - smoothstep(-aa, aa, dModal));
          const border = (1 - smoothstep(-aa, aa, dModal)) * smoothstep(-0.02 - aa, -0.02 + aa, dModal);
          blendRgb(pixel, [248, 198, 192], border);
        }
        const dTri = sdTriangle(px, py, midX, 0.67, midX - 0.14, 0.42, midX + 0.14, 0.42);
        if (dTri < aa) {
          blendRgb(pixel, [252, 244, 236], 1 - smoothstep(-aa, aa, dTri));
          const dStem = sdRoundedBox(px, py, midX, 0.54, 0.014, 0.045, 0.006);
          const dDot = Math.hypot(px - midX, py - 0.46) - 0.015;
          if (Math.min(dStem, dDot) < aa) {
            blendRgb(pixel, [156, 20, 30], 1 - smoothstep(-aa, aa, Math.min(dStem, dDot)));
          }
        }
        const dCta = sdRoundedBox(px, py, midX, 0.29, aspect * 0.22, 0.044, 0.014);
        if (dCta < aa) blendRgb(pixel, [250, 224, 156], 1 - smoothstep(-aa, aa, dCta));
        writePixel(data, width, x, y, pixel[0] * scanline, pixel[1] * scanline, pixel[2] * scanline, 255);
      } else {
        // T-18b: `calmGuide1914` serene cyan/sage official verification guide + shield geometry
        const glow = 1 - smoothstep(0.06, 0.88, Math.hypot(u - 0.5, v - 0.54));
        const pixel: [number, number, number] = [
          lerp(18, 36, glow),
          lerp(42, 78, glow),
          lerp(46, 84, glow),
        ];
        if (v > 0.88) blendRgb(pixel, [28, 64, 68], 0.95);
        const dPanel = sdRoundedBox(px, py, midX, 0.47, aspect * 0.34, 0.29, 0.026);
        if (dPanel < aa) {
          blendRgb(pixel, [226, 238, 234], 1 - smoothstep(-aa, aa, dPanel));
          const border = (1 - smoothstep(-aa, aa, dPanel)) * smoothstep(-0.016 - aa, -0.016 + aa, dPanel);
          blendRgb(pixel, [68, 154, 142], border);
        }
        // Geometric verification shield + check chevron (zero letters/digits)
        const dShield = sdRoundedBox(px, py, midX, 0.54, 0.088, 0.098, 0.036);
        if (dShield < aa) {
          blendRgb(pixel, [47, 143, 131], 1 - smoothstep(-aa, aa, dShield));
          const c1 = sdSegment(px, py, midX - 0.038, 0.535, midX - 0.008, 0.502);
          const c2 = sdSegment(px, py, midX - 0.008, 0.502, midX + 0.044, 0.572);
          const dc = Math.min(c1, c2) - 0.012;
          if (dc < aa) blendRgb(pixel, [238, 250, 246], 1 - smoothstep(-aa, aa, dc));
        }
        const dRule = sdRoundedBox(px, py, midX, 0.31, aspect * 0.22, 0.022, 0.008);
        if (dRule < aa) blendRgb(pixel, [126, 178, 170], 1 - smoothstep(-aa, aa, dRule));
        writePixel(data, width, x, y, pixel[0] * scanline, pixel[1] * scanline, pixel[2] * scanline, 255);
      }
    }
  }
}

/** T-16..T-18: Cached deterministic glyph-free 24" All-in-One `DataTexture` screen graphic. */
export function monitorScreenTexture(
  kind: MonitorScreenKind,
  aspect = CASE02_DEFAULT_SCREEN_ASPECT,
): DataTexture {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : CASE02_DEFAULT_SCREEN_ASPECT;
  const height = CASE02_SCREEN_TEXTURE_HEIGHT;
  const width = Math.max(16, Math.round(height * safeAspect));
  return getOrBuildTexture(
    `c2-monitor-screen-${kind}@${width}x${height}`,
    {
      width,
      height,
      srgb: true,
      wrapS: ClampToEdgeWrapping,
      wrapT: ClampToEdgeWrapping,
      mipmaps: true,
    },
    (data, w, h) => fillMonitorScreen(data, w, h, kind),
  );
}

/** Peak ITU-R BT.709 / sRGB relative luminance in [0, 1] across default-aspect texels of `kind`. */
export function monitorScreenPeakLuma(kind: MonitorScreenKind): number {
  const cached = PEAK_LUMA_CACHE.get(kind);
  if (cached !== undefined) return cached;

  const tex = monitorScreenTexture(kind, CASE02_DEFAULT_SCREEN_ASPECT);
  const bytes = tex.image.data as Uint8Array;
  let peak = 0;
  for (let i = 0; i < bytes.length; i += 4) {
    const luma = relativeLuminance(bytes[i]!, bytes[i + 1]!, bytes[i + 2]!);
    if (luma > peak) peak = luma;
  }
  PEAK_LUMA_CACHE.set(kind, peak);
  return peak;
}

/**
 * Brightness follow scalar in [0, 1] matching a scene block's `MeshLambertMaterial` or
 * `MeshStandardMaterial` `emissiveIntensity` against `baseIntensity` (R7.6, Property 2).
 */
export function case02ScreenFollowFactor(
  material: Material | readonly Material[] | undefined | null,
  baseIntensity: number,
): number {
  if (material === null || material === undefined || Array.isArray(material)) return 0;
  if (!(material instanceof MeshLambertMaterial) && !(material instanceof MeshStandardMaterial)) {
    return 0;
  }
  if (!Number.isFinite(baseIntensity) || baseIntensity <= 0) return 0;
  const intensity = material.emissiveIntensity;
  if (!Number.isFinite(intensity)) return 0;
  return clamp01(intensity / baseIntensity);
}

/** Returns all ClampToEdge decal and shade-pool textures whose borders must be strictly alpha=0. */
export function getCase02DecalTextures(): readonly DataTexture[] {
  return [
    hearthEmberMaskTexture(),
    bayWindowStreakLeafTexture(),
    studyContactShadowTexture(),
    studyContactCoreTexture(),
    bankersLampPoolTexture(),
    floorLampPoolTexture(),
    phoneDockEdgeGlowTexture(),
  ];
}

/** Returns all canonical singleton textures in the Case #02 PBR & screen library. */
export function getAllCase02Textures(): readonly DataTexture[] {
  return [
    honeyOakAlbedoTexture(),
    honeyOakRoughnessTexture(),
    quarterSawnWalnutTexture(),
    redMahoganySatinTexture(),
    kashanCarpetAlbedoTexture(),
    kashanCarpetRoughnessTexture(),
    williamMorrisWallpaperTexture('clean'),
    williamMorrisWallpaperTexture('northRainLine'),
    shakerWainscotCreamTexture(),
    fireplaceBrickAlbedoTexture(),
    fireplaceMortarReliefTexture(),
    hearthEmberMaskTexture(),
    linenCorkPinboardTexture(),
    bayWindowStreakLeafTexture(),
    studyContactShadowTexture(),
    studyContactCoreTexture(),
    bankersLampPoolTexture(),
    floorLampPoolTexture(),
    monitorScreenTexture('desktop2045'),
    monitorScreenTexture('privacyCurtain1922'),
    monitorScreenTexture('popupAlert1912'),
    monitorScreenTexture('calmGuide1914'),
    phoneDockEdgeGlowTexture(),
  ];
}
