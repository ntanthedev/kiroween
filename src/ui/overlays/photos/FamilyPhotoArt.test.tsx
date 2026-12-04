import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { FAMILY_PHOTO_HEIGHT, FAMILY_PHOTO_WIDTH, FamilyPhotoArt } from './FamilyPhotoArt';

const MAX_ASSET_BYTES = 45 * 1024;

describe('FamilyPhotoArt (case-01-environment-art/4.2)', () => {
  test('renders a local 220x175 img with no text, no id, no data-evidence, and no remote URL', () => {
    const { container } = render(<FamilyPhotoArt />);
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('width')).toBe(String(FAMILY_PHOTO_WIDTH));
    expect(img?.getAttribute('height')).toBe(String(FAMILY_PHOTO_HEIGHT));
    expect(img?.getAttribute('alt')).toBe('');
    const src = img?.getAttribute('src') ?? '';
    expect(src.length).toBeGreaterThan(0);
    expect(src).not.toMatch(/^https?:\/\//i);
    expect(container.querySelector('text')).toBeNull();
    expect(container.querySelector('[id]')).toBeNull();
    expect(container.querySelector('[data-evidence]')).toBeNull();
  });

  test('local family-lan-minh.webp asset stays strictly below 45 KB', () => {
    const assetPath = resolve(import.meta.dirname, 'assets/family-lan-minh.webp');
    const size = statSync(assetPath).size;
    expect(size).toBeGreaterThan(0);
    expect(size).toBeLessThan(MAX_ASSET_BYTES);
  });
});
