// Minimal PNG signature and IHDR dimension reader for the Rule Card E2E specs
// (tasks 14.4, 14.5; R14.1, R22.10, R22.15). Reads bytes 0..23 directly without
// external dependencies so tests verify real downloaded PNG files.

/** Eight-byte PNG file signature (`\x89PNG\r\n\x1a\n`). */
export const PNG_SIGNATURE: readonly number[] = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const IHDR_TYPE: readonly number[] = [0x49, 0x48, 0x44, 0x52]; // "IHDR"
const IHDR_DATA_LENGTH = 13;
const MIN_HEADER_BYTES = 24;

export type PngHeader = {
  readonly width: number;
  readonly height: number;
};

/** True when `bytes` begins with the 8-byte PNG signature. */
export function hasPngSignature(bytes: Uint8Array): boolean {
  if (bytes.byteLength < PNG_SIGNATURE.length) return false;
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return false;
  }
  return true;
}

/**
 * Validate a PNG file's 8-byte signature and first `IHDR` chunk, returning its
 * big-endian pixel `width` and `height`. Throws on truncated or non-PNG input.
 */
export function readPngHeader(bytes: Uint8Array): PngHeader {
  if (bytes.byteLength < MIN_HEADER_BYTES) {
    throw new Error(`PNG header truncated: expected at least ${MIN_HEADER_BYTES} bytes, got ${bytes.byteLength}`);
  }
  if (!hasPngSignature(bytes)) {
    throw new Error('Invalid PNG signature');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ihdrLength = view.getUint32(8, false);
  if (ihdrLength !== IHDR_DATA_LENGTH) {
    throw new Error(`Invalid PNG IHDR chunk length: expected ${IHDR_DATA_LENGTH}, got ${ihdrLength}`);
  }

  for (let i = 0; i < IHDR_TYPE.length; i += 1) {
    if (bytes[12 + i] !== IHDR_TYPE[i]) {
      const actual = String.fromCharCode(bytes[12]!, bytes[13]!, bytes[14]!, bytes[15]!);
      throw new Error(`Expected first PNG chunk to be IHDR, got "${actual}"`);
    }
  }

  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (width === 0 || height === 0) {
    throw new Error(`Invalid PNG dimensions: ${width}x${height}`);
  }

  return { width, height };
}
