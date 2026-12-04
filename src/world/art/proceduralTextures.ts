// Procedural PBR & decal textures for Case #01 (23:40 Present & 23:15 Flashback).
// 100% deterministic math -> Uint8Array RGBA -> THREE.DataTexture singletons.
// Zero external image URLs or network calls (R26.4).
import {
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

type TextureOptions = {
  width: number;
  height: number;
  srgb?: boolean;
  wrapS?: Wrapping;
  wrapT?: Wrapping;
};

const CACHE = new Map<string, DataTexture>();

function getOrBuildTexture(
  key: string,
  options: TextureOptions,
  fill: (data: Uint8Array, width: number, height: number) => void,
): DataTexture {
  const existing = CACHE.get(key);
  if (existing !== undefined) return existing;

  const { width, height, srgb = true, wrapS = RepeatWrapping, wrapT = RepeatWrapping } = options;
  const data = new Uint8Array(width * height * 4);
  fill(data, width, height);

  const texture = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType);
  texture.name = key;
  texture.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  texture.wrapS = wrapS;
  texture.wrapT = wrapT;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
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
 * Vietnamese encaustic cement tile (gach bong co dien): 2x2 tile sheet with
 * muted warm grey/cream field, slate-teal & terracotta border motif, grime
 * grout lines, and subtle mineral staining on one tile.
 */
export function encausticTileTexture(): DataTexture {
  return getOrBuildTexture(
    'encaustic-tile-color',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0x51a90401);
      // Slight per-tile tint offsets for the 2x2 patch so tiles don't look cloned.
      const tileTint = [
        [0, 0, 0],
        [-5, -4, -3],
        [3, 2, 0],
        [-9, -10, -12], // stained aged tile
      ] as const;

      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        const ty = y >= 64 ? 1 : 0;
        const ly = (y % 64) / 64; // [0, 1) within a single tile
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const tx = x >= 64 ? 1 : 0;
          const lx = (x % 64) / 64;
          const tileIdx = ty * 2 + tx;

          const edgeDist = Math.min(lx, 1 - lx, ly, 1 - ly);
          const cornerDist = Math.hypot(Math.min(lx, 1 - lx), Math.min(ly, 1 - ly));
          const grime = fbmTileable(u, v, 8, 8, 2, 101);
          const fine = (rand() - 0.5) * 6;

          // Grout joint with corner grime spread
          const groutWidth = 0.02 + 0.008 * grime;
          if (edgeDist < groutWidth) {
            const gShade = 42 + 12 * grime + fine * 0.4;
            writePixel(data, width, x, y, gShade, gShade + 1, gShade - 1, 255);
            continue;
          }

          // Base aged cement warm-grey (#807d75) kept quiet so hero props pop
          let r = 128 + (grime - 0.5) * 14;
          let g = 125 + (grime - 0.5) * 14;
          let b = 117 + (grime - 0.5) * 12;

          // Symmetry coordinates from tile center [0, 0.5]
          const sx = Math.abs(lx - 0.5);
          const sy = Math.abs(ly - 0.5);
          const boxDist = Math.max(sx, sy);
          const diagDist = (sx + sy) * 0.7071;
          const radial = Math.hypot(sx, sy);

          // Worn faded slate-sage border band (low-contrast lived-in pigment)
          if (boxDist > 0.365 && boxDist < 0.415) {
            r = 95 + (grime - 0.5) * 11;
            g = 106 + (grime - 0.5) * 11;
            b = 104 + (grime - 0.5) * 11;
          } else if (boxDist > 0.325 && boxDist < 0.348) {
            // Muted aged terracotta hairline border
            r = 122 + (grime - 0.5) * 10;
            g = 101 + (grime - 0.5) * 9;
            b = 93 + (grime - 0.5) * 8;
          } else if (sx > 0.31 && sy > 0.31 && boxDist <= 0.425) {
            // Subtle stepped corner ornament
            r = 99;
            g = 108;
            b = 105;
          }

          // Central 4-petal lotus / octagram motif (gently worn into the cement)
          const petalAngle = Math.atan2(sy, sx);
          const lotusEdge = 0.16 + 0.065 * Math.cos(4 * petalAngle);
          if (radial < lotusEdge && radial > lotusEdge - 0.032) {
            // Faded slate-sage outline
            r = 94 + (grime - 0.5) * 10;
            g = 104 + (grime - 0.5) * 10;
            b = 103 + (grime - 0.5) * 10;
          } else if (radial <= lotusEdge - 0.032 && radial > 0.065) {
            // Soft warm stone inner petal fill
            r = 132 + (grime - 0.5) * 11;
            g = 126 + (grime - 0.5) * 11;
            b = 114 + (grime - 0.5) * 10;
          } else if (diagDist < 0.065) {
            // Muted clay center diamond
            r = 118 + (grime - 0.5) * 8;
            g = 97 + (grime - 0.5) * 8;
            b = 90 + (grime - 0.5) * 8;
          }

          // Gentle edge wear near grout & corners without harsh checkerboard pillowing
          const edgeWear = smoothstep(groutWidth, groutWidth + 0.07, edgeDist);
          const cornerWear = smoothstep(0.02, 0.18, cornerDist);
          const dirtFactor = 0.87 + 0.13 * edgeWear * (0.88 + 0.12 * cornerWear);

          // Occasional subtle damp mineral stain on tile 3
          let stainMul = 1;
          if (tileIdx === 3) {
            const stainDist = Math.hypot(lx - 0.58, ly - 0.44);
            const stainMask = 1 - smoothstep(0.12, 0.42, stainDist + 0.12 * (grime - 0.5));
            stainMul = 1 - 0.16 * stainMask;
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
    { width: 128, height: 128, srgb: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        const ly = (y % 64) / 64;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const lx = (x % 64) / 64;
          const edgeDist = Math.min(lx, 1 - lx, ly, 1 - ly);
          const wear = fbmTileable(u, v, 8, 8, 2, 211);
          const centerPolish = 1 - smoothstep(0.08, 0.46, Math.hypot(lx - 0.5, ly - 0.5));
          const rough =
            edgeDist < 0.026
              ? 242
              : 192 - 36 * centerPolish + (wear - 0.5) * 28;
          writePixel(data, width, x, y, rough, rough, rough, 255);
        }
      }
    },
  );
}

/**
 * Aged ivory-grey lime-wash plaster (#aeb3ad) that reads cold blue-grey under
 * the 23:40 fluorescent tube and warm ochre-cream under 23:15 tungsten light.
 */
export function plasterWallTexture(): DataTexture {
  return getOrBuildTexture(
    'plaster-wall',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0x77a11e02);
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const broad = fbmTileable(u, v, 4, 4, 3, 307);
          const brush = fbmTileable(u, v, 16, 4, 2, 409);
          const speckle = (rand() - 0.5) * 5;
          // Hairline plaster craze ridge
          const crackWave = Math.abs(fbmTileable(u, v, 6, 6, 2, 503) - 0.5);
          const hairline = crackWave < 0.008 ? -14 : 0;

          const delta = (broad - 0.5) * 24 + (brush - 0.5) * 10 + hairline + speckle;
          // Base #aeb3ad = (174, 179, 173)
          writePixel(data, width, x, y, 174 + delta, 179 + delta, 173 + delta * 0.95, 255);
        }
      }
    },
  );
}

/**
 * Dark water-leak damp stain decal (mounted near ceiling / NE wall, echoing the
 * OBJ_03 roof-repair notice). Zero alpha on all 4 borders so RepeatWrapping or
 * ClampToEdgeWrapping never clips sharply.
 */
export function dampStainDecalTexture(): DataTexture {
  return getOrBuildTexture(
    'damp-stain-decal',
    { width: 64, height: 64, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      for (let y = 0; y < height; y += 1) {
        const v = y / height; // 0 = bottom, 1 = top (near ceiling)
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const borderFade =
            smoothstep(0.04, 0.18, u) *
            smoothstep(0.04, 0.18, 1 - u) *
            smoothstep(0.04, 0.22, v) *
            smoothstep(0.03, 0.12, 1 - v);

          const dripNoise = fbmTileable(u, v, 10, 4, 2, 613);
          const blotch = fbmTileable(u, v, 5, 5, 2, 677);
          const centerSpread = 1 - smoothstep(0.08, 0.46, Math.abs(u - 0.5) * (1.25 - 0.45 * v));
          const verticalReach = smoothstep(0.12, 0.78, v + (dripNoise - 0.5) * 0.38);
          const density = clamp01(centerSpread * verticalReach * (0.65 + 0.55 * blotch)) * borderFade;

          // Tide ring darkening along outer contour of water stain
          const tideRing = Math.exp(-((density - 0.32) ** 2) / 0.012) * borderFade;
          const alpha = clamp01(density * 0.82 + tideRing * 0.28) * 255;
          const r = lerp(74, 36, density);
          const g = lerp(77, 39, density);
          const b = lerp(66, 33, density);
          writePixel(data, width, x, y, r, g, b, alpha);
        }
      }
    },
  );
}

/**
 * Irregular peeling plaster decal exposing weathered Saigon / Lau Chu Hoa red
 * clay bricks and sandy lime mortar underneath.
 */
export function exposedBrickDecalTexture(): DataTexture {
  return getOrBuildTexture(
    'exposed-brick-decal',
    { width: 96, height: 96, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0xbc1c4005);
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const shapeNoise = fbmTileable(u, v, 5, 5, 2, 733);
          const detailNoise = fbmTileable(u, v, 14, 14, 2, 787);
          const dist = Math.hypot((u - 0.5) * 1.12, (v - 0.5) * 1.25);
          const radius = 0.36 + (shapeNoise - 0.5) * 0.22 + (detailNoise - 0.5) * 0.08;

          if (dist > radius + 0.045 || u < 0.04 || u > 0.96 || v < 0.04 || v > 0.96) {
            writePixel(data, width, x, y, 0, 0, 0, 0);
            continue;
          }

          // Broken chalky plaster lip around the exposed brick cavity
          if (dist > radius) {
            const lipT = (dist - radius) / 0.045;
            const alpha = (1 - smoothstep(0.3, 1.0, lipT)) * 235;
            const shade = lipT < 0.35 ? 68 : 186; // inner shadow rim -> chalky white plaster edge
            writePixel(data, width, x, y, shade, shade + 2, shade - 2, alpha);
            continue;
          }

          // Running-bond red clay bricks inside cavity
          const brickRows = 7;
          const rowF = v * brickRows;
          const rowIdx = Math.floor(rowF);
          const rowLocalY = rowF - rowIdx;
          const colF = u * 3.5 + (rowIdx % 2 === 0 ? 0 : 0.5);
          const colIdx = Math.floor(colF);
          const colLocalX = colF - colIdx;

          const mortarH = rowLocalY < 0.13 || rowLocalY > 0.91;
          const mortarV = colLocalX < 0.06 || colLocalX > 0.96;
          const grit = (rand() - 0.5) * 10;

          // Cavity shadow just under top plaster overhang
          const cavityShade = 0.75 + 0.25 * smoothstep(0, 0.09, radius - dist);

          if (mortarH || mortarV) {
            const mr = (122 + (detailNoise - 0.5) * 22 + grit) * cavityShade;
            writePixel(data, width, x, y, mr, mr - 2, mr - 8, 255);
          } else {
            const brickTone = hash2D(colIdx, rowIdx, 16, 16, 811);
            const br = (128 + (brickTone - 0.5) * 26 + (detailNoise - 0.5) * 18 + grit) * cavityShade;
            const bg = (57 + (brickTone - 0.5) * 14 + (detailNoise - 0.5) * 10 + grit * 0.5) * cavityShade;
            const bb = (44 + (brickTone - 0.5) * 10 + grit * 0.4) * cavityShade;
            writePixel(data, width, x, y, br, bg, bb, 255);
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
        // Front wrist-rub zone near v ~ 0.14..0.28
        const wristWear = Math.exp(-((v - 0.2) ** 2) / 0.014) * smoothstep(0.15, 0.42, 1 - Math.abs(v - 0.2));
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          // Lengthwise fibers along X
          const warp = fbmTileable(u, v, 2, 6, 2, 907) * 0.15;
          const grain = fbmTileable(u, v + warp, 4, 32, 3, 941);
          const ring = Math.sin((v * 14 + warp * 18) * Math.PI * 2) * 0.5 + 0.5;
          const pore = (rand() - 0.5) * 5;

          const fiber = grain * 0.72 + ring * 0.28;
          let r = lerp(84, 128, fiber) + pore;
          let g = lerp(54, 86, fiber) + pore * 0.7;
          let b = lerp(35, 57, fiber) + pore * 0.5;

          // Worn lighter amber-tan rub zone where hands rest on desk front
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
 * Weathered green-teal / dark-wood Lau Chu Hoa painted door texture with
 * flaking paint edges along panel borders.
 */
export function peelingDoorTexture(): DataTexture {
  return getOrBuildTexture(
    'peeling-door',
    { width: 128, height: 128, srgb: true, wrapS: RepeatWrapping, wrapT: RepeatWrapping },
    (data, width, height) => {
      const rand = createPrng(0xd0047ea1);
      for (let y = 0; y < height; y += 1) {
        const v = y / height;
        for (let x = 0; x < width; x += 1) {
          const u = x / width;
          const woodGrain = fbmTileable(u, v, 24, 4, 2, 1013);
          const peelNoise = fbmTileable(u, v, 10, 10, 3, 1061);
          const fine = (rand() - 0.5) * 4;

          // Distance from door panel stiles/rails so paint peels most near seams & bottom
          const edgeBand = Math.min(
            Math.abs(u - 0.14),
            Math.abs(u - 0.86),
            Math.abs(v - 0.1),
            Math.abs(v - 0.5),
            Math.abs(v - 0.9),
          );
          const bottomDamp = 1 - smoothstep(0.0, 0.22, v);
          const peelScore = peelNoise + 0.26 * (1 - smoothstep(0.0, 0.09, edgeBand)) + 0.24 * bottomDamp;

          if (peelScore > 0.76) {
            // Exposed dark brown timber under flaked paint
            const r = lerp(56, 82, woodGrain) + fine;
            const g = lerp(38, 56, woodGrain) + fine * 0.7;
            const b = lerp(26, 38, woodGrain) + fine * 0.5;
            writePixel(data, width, x, y, r, g, b, 255);
          } else if (peelScore > 0.71) {
            // Pale chalky primer rim around paint flake
            const p = 118 + (woodGrain - 0.5) * 16 + fine;
            writePixel(data, width, x, y, p, p + 4, p + 1, 255);
          } else {
            // Weathered colonial Saigon slate-teal green (#334c48)
            const streak = fbmTileable(u, v, 12, 3, 2, 1097);
            const r = 49 + (streak - 0.5) * 16 + fine;
            const g = 74 + (streak - 0.5) * 18 + fine;
            const b = 70 + (streak - 0.5) * 16 + fine;
            writePixel(data, width, x, y, r, g, b, 255);
          }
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
          const r = Math.hypot(dx, dy) * 2; // 0 at center, 1 at edge
          // Ensure outer 3px ring is strictly 0 alpha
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
        // Periodic jagged tear profile along U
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
          // Bright fibrous paper core (#f0ece2) catching grazing key light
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

          // Aged studio backdrop with warm vignette and border mat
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

          // Person 1: Ms. Lan (left, u ~ 0.36)
          const lanHead = Math.hypot((u - 0.36) / 0.082, (v - 0.57) / 0.102);
          const lanBun = Math.hypot((u - 0.34) / 0.048, (v - 0.665) / 0.046);
          const lanShoulders = v < 0.47 && Math.hypot((u - 0.36) / 0.115, (v - 0.18) / 0.31) < 1;

          // Person 2: Minh (right, u ~ 0.64, slightly taller)
          const minhHead = Math.hypot((u - 0.64) / 0.085, (v - 0.63) / 0.11);
          const minhHair = v > 0.62 && Math.hypot((u - 0.64) / 0.09, (v - 0.665) / 0.082) < 1;
          const minhShoulders = v < 0.53 && Math.hypot((u - 0.64) / 0.122, (v - 0.19) / 0.35) < 1;

          if (lanShoulders) {
            // Warm muted burgundy-brown ao dai / blouse
            r = 98 + (paperGrain - 0.5) * 8;
            g = 58 + (paperGrain - 0.5) * 6;
            b = 52 + (paperGrain - 0.5) * 6;
          }
          if (minhShoulders) {
            // Muted slate-navy collared shirt
            r = 58 + (paperGrain - 0.5) * 7;
            g = 72 + (paperGrain - 0.5) * 7;
            b = 82 + (paperGrain - 0.5) * 7;
          }
          if (lanHead < 1) {
            // Soft warm sepia portrait tone + dark hair crown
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
