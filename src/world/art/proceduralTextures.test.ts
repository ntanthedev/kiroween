import { describe, expect, test } from 'vitest';
import {
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type DataTexture,
} from 'three';
import {
  ceilingRotDecalTexture,
  chairScuffDecalTexture,
  contactShadowTexture,
  corkboardDossierTexture,
  createPrng,
  cupRingDecalTexture,
  dampStainDecalTexture,
  encausticTileRoughnessTexture,
  encausticTileTexture,
  exposedBrickDecalTexture,
  familyPortraitTexture,
  getAllProceduralTextures,
  meanderFriezeTexture,
  peelingDoorTexture,
  plasterWallTexture,
  rainyNightBackdropTexture,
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

  test('plasterWallTexture averages near sickly aged ochre-olive lime-wash (#9c9273)', () => {
    const tex = plasterWallTexture();
    expect(tex.image.width).toBe(192);
    expect(tex.image.height).toBe(192);
    const bytes = tex.image.data as Uint8Array;
    const pixels = tex.image.width * tex.image.height;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    for (let i = 0; i < bytes.length; i += 4) {
      sumR += bytes[i]!;
      sumG += bytes[i + 1]!;
      sumB += bytes[i + 2]!;
    }
    const meanR = sumR / pixels;
    const meanG = sumG / pixels;
    const meanB = sumB / pixels;
    expect(meanR).toBeGreaterThan(136);
    expect(meanR).toBeLessThan(166);
    expect(meanG).toBeGreaterThan(126);
    expect(meanG).toBeLessThan(156);
    expect(meanB).toBeGreaterThan(96);
    expect(meanB).toBeLessThan(126);
    expect(meanR).toBeGreaterThan(meanG);
    expect(meanG).toBeGreaterThan(meanB);
  });

  test('decal textures fade cleanly to zero alpha on outer borders with non-empty interiors', () => {
    for (const [name, tex] of [
      ['dampStain', dampStainDecalTexture()],
      ['exposedBrick', exposedBrickDecalTexture()],
      ['ceilingRot', ceilingRotDecalTexture()],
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

  test('new Lau Chu Hoa horror textures use fast LinearFilter without mipmaps and match expected dimensions', () => {
    const meander = meanderFriezeTexture();
    expect(meander).toBe(meanderFriezeTexture());
    expect(meander.image.width).toBe(256);
    expect(meander.image.height).toBe(64);
    expect(meander.wrapS).toBe(RepeatWrapping);
    expect(meander.wrapT).toBe(RepeatWrapping);
    expect(meander.minFilter).toBe(LinearFilter);
    expect(meander.magFilter).toBe(LinearFilter);
    expect(meander.generateMipmaps).toBe(false);
    expect(meander.colorSpace).toBe(SRGBColorSpace);

    const rot = ceilingRotDecalTexture();
    expect(rot).toBe(ceilingRotDecalTexture());
    expect(rot.image.width).toBe(192);
    expect(rot.image.height).toBe(192);
    expect(rot.wrapS).toBe(ClampToEdgeWrapping);
    expect(rot.wrapT).toBe(ClampToEdgeWrapping);
    expect(rot.minFilter).toBe(LinearFilter);
    expect(rot.magFilter).toBe(LinearFilter);
    expect(rot.generateMipmaps).toBe(false);
    expect(rot.colorSpace).toBe(SRGBColorSpace);

    const night = rainyNightBackdropTexture();
    expect(night).toBe(rainyNightBackdropTexture());
    expect(night.image.width).toBe(256);
    expect(night.image.height).toBe(256);
    expect(night.wrapS).toBe(ClampToEdgeWrapping);
    expect(night.wrapT).toBe(ClampToEdgeWrapping);
    expect(night.minFilter).toBe(LinearFilter);
    expect(night.magFilter).toBe(LinearFilter);
    expect(night.generateMipmaps).toBe(false);
    expect(night.colorSpace).toBe(SRGBColorSpace);

    const cork = corkboardDossierTexture();
    expect(cork).toBe(corkboardDossierTexture());
    expect(cork.image.width).toBe(256);
    expect(cork.image.height).toBe(256);
    expect(cork.wrapS).toBe(ClampToEdgeWrapping);
    expect(cork.wrapT).toBe(ClampToEdgeWrapping);
    expect(cork.minFilter).toBe(LinearFilter);
    expect(cork.magFilter).toBe(LinearFilter);
    expect(cork.generateMipmaps).toBe(false);
    expect(cork.colorSpace).toBe(SRGBColorSpace);
  });

  test('new & upgraded textures contain their signature motifs and palettes', () => {
    // meanderFriezeTexture: faded ochre motif contrasted against dark olive ground
    const meanderBytes = meanderFriezeTexture().image.data as Uint8Array;
    let ochreCount = 0;
    let darkOliveCount = 0;
    for (let i = 0; i < meanderBytes.length; i += 4) {
      const r = meanderBytes[i]!;
      const g = meanderBytes[i + 1]!;
      const b = meanderBytes[i + 2]!;
      if (r > 125 && g > 105 && r > b + 35) ochreCount += 1;
      if (r < 75 && g < 80 && b < 60) darkOliveCount += 1;
    }
    expect(ochreCount).toBeGreaterThan(1000);
    expect(darkOliveCount).toBeGreaterThan(2000);

    // ceilingRotDecalTexture: dark brown-black ceiling rot center
    const rot = ceilingRotDecalTexture();
    const [rr, rg, rb, ra] = pixelAt(rot, 96, 96);
    expect(ra).toBeGreaterThan(150);
    expect(Math.max(rr, rg, rb)).toBeLessThan(85);

    // exposedBrickDecalTexture: terracotta bricks (R > G, R > B) and alpha=0 corners
    const brick = exposedBrickDecalTexture();
    expect(pixelAt(brick, 2, 2)[3]).toBe(0);
    expect(pixelAt(brick, 125, 125)[3]).toBe(0);
    const brickBytes = brick.image.data as Uint8Array;
    let terracottaCount = 0;
    for (let i = 0; i < brickBytes.length; i += 4) {
      if (
        brickBytes[i + 3]! === 255 &&
        brickBytes[i]! > 130 &&
        brickBytes[i]! > brickBytes[i + 1]! + 45 &&
        brickBytes[i]! > brickBytes[i + 2]! + 55
      ) {
        terracottaCount += 1;
      }
    }
    expect(terracottaCount).toBeGreaterThan(1200);

    // peelingDoorTexture: large islands of warm-brown timber (#7a4f2d) & colonial sage (#3a645a)
    const door = peelingDoorTexture();
    expect(door.image.width).toBe(192);
    const doorBytes = door.image.data as Uint8Array;
    let sagePixels = 0;
    let woodPixels = 0;
    for (let i = 0; i < doorBytes.length; i += 4) {
      const r = doorBytes[i]!;
      const g = doorBytes[i + 1]!;
      const b = doorBytes[i + 2]!;
      if (g > r + 15 && g > b) sagePixels += 1;
      if (r > g + 15 && g > b + 8) woodPixels += 1;
    }
    expect(sagePixels).toBeGreaterThan(8000);
    expect(woodPixels).toBeGreaterThan(3500);

    // rainyNightBackdropTexture: dark storm sky (B > R) and darker silhouette eaves/branches
    const nightBytes = rainyNightBackdropTexture().image.data as Uint8Array;
    let slateSky = 0;
    let silhouette = 0;
    for (let i = 0; i < nightBytes.length; i += 4) {
      const r = nightBytes[i]!;
      const g = nightBytes[i + 1]!;
      const b = nightBytes[i + 2]!;
      if (b > r + 6 && b > 20) slateSky += 1;
      if (r < 10 && g < 12 && b < 18) silhouette += 1;
    }
    expect(slateSky).toBeGreaterThan(12000);
    expect(silhouette).toBeGreaterThan(4000);

    // corkboardDossierTexture: aged cork ground + bright pinned paper dossier slips
    const corkBytes = corkboardDossierTexture().image.data as Uint8Array;
    let corkCount = 0;
    let slipCount = 0;
    for (let i = 0; i < corkBytes.length; i += 4) {
      const r = corkBytes[i]!;
      const g = corkBytes[i + 1]!;
      const b = corkBytes[i + 2]!;
      if (r > 155 && g > 140 && b > 110) slipCount += 1;
      else if (r > g && g > b && r < 125) corkCount += 1;
    }
    expect(corkCount).toBeGreaterThan(15000);
    expect(slipCount).toBeGreaterThan(4000);
  });
});
