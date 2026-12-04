// Unit tests for `pngHeader.ts` (task 14.4; R22.10). Runs under Playwright Test
// without launching a browser because tests request no page/browser fixtures.
import { expect, test } from '@playwright/test';
import { PNG_SIGNATURE, hasPngSignature, readPngHeader } from './pngHeader';

/** Build a synthetic 33-byte PNG signature + IHDR chunk for unit testing. */
function makePngHeaderBytes(
  width: number,
  height: number,
  opts: { chunkLength?: number; chunkType?: string } = {},
): Uint8Array {
  const buf = new Uint8Array(33);
  buf.set(PNG_SIGNATURE, 0);
  const view = new DataView(buf.buffer);
  view.setUint32(8, opts.chunkLength ?? 13, false);
  const chunkType = opts.chunkType ?? 'IHDR';
  for (let i = 0; i < 4; i += 1) {
    buf[12 + i] = chunkType.charCodeAt(i);
  }
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  buf[24] = 8; // bit depth
  buf[25] = 6; // RGBA
  return buf;
}

test('readPngHeader parses 1080x1920 Rule Card IHDR dimensions', () => {
  const bytes = makePngHeaderBytes(1080, 1920);
  expect(hasPngSignature(bytes)).toBe(true);
  expect(readPngHeader(bytes)).toEqual({ width: 1080, height: 1920 });
});

test('readPngHeader respects non-zero byteOffset on Uint8Array slices', () => {
  const header = makePngHeaderBytes(1280, 720);
  const padded = new Uint8Array(header.length + 12);
  padded.set(header, 7);
  const view = padded.subarray(7, 7 + header.length);
  expect(readPngHeader(view)).toEqual({ width: 1280, height: 720 });
});

test('readPngHeader rejects truncated input', () => {
  const short = new Uint8Array(PNG_SIGNATURE);
  expect(hasPngSignature(short)).toBe(true);
  expect(() => readPngHeader(short)).toThrow(/truncated/i);
  expect(() => readPngHeader(new Uint8Array(0))).toThrow(/truncated/i);
});

test('readPngHeader rejects non-PNG signatures', () => {
  const jpegLike = new Uint8Array(33);
  jpegLike.set([0xff, 0xd8, 0xff, 0xe0], 0);
  expect(hasPngSignature(jpegLike)).toBe(false);
  expect(() => readPngHeader(jpegLike)).toThrow(/signature/i);
});

test('readPngHeader rejects non-IHDR first chunk and invalid IHDR length', () => {
  const wrongChunk = makePngHeaderBytes(1080, 1920, { chunkType: 'IDAT' });
  expect(() => readPngHeader(wrongChunk)).toThrow(/IHDR/);

  const badLength = makePngHeaderBytes(1080, 1920, { chunkLength: 12 });
  expect(() => readPngHeader(badLength)).toThrow(/length/i);
});

test('readPngHeader rejects zero width or height', () => {
  expect(() => readPngHeader(makePngHeaderBytes(0, 1920))).toThrow(/dimensions/i);
  expect(() => readPngHeader(makePngHeaderBytes(1080, 0))).toThrow(/dimensions/i);
});
