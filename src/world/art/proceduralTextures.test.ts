import { describe, expect, test } from 'vitest';
import {
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type DataTexture,
} from 'three';
import {
  chairScuffDecalTexture,
  contactShadowTexture,
  createPrng,
  cupRingDecalTexture,
  dampStainDecalTexture,
  encausticTileRoughnessTexture,
  encausticTileTexture,
  exposedBrickDecalTexture,
  familyPortraitTexture,
  getAllProceduralTextures,
  peelingDoorTexture,
  plasterWallTexture,
  tornPaperEdgeTexture,
  woodVeneerTexture,
} from './proceduralTextures';

const pixelAt = (tex: DataTexture, x: number, y: number): [number, number, number, number] => {
  const data = tex.image.data as Uint8Array;
  const w = tex.image.width;
  const idx = (y * w + x) * 4;
  return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
};

describe('proceduralTextures (Node deterministic DataTextures)', () => {
  test('createPrng is deterministic and produces values in [0, 1)', () => {
    const a = createPrng(0x1234abcd);
    const b = createPrng(0x1234abcd);
    const c = createPrng(0x9876fedc);
    const seqA = Array.from({ length: 32 }, () => a());
    const seqB = Array.from({ length: 32 }, () => b());
    const seqC = Array.from({ length: 32 }, () => c());
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  test('every texture getter returns a cached singleton DataTexture with mipmaps and RepeatWrapping', () => {
    const all = getAllProceduralTextures();
    expect(encausticTileTexture()).toBe(all.encausticTile);
    expect(encausticTileRoughnessTexture()).toBe(all.encausticTileRoughness);
    expect(plasterWallTexture()).toBe(all.plasterWall);
    expect(dampStainDecalTexture()).toBe(all.dampStainDecal);
    expect(exposedBrickDecalTexture()).toBe(all.exposedBrickDecal);
    expect(woodVeneerTexture()).toBe(all.woodVeneer);
    expect(peelingDoorTexture()).toBe(all.peelingDoor);
    expect(chairScuffDecalTexture()).toBe(all.chairScuffDecal);
    expect(contactShadowTexture()).toBe(all.contactShadow);
    expect(cupRingDecalTexture()).toBe(all.cupRingDecal);
    expect(tornPaperEdgeTexture()).toBe(all.tornPaperEdge);
    expect(familyPortraitTexture()).toBe(all.familyPortrait);

    for (const [name, tex] of Object.entries(all)) {
      const { width, height, data } = tex.image;
      expect(width, name).toBeGreaterThanOrEqual(64);
      expect(height, name).toBeGreaterThanOrEqual(64);
      expect(data, name).toBeInstanceOf(Uint8Array);
      expect((data as Uint8Array).byteLength, name).toBe(width * height * 4);
      expect(tex.minFilter, name).toBe(LinearMipmapLinearFilter);
      expect(tex.magFilter, name).toBe(LinearFilter);
      expect(tex.generateMipmaps, name).toBe(true);
      expect(tex.wrapS, name).toBe(RepeatWrapping);
      expect(tex.wrapT, name).toBe(RepeatWrapping);

      if (name === 'encausticTileRoughness') {
        expect(tex.colorSpace, name).toBe(NoColorSpace);
      } else {
        expect(tex.colorSpace, name).toBe(SRGBColorSpace);
      }
    }
  });

  test('encausticTileTexture has dark grout joints and matching roughness contrast', () => {
    const color = encausticTileTexture();
    const rough = encausticTileRoughnessTexture();
    const [gr, gg, gb] = pixelAt(color, 0, 32); // grout seam
    const [cr, cg, cb] = pixelAt(color, 16, 16); // warm grey/cream tile field
    expect(gr + gg + gb).toBeLessThan(cr + cg + cb - 120);

    const [roughGrout] = pixelAt(rough, 0, 32);
    const [roughCenter] = pixelAt(rough, 32, 32);
    expect(roughGrout).toBeGreaterThan(roughCenter + 40);
  });

  test('plasterWallTexture averages near aged ivory-grey lime-wash (#aeb3ad)', () => {
    const tex = plasterWallTexture();
    const bytes = tex.image.data as Uint8Array;
    const pixels = tex.image.width * tex.image.height;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    for (let i = 0; i < bytes.length; i += 4) {
      sumR += bytes[i];
      sumG += bytes[i + 1];
      sumB += bytes[i + 2];
    }
    expect(sumR / pixels).toBeGreaterThan(160);
    expect(sumR / pixels).toBeLessThan(188);
    expect(sumG / pixels).toBeGreaterThan(165);
    expect(sumG / pixels).toBeLessThan(192);
    expect(sumB / pixels).toBeGreaterThan(160);
    expect(sumB / pixels).toBeLessThan(188);
  });

  test('decal textures fade cleanly to zero alpha on outer borders with non-empty interiors', () => {
    for (const [name, tex] of [
      ['dampStain', dampStainDecalTexture()],
      ['exposedBrick', exposedBrickDecalTexture()],
      ['chairScuff', chairScuffDecalTexture()],
      ['contactShadow', contactShadowTexture()],
      ['cupRing', cupRingDecalTexture()],
    ] as const) {
      const { width, height, data } = tex.image;
      const bytes = data as Uint8Array;
      for (let x = 0; x < width; x += 1) {
        expect(pixelAt(tex, x, 0)[3], `${name} top x=${x}`).toBe(0);
        expect(pixelAt(tex, x, height - 1)[3], `${name} bottom x=${x}`).toBe(0);
      }
      for (let y = 0; y < height; y += 1) {
        expect(pixelAt(tex, 0, y)[3], `${name} left y=${y}`).toBe(0);
        expect(pixelAt(tex, width - 1, y)[3], `${name} right y=${y}`).toBe(0);
      }
      let maxAlpha = 0;
      for (let i = 3; i < bytes.length; i += 4) {
        if (bytes[i] > maxAlpha) maxAlpha = bytes[i];
      }
      expect(maxAlpha, `${name} max interior alpha`).toBeGreaterThan(90);
    }
  });

  test('tornPaperEdgeTexture transitions from opaque fibrous white paper to jagged transparency', () => {
    const tex = tornPaperEdgeTexture();
    const { width, height } = tex.image;
    const transitionRows = new Set<number>();
    for (let x = 0; x < width; x += 4) {
      expect(pixelAt(tex, x, 1)[3]).toBe(255);
      expect(pixelAt(tex, x, height - 1)[3]).toBe(0);
      let edgeY = 0;
      for (let y = 0; y < height; y += 1) {
        if (pixelAt(tex, x, y)[3] > 128) edgeY = y;
      }
      transitionRows.add(edgeY);
    }
    expect(transitionRows.size).toBeGreaterThan(5);
  });

  test('familyPortraitTexture renders warm sepia tones with two distinct silhouettes (Ms. Lan & Minh)', () => {
    const tex = familyPortraitTexture();
    const { width, height } = tex.image;
    const yMid = Math.round(height * 0.35); // shoulder band
    const luma = (xNorm: number) => {
      const [r, g, b, a] = pixelAt(tex, Math.round(xNorm * (width - 1)), yMid);
      expect(a).toBe(255);
      return 0.299 * r + 0.587 * g + 0.114 * b;
    };
    const backdropCenter = luma(0.5);
    const lanSilhouette = luma(0.36);
    const minhSilhouette = luma(0.64);
    expect(lanSilhouette).toBeLessThan(backdropCenter - 40);
    expect(minhSilhouette).toBeLessThan(backdropCenter - 40);

    // Backdrop should read warm sepia (R > G > B)
    const [br, bg, bb] = pixelAt(tex, Math.round(width * 0.5), Math.round(height * 0.8));
    expect(br).toBeGreaterThan(bg);
    expect(bg).toBeGreaterThan(bb);
  });
});
