import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  EXPERT_AREAS,
  OFFICER_AREAS,
  PHOTO_HEIGHT,
  PHOTO_WIDTH,
  type HitRect,
  type PhotoPoint,
} from '../../magnifier/hitAreas';
import { EXPERT_FEATURES, ExpertPhotoArt } from './ExpertPhotoArt';
import { OFFICER_FEATURES, OfficerPhotoArt } from './OfficerPhotoArt';

const MAX_ASSET_BYTES = 45 * 1024;
const MAX_CENTRE_OFFSET_PX = 12;
const MIN_EDGE_MARGIN_PX = 8;

function expectFeatureInRect(name: string, point: PhotoPoint, rect: HitRect) {
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  const dist = Math.hypot(point.x - cx, point.y - cy);
  expect(dist, `${name} centre offset from rect centre`).toBeLessThanOrEqual(MAX_CENTRE_OFFSET_PX);
  expect(point.x - rect.x, `${name} left margin`).toBeGreaterThanOrEqual(MIN_EDGE_MARGIN_PX);
  expect(rect.x + rect.width - point.x, `${name} right margin`).toBeGreaterThanOrEqual(MIN_EDGE_MARGIN_PX);
  expect(point.y - rect.y, `${name} top margin`).toBeGreaterThanOrEqual(MIN_EDGE_MARGIN_PX);
  expect(rect.y + rect.height - point.y, `${name} bottom margin`).toBeGreaterThanOrEqual(MIN_EDGE_MARGIN_PX);
}

describe('ExpertPhotoArt (case-01-environment-art/4.1)', () => {
  test('every EXPERT_FEATURES centre sits within 12 px of its hitAreas rect centre and >= 8 px from edges', () => {
    expectFeatureInRect('CERT_TEXT', EXPERT_FEATURES.CERT_TEXT, EXPERT_AREAS.CERT_TEXT);
    expectFeatureInRect('SIX_FINGER', EXPERT_FEATURES.SIX_FINGER, EXPERT_AREAS.SIX_FINGER);
  });

  test('renders 480x360 role="img" with local webp, marked outlines, and zero id / data-testid / data-evidence', () => {
    const label = 'Photo of "Master Quang" in a suit, holding an international finance certificate';
    const { container } = render(<ExpertPhotoArt label={label} found={['SIX_FINGER']} />);

    const root = screen.getByRole('img', { name: label });
    expect(root.style.width).toBe(`${PHOTO_WIDTH}px`);
    expect(root.style.height).toBe(`${PHOTO_HEIGHT}px`);

    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('width')).toBe(String(PHOTO_WIDTH));
    expect(img?.getAttribute('height')).toBe(String(PHOTO_HEIGHT));
    const src = img?.getAttribute('src') ?? '';
    expect(src.length).toBeGreaterThan(0);
    expect(src).not.toMatch(/^https?:\/\//i);

    expect(container.querySelector('[data-marked="SIX_FINGER"]')).not.toBeNull();
    expect(container.querySelector('[data-marked="CERT_TEXT"]')).toBeNull();
    expect(container.querySelector('[id]')).toBeNull();
    expect(container.querySelector('[data-testid]')).toBeNull();
    expect(container.querySelector('[data-evidence]')).toBeNull();
  });

  test('local expert-quang.webp asset stays strictly below 45 KB', () => {
    const assetPath = resolve(import.meta.dirname, 'assets/expert-quang.webp');
    const size = statSync(assetPath).size;
    expect(size).toBeGreaterThan(0);
    expect(size).toBeLessThan(MAX_ASSET_BYTES);
  });
});

describe('OfficerPhotoArt (case-01-environment-art/4.1)', () => {
  test('every OFFICER_FEATURES centre sits within 12 px of its hitAreas rect centre and >= 8 px from edges', () => {
    expectFeatureInRect('INSIGNIA', OFFICER_FEATURES.INSIGNIA, OFFICER_AREAS.INSIGNIA);
    expectFeatureInRect('NAMEPLATE', OFFICER_FEATURES.NAMEPLATE, OFFICER_AREAS.NAMEPLATE);
    expectFeatureInRect('ACCOUNT', OFFICER_FEATURES.ACCOUNT, OFFICER_AREAS.ACCOUNT);
  });

  test('renders 480x360 role="img", localized officer-account-line DOM text, aria-hidden nameplate, and zero id / data-evidence', () => {
    const label = 'Photo of a man in military uniform holding an official ID card';
    const accountText = 'Receiving account: NGUYEN VAN D***';
    const { container } = render(
      <OfficerPhotoArt label={label} accountText={accountText} marked={['INSIGNIA', 'ACCOUNT']} />,
    );

    const root = screen.getByRole('img', { name: label });
    expect(root.style.width).toBe(`${PHOTO_WIDTH}px`);
    expect(root.style.height).toBe(`${PHOTO_HEIGHT}px`);

    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    const src = img?.getAttribute('src') ?? '';
    expect(src.length).toBeGreaterThan(0);
    expect(src).not.toMatch(/^https?:\/\//i);

    const accountLine = screen.getByTestId('officer-account-line');
    expect(accountLine.textContent).toBe(accountText);
    expect(accountLine.getAttribute('aria-hidden')).toBeNull();
    expect(accountLine.getAttribute('id')).toBeNull();
    expect(accountLine.style.fontSize).toBe('16px');

    const namePlate = container.querySelector('[aria-hidden="true"]:not(img):not([data-marked])');
    expect(namePlate).not.toBeNull();
    expect(namePlate?.textContent).toBe('HÙNỮ TRƯỞÑG');

    expect(container.querySelector('[data-marked="INSIGNIA"]')).not.toBeNull();
    expect(container.querySelector('[data-marked="ACCOUNT"]')).not.toBeNull();
    expect(container.querySelector('[data-marked="NAMEPLATE"]')).toBeNull();
    expect(container.querySelector('[id]')).toBeNull();
    expect(container.querySelector('[data-evidence]')).toBeNull();
  });

  test('local officer-hung.webp asset stays strictly below 45 KB', () => {
    const assetPath = resolve(import.meta.dirname, 'assets/officer-hung.webp');
    const size = statSync(assetPath).size;
    expect(size).toBeGreaterThan(0);
    expect(size).toBeLessThan(MAX_ASSET_BYTES);
  });
});
