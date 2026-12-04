// Procedural PBR & decal textures for Case #01 (23:40 Present & 23:15 Flashback).
// 100% deterministic math -> Uint8Array RGBA -> THREE.DataTexture singletons.
// Zero external image URLs or network calls (R26.4).
import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  UnsignedByteType,
  type Wrapping,
} from 'three';

/** Deterministic 32-bit PRNG (Mulberry32). Returns values in [0, 1). */
export function createPrng(seed: number): () => number {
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

/** Deterministic tileable 2D hash in [0, 1) with period (periodX, periodY). */
function hash2D(ix: number, iy: number, periodX: number, periodY: number, seed: number): number {
  const wx = ((ix % periodX) + periodX) % periodX;
  const wy = ((iy % periodY) + periodY) % periodY;
  let h = (Math.imul(wx, 374761393) + Math.imul(wy, 668265263) + Math.imul(seed, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Tileable 2D value noise over normalized UV in [0, 1). */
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

function fbmTileable(u: number, v: number, baseFreqX: number, baseFreqY: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = baseFreqX;
  let fy = baseFreqY;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * tileableNoise(u, v, fx, fy, seed + i * 97);
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return sum / norm;
}

function distToSegment2D(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq <= 1e-8) return Math.hypot(px - ax, py - ay);
  const t = clamp01(((px - ax) * abx + (py - ay) * aby) / lenSq);
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
}

type TextureOptions = {
  width: number;
  height: number;
  srgb?: boolean;
  wrapS?: Wrapping;
  wrapT?: Wrapping;
  mipmaps?: boolean;
};

const CACHE = new Map<string, DataTexture>();

function getOrBuildTexture(
  key: string,
  options: TextureOptions,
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

/**
 * Historical Indochine encaustic cement tile (gach bong co dien, 256x256):
 * 2x2 tile sheet with warm cream-ochre field, burnt crimson-terracotta petals
 * & diamond border, dark moss-slate octagram, dark grime joints, and chipped
 * cracked mortar corners.
 */
export function encausticTileTexture(): DataTexture {
  return getOrBuildTexture(
    'encaustic-tile-color',
    { width: 256, height: 256, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0x51a90401);
      const tileSize = width / 2;
      const tileTint = [
        [0, 0, 0],
        [-7, -6, -5],
        [4, 2, -1],
        [-12, -13, -14], // damp aged tile
      ] as const;

      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        const ty = y >= tileSize ? 1 : 0;
        const ly = (y % tileSize) / tileSize;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const tx = x >= tileSize ? 1 : 0;
          const lx = (x % tileSize) / tileSize;
          const tileIdx = ty * 2 + tx;

          const edgeDist = Math.min(lx, 1 - lx, ly, 1 - ly);
          const cornerDist = Math.hypot(Math.min(lx, 1 - lx), Math.min(ly, 1 - ly));
          const grime = fbmTileable(u, v, 8, 8, 3, 101);
          const patina = fbmTileable(u, v, 16, 16, 2, 149);
          const fine = (rand() - 0.5) * 6;

          // Deep grime grout joint & chipped mortar corners
          const groutWidth = 0.022 + 0.008 * grime;
          const cornerChip = cornerDist < 0.085 + (patina - 0.5) * 0.045 && (tileIdx === 1 || tileIdx === 3);
          if (edgeDist < groutWidth || (cornerChip && cornerDist < 0.062)) {
            const gShade = 32 + 16 * grime + fine * 0.4;
            writePixel(data, width, x, y, gShade + 3, gShade + 1, gShade - 3, 255);
            continue;
          }

          // Warm cream-ochre cement field (#cfc09e)
          let r = 205 + (grime - 0.5) * 20 + (patina - 0.5) * 10;
          let g = 190 + (grime - 0.5) * 18 + (patina - 0.5) * 10;
          let b = 154 + (grime - 0.5) * 16 + (patina - 0.5) * 8;

          const sx = Math.abs(lx - 0.5);
          const sy = Math.abs(ly - 0.5);
          const boxDist = Math.max(sx, sy);
          const diagDist = (sx + sy) * 0.7071;
          const radial = Math.hypot(sx, sy);

          // Outer dark moss-slate frame band (#31413c) + inner crimson-terracotta hairline
          if (boxDist > 0.425 && boxDist <= 0.476) {
            r = 49 + (grime - 0.5) * 12;
            g = 65 + (grime - 0.5) * 12;
            b = 60 + (grime - 0.5) * 11;
          } else if (boxDist > 0.392 && boxDist <= 0.415) {
            // Burnt crimson-terracotta border rule (#94382c)
            r = 148 + (grime - 0.5) * 16;
            g = 56 + (grime - 0.5) * 10;
            b = 44 + (grime - 0.5) * 8;
          } else if (sx > 0.34 && sy > 0.34 && boxDist <= 0.425) {
            // Corner terracotta diamond motif
            const cDiag = Math.abs(sx - 0.385) + Math.abs(sy - 0.385);
            if (cDiag < 0.048) {
              r = 146 + (grime - 0.5) * 14;
              g = 58 + (grime - 0.5) * 10;
              b = 46 + (grime - 0.5) * 8;
            }
          }

          // Dark moss-slate 8-pointed octagram star (interlocking square + rotated diamond)
          const inAxisStar = boxDist < 0.255 && boxDist > 0.22;
          const inDiagStar = diagDist < 0.255 && diagDist > 0.22;
          if (inAxisStar || inDiagStar) {
            r = 46 + (grime - 0.5) * 12;
            g = 62 + (grime - 0.5) * 12;
            b = 58 + (grime - 0.5) * 11;
          }

          // Burnt crimson-terracotta 4-petal Indochine lotus & inner rosette
          const petalAngle = Math.atan2(sy, sx);
          const lotusEdge = 0.168 + 0.072 * Math.cos(4 * petalAngle);
          if (radial < lotusEdge && radial > lotusEdge - 0.042) {
            // Burnt crimson-terracotta petals (#96372b)
            r = 152 + (grime - 0.5) * 16;
            g = 56 + (grime - 0.5) * 10;
            b = 43 + (grime - 0.5) * 8;
          } else if (radial <= lotusEdge - 0.042 && radial > 0.074) {
            // Cream-ochre petal highlight inside dark moss outline
            r = 212 + (grime - 0.5) * 14;
            g = 196 + (grime - 0.5) * 12;
            b = 158 + (grime - 0.5) * 10;
          } else if (diagDist < 0.074 && diagDist > 0.056) {
            r = 44 + (grime - 0.5) * 10;
            g = 58 + (grime - 0.5) * 10;
            b = 55 + (grime - 0.5) * 10;
          } else if (diagDist <= 0.056) {
            // Central crimson medallion
            r = 142 + (grime - 0.5) * 14;
            g = 50 + (grime - 0.5) * 10;
            b = 39 + (grime - 0.5) * 8;
          }

          // Fine hairline crack across tile 2 & corner mortar wear
          const crackWave = Math.abs(lx * 0.8 + ly * 0.6 - 0.72 + (patina - 0.5) * 0.09);
          const hasHairline = tileIdx === 2 && crackWave < 0.0065 && radial > 0.12;
          const crackMul = hasHairline ? 0.52 : 1;

          const edgeWear = smoothstep(groutWidth, groutWidth + 0.08, edgeDist);
          const cornerWear = smoothstep(0.02, 0.2, cornerDist);
          const dirtFactor = (0.82 + 0.18 * edgeWear * (0.84 + 0.16 * cornerWear)) * crackMul;

          // Mineral damp stain on tile 3
          let stainMul = 1;
          if (tileIdx === 3) {
            const stainDist = Math.hypot(lx - 0.58, ly - 0.44);
            const stainMask = 1 - smoothstep(0.1, 0.44, stainDist + 0.14 * (grime - 0.5));
            stainMul = 1 - 0.24 * stainMask;
          }

          const tint = tileTint[tileIdx];
          writePixel(
            data,
            width,
            x,
            y,
            (r + tint[0]) * dirtFactor * stainMul + fine,
            (g + tint[1]) * dirtFactor * stainMul + fine,
            (b + tint[2]) * dirtFactor * stainMul + fine,
            255,
          );
        }
      }
    },
  );
}

/** Matching linear roughness map for `encausticTileTexture` (grout matte, worn center semi-matte). */
export function encausticTileRoughnessTexture(): DataTexture {
  return getOrBuildTexture(
    'encaustic-tile-roughness',
    { width: 256, height: 256, srgb: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const tileSize = width / 2;
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        const ly = (y % tileSize) / tileSize;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const lx = (x % tileSize) / tileSize;
          const edgeDist = Math.min(lx, 1 - lx, ly, 1 - ly);
          const wear = fbmTileable(u, v, 8, 8, 2, 211);
          const centerPolish = 1 - smoothstep(0.08, 0.52, Math.hypot(lx - 0.5, ly - 0.5));
          const rough =
            edgeDist < 0.026
              ? 244
              : 186 - 44 * centerPolish + (wear - 0.5) * 26;
          writePixel(data, width, x, y, rough, rough, rough, 255);
        }
      }
    },
  );
}

/**
 * Sickly aged ochre-olive Indochine lime-wash plaster (#9c9273) with soft smoky
 * dark-olive/soot mold blotches, continuous vertical water-seepage streaks, and
 * sparse razor-thin hairline cracks (192x192).
 */
export function plasterWallTexture(): DataTexture {
  return getOrBuildTexture(
    'plaster-wall',
    { width: 192, height: 192, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0x77a11e02);
      const dripColAArr = new Float32Array(width);
      for (let x = 0; x < width; x += 1) {
        dripColAArr[x] = fbmTileable(x / width, 0.25, 16, 2, 3, 491);
      }
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const broad = fbmTileable(u, v, 4, 4, 3, 307);
          const brush = fbmTileable(u, v, 16, 4, 2, 409);
          const dampPatch = fbmTileable(u, v, 3, 3, 3, 457);
          const sootDetail = fbmTileable(u, v, 8, 8, 3, 557);
          const dripColA = dripColAArr[x]!;
          const dripColB = fbmTileable(u, v, 10, 2, 2, 463);
          const speckle = (rand() - 0.5) * 6;

          // Sparse, isolated razor-thin hairline cracks (gated so no closed loops form)
          let crackMask = 0;
          if (dampPatch > 0.64) {
            const warp = (fbmTileable(u, v, 4, 4, 2, 521) - 0.5) * 0.06;
            const ridgeA = Math.abs(fbmTileable(u + warp, v + warp * 0.7, 5, 5, 3, 503) - 0.5);
            const crackGate =
              smoothstep(0.64, 0.8, dampPatch) *
              smoothstep(0.55, 0.78, fbmTileable(u + 0.37, v + 0.19, 3, 3, 2, 599));
            crackMask = (1 - smoothstep(0.0007, 0.0035, ridgeA)) * crackGate;
          }

          // Soft smoky dark-olive/soot mold blotches + subtle mildew speckles
          const smokyBlotch =
            smoothstep(0.45, 0.82, dampPatch) * (0.45 + 0.55 * smoothstep(0.35, 0.78, sootDetail));
          let mildewMask = 0;
          if (dampPatch > 0.56) {
            const sporeField = fbmTileable(u, v, 24, 24, 2, 577);
            mildewMask = smoothstep(0.56, 0.78, dampPatch) * smoothstep(0.7, 0.88, sporeField);
          }

          // Continuous gentle vertical top-down water-seepage streaks
          const dripMask =
            smoothstep(0.42, 0.78, dripColA * 0.68 + dripColB * 0.32) *
            (0.45 + 0.55 * smoothstep(0.38, 0.75, dampPatch));

          // Base #9c9273 = (156, 146, 115)
          let r = 156 + (broad - 0.5) * 24 + (brush - 0.5) * 10 + speckle;
          let g = 146 + (broad - 0.5) * 23 + (brush - 0.5) * 9 + speckle;
          let b = 115 + (broad - 0.5) * 18 + (brush - 0.5) * 7 + speckle * 0.9;

          // Gentle vertical water-seepage olive darkening
          r = lerp(r, r * 0.83, dripMask * 0.45);
          g = lerp(g, g * 0.85, dripMask * 0.45);
          b = lerp(b, b * 0.79, dripMask * 0.45);

          // Soft smoky dark-olive/soot mold blotches
          r = lerp(r, 88, smokyBlotch * 0.36);
          g = lerp(g, 84, smokyBlotch * 0.36);
          b = lerp(b, 62, smokyBlotch * 0.36);

          // Fine mildew spore mottling
          r = lerp(r, 64, mildewMask * 0.5);
          g = lerp(g, 66, mildewMask * 0.5);
          b = lerp(b, 48, mildewMask * 0.5);

          // Soft razor-thin hairline crack (#4a4435)
          r = lerp(r, 74, crackMask * 0.36);
          g = lerp(g, 68, crackMask * 0.36);
          b = lerp(b, 53, crackMask * 0.36);

          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/**
 * Classic Lau Chu Hoa dark-olive/ochre faded Indochine Greek-key / meander border
 * strip with vertical water seepage streaks dripping down from top (256x64).
 */
export function meanderFriezeTexture(): DataTexture {
  return getOrBuildTexture(
    'meander-frieze',
    {
      width: 256,
      height: 64,
      srgb: true,
      wrapS: RepeatWrapping,
      wrapT: RepeatWrapping,
      mipmaps: false,
    },
    (data, width, height) => {
      const rand = createPrng(0x4ea9de70);
      // 10x10 Greek-key meander unit cell (1 = ochre motif, 0 = dark olive ground)
      const pattern = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 1, 0, 1],
        [1, 0, 1, 1, 1, 1, 0, 1, 0, 1],
        [1, 0, 1, 0, 0, 1, 0, 1, 0, 1],
        [1, 0, 1, 0, 0, 0, 0, 1, 0, 1],
        [1, 0, 1, 1, 1, 1, 1, 1, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      ] as const;

      for (let y = 0; y < height; y += 1) {
        const v = y / (height - 1); // 0 = bottom, 1 = top
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const grime = fbmTileable(u, v, 8, 3, 3, 601);
          const wear = fbmTileable(u, v, 18, 6, 2, 631);
          const fine = (rand() - 0.5) * 6;

          // Base dark-olive frieze band (#3f422e)
          let r = 63 + (grime - 0.5) * 16 + fine;
          let g = 66 + (grime - 0.5) * 16 + fine;
          let b = 46 + (grime - 0.5) * 12 + fine * 0.8;

          // Top & bottom molding rules + inner Greek-key meander strip (4 repeats across U)
          const isOuterRule = (v > 0.08 && v < 0.14) || (v > 0.86 && v < 0.92);
          let isMotif = isOuterRule;
          if (v >= 0.22 && v <= 0.78) {
            const cellU = ((u * 4) % 1 + 1) % 1;
            const cellV = (v - 0.22) / 0.56;
            const gx = Math.min(9, Math.floor(cellU * 10));
            const gy = Math.min(9, Math.floor((1 - cellV) * 10));
            isMotif = pattern[gy]![gx] === 1;
          }

          if (isMotif) {
            // Faded ochre pigment (#a9925a) with aged wear-through patches
            const flake = smoothstep(0.68, 0.84, wear);
            r = lerp(169 + (grime - 0.5) * 20, 82, flake) + fine;
            g = lerp(146 + (grime - 0.5) * 18, 76, flake) + fine;
            b = lerp(90 + (grime - 0.5) * 14, 54, flake) + fine * 0.8;
          }

          // Vertical water seepage streaks dripping down from top (v = 1 -> 0)
          const streakNoise = fbmTileable(u, 0.5, 22, 1, 3, 653);
          const dripReach = 0.22 + streakNoise * 0.72;
          const dripMask =
            smoothstep(0.54, 0.82, streakNoise) * smoothstep(1 - dripReach, 1.0, v);
          r = lerp(r, 30, dripMask * 0.74);
          g = lerp(g, 31, dripMask * 0.74);
          b = lerp(b, 22, dripMask * 0.74);

          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/**
 * Soft feathered brown-black ceiling water-rot patches, grime mottling, and thin
 * dark plank/beam joints (192x192, ClampToEdgeWrapping, LinearFilter,
 * generateMipmaps=false; outer borders alpha=0).
 */
export function ceilingRotDecalTexture(): DataTexture {
  return getOrBuildTexture(
    'ceiling-rot-decal',
    {
      width: 192,
      height: 192,
      srgb: true,
      wrapS: ClampToEdgeWrapping,
      wrapT: ClampToEdgeWrapping,
      mipmaps: false,
    },
    (data, width, height) => {
      const rand = createPrng(0xce110707);
      const cracks: ReadonlyArray<{ ax: number; ay: number; bx: number; by: number }> = [
        { ax: 0.34, ay: 0.52, bx: 0.49, by: 0.47 },
        { ax: 0.49, ay: 0.47, bx: 0.64, by: 0.55 },
        { ax: 0.49, ay: 0.47, bx: 0.54, by: 0.33 },
      ];
      for (let y = 0; y < height; y += 1) {
        const v = y / (height - 1);
        for (let x = 0; x < width; x += 1) {
          const u = x / (width - 1);
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }

          const borderFade =
            smoothstep(0.02, 0.18, u) *
            smoothstep(0.02, 0.18, 1 - u) *
            smoothstep(0.02, 0.18, v) *
            smoothstep(0.02, 0.18, 1 - v);

          const blotchA = fbmTileable(u, v, 4, 4, 3, 701);
          const blotchB = fbmTileable(u, v, 9, 9, 3, 719);
          const grimeMottle = fbmTileable(u, v, 16, 16, 2, 743);

          // Multi-lobe soft feathered water-rot patch (no hard contour ring)
          const dMain = Math.hypot((u - 0.5) * 1.15, (v - 0.48) * 1.25);
          const dSat = Math.hypot((u - 0.64) * 1.6, (v - 0.62) * 1.5);
          const lobeMain = 1 - smoothstep(0.1, 0.46, dMain + (blotchA - 0.5) * 0.24);
          const lobeSat = (1 - smoothstep(0.08, 0.32, dSat + (blotchB - 0.5) * 0.16)) * 0.72;
          const rotDensity =
            clamp01(Math.max(lobeMain, lobeSat) * (0.48 + 0.65 * blotchB)) * borderFade;

          // Thin dark ceiling plank / beam joint seams softened by rot & border fade
          const seamNoise = (blotchB - 0.5) * 0.004;
          const seam1 = Math.abs(v - (0.31 + seamNoise));
          const seam2 = Math.abs(v - (0.54 - seamNoise));
          const seam3 = Math.abs(v - (0.73 + seamNoise));
          const minSeam = Math.min(seam1, seam2, seam3);
          const plankJoint =
            (1 - smoothstep(0.002, 0.007, minSeam)) *
            smoothstep(0.08, 0.35, rotDensity) *
            0.78;

          // Short branching linear fissure inside darkest rot core
          let fissure = 0;
          for (const seg of cracks) {
            const d = distToSegment2D(u, v, seg.ax, seg.ay, seg.bx, seg.by);
            fissure = Math.max(fissure, 1 - smoothstep(0.0015, 0.0055, d));
          }
          fissure *= smoothstep(0.15, 0.45, rotDensity) * 0.75;

          const jointOrCrack = Math.max(plankJoint, fissure);
          const fine = (rand() - 0.5) * 6;

          let r = lerp(70, 24, rotDensity) + (grimeMottle - 0.5) * 16 + fine;
          let g = lerp(55, 19, rotDensity) + (grimeMottle - 0.5) * 13 + fine * 0.8;
          let b = lerp(38, 14, rotDensity) + (grimeMottle - 0.5) * 10 + fine * 0.6;

          r = lerp(r, 12, jointOrCrack);
          g = lerp(g, 10, jointOrCrack);
          b = lerp(b, 8, jointOrCrack);

          const alpha = clamp01(rotDensity * 0.88 + jointOrCrack * 0.35) * 238;
          writePixel(data, width, x, y, r, g, b, alpha);
        }
      }
    },
  );
}

/**
 * Dark water-leak damp stain decal (128x128): vertical top-to-bottom streaking
 * water-seepage & black mold blotches. Zero alpha on all 4 borders.
 */
export function dampStainDecalTexture(): DataTexture {
  return getOrBuildTexture(
    'damp-stain-decal',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0xda9957a1);
      for (let y = 0; y < height; y += 1) {
        const v = y / (height - 1); // 0 = bottom, 1 = top (near ceiling)
        for (let x = 0; x < width; x += 1) {
          const u = x / (width - 1);
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }
          const borderFade =
            smoothstep(0.03, 0.16, u) *
            smoothstep(0.03, 0.16, 1 - u) *
            smoothstep(0.03, 0.18, v) *
            smoothstep(0.02, 0.1, 1 - v);

          const streaks = fbmTileable(u, 0.4, 18, 2, 3, 613);
          const blotch = fbmTileable(u, v, 6, 6, 3, 677);
          const centerSpread = 1 - smoothstep(0.08, 0.46, Math.abs(u - 0.5) * (1.28 - 0.42 * v));
          const verticalReach = smoothstep(0.06, 0.72, v + (streaks - 0.46) * 0.62);
          const streakFingers = 0.52 + 0.68 * streaks;
          const density = clamp01(centerSpread * verticalReach * streakFingers * (0.55 + 0.6 * blotch)) * borderFade;

          // Dark black mold blotches concentrated near upper damp core
          const moldNoise = fbmTileable(u, v, 14, 14, 2, 691);
          const mold = smoothstep(0.35, 0.72, density) * smoothstep(0.52, 0.76, moldNoise);
          const tideRing = Math.exp(-((density - 0.28) ** 2) / 0.011) * borderFade;
          const fine = (rand() - 0.5) * 5;

          const alpha = clamp01(density * 0.86 + tideRing * 0.28 + mold * 0.15) * 255;
          let r = lerp(74, 28, density) + fine;
          let g = lerp(72, 29, density) + fine;
          let b = lerp(58, 22, density) + fine;

          r = lerp(r, 14, mold * 0.78);
          g = lerp(g, 16, mold * 0.78);
          b = lerp(b, 13, mold * 0.78);

          writePixel(data, width, x, y, r, g, b, alpha);
        }
      }
    },
  );
}

/**
 * Irregular peeling plaster decal (128x128) exposing vivid weathered terracotta-red
 * bricks (#9f3e2d..#b85038) with pale sandy lime mortar, dark depth shadow under
 * overhanging plaster rim, chalky white fracture lip, and clean alpha=0 corners.
 */
export function exposedBrickDecalTexture(): DataTexture {
  return getOrBuildTexture(
    'exposed-brick-decal',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0xbc1c4005);
      for (let y = 0; y < height; y += 1) {
        const v = y / (height - 1);
        for (let x = 0; x < width; x += 1) {
          const u = x / (width - 1);
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }

          const shapeNoise = fbmTileable(u, v, 5, 5, 3, 733);
          const detailNoise = fbmTileable(u, v, 16, 16, 3, 787);
          const dist = Math.hypot((u - 0.5) * 1.14, (v - 0.5) * 1.24);
          const radius = 0.35 + (shapeNoise - 0.5) * 0.24 + (detailNoise - 0.5) * 0.1;

          // Keep corners & outer border strictly alpha = 0
          if (dist > radius + 0.05 || u < 0.045 || u > 0.955 || v < 0.045 || v > 0.955) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }

          // Broken chalky white fracture lip & inner dark depth shadow rim
          if (dist > radius) {
            const lipT = (dist - radius) / 0.05;
            const alpha = (1 - smoothstep(0.32, 1.0, lipT)) * 242;
            const isInnerShadow = lipT < 0.28;
            const shade = isInnerShadow ? 32 : 210 + (detailNoise - 0.5) * 24;
            writePixel(data, width, x, y, shade, shade + 2, shade - 4, alpha);
            continue;
          }

          // Running-bond weathered terracotta-red bricks
          const brickRows = 7;
          const rowF = v * brickRows;
          const rowIdx = Math.floor(rowF);
          const rowLocalY = rowF - rowIdx;
          const colF = u * 3.4 + (rowIdx % 2 === 0 ? 0 : 0.5);
          const colIdx = Math.floor(colF);
          const colLocalX = colF - colIdx;

          const mortarWobble = (detailNoise - 0.5) * 0.04;
          const mortarH = rowLocalY < 0.13 + mortarWobble || rowLocalY > 0.9 + mortarWobble;
          const mortarV = colLocalX < 0.065 + mortarWobble || colLocalX > 0.95 + mortarWobble;
          const grit = (rand() - 0.5) * 12;

          // Strong cavity depth shadow right under overhanging plaster rim (especially top)
          const overhangDepth = v > 0.5 ? 0.13 : 0.085;
          const cavityShade = 0.52 + 0.48 * smoothstep(0, overhangDepth, radius - dist);

          if (mortarH || mortarV) {
            // Pale sandy lime mortar (#c4b79b)
            const mr = (192 + (detailNoise - 0.5) * 26 + grit) * cavityShade;
            const mg = (179 + (detailNoise - 0.5) * 24 + grit) * cavityShade;
            const mb = (152 + (detailNoise - 0.5) * 20 + grit) * cavityShade;
            writePixel(data, width, x, y, mr, mg, mb, 255);
          } else {
            // Vivid weathered terracotta-red bricks (#9f3e2d .. #b85038)
            const brickTone = hash2D(colIdx, rowIdx, 16, 16, 811);
            const br = lerp(159, 184, brickTone) + (detailNoise - 0.5) * 22 + grit;
            const bg = lerp(62, 80, brickTone) + (detailNoise - 0.5) * 14 + grit * 0.5;
            const bb = lerp(45, 56, brickTone) + (detailNoise - 0.5) * 10 + grit * 0.4;
            writePixel(data, width, x, y, br * cavityShade, bg * cavityShade, bb * cavityShade, 255);
          }
        }
      }
    },
  );
}

/**
 * Lengthwise dark mahogany/teak wood veneer with subtle grain fibers and a
 * slightly lighter worn front wrist zone (used on the desk, wainscot, cabinet).
 */
export function woodVeneerTexture(): DataTexture {
  return getOrBuildTexture(
    'wood-veneer',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0x900d7711);
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        const wristWear = Math.exp(-((v - 0.2) ** 2) / 0.014) * smoothstep(0.15, 0.42, 1 - Math.abs(v - 0.2));
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const warp = fbmTileable(u, v, 2, 6, 2, 907) * 0.15;
          const grain = fbmTileable(u, v + warp, 4, 32, 3, 941);
          const ring = Math.sin((v * 14 + warp * 18) * Math.PI * 2) * 0.5 + 0.5;
          const pore = (rand() - 0.5) * 5;

          const fiber = grain * 0.72 + ring * 0.28;
          let r = lerp(84, 128, fiber) + pore;
          let g = lerp(54, 86, fiber) + pore * 0.7;
          let b = lerp(35, 57, fiber) + pore * 0.5;

          r = lerp(r, r + 24, wristWear * 0.55);
          g = lerp(g, g + 20, wristWear * 0.55);
          b = lerp(b, b + 14, wristWear * 0.55);

          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/**
 * Aged colonial sage/sea-green painted door (#3a645a) with LARGE dramatic
 * organic islands of flaking missing paint exposing warm-brown timber grain
 * (#7a4f2d) & dark crisp paint-curl borders (192x192).
 */
export function peelingDoorTexture(): DataTexture {
  return getOrBuildTexture(
    'peeling-door',
    { width: 192, height: 192, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0xd0047ea1);
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const warp = fbmTileable(u, v, 3, 6, 2, 1009) * 0.12;
          const woodGrain = fbmTileable(u + warp * 0.25, v, 28, 4, 3, 1013);
          const woodRing = Math.sin((u * 18 + warp * 12) * Math.PI * 2) * 0.5 + 0.5;
          const broadPeel = fbmTileable(u, v, 3, 4, 3, 1061);
          const edgeJag = fbmTileable(u, v, 14, 14, 2, 1087);
          const fine = (rand() - 0.5) * 5;

          // Door panel seams + damp lower rail pool drive large organic peeling islands
          const edgeBand = Math.min(
            Math.abs(u - 0.14),
            Math.abs(u - 0.86),
            Math.abs(v - 0.1),
            Math.abs(v - 0.5),
            Math.abs(v - 0.9),
          );
          const bottomDamp = 1 - smoothstep(0.0, 0.28, v);
          const seamPull = 1 - smoothstep(0.0, 0.12, edgeBand);
          const peelScore =
            broadPeel * 0.78 +
            (edgeJag - 0.5) * 0.22 +
            0.24 * seamPull +
            0.22 * bottomDamp;

          if (peelScore > 0.58) {
            // Exposed rich warm-brown timber (#7a4f2d) with crisp grain fibers
            const grainMix = woodGrain * 0.72 + woodRing * 0.28;
            const shadowLip = smoothstep(0.58, 0.61, peelScore);
            const r = lerp(92, 136, grainMix) * (0.72 + 0.28 * shadowLip) + fine;
            const g = lerp(58, 88, grainMix) * (0.72 + 0.28 * shadowLip) + fine * 0.7;
            const b = lerp(33, 52, grainMix) * (0.72 + 0.28 * shadowLip) + fine * 0.5;
            writePixel(data, width, x, y, r, g, b, 255);
          } else if (peelScore > 0.555) {
            // Dark crisp paint-curl shadow lip where flaking paint lifts off timber
            writePixel(data, width, x, y, 25 + fine * 0.4, 38 + fine * 0.4, 34 + fine * 0.4, 255);
          } else if (peelScore > 0.53) {
            // Pale curled flaking paint highlight rim
            const c = 128 + (edgeJag - 0.5) * 20 + fine;
            writePixel(data, width, x, y, c - 12, c + 12, c + 4, 255);
          } else {
            // Aged colonial sage/sea-green paint (#3a645a) with vertical grime streaks
            const streak = fbmTileable(u, v, 12, 3, 2, 1097);
            const patina = fbmTileable(u, v, 5, 5, 2, 1117);
            const r = 58 + (streak - 0.5) * 18 + (patina - 0.5) * 12 + fine;
            const g = 100 + (streak - 0.5) * 22 + (patina - 0.5) * 14 + fine;
            const b = 90 + (streak - 0.5) * 18 + (patina - 0.5) * 12 + fine;
            writePixel(data, width, x, y, r, g, b, 255);
          }
        }
      }
    },
  );
}

/**
 * Moody dark Saigon stormy night outside window (256x256, ClampToEdgeWrapping,
 * LinearFilter, generateMipmaps=false): faint storm clouds, silhouetted colonial
 * courtyard eaves, and jagged bare wet tree branch silhouettes against dim
 * midnight-slate sky.
 */
export function rainyNightBackdropTexture(): DataTexture {
  return getOrBuildTexture(
    'rainy-night-backdrop',
    {
      width: 256,
      height: 256,
      srgb: true,
      wrapS: ClampToEdgeWrapping,
      wrapT: ClampToEdgeWrapping,
      mipmaps: false,
    },
    (data, width, height) => {
      const rand = createPrng(0x2a147168);

      // Bare jagged storm-whipped branch segments reaching from left & right edges
      const branches = (
        [
          // Left tree bough & forks
          { ax: -0.02, ay: 0.42, bx: 0.16, by: 0.56, r: 0.011 },
          { ax: 0.16, ay: 0.56, bx: 0.29, by: 0.67, r: 0.0075 },
          { ax: 0.29, ay: 0.67, bx: 0.41, by: 0.78, r: 0.0045 },
          { ax: 0.16, ay: 0.56, bx: 0.22, by: 0.74, r: 0.005 },
          { ax: 0.22, ay: 0.74, bx: 0.17, by: 0.89, r: 0.003 },
          { ax: 0.29, ay: 0.67, bx: 0.36, by: 0.61, r: 0.0035 },
          // Right courtyard tree branches
          { ax: 1.02, ay: 0.48, bx: 0.82, by: 0.61, r: 0.01 },
          { ax: 0.82, ay: 0.61, bx: 0.68, by: 0.73, r: 0.0065 },
          { ax: 0.68, ay: 0.73, bx: 0.57, by: 0.84, r: 0.0038 },
          { ax: 0.82, ay: 0.61, bx: 0.74, by: 0.52, r: 0.0045 },
          { ax: 0.68, ay: 0.73, bx: 0.75, by: 0.88, r: 0.003 },
        ] as const
      ).map((br) => {
        const pad = br.r * 1.5;
        return {
          ...br,
          minX: Math.min(br.ax, br.bx) - pad,
          maxX: Math.max(br.ax, br.bx) + pad,
          minY: Math.min(br.ay, br.by) - pad,
          maxY: Math.max(br.ay, br.by) + pad,
        };
      });

      for (let y = 0; y < height; y += 1) {
        const v = y / (height - 1); // 0 = bottom, 1 = top
        for (let x = 0; x < width; x += 1) {
          const u = x / (width - 1);
          const cloudA = fbmTileable(u, v, 3, 4, 3, 1601);
          const cloudB = fbmTileable(u + 0.12, v, 6, 7, 2, 1627);
          const fine = (rand() - 0.5) * 3;

          // Dim midnight-slate storm sky with faint horizon cloud glow
          const horizonGlow = Math.exp(-((v - 0.36) ** 2) / 0.11);
          const cloudMix = clamp01(cloudA * 0.65 + cloudB * 0.35);
          let r = lerp(11, 24, cloudMix * (0.45 + 0.55 * horizonGlow)) + fine;
          let g = lerp(17, 34, cloudMix * (0.45 + 0.55 * horizonGlow)) + fine;
          let b = lerp(28, 52, cloudMix * (0.48 + 0.52 * horizonGlow)) + fine;

          // Silhouetted colonial courtyard tiled eaves & shuttered block rooflines
          const leftEaveRoof = v < 0.29 - Math.max(0, u - 0.08) * 0.24 && u < 0.44;
          const leftEaveOverhang = Math.abs(v - (0.29 - Math.max(0, u - 0.08) * 0.24)) < 0.015 && u < 0.46;
          const rightEaveRoof = v < 0.33 - Math.max(0, 0.92 - u) * 0.26 && u > 0.54;
          const rightEaveOverhang = Math.abs(v - (0.33 - Math.max(0, 0.92 - u) * 0.26)) < 0.015 && u > 0.52;
          const courtyardWall = v < 0.16;

          if (leftEaveRoof || leftEaveOverhang || rightEaveRoof || rightEaveOverhang || courtyardWall) {
            // Very dark silhouette with subtle wet slate edge tint
            r = 5 + fine * 0.4;
            g = 8 + fine * 0.4;
            b = 13 + fine * 0.4;
            if (leftEaveOverhang || rightEaveOverhang) {
              r += 4;
              g += 6;
              b += 9;
            }
          }

          // Bare wet tree branch silhouettes
          let branchCov = 0;
          let wetRim = 0;
          for (const br of branches) {
            if (u < br.minX || u > br.maxX || v < br.minY || v > br.maxY) continue;
            const d = distToSegment2D(u, v, br.ax, br.ay, br.bx, br.by);
            if (d < br.r * 1.45) {
              branchCov = Math.max(branchCov, 1 - smoothstep(br.r * 0.6, br.r * 1.15, d));
              if (d > br.r * 0.85) wetRim = Math.max(wetRim, 0.35);
            }
          }
          if (branchCov > 0) {
            r = lerp(r, 4 + wetRim * 14, branchCov);
            g = lerp(g, 6 + wetRim * 18, branchCov);
            b = lerp(b, 10 + wetRim * 24, branchCov);
          }

          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/**
 * Dark aged corkboard texture (256x256, ClampToEdgeWrapping, LinearFilter,
 * generateMipmaps=false) with paper notes, blank dossier slips, subtle pushpin
 * holes, red yarn trace lines & grime (used on OBJ_06 3D wall frame).
 */
export function corkboardDossierTexture(): DataTexture {
  return getOrBuildTexture(
    'corkboard-dossier',
    {
      width: 256,
      height: 256,
      srgb: true,
      wrapS: ClampToEdgeWrapping,
      wrapT: ClampToEdgeWrapping,
      mipmaps: false,
    },
    (data, width, height) => {
      const rand = createPrng(0xc04b0a4d);
      const slips = [
        { cx: 0.25, cy: 0.68, hw: 0.14, hh: 0.13, rot: 0.08, tone: [208, 194, 162], pinColor: [148, 34, 28] },
        { cx: 0.68, cy: 0.72, hw: 0.16, hh: 0.12, rot: -0.06, tone: [198, 186, 158], pinColor: [148, 34, 28] },
        { cx: 0.3, cy: 0.3, hw: 0.15, hh: 0.12, rot: -0.05, tone: [214, 204, 178], pinColor: [164, 134, 72] },
        { cx: 0.72, cy: 0.32, hw: 0.13, hh: 0.14, rot: 0.07, tone: [194, 180, 148], pinColor: [148, 34, 28] },
      ] as const;

      const pinholes = Array.from({ length: 24 }, () => ({
        u: 0.08 + rand() * 0.84,
        v: 0.08 + rand() * 0.84,
      }));

      for (let y = 0; y < height; y += 1) {
        const v = y / (height - 1);
        for (let x = 0; x < width; x += 1) {
          const u = x / (width - 1);
          const corkCoarse = fbmTileable(u, v, 14, 14, 3, 1709);
          const corkFine = fbmTileable(u, v, 42, 42, 2, 1723);
          const grime = fbmTileable(u, v, 4, 4, 2, 1741);
          const vig = 1 - 0.34 * smoothstep(0.25, 0.72, Math.hypot(u - 0.5, v - 0.5));
          const fine = (rand() - 0.5) * 7;

          // Dark aged cork base
          let r = (84 + (corkCoarse - 0.5) * 28 + (corkFine - 0.5) * 16 - grime * 16) * vig + fine;
          let g = (58 + (corkCoarse - 0.5) * 20 + (corkFine - 0.5) * 12 - grime * 12) * vig + fine * 0.8;
          let b = (38 + (corkCoarse - 0.5) * 14 + (corkFine - 0.5) * 8 - grime * 9) * vig + fine * 0.6;

          // Subtle dark pushpin holes scattered on cork
          for (const hole of pinholes) {
            if (Math.abs(u - hole.u) >= 0.008 || Math.abs(v - hole.v) >= 0.008) continue;
            const hd = Math.hypot(u - hole.u, v - hole.v);
            if (hd < 0.008) {
              const holeMask = 1 - smoothstep(0.002, 0.008, hd);
              r = lerp(r, 22, holeMask * 0.75);
              g = lerp(g, 15, holeMask * 0.75);
              b = lerp(b, 10, holeMask * 0.75);
            }
          }

          // Pinned blank dossier slips & paper notes with drop shadows + ruled lines + pushpins
          for (const slip of slips) {
            const dx = u - slip.cx;
            const dy = v - slip.cy;
            const c = Math.cos(slip.rot);
            const s = Math.sin(slip.rot);
            const lx = dx * c + dy * s;
            const ly = -dx * s + dy * c;

            // Soft drop shadow behind note
            const sdx = lx - 0.009;
            const sdy = ly + 0.011;
            if (Math.abs(sdx) < slip.hw + 0.012 && Math.abs(sdy) < slip.hh + 0.012) {
              const edgeD = Math.max(Math.abs(sdx) - slip.hw, Math.abs(sdy) - slip.hh);
              const sh = 1 - smoothstep(-0.004, 0.014, edgeD);
              r = lerp(r, 18, sh * 0.55);
              g = lerp(g, 12, sh * 0.55);
              b = lerp(b, 9, sh * 0.55);
            }

            if (Math.abs(lx) <= slip.hw && Math.abs(ly) <= slip.hh) {
              const paperWear = (corkCoarse - 0.5) * 14 + fine * 0.5;
              r = slip.tone[0] + paperWear;
              g = slip.tone[1] + paperWear;
              b = slip.tone[2] + paperWear * 0.9;

              // Faint ruled lines & red margin bar on dossier slip (no text/codes)
              const linePhase = ((ly + slip.hh) / (slip.hh * 2)) * 7;
              const isRule = Math.abs(linePhase - Math.round(linePhase)) < 0.09 && ly < slip.hh * 0.65;
              const isHeaderBar = ly > slip.hh * 0.62 && ly < slip.hh * 0.7 && Math.abs(lx) < slip.hw * 0.78;
              if (isHeaderBar) {
                r -= 46;
                g -= 52;
                b -= 48;
              } else if (isRule) {
                r -= 24;
                g -= 22;
                b -= 16;
              }
            }

            // Pushpin head near top center of each note
            const pinDist = Math.hypot(lx, ly - slip.hh * 0.78);
            if (pinDist < 0.015) {
              const pinMask = 1 - smoothstep(0.01, 0.015, pinDist);
              r = lerp(r, slip.pinColor[0], pinMask);
              g = lerp(g, slip.pinColor[1], pinMask);
              b = lerp(b, slip.pinColor[2], pinMask);
            }
          }

          // Faint taut dark-red dossier string threads connecting pushpins
          const thread1 = distToSegment2D(u, v, 0.25, 0.78, 0.68, 0.81);
          const thread2 = distToSegment2D(u, v, 0.68, 0.81, 0.72, 0.43);
          const threadDist = Math.min(thread1, thread2);
          if (threadDist < 0.0045) {
            const tCov = 1 - smoothstep(0.0015, 0.0045, threadDist);
            r = lerp(r, 126, tCov * 0.85);
            g = lerp(g, 28, tCov * 0.85);
            b = lerp(b, 26, tCov * 0.85);
          }

          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/**
 * Chair floor drag scuff decal: twin tapered dark scrape tracks left when the
 * wooden chair was shoved back and toppled.
 */
export function chairScuffDecalTexture(): DataTexture {
  return getOrBuildTexture(
    'chair-scuff-decal',
    { width: 64, height: 64, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      for (let y = 0; y < height; y += 1) {
        const v = y / height; // 0 -> 1 along drag length
        const lengthFade = smoothstep(0.06, 0.22, v) * smoothstep(0.06, 0.24, 1 - v);
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const borderX = smoothstep(0.05, 0.14, u) * smoothstep(0.05, 0.14, 1 - u);
          const grit = fbmTileable(u, v, 8, 20, 2, 1201);
          const curve = 0.04 * Math.sin(v * Math.PI);

          const track1 = Math.exp(-((u - (0.34 + curve)) ** 2) / 0.0026);
          const track2 = Math.exp(-((u - (0.68 + curve * 0.7)) ** 2) / 0.0019) * 0.78;
          const skip = smoothstep(0.28, 0.62, grit);
          const alpha = clamp01((track1 + track2) * skip * lengthFade * borderX * 0.85) * 255;

          writePixel(data, width, x, y, 28, 23, 20, alpha);
        }
      }
    },
  );
}

/** Soft elliptical ambient-occlusion contact shadow decal. */
export function contactShadowTexture(): DataTexture {
  return getOrBuildTexture(
    'contact-shadow-decal',
    { width: 64, height: 64, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      for (let y = 0; y < height; y += 1) {
        const dy = (y + 0.5) / height - 0.5;
        for (let x = 0; x < width; x += 1) {
          const dx = (x + 0.5) / width - 0.5;
          const r = Math.hypot(dx, dy) * 2;
          const falloff = r >= 0.88 ? 0 : (1 - smoothstep(0.12, 0.88, r)) ** 1.5;
          writePixel(data, width, x, y, 5, 7, 10, falloff * 185);
        }
      }
    },
  );
}

/** Faint amber-brown tea cup stain ring on the desk surface (shared in 23:40 & 23:15). */
export function cupRingDecalTexture(): DataTexture {
  return getOrBuildTexture(
    'cup-ring-decal',
    { width: 64, height: 64, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      for (let y = 0; y < height; y += 1) {
        const v = (y + 0.5) / height;
        const dy = v - 0.5;
        for (let x = 0; x < width; x += 1) {
          const u = (x + 0.5) / width;
          const dx = u - 0.5;
          const r = Math.hypot(dx, dy);
          if (r > 0.43) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }
          const angle = Math.atan2(dy, dx);
          const wobble = fbmTileable(u, v, 6, 6, 3, 1303);
          const ringBand = Math.exp(-((r - 0.33) ** 2) / 0.0009);
          const secondArc = Math.exp(-((r - 0.305) ** 2) / 0.0006) * clamp01(Math.sin(angle + 1.1));
          const gapMask = clamp01(0.45 + 0.75 * wobble + 0.25 * Math.cos(angle - 0.6));
          const alpha = clamp01((ringBand * 0.65 + secondArc * 0.35) * gapMask) * 165;

          writePixel(data, width, x, y, 66, 39, 20, alpha);
        }
      }
    },
  );
}

/**
 * Fibrous jagged torn white paper edge strip (`v = 0` solid paper core,
 * `v -> 1` irregular fibrous cellulose tear fading to transparent).
 */
export function tornPaperEdgeTexture(): DataTexture {
  return getOrBuildTexture(
    'torn-paper-edge',
    { width: 128, height: 64, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0x704e9a9e);
      for (let x = 0; x < width; x += 1) {
        const u = x / width;
        const tear =
          0.48 +
          0.16 * Math.sin(u * Math.PI * 2 * 3 + 0.4) +
          0.09 * Math.sin(u * Math.PI * 2 * 7 + 1.9) +
          0.06 * Math.cos(u * Math.PI * 2 * 13 + 0.8) +
          (fbmTileable(u, 0.5, 24, 4, 3, 1409) - 0.5) * 0.18;

        for (let y = 0; y < height; y += 1) {
          const v = y / (height - 1);
          const fiber = fbmTileable(u, v, 32, 16, 3, 1451);
          const fuzz = (fiber - 0.5) * 0.1;
          const alpha = y === height - 1 ? 0 : 1 - smoothstep(tear - 0.08 + fuzz, tear + 0.07 + fuzz, v);
          const grain = (rand() - 0.5) * 6 + (fiber - 0.5) * 14;
          writePixel(data, width, x, y, 240 + grain, 236 + grain, 226 + grain, alpha * 255);
        }
      }
    },
  );
}

/**
 * Warm sepia/amber stylized family portrait of ONLY two people: Ms. Lan (left,
 * soft bun silhouette) and Minh (right, slightly taller). Strictly no extra
 * person, no text, and no digits/codes.
 */
export function familyPortraitTexture(): DataTexture {
  return getOrBuildTexture(
    'family-portrait',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      for (let y = 0; y < height; y += 1) {
        const v = y / (height - 1); // 0 = bottom, 1 = top
        for (let x = 0; x < width; x += 1) {
          const u = x / (width - 1);
          const paperGrain = fbmTileable(u, v, 16, 16, 3, 1511);

          const matBorder = u < 0.06 || u > 0.94 || v < 0.06 || v > 0.94;
          if (matBorder) {
            const m = 208 + (paperGrain - 0.5) * 10;
            writePixel(data, width, x, y, m, m - 9, m - 24, 255);
            continue;
          }

          const vig = 1 - 0.42 * smoothstep(0.15, 0.72, Math.hypot(u - 0.5, v - 0.55));
          let r = (196 + (paperGrain - 0.5) * 12) * vig;
          let g = (167 + (paperGrain - 0.5) * 10) * vig;
          let b = (128 + (paperGrain - 0.5) * 8) * vig;

          const lanHead = Math.hypot((u - 0.36) / 0.082, (v - 0.57) / 0.102);
          const lanBun = Math.hypot((u - 0.34) / 0.048, (v - 0.665) / 0.046);
          const lanShoulders = v < 0.47 && Math.hypot((u - 0.36) / 0.115, (v - 0.18) / 0.31) < 1;

          const minhHead = Math.hypot((u - 0.64) / 0.085, (v - 0.63) / 0.11);
          const minhHair = v > 0.62 && Math.hypot((u - 0.64) / 0.09, (v - 0.665) / 0.082) < 1;
          const minhShoulders = v < 0.53 && Math.hypot((u - 0.64) / 0.122, (v - 0.19) / 0.35) < 1;

          if (lanShoulders) {
            r = 98 + (paperGrain - 0.5) * 8;
            g = 58 + (paperGrain - 0.5) * 6;
            b = 52 + (paperGrain - 0.5) * 6;
          }
          if (minhShoulders) {
            r = 58 + (paperGrain - 0.5) * 7;
            g = 72 + (paperGrain - 0.5) * 7;
            b = 82 + (paperGrain - 0.5) * 7;
          }
          if (lanHead < 1) {
            const hairMask = v > 0.605 || Math.abs(u - 0.37) > 0.068;
            r = hairMask ? 46 : 176;
            g = hairMask ? 36 : 138;
            b = hairMask ? 32 : 104;
          }
          if (lanBun < 1) {
            r = 44;
            g = 34;
            b = 30;
          }
          if (minhHead < 1) {
            r = 172;
            g = 134;
            b = 100;
          }
          if (minhHair) {
            r = 40;
            g = 32;
            b = 29;
          }

          writePixel(data, width, x, y, r, g, b, 255);
        }
      }
    },
  );
}

/** Returns a cached tiled variant sharing the underlying RGBA buffer without mutating the base singleton. */
export function withRepeat(base: DataTexture, repeatX: number, repeatY: number): DataTexture {
  if (repeatX === 1 && repeatY === 1) return base;
  const key = `${base.name}@${repeatX}x${repeatY}`;
  const cached = CACHE.get(key);
  if (cached !== undefined) return cached;
  const clone = base.clone();
  clone.name = key;
  clone.repeat.set(repeatX, repeatY);
  clone.needsUpdate = true;
  CACHE.set(key, clone);
  return clone;
}

/** Returns all procedural textures as a record for deterministic inspection in unit tests. */
export function getAllProceduralTextures() {
  return {
    encausticTile: encausticTileTexture(),
    encausticTileRoughness: encausticTileRoughnessTexture(),
    plasterWall: plasterWallTexture(),
    dampStainDecal: dampStainDecalTexture(),
    exposedBrickDecal: exposedBrickDecalTexture(),
    woodVeneer: woodVeneerTexture(),
    peelingDoor: peelingDoorTexture(),
    chairScuffDecal: chairScuffDecalTexture(),
    contactShadow: contactShadowTexture(),
    cupRingDecal: cupRingDecalTexture(),
    tornPaperEdge: tornPaperEdgeTexture(),
    familyPortrait: familyPortraitTexture(),
  } as const;
}
