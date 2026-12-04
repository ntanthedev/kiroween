// Deterministic procedural shade-pool, contact-core, and rainy-window-glass DataTextures.
// Built with `createPrng` from `proceduralTextures.ts` (no external assets, R10.1, DD-1).
// Shade textures darken outward from a transparent lit centre so the SCARE_05 light cut
// and Reduce-effects fade still take the entire Room dark.
import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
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
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = false;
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
 * Rainy night window glass layer (A-4): translucent storm-misted pane, subtle
 * exterior bokeh glow points, crisp beaded condensation droplets with specular
 * rims, and slender curved raindrop rivulets running down the glass. Mounted on
 * a `MeshLambertMaterial` at `minZ + 0.034` with `renderOrder={2}` so lightning
 * brightens the wet streaks and the light cut takes them dark.
 */
export function glassStreakTexture(): DataTexture {
  return getOrBuild('window-glass-streaks', 128, 128, (data, width, height) => {
    const rand = createPrng(0x61a55904);

    // Subtle exterior out-of-focus bokeh discs (distant courtyard / street glow)
    const bokehPoints = Array.from({ length: 14 }, (_, idx) => ({
      u: 0.1 + rand() * 0.8,
      v: 0.12 + rand() * 0.76,
      r: 0.036 + rand() * 0.048,
      warm: idx % 3 === 0,
      strength: 0.35 + rand() * 0.45,
    }));

    // Slender curved wind-driven water rivulets with teardrop head beads
    const rivulets = Array.from({ length: 32 }, () => {
      const u0 = 0.05 + rand() * 0.9;
      const topV = 0.46 + rand() * 0.52;
      const len = 0.22 + rand() * 0.56;
      const botV = Math.max(0.04, topV - len);
      const halfW = 0.0028 + rand() * 0.0034; // slender crisp track
      const wobbleAmp = (rand() - 0.5) * 0.016;
      const wobbleFreq = 2.8 + rand() * 4.5;
      const drift = (rand() - 0.35) * 0.014; // slight storm wind slant
      const phase = rand() * Math.PI * 2;
      const strength = 0.62 + rand() * 0.38;
      return { u0, topV, botV, halfW, wobbleAmp, wobbleFreq, drift, phase, strength };
    });

    // Crisp beaded condensation droplets clinging across the glass
    const droplets = Array.from({ length: 92 }, () => ({
      u: 0.04 + rand() * 0.92,
      v: 0.04 + rand() * 0.92,
      r: 0.0055 + rand() * 0.0095,
      strength: 0.48 + rand() * 0.52,
    }));

    for (let y = 0; y < height; y += 1) {
      const v = (y + 0.5) / height; // 0 = bottom, 1 = top
      for (let x = 0; x < width; x += 1) {
        const u = (x + 0.5) / width;

        // Cool misty pane base + soft sash-edge condensation + diagonal reflection sheen
        const edgeDist = Math.min(u, 1 - u, v, 1 - v);
        const edgeFrost = 1 - smoothstep(0.01, 0.14, edgeDist);
        const diag = Math.exp(-(((u * 0.72 + v * 0.52) - 0.64) ** 2) / 0.024);
        const fineGrain = (rand() - 0.5) * 5;

        let alpha = 22 + edgeFrost * 32 + diag * 16 + fineGrain * 0.45;
        let r = 140 + diag * 26 + edgeFrost * 14 + fineGrain;
        let g = 166 + diag * 24 + edgeFrost * 14 + fineGrain;
        let b = 196 + diag * 22 + edgeFrost * 14 + fineGrain;

        // Subtle bokeh glow discs softly diffused behind wet glass
        for (const bk of bokehPoints) {
          if (Math.abs(u - bk.u) >= bk.r || Math.abs(v - bk.v) >= bk.r) continue;
          const d = Math.hypot(u - bk.u, v - bk.v);
          if (d > bk.r) continue;
          const fall = (1 - smoothstep(bk.r * 0.25, bk.r, d)) * bk.strength;
          const ringBoost = Math.exp(-(((d / bk.r) - 0.72) ** 2) / 0.05) * 0.35 * bk.strength;
          const bMask = fall * 0.65 + ringBoost;
          alpha += bMask * 18;
          if (bk.warm) {
            r = lerp(r, 232, bMask * 0.35);
            g = lerp(g, 198, bMask * 0.3);
            b = lerp(b, 148, bMask * 0.2);
          } else {
            r = lerp(r, 178, bMask * 0.3);
            g = lerp(g, 212, bMask * 0.35);
            b = lerp(b, 242, bMask * 0.38);
          }
        }

        // Slender curved raindrop rivulets + refractive teardrop head beads
        for (const riv of rivulets) {
          if (v > riv.topV + 0.02 || v < riv.botV - 0.03) continue;
          if (Math.abs(u - riv.u0) > 0.048) continue;
          const t = clamp01((riv.topV - v) / Math.max(0.01, riv.topV - riv.botV));
          const centerU =
            riv.u0 +
            riv.drift * t +
            Math.sin(v * riv.wobbleFreq * Math.PI * 2 + riv.phase) * riv.wobbleAmp +
            Math.sin(v * riv.wobbleFreq * Math.PI * 4.3 + riv.phase * 1.7) * riv.wobbleAmp * 0.35;
          const du = u - centerU;
          const absDu = Math.abs(du);

          if (absDu < riv.halfW * 2.6 && v >= riv.botV && v <= riv.topV) {
            const trailMask = (1 - smoothstep(riv.halfW * 0.3, riv.halfW * 1.75, absDu)) * (0.28 + 0.72 * t);
            const glint = du > 0 ? 1.15 : 0.85;
            const boost = trailMask * riv.strength;
            alpha += boost * 92;
            r = lerp(r, 208 * glint, boost * 0.68);
            g = lerp(g, 228 * glint, boost * 0.68);
            b = lerp(b, 248 * glint, boost * 0.68);
          }

          // Teardrop head bead at bottom tip with crisp specular highlight
          const beadDist = Math.hypot(du, (v - riv.botV) * 0.78);
          const beadR = riv.halfW * 2.6;
          if (beadDist < beadR) {
            const beadMask = (1 - smoothstep(beadR * 0.25, beadR, beadDist)) * riv.strength;
            const rimLight = smoothstep(-beadR, beadR, -(v - riv.botV) * 0.7 + du * 0.7);
            alpha += beadMask * 135;
            r = lerp(r, 212 + rimLight * 36, beadMask * 0.82);
            g = lerp(g, 230 + rimLight * 24, beadMask * 0.82);
            b = lerp(b, 248 + rimLight * 7, beadMask * 0.82);
          }
        }

        // Crisp beaded condensation droplets with dark top meniscus & bright lower specular
        for (const drop of droplets) {
          const dx = u - drop.u;
          const dy = v - drop.v;
          if (Math.abs(dx) >= drop.r || Math.abs(dy) >= drop.r) continue;
          const d = Math.hypot(dx, dy);
          if (d < drop.r) {
            const dropMask = (1 - smoothstep(drop.r * 0.3, drop.r, d)) * drop.strength;
            const spec = Math.exp(-(((dx + drop.r * 0.22) ** 2 + (dy - drop.r * 0.25) ** 2) / (drop.r * drop.r * 0.22)));
            const lowerRim = smoothstep(0, drop.r, -dy) * 0.45;
            const lightFactor = spec * 0.9 + lowerRim;
            alpha += dropMask * (76 + spec * 44);
            r = lerp(r, 178 + lightFactor * 70, dropMask * 0.72);
            g = lerp(g, 204 + lightFactor * 48, dropMask * 0.72);
            b = lerp(b, 228 + lightFactor * 26, dropMask * 0.72);
          }
        }

        const idx = (y * width + x) * 4;
        data[idx] = clampByte(r);
        data[idx + 1] = clampByte(g);
        data[idx + 2] = clampByte(b);
        data[idx + 3] = clampByte(Math.min(205, alpha));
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
