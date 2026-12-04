// Deterministic procedural spider cobweb DataTexture for Lau Chu Hoa ceiling corners and beams.
// Built with `createPrng` from `proceduralTextures.ts` (no external URLs or network calls).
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

type Vec2 = { x: number; y: number };

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq <= 1e-8) return Math.hypot(px - ax, py - ay);
  const t = clamp01(((px - ax) * abx + (py - ay) * aby) / lenSq);
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return Math.hypot(px - cx, py - cy);
}

function rasterizeSegment(
  alphaBuf: Float32Array,
  dustBuf: Float32Array,
  width: number,
  height: number,
  a: Vec2,
  b: Vec2,
  halfWidthPx: number,
  strength: number,
  dustAmount = 0,
): void {
  const ax = a.x * width;
  const ay = a.y * height;
  const bx = b.x * width;
  const by = b.y * height;
  const pad = Math.ceil(halfWidthPx + 1.5);
  const minX = Math.max(0, Math.floor(Math.min(ax, bx)) - pad);
  const maxX = Math.min(width - 1, Math.ceil(Math.max(ax, bx)) + pad);
  const minY = Math.max(0, Math.floor(Math.min(ay, by)) - pad);
  const maxY = Math.min(height - 1, Math.ceil(Math.max(ay, by)) + pad);

  for (let y = minY; y <= maxY; y += 1) {
    const py = y + 0.5;
    for (let x = minX; x <= maxX; x += 1) {
      const px = x + 0.5;
      const d = distToSegment(px, py, ax, ay, bx, by);
      if (d > halfWidthPx + 0.75) continue;
      const cov = (1 - smoothstep(halfWidthPx * 0.15, halfWidthPx + 0.65, d)) * strength;
      const idx = y * width + x;
      if (cov > alphaBuf[idx]) alphaBuf[idx] = cov;
      if (dustAmount > 0) {
        dustBuf[idx] = Math.max(dustBuf[idx], cov * dustAmount);
      }
    }
  }
}

function rasterizeKnot(
  alphaBuf: Float32Array,
  dustBuf: Float32Array,
  width: number,
  height: number,
  cxNorm: number,
  cyNorm: number,
  radiusPx: number,
  strength: number,
  dustAmount: number,
): void {
  const cx = cxNorm * width;
  const cy = cyNorm * height;
  const pad = Math.ceil(radiusPx + 1);
  const minX = Math.max(0, Math.floor(cx) - pad);
  const maxX = Math.min(width - 1, Math.ceil(cx) + pad);
  const minY = Math.max(0, Math.floor(cy) - pad);
  const maxY = Math.min(height - 1, Math.ceil(cy) + pad);

  for (let y = minY; y <= maxY; y += 1) {
    const py = y + 0.5;
    for (let x = minX; x <= maxX; x += 1) {
      const px = x + 0.5;
      const d = Math.hypot(px - cx, py - cy);
      if (d > radiusPx) continue;
      const cov = (1 - smoothstep(radiusPx * 0.2, radiusPx, d)) * strength;
      const idx = y * width + x;
      alphaBuf[idx] = clamp01(Math.max(alphaBuf[idx], cov));
      dustBuf[idx] = clamp01(Math.max(dustBuf[idx], cov * dustAmount));
    }
  }
}

/**
 * Corner / beam spider cobweb texture (256x256 DataTexture, LinearFilter, generateMipmaps=false):
 * - 9 radial anchor silk spokes with forked corner anchor threads
 * - 14 sagging catenary silk rings with subtle weathered gaps & fraying knots
 * - Transparent open cells between strands and clean alpha fade on all outer edges
 */
export function cobwebCornerTexture(): DataTexture {
  const key = 'cobweb-corner';
  const existing = CACHE.get(key);
  if (existing !== undefined) return existing;

  const width = 256;
  const height = 256;
  const alphaBuf = new Float32Array(width * height);
  const dustBuf = new Float32Array(width * height);
  const rand = createPrng(0xc0b0eb01);

  const hub: Vec2 = { x: 0.5, y: 0.54 };
  const spokeCount = 9;
  const spokeAngles: number[] = [];
  const spokeTips: Vec2[] = [];

  for (let i = 0; i < spokeCount; i += 1) {
    const baseAngle = (i / spokeCount) * Math.PI * 2 + 0.18;
    const angle = baseAngle + (rand() - 0.5) * 0.14;
    spokeAngles.push(angle);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Extend into outer margin (distance ~0.46) while staying inside [0.025, 0.975]
    const maxTx = cos > 1e-4 ? (0.972 - hub.x) / cos : cos < -1e-4 ? (0.028 - hub.x) / cos : 10;
    const maxTy = sin > 1e-4 ? (0.972 - hub.y) / sin : sin < -1e-4 ? (0.028 - hub.y) / sin : 10;
    const reach = Math.min(0.475, maxTx, maxTy);
    spokeTips.push({
      x: hub.x + cos * reach,
      y: hub.y + sin * reach,
    });
  }

  // Draw radial anchor spokes in slightly wavy multi-segment strokes + forked outer anchor tips
  for (let i = 0; i < spokeCount; i += 1) {
    const tip = spokeTips[i]!;
    const segs = 5;
    let prev = hub;
    const perpX = -Math.sin(spokeAngles[i]!);
    const perpY = Math.cos(spokeAngles[i]!);
    for (let s = 1; s <= segs; s += 1) {
      const t = s / segs;
      const jitter = s < segs ? (rand() - 0.5) * 0.008 : 0;
      const curr: Vec2 = {
        x: lerp(hub.x, tip.x, t) + perpX * jitter,
        y: lerp(hub.y, tip.y, t) + perpY * jitter,
      };
      rasterizeSegment(
        alphaBuf,
        dustBuf,
        width,
        height,
        prev,
        curr,
        lerp(1.25, 0.92, t),
        lerp(0.92, 0.78, t),
        0.15,
      );
      prev = curr;
    }

    // Forked anchor thread near outer margin on alternating spokes
    if (i % 2 === 0) {
      const branchStart: Vec2 = {
        x: lerp(hub.x, tip.x, 0.76),
        y: lerp(hub.y, tip.y, 0.76),
      };
      const forkAngle = spokeAngles[i]! + (i % 4 === 0 ? 0.34 : -0.34);
      const forkTip: Vec2 = {
        x: clamp01(branchStart.x + Math.cos(forkAngle) * 0.11),
        y: clamp01(branchStart.y + Math.sin(forkAngle) * 0.11),
      };
      rasterizeSegment(alphaBuf, dustBuf, width, height, branchStart, forkTip, 0.85, 0.68, 0.25);
    }
  }

  // 14 sagging catenary silk rings connecting adjacent radial spokes
  const ringCount = 14;
  const ringRadii = Array.from({ length: ringCount }, (_, idx) => {
    const u = (idx + 1) / ringCount;
    // Tighter near hub, expanding outward
    return 0.052 + 0.39 * Math.pow(u, 1.18);
  });

  // Precompute ring vertices along each spoke with slight spiral offset
  const ringNodes: Vec2[][] = ringRadii.map((rBase) =>
    spokeAngles.map((angle, spokeIdx) => {
      const tipDist = Math.hypot(spokeTips[spokeIdx]!.x - hub.x, spokeTips[spokeIdx]!.y - hub.y);
      const spiralR = rBase + (spokeIdx / spokeCount) * 0.014 + (rand() - 0.5) * 0.008;
      const r = Math.min(tipDist * 0.95, spiralR);
      return {
        x: hub.x + Math.cos(angle) * r,
        y: hub.y + Math.sin(angle) * r,
      };
    }),
  );

  for (let ringIdx = 0; ringIdx < ringCount; ringIdx += 1) {
    const nodes = ringNodes[ringIdx]!;
    const rNorm = (ringIdx + 1) / ringCount;
    for (let spokeIdx = 0; spokeIdx < spokeCount; spokeIdx += 1) {
      // Leave 2 realistic torn gaps in outer rings
      if (ringIdx >= 10 && rand() < 0.11) continue;

      const a = nodes[spokeIdx]!;
      const nextIdx = (spokeIdx + 1) % spokeCount;
      const b = nodes[nextIdx]!;

      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      const toHubX = hub.x - midX;
      const toHubY = hub.y - midY;
      const toHubLen = Math.hypot(toHubX, toHubY) || 1;
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);

      // Catenary sag: pulls gently inward toward hub + slightly downward (-v)
      const sagInward = segLen * (0.14 + 0.08 * rNorm);
      const sagGravity = segLen * (0.06 + 0.05 * rNorm);
      const ctrl: Vec2 = {
        x: midX + (toHubX / toHubLen) * sagInward,
        y: midY + (toHubY / toHubLen) * sagInward - sagGravity,
      };

      const subSegs = 6;
      let prev = a;
      const strandStrength = lerp(0.84, 0.62, rNorm * 0.7) * (0.85 + rand() * 0.15);
      const strandHalfW = lerp(0.9, 0.72, rNorm);
      for (let s = 1; s <= subSegs; s += 1) {
        const t = s / subSegs;
        const omt = 1 - t;
        const curr: Vec2 = {
          x: omt * omt * a.x + 2 * omt * t * ctrl.x + t * t * b.x,
          y: omt * omt * a.y + 2 * omt * t * ctrl.y + t * t * b.y,
        };
        rasterizeSegment(alphaBuf, dustBuf, width, height, prev, curr, strandHalfW, strandStrength, 0.1);
        prev = curr;
      }

      // Subtle dust/fraying knots at selected strand intersections
      if (rand() < 0.28) {
        const knotSize = 1.6 + rand() * 2.1;
        rasterizeKnot(alphaBuf, dustBuf, width, height, a.x, a.y, knotSize, 0.56 + rand() * 0.22, 0.85);
      }
    }
  }

  // Central hub silk tangle + 2 delicate hanging fray wisps
  rasterizeKnot(alphaBuf, dustBuf, width, height, hub.x, hub.y, 3.4, 0.88, 0.4);
  for (let w = 0; w < 3; w += 1) {
    const startNode = ringNodes[6 + w * 2]![(w * 3 + 1) % spokeCount]!;
    const endWisp: Vec2 = {
      x: startNode.x + (rand() - 0.5) * 0.03,
      y: startNode.y - (0.035 + rand() * 0.04),
    };
    rasterizeSegment(alphaBuf, dustBuf, width, height, startNode, endWisp, 0.72, 0.48, 0.45);
  }

  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    const borderV = smoothstep(0.015, 0.12, v) * smoothstep(0.015, 0.12, 1 - v);
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const borderU = smoothstep(0.015, 0.12, u) * smoothstep(0.015, 0.12, 1 - u);
      const borderFade = borderU * borderV;

      const idx = y * width + x;
      const silk = clamp01(alphaBuf[idx]!) * borderFade;
      const dust = clamp01(dustBuf[idx]!);

      // Silver-white silk (#e4ecf4) blended toward dusty aged cobweb (#c2beb4) at knots
      const r = lerp(228, 194, dust);
      const g = lerp(236, 192, dust);
      const b = lerp(244, 182, dust);
      const pIdx = idx * 4;
      data[pIdx] = clampByte(r);
      data[pIdx + 1] = clampByte(g);
      data[pIdx + 2] = clampByte(b);
      data[pIdx + 3] = clampByte(silk * 238);
    }
  }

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
