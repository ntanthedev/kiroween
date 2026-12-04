// Procedural glyph-free Screen_Graphics for the 3D laptop screens (23:40 & 23:15).
// Pure TypeScript + Three.js DataTexture singletons, zero letters/digits (R5.3, D-1).
import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshLambertMaterial,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
  type Material,
} from 'three';
import type { RoomLook } from '../flashback/roomLook';

export type ScreenKind = RoomLook['laptop'];

/** Vertical resolution of every generated laptop screen DataTexture. */
export const SCREEN_TEXTURE_HEIGHT = 160;

/** Default 16:10 aspect ratio giving 256 x 160 texels. */
export const DEFAULT_SCREEN_ASPECT = 256 / SCREEN_TEXTURE_HEIGHT;

const clamp01 = (v: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const clampByte = (v: number): number => (v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/** Exact sRGB [0..255] channel to linear [0..1] component. */
function srgbByteToLinear(byte: number): number {
  const c = clamp01(byte / 255);
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG / ITU-R BT.709 relative luminance Y in [0, 1] for an sRGB pixel. */
function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * srgbByteToLinear(r) + 0.7152 * srgbByteToLinear(g) + 0.0722 * srgbByteToLinear(b);
}

/** Signed distance to an axis-aligned rounded rectangle centered at (cx, cy). */
function sdRoundedBox(px: number, py: number, cx: number, cy: number, halfW: number, halfH: number, radius: number): number {
  const qx = Math.abs(px - cx) - (halfW - radius);
  const qy = Math.abs(py - cy) - (halfH - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

/** Signed distance from point (px, py) to line segment (ax, ay)-(bx, by). */
function sdSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay;
  const h = denom > 1e-12 ? clamp01((pax * bax + pay * bay) / denom) : 0;
  return Math.hypot(pax - bax * h, pay - bay * h);
}

/** Signed distance to a triangle with counter-clockwise or clockwise vertices. */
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

function blend(dst: [number, number, number], src: Rgb, alpha: number): void {
  const a = clamp01(alpha);
  dst[0] = lerp(dst[0], src[0], a);
  dst[1] = lerp(dst[1], src[1], a);
  dst[2] = lerp(dst[2], src[2], a);
}

/**
 * Draws the shared frozen/locked account Screen_Graphic used by both `redText`
 * (23:40 aftermath, peak luma capped below the torn-passbook pool for R3.1) and
 * `redFrozen` (23:15 Beat 3/4, fuller brightness for Seat_View).
 *
 * All icons are aspect-corrected in vertical screen units (y in [0, 1], x in [0, aspect]).
 * Note: Three.js DataTexture defaults to flipY = false, so y = 0 is the bottom edge
 * and y = height - 1 is the top edge.
 */
function fillFrozenScreen(data: Uint8Array, width: number, height: number, scale: number): void {
  const aspect = width / height;
  const aa = 1.4 / height;

  const col = (r: number, g: number, b: number): Rgb => [r * scale, g * scale, b * scale];

  const bgDark = col(34, 6, 10);
  const bgMid = col(74, 12, 18);
  const chromeBar = col(52, 9, 14);
  const chromeDot = col(156, 56, 64);
  const cardFill = col(46, 8, 13);
  const cardBorder = col(196, 36, 48);
  const cardAccent = col(152, 24, 34);
  const iconWhite = col(236, 224, 226);
  const warnOutline = col(238, 198, 178);
  const keyholeDark = col(48, 8, 13);
  const barTrack = col(32, 6, 10);
  const barFill = col(218, 182, 186);
  const barTick = col(88, 20, 28);
  const slashOutline = col(34, 5, 9);
  const slashRed = col(224, 38, 52);

  // Aspect-corrected layout anchors (x in [0, aspect], y in [0, 1])
  const midX = aspect * 0.5;
  const cardHalfW = aspect * 0.42;
  const cardHalfH = 0.36;
  const cardCy = 0.46;

  // Padlock centered left-of-middle inside the alert card
  const lockCx = midX - aspect * 0.135;
  const lockBodyCy = 0.52;
  const lockHalfW = 0.095;
  const lockHalfH = 0.076;
  const shackleCy = lockBodyCy + lockHalfH + 0.012;
  const shackleOuterR = 0.064;
  const shackleInnerR = 0.038;

  // Warning triangle centered right-of-middle inside the alert card
  const warnCx = midX + aspect * 0.155;
  const warnCy = 0.565;
  const warnTopY = warnCy + 0.118;
  const warnBotY = warnCy - 0.102;
  const warnHalfBase = 0.128;

  // Balance bar across the lower portion of the alert card
  const barCy = 0.265;
  const barHalfW = aspect * 0.31;
  const barHalfH = 0.044;
  const barLeft = midX - barHalfW;
  const barRight = midX + barHalfW;

  // Bold diagonal strike-through across the balance bar
  const slashAx = barLeft - 0.025;
  const slashAy = barCy - 0.072;
  const slashBx = barRight + 0.025;
  const slashBy = barCy + 0.072;

  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height; // 0 = bottom, 1 = top
    const scanline = y % 2 === 0 ? 1.0 : 0.955;

    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const px = u * aspect;
      const py = v;

      // 1. Deep crimson radial field
      const radial = Math.hypot((u - 0.5) * 1.15, (v - 0.54) * 1.25);
      const glow = 1 - smoothstep(0.08, 0.82, radial);
      const pixel: [number, number, number] = [
        lerp(bgDark[0], bgMid[0], glow),
        lerp(bgDark[1], bgMid[1], glow),
        lerp(bgDark[2], bgMid[2], glow),
      ];

      // 2. Top chrome bar + 3 window dots (pure shapes, zero glyphs)
      if (v > 0.89 && v < 0.97) {
        blend(pixel, chromeBar, 0.95);
        for (let i = 0; i < 3; i += 1) {
          const dx = aspect * (0.85 + i * 0.04) - px;
          const dy = 0.93 - py;
          const dotMask = 1 - smoothstep(0.011 - aa, 0.011 + aa, Math.hypot(dx, dy));
          blend(pixel, chromeDot, dotMask);
        }
      }

      // 3. Alert modal card with crisp red border and top accent ribbon
      const dCard = sdRoundedBox(px, py, midX, cardCy, cardHalfW, cardHalfH, 0.032);
      if (dCard < aa) {
        const insideCard = 1 - smoothstep(-aa, aa, dCard);
        blend(pixel, cardFill, insideCard * 0.92);
        if (py > cardCy + cardHalfH - 0.048) {
          blend(pixel, cardAccent, insideCard * 0.88);
        }
        const borderMask = (1 - smoothstep(-aa, aa, dCard)) * smoothstep(-0.022 - aa, -0.022 + aa, dCard);
        blend(pixel, cardBorder, borderMask);
      }

      // 4. White padlock (shackle arch + legs + rounded body + dark red keyhole)
      const shackleR = Math.hypot(px - lockCx, py - shackleCy);
      const inArch = py >= shackleCy && shackleR <= shackleOuterR + aa && shackleR >= shackleInnerR - aa;
      if (inArch) {
        const outerM = 1 - smoothstep(shackleOuterR - aa, shackleOuterR + aa, shackleR);
        const innerM = smoothstep(shackleInnerR - aa, shackleInnerR + aa, shackleR);
        blend(pixel, iconWhite, outerM * innerM);
      }
      if (py < shackleCy && py >= lockBodyCy + lockHalfH - 0.01) {
        const legMidR = (shackleOuterR + shackleInnerR) * 0.5;
        const legHalfT = (shackleOuterR - shackleInnerR) * 0.5;
        const dLeftLeg = Math.abs(px - (lockCx - legMidR)) - legHalfT;
        const dRightLeg = Math.abs(px - (lockCx + legMidR)) - legHalfT;
        const dLeg = Math.min(dLeftLeg, dRightLeg);
        if (dLeg < aa) {
          blend(pixel, iconWhite, 1 - smoothstep(-aa, aa, dLeg));
        }
      }
      const dLockBody = sdRoundedBox(px, py, lockCx, lockBodyCy, lockHalfW, lockHalfH, 0.022);
      if (dLockBody < aa) {
        blend(pixel, iconWhite, 1 - smoothstep(-aa, aa, dLockBody));
        // Keyhole cutout: circle + downward slot
        const dKeyCircle = Math.hypot(px - lockCx, py - (lockBodyCy + 0.016)) - 0.021;
        const dKeySlot = sdRoundedBox(px, py, lockCx, lockBodyCy - 0.02, 0.011, 0.028, 0.005);
        const dKeyhole = Math.min(dKeyCircle, dKeySlot);
        if (dKeyhole < aa) {
          blend(pixel, keyholeDark, 1 - smoothstep(-aa, aa, dKeyhole));
        }
      }

      // 5. Warning triangle with geometric vertical bar + dot (zero letters/digits)
      const dTri = sdTriangle(
        px,
        py,
        warnCx,
        warnTopY,
        warnCx - warnHalfBase,
        warnBotY,
        warnCx + warnHalfBase,
        warnBotY,
      );
      if (dTri < aa) {
        const triMask = 1 - smoothstep(-aa, aa, dTri);
        // Thick bright warning triangle outline with slightly darker alert fill
        const innerFill = 1 - smoothstep(-0.026 - aa, -0.026 + aa, dTri);
        blend(pixel, warnOutline, triMask);
        blend(pixel, cardAccent, innerFill * 0.72);
        // Geometric vertical bar + circular dot centered inside triangle
        const dBar = sdRoundedBox(px, py, warnCx, warnCy + 0.004, 0.014, 0.044, 0.007);
        const dDot = Math.hypot(px - warnCx, py - (warnCy - 0.064)) - 0.015;
        const dMark = Math.min(dBar, dDot);
        if (dMark < aa) {
          blend(pixel, iconWhite, 1 - smoothstep(-aa, aa, dMark));
        }
      }

      // 6. Account balance bar with vertical meter segments
      const dBarTrack = sdRoundedBox(px, py, midX, barCy, barHalfW, barHalfH, 0.014);
      if (dBarTrack < aa) {
        const trackMask = 1 - smoothstep(-aa, aa, dBarTrack);
        blend(pixel, barTrack, trackMask);
        const trackBorder = trackMask * smoothstep(-0.011 - aa, -0.011 + aa, dBarTrack);
        blend(pixel, cardBorder, trackBorder * 0.9);

        // Filled balance portion (~74% of track)
        const fillLeft = barLeft + 0.018;
        const fillRight = barLeft + (barRight - barLeft) * 0.76;
        const fillCx = (fillLeft + fillRight) * 0.5;
        const fillHalfW = (fillRight - fillLeft) * 0.5;
        const dFill = sdRoundedBox(px, py, fillCx, barCy, fillHalfW, barHalfH - 0.015, 0.007);
        if (dFill < aa) {
          blend(pixel, barFill, 1 - smoothstep(-aa, aa, dFill));
          // Subtle segment dividers along the balance bar
          for (let s = 1; s <= 3; s += 1) {
            const sx = fillLeft + ((fillRight - fillLeft) * s) / 4;
            const dTick = Math.abs(px - sx) - 0.005;
            if (dTick < aa) {
              blend(pixel, barTick, 1 - smoothstep(-aa, aa, dTick));
            }
          }
        }
      }

      // 7. Bold red diagonal strike-through across the balance bar
      const dSlash = sdSegment(px, py, slashAx, slashAy, slashBx, slashBy);
      if (dSlash < 0.028 + aa) {
        blend(pixel, slashOutline, 1 - smoothstep(0.026 - aa, 0.026 + aa, dSlash));
      }
      if (dSlash < 0.016 + aa) {
        blend(pixel, slashRed, 1 - smoothstep(0.015 - aa, 0.015 + aa, dSlash));
      }

      const idx = (y * width + x) * 4;
      data[idx] = clampByte(pixel[0] * scanline);
      data[idx + 1] = clampByte(pixel[1] * scanline);
      data[idx + 2] = clampByte(pixel[2] * scanline);
      data[idx + 3] = 255;
    }
  }
}

/**
 * Draws the 23:15 `greenProfit` Screen_Graphic: dark trading terminal field,
 * rising green candlesticks, subtle upward area fill, and a prominent bright
 * green UP arrow in the upper right (R5.2, R5.3).
 */
function fillGreenProfitScreen(data: Uint8Array, width: number, height: number): void {
  const aspect = width / height;
  const aa = 1.4 / height;

  const bgDark: Rgb = [6, 22, 16];
  const bgGlow: Rgb = [14, 52, 34];
  const chromeBar: Rgb = [10, 32, 23];
  const chromePill: Rgb = [46, 206, 120];
  const gridLine: Rgb = [18, 62, 42];
  const axisLine: Rgb = [42, 126, 84];
  const areaTint: Rgb = [22, 92, 56];
  const wickCol: Rgb = [126, 250, 178];
  const candleBody: Rgb = [42, 226, 124];
  const candleTop: Rgb = [108, 255, 168];
  const arrowCol: Rgb = [118, 255, 174];
  const arrowOutline: Rgb = [10, 44, 28];

  // Seven rising candlesticks: [uCenter, wickLow, bodyLow, bodyHigh, wickHigh]
  const candles: readonly (readonly [number, number, number, number, number])[] = [
    [0.16, 0.16, 0.19, 0.28, 0.32],
    [0.25, 0.22, 0.26, 0.36, 0.41],
    [0.34, 0.27, 0.31, 0.39, 0.44],
    [0.43, 0.34, 0.38, 0.49, 0.54],
    [0.52, 0.42, 0.46, 0.58, 0.63],
    [0.61, 0.50, 0.55, 0.67, 0.72],
    [0.70, 0.59, 0.64, 0.77, 0.82],
  ];
  const candleHalfW = aspect * 0.025;
  const wickHalfW = Math.max(0.006, aspect * 0.005);

  // Prominent UP arrow on the right side
  const arrowCx = aspect * 0.855;
  const arrowTipY = 0.82;
  const arrowHeadBaseY = 0.67;
  const arrowHeadHalfW = 0.095;
  const arrowShaftBotY = 0.44;
  const arrowShaftHalfW = 0.033;

  // Baseline curve height by normalized u for soft area fill under the climb
  const trendY = (u: number): number => 0.18 + 0.60 * smoothstep(0.10, 0.78, u);

  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height; // 0 = bottom, 1 = top
    const scanline = y % 2 === 0 ? 1.0 : 0.96;

    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const px = u * aspect;
      const py = v;

      // 1. Dark emerald terminal field with subtle upper-right upward glow
      const radial = Math.hypot((u - 0.66) * 1.1, (v - 0.58) * 1.2);
      const glow = 1 - smoothstep(0.06, 0.88, radial);
      const pixel: [number, number, number] = [
        lerp(bgDark[0], bgGlow[0], glow),
        lerp(bgDark[1], bgGlow[1], glow),
        lerp(bgDark[2], bgGlow[2], glow),
      ];

      // 2. Top terminal chrome bar with positive green indicator pill & dots
      if (v > 0.89 && v < 0.97) {
        blend(pixel, chromeBar, 0.95);
        const dPill = sdRoundedBox(px, py, aspect * 0.16, 0.93, aspect * 0.075, 0.015, 0.008);
        if (dPill < aa) {
          blend(pixel, chromePill, 1 - smoothstep(-aa, aa, dPill));
        }
        for (let i = 0; i < 3; i += 1) {
          const dx = aspect * (0.85 + i * 0.04) - px;
          const dy = 0.93 - py;
          const dotMask = 1 - smoothstep(0.011 - aa, 0.011 + aa, Math.hypot(dx, dy));
          blend(pixel, axisLine, dotMask);
        }
      }

      // 3. Chart region grid, axes & subtle area fill under the climb
      if (u >= 0.08 && u <= 0.93 && v >= 0.12 && v <= 0.85) {
        const curve = trendY(u);
        if (u <= 0.76 && v < curve) {
          const fillStrength = 0.45 * smoothstep(0.12, curve, v);
          blend(pixel, areaTint, fillStrength);
        }

        // Horizontal and vertical grid hairlines
        for (const gy of [0.28, 0.44, 0.60, 0.76]) {
          const dg = Math.abs(py - gy) - 0.003;
          if (dg < aa) blend(pixel, gridLine, (1 - smoothstep(-aa, aa, dg)) * 0.8);
        }
        for (const gu of [0.22, 0.40, 0.58, 0.76]) {
          const dg = Math.abs(px - gu * aspect) - 0.003;
          if (dg < aa) blend(pixel, gridLine, (1 - smoothstep(-aa, aa, dg)) * 0.75);
        }

        // Chart axes (bottom + left)
        const dBottomAxis = Math.abs(py - 0.13) - 0.006;
        const dLeftAxis = Math.abs(px - 0.09 * aspect) - 0.006;
        const dAxis = Math.min(dBottomAxis, dLeftAxis);
        if (dAxis < aa) {
          blend(pixel, axisLine, 1 - smoothstep(-aa, aa, dAxis));
        }
      }

      // 4. Rising green candlesticks
      for (const [cu, wLo, bLo, bHi, wHi] of candles) {
        const cx = cu * aspect;
        if (Math.abs(px - cx) > candleHalfW + aa * 2) continue;

        const dWick = sdRoundedBox(px, py, cx, (wLo + wHi) * 0.5, wickHalfW, (wHi - wLo) * 0.5, 0.002);
        if (dWick < aa) {
          blend(pixel, wickCol, 1 - smoothstep(-aa, aa, dWick));
        }

        const dBody = sdRoundedBox(px, py, cx, (bLo + bHi) * 0.5, candleHalfW, (bHi - bLo) * 0.5, 0.006);
        if (dBody < aa) {
          const bodyM = 1 - smoothstep(-aa, aa, dBody);
          const hiTint = smoothstep(bLo, bHi, py);
          const bodyCol: Rgb = [
            lerp(candleBody[0], candleTop[0], hiTint * 0.45),
            lerp(candleBody[1], candleTop[1], hiTint * 0.45),
            lerp(candleBody[2], candleTop[2], hiTint * 0.45),
          ];
          blend(pixel, bodyCol, bodyM);
        }
      }

      // 5. Crisp upward trend line connecting the climb
      const dTrend = sdSegment(px, py, 0.15 * aspect, 0.31, 0.70 * aspect, 0.80);
      if (dTrend < 0.011 + aa) {
        blend(pixel, wickCol, (1 - smoothstep(0.008 - aa, 0.008 + aa, dTrend)) * 0.85);
      }

      // 6. Prominent UP arrow on the right
      const dHead = sdTriangle(
        px,
        py,
        arrowCx,
        arrowTipY,
        arrowCx - arrowHeadHalfW,
        arrowHeadBaseY,
        arrowCx + arrowHeadHalfW,
        arrowHeadBaseY,
      );
      const dShaft = sdRoundedBox(
        px,
        py,
        arrowCx,
        (arrowShaftBotY + arrowHeadBaseY) * 0.5 + 0.008,
        arrowShaftHalfW,
        (arrowHeadBaseY - arrowShaftBotY) * 0.5 + 0.01,
        0.007,
      );
      const dArrow = Math.min(dHead, dShaft);
      if (dArrow < 0.014 + aa) {
        blend(pixel, arrowOutline, 1 - smoothstep(0.012 - aa, 0.012 + aa, dArrow));
      }
      if (dArrow < aa) {
        blend(pixel, arrowCol, 1 - smoothstep(-aa, aa, dArrow));
      }

      const idx = (y * width + x) * 4;
      data[idx] = clampByte(pixel[0] * scanline);
      data[idx + 1] = clampByte(pixel[1] * scanline);
      data[idx + 2] = clampByte(pixel[2] * scanline);
      data[idx + 3] = 255;
    }
  }
}

const CACHE = new Map<string, DataTexture>();
const PEAK_LUMA_CACHE = new Map<ScreenKind, number>();

/**
 * Brightness scale for `redText` (23:40 aftermath) relative to `redFrozen` (23:15).
 * Capped at 0.66 so the white padlock & warning badge peak at ~0.30 relative luminance,
 * staying below the cold-lit torn-passbook pool in S-01 (R3.1) while keeping >6:1
 * contrast against the dark crimson alert field in S-04.
 */
const RED_TEXT_SCALE = 0.66;

/**
 * Returns a cached deterministic glyph-free `DataTexture` for the given laptop
 * screen kind and aspect ratio (`height = 160`, `width = Math.round(160 * aspect)`).
 */
export function laptopScreenTexture(kind: ScreenKind, aspect = DEFAULT_SCREEN_ASPECT): DataTexture {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : DEFAULT_SCREEN_ASPECT;
  const height = SCREEN_TEXTURE_HEIGHT;
  const width = Math.max(16, Math.round(height * safeAspect));
  const key = `laptop-screen-${kind}@${width}x${height}`;

  const cached = CACHE.get(key);
  if (cached !== undefined) return cached;

  const data = new Uint8Array(width * height * 4);
  if (kind === 'greenProfit') {
    fillGreenProfitScreen(data, width, height);
  } else if (kind === 'redText') {
    fillFrozenScreen(data, width, height, RED_TEXT_SCALE);
  } else {
    fillFrozenScreen(data, width, height, 1.0);
  }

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

/**
 * Returns the peak ITU-R BT.709 / sRGB relative luminance in [0, 1] across all
 * texels of the default-aspect `Screen_Graphic` for `kind`.
 */
export function screenPeakLuma(kind: ScreenKind): number {
  const cached = PEAK_LUMA_CACHE.get(kind);
  if (cached !== undefined) return cached;

  const tex = laptopScreenTexture(kind, DEFAULT_SCREEN_ASPECT);
  const bytes = tex.image.data as Uint8Array;
  let peak = 0;
  for (let i = 0; i < bytes.length; i += 4) {
    const luma = relativeLuminance(bytes[i], bytes[i + 1], bytes[i + 2]);
    if (luma > peak) peak = luma;
  }
  PEAK_LUMA_CACHE.set(kind, peak);
  return peak;
}

/**
 * Brightness follow factor in [0, 1] matching a glowing block's `MeshLambertMaterial`
 * `emissiveIntensity` against its fixed `base` intensity (R5.7, DD-2).
 * Returns 0 when `material` is missing, not a `MeshLambertMaterial`, or `base <= 0`.
 */
export function screenFollowFactor(material: Material | Material[] | undefined | null, base: number): number {
  if (!(material instanceof MeshLambertMaterial)) return 0;
  if (!Number.isFinite(base) || base <= 0) return 0;
  const intensity = material.emissiveIntensity;
  if (!Number.isFinite(intensity)) return 0;
  return clamp01(intensity / base);
}
