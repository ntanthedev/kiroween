import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { FamilyPhotoArt } from './FamilyPhotoArt';

const MAX_ASSET_BYTES = 150 * 1024;
const MIN_WIDTH = 550;
const MIN_HEIGHT = 438;

/** Parse pixel dimensions from a WebP RIFF container (VP8X, VP8, or VP8L). */
function readWebpDimensions(filePath: string): { width: number; height: number } {
  const buf = readFileSync(filePath);
  expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
  expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
  const chunk = buf.subarray(12, 16).toString('ascii');
  if (chunk === 'VP8X') {
    const width = 1 + (buf[24]! | (buf[25]! << 8) | (buf[26]! << 16));
    const height = 1 + (buf[27]! | (buf[28]! << 8) | (buf[29]! << 16));
    return { width, height };
  }
  if (chunk === 'VP8 ') {
    const width = (buf[26]! | (buf[27]! << 8)) & 0x3fff;
    const height = (buf[28]! | (buf[29]! << 8)) & 0x3fff;
    return { width, height };
  }
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { width, height };
  }
  throw new Error(`Unsupported WebP chunk: ${chunk}`);
}

describe('FamilyPhotoArt (case-01-environment-art/4.2)', () => {
  test('renders a responsive local img with empty alt, inline aspect-ratio styles, and no id/testid/evidence/text', () => {
    const { container } = render(<FamilyPhotoArt />);
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('alt')).toBe('');
    expect(img?.getAttribute('width')).toBeNull();
    expect(img?.getAttribute('height')).toBeNull();
    expect(img?.style.display).toBe('block');
    expect(img?.style.width).toBe('100%');
    expect(img?.style.height).toBe('auto');
    expect(img?.style.aspectRatio).toBe('220 / 175');

    const src = img?.getAttribute('src') ?? '';
    expect(src.length).toBeGreaterThan(0);
    expect(src).not.toMatch(/^https?:\/\//i);
    expect(container.querySelector('text')).toBeNull();
    expect(container.querySelector('[id]')).toBeNull();
    expect(container.querySelector('[data-testid]')).toBeNull();
    expect(container.querySelector('[data-evidence]')).toBeNull();
  });

  test('local family-lan-minh.webp meets DD-4 resolution (>= 550x438) and <= 150 kB cap', () => {
    const assetPath = resolve(import.meta.dirname, 'assets/family-lan-minh.webp');
    const size = statSync(assetPath).size;
    const dims = readWebpDimensions(assetPath);
    expect(dims.width).toBeGreaterThanOrEqual(MIN_WIDTH);
    expect(dims.height).toBeGreaterThanOrEqual(MIN_HEIGHT);
    expect(size).toBeGreaterThan(0);
    expect(size).toBeLessThanOrEqual(MAX_ASSET_BYTES);
  });
});
