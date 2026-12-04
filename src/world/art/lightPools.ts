// Deterministic procedural shade-pool, contact-core, and rainy-window-glass DataTextures.
// Built with `createPrng` from `proceduralTextures.ts` (no external assets, R10.1, DD-1).
// Shade textures darken outward from a transparent lit centre so the SCARE_05 light cut
// and Reduce-effects fade still take the entire Room dark.
import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
} from 'three';
import { createPrng } from './proceduralTextures';

const clampByte = (v: number): number => (v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v));
const clamp01 = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const CACHE = new Map<string, DataTexture>();

function getOrBuild(
  key: string,
  width: number,
  height: number,
  fill: (data: Uint8Array, width: number, height: number) => void,
): DataTexture {
  const existing = CACHE.get(key);
  if (existing !== undefined) return existing;

  const data = new Uint8Array(width * height * 4);
  fill(data, width, height);

  const texture = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType);
  texture.name = key;
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;

  CACHE.set(key, texture);
  return texture;
}

function fillPoolShade(
  data: Uint8Array,
  width: number,
  height: number,
  seed: number,
  rgb: readonly [number, number, number],
  maxAlpha: number,
): void {
  const rand = createPrng(seed);
  for (let y = 0; y < height; y += 1) {
    const dy = (y + 0.5) / height - 0.5;
    for (let x = 0; x < width; x += 1) {
      const dx = (x + 0.5) / width - 0.5;
      // 0 at centre, 1 at edge midpoints, ~1.414 at corners
      const r = Math.hypot(dx, dy) * 2;
      const dither = (rand() - 0.5) * 3;
      // Strictly transparent in the lit centre, darkening smoothly outward toward the edges.
      const falloff = r < 0.18 ? 0 : smoothstep(0.18, 0.95, r) ** 1.2;
      const alpha = falloff === 0 ? 0 : clampByte(falloff * maxAlpha + dither);
      const idx = (y * width + x) * 4;
      data[idx] = clampByte(rgb[0] + dither * 0.4);
      data[idx + 1] = clampByte(rgb[1] + dither * 0.4);
      data[idx + 2] = clampByte(rgb[2] + dither * 0.4);
      data[idx + 3] = alpha;
    }
  }
}

/**
 * Cold blue-black shade decal (A-1 Desk passbook pool & A-2 Floor tube pool):
 * transparent in the lit centre and darkening smoothly outward so focused light
 * reads without adding any light source or self-lit material (D-2, DD-1).
 */
export function coldPoolShadeTexture(): DataTexture {
  return getOrBuild('cold-pool-shade', 128, 128, (data, width, height) => {
    fillPoolShade(data, width, height, 0x0c01d900, [4, 8, 16], 224);
  });
}

/**
 * Warm umber-black shade decal (optional A-10 for 23:15 warmDim Seat_View):
 * transparent in the lit centre and darkening smoothly outward.
 */
export function warmPoolShadeTexture(): DataTexture {
  return getOrBuild('warm-pool-shade', 128, 128, (data, width, height) => {
    fillPoolShade(data, width, height, 0x0a4b9001, [12, 8, 5], 218);
  });
}

/**
 * Tight, crisp-edged dark contact core placed inside the wider soft
 * `contactShadowTexture` under Desk legs, wastebasket and toppled chair (A-3).
 * Outer border ring is strictly 0 alpha so quad edges never appear.
 */
export function contactCoreTexture(): DataTexture {
  return getOrBuild('contact-core', 64, 64, (data, width, height) => {
    const rand = createPrng(0x0c047ac7);
    for (let y = 0; y < height; y += 1) {
      const dy = (y + 0.5) / height - 0.5;
      for (let x = 0; x < width; x += 1) {
        const dx = (x + 0.5) / width - 0.5;
        const r = Math.hypot(dx, dy) * 2;
        const dither = (rand() - 0.5) * 3;
        const mask = r >= 0.84 ? 0 : 1 - smoothstep(0.46, 0.78, r);
        const alpha = mask === 0 ? 0 : clampByte(mask * 234 + dither);
        const idx = (y * width + x) * 4;
        data[idx] = clampByte(4 + dither * 0.3);
        data[idx + 1] = clampByte(5 + dither * 0.3);
        data[idx + 2] = clampByte(8 + dither * 0.3);
        data[idx + 3] = alpha;
      }
    }
  });
}

/**
 * Rainy night window glass layer (A-4): translucent pane sheen, subtle edge
 * condensation near the wooden sash, and deterministic vertical water rivulets
 * & droplet beads. Mounted on a `MeshLambertMaterial` at `minZ + 0.034` with
 * `renderOrder={2}` so lightning brightens the wet streaks and the light cut
 * takes them dark.
 */
export function glassStreakTexture(): DataTexture {
  return getOrBuild('window-glass-streaks', 128, 128, (data, width, height) => {
    const rand = createPrng(0x61a55904);

    // Deterministic water rivulets & droplet beads across the window glass
    const rivulets = Array.from({ length: 26 }, () => {
      const u0 = 0.06 + rand() * 0.88;
      const topV = 0.52 + rand() * 0.46;
      const len = 0.24 + rand() * 0.52;
      const botV = Math.max(0.05, topV - len);
      const halfW = 0.0045 + rand() * 0.0055;
      const wobbleAmp = (rand() - 0.5) * 0.014;
      const wobbleFreq = 2.5 + rand() * 4.0;
      const phase = rand() * Math.PI * 2;
      const strength = 0.55 + rand() * 0.45;
      return { u0, topV, botV, halfW, wobbleAmp, wobbleFreq, phase, strength };
    });

    // Scattered fine condensation droplets clinging to the glass
    const droplets = Array.from({ length: 48 }, () => ({
      u: 0.05 + rand() * 0.9,
      v: 0.05 + rand() * 0.9,
      r: 0.007 + rand() * 0.011,
      strength: 0.4 + rand() * 0.5,
    }));

    for (let y = 0; y < height; y += 1) {
      const v = (y + 0.5) / height; // 0 = bottom, 1 = top
      for (let x = 0; x < width; x += 1) {
        const u = (x + 0.5) / width;

        // Subtle cool misty pane base + diagonal reflection sheen
        const edgeDist = Math.min(u, 1 - u, v, 1 - v);
        const edgeFrost = 1 - smoothstep(0.01, 0.14, edgeDist);
        const diag = Math.exp(-(((u * 0.72 + v * 0.52) - 0.64) ** 2) / 0.022);
        const fineGrain = (rand() - 0.5) * 6;

        let alpha = 26 + edgeFrost * 34 + diag * 20 + fineGrain * 0.5;
        let r = 152 + diag * 28 + edgeFrost * 14 + fineGrain;
        let g = 176 + diag * 26 + edgeFrost * 14 + fineGrain;
        let b = 204 + diag * 22 + edgeFrost * 14 + fineGrain;

        // Water rivulets & heavier beads at the lower tip of each trail
        for (const riv of rivulets) {
          if (v > riv.topV + 0.02 || v < riv.botV - 0.03) continue;
          const t = clamp01((riv.topV - v) / Math.max(0.01, riv.topV - riv.botV));
          const centerU = riv.u0 + Math.sin(v * riv.wobbleFreq * Math.PI * 2 + riv.phase) * riv.wobbleAmp;
          const du = Math.abs(u - centerU);
          if (du < riv.halfW * 2.5 && v >= riv.botV && v <= riv.topV) {
            const trailMask = (1 - smoothstep(riv.halfW * 0.4, riv.halfW * 1.9, du)) * (0.35 + 0.65 * t);
            const boost = trailMask * riv.strength;
            alpha += boost * 82;
            r = lerp(r, 204, boost * 0.65);
            g = lerp(g, 224, boost * 0.65);
            b = lerp(b, 244, boost * 0.65);
          }
          const beadDist = Math.hypot(u - centerU, (v - riv.botV) * 0.85);
          const beadR = riv.halfW * 2.1;
          if (beadDist < beadR) {
            const beadMask = (1 - smoothstep(beadR * 0.3, beadR, beadDist)) * riv.strength;
            alpha += beadMask * 115;
            r = lerp(r, 224, beadMask * 0.75);
            g = lerp(g, 238, beadMask * 0.75);
            b = lerp(b, 252, beadMask * 0.75);
          }
        }

        // Small static rain droplets
        for (const drop of droplets) {
          const d = Math.hypot(u - drop.u, v - drop.v);
          if (d < drop.r) {
            const dropMask = (1 - smoothstep(drop.r * 0.35, drop.r, d)) * drop.strength;
            alpha += dropMask * 68;
            r = lerp(r, 210, dropMask * 0.55);
            g = lerp(g, 228, dropMask * 0.55);
            b = lerp(b, 246, dropMask * 0.55);
          }
        }

        const idx = (y * width + x) * 4;
        data[idx] = clampByte(r);
        data[idx + 1] = clampByte(g);
        data[idx + 2] = clampByte(b);
        data[idx + 3] = clampByte(Math.min(185, alpha));
      }
    }
  });
}

/**
 * Soft white radial falloff texture (strictly 0 alpha on borders) for subtle
 * shelf edge glow tinting under the face-down phone (A-7).
 */
export function phoneGlowSpotTexture(): DataTexture {
  return getOrBuild('phone-glow-spot', 64, 64, (data, width, height) => {
    for (let y = 0; y < height; y += 1) {
      const dy = (y + 0.5) / height - 0.5;
      for (let x = 0; x < width; x += 1) {
        const dx = (x + 0.5) / width - 0.5;
        const r = Math.hypot(dx, dy) * 2;
        const falloff = r >= 0.9 ? 0 : (1 - smoothstep(0.05, 0.9, r)) ** 1.7;
        const idx = (y * width + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = clampByte(falloff * 255);
      }
    }
  });
}

/**
 * Returns a cached UV-offset variant sharing the underlying RGBA buffer without
 * mutating the base singleton texture.
 */
export function withOffset(base: DataTexture, offsetX: number, offsetY: number): DataTexture {
  if (offsetX === 0 && offsetY === 0) return base;
  const key = `${base.name}@off(${offsetX.toFixed(4)},${offsetY.toFixed(4)})`;
  const cached = CACHE.get(key);
  if (cached !== undefined) return cached;

  const clone = base.clone();
  clone.name = key;
  clone.offset.set(offsetX, offsetY);
  clone.needsUpdate = true;
  CACHE.set(key, clone);
  return clone;
}
