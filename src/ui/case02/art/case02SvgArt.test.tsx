// Feature: case-02-environment-art, Property 7: Vector SVG Accessibility, Static Purity, and Multi-Mount ID Safety
//
// **Validates: Requirements 9.1, 9.2, 9.3, 9.4, 10.2, 11.1**
import { fc, test } from '@fast-check/vitest';
import { cleanup, render } from '@testing-library/react';
import { describe, expect } from 'vitest';
import {
  MargaretEmilyPortraitArt,
  OhioDigestPhotoArt,
  OhioHouseMapArt,
  RemotePrivacyDiagramArt,
  RetirementPlaqueArt,
} from './index';

const SAMPLE_VI_DIACRITICS = [
  'Ảnh toàn cảnh thị trấn Maple Grove mùa thu — Tư liệu mô phỏng',
  'Chân dung bà Margaret và con gái Emily trên hiên nhà gỗ',
  'Bảng kỷ niệm 34 năm giảng dạy tại Trường Tiểu học Maple Grove',
  'Sơ đồ màn hình che bảo trì lúc 19:22 và luồng truy cập tệp ngầm',
  'Bản vẽ mặt bằng phòng làm việc của Margaret (7,6 m × 8,4 m)',
] as const;

const labelArb = fc
  .tuple(
    fc.constantFrom(...SAMPLE_VI_DIACRITICS, 'Maple Grove Autumn Banner', 'Margaret & Emily Porch Portrait'),
    fc.string({ minLength: 1, maxLength: 24 }).map((s) => s.trim() || 'A'),
  )
  .map(([base, suffix]) => `${base} [${suffix}]`);

function assertGroupPair(groupEl: Element | null, labelA: string, labelB: string): void {
  expect(groupEl).not.toBeNull();
  const svgs = groupEl!.querySelectorAll('svg[role="img"]');
  expect(svgs).toHaveLength(2);
  expect(svgs[0]?.getAttribute('aria-label')).toBe(labelA);
  expect(svgs[1]?.getAttribute('aria-label')).toBe(labelB);

  for (const svg of svgs) {
    const vb = svg.getAttribute('viewBox') ?? '';
    const parts = vb.trim().split(/\s+/).map(Number);
    expect(parts).toHaveLength(4);
    expect(parts[2]).toBeGreaterThan(0);
    expect(parts[3]).toBeGreaterThan(0);
  }
}

describe('Case #02 Vector SVG Art — Property 7', () => {
  test.prop([labelArb], { numRuns: 100 })(
    'Property 7: simultaneous dual-mounts of all 5 SVG components preserve EN/VI labels, viewBoxes, zero remote refs, and zero duplicate IDs',
    (baseLabel) => {
      const labelA = `${baseLabel} #1`;
      const labelB = `${baseLabel} #2`;

      const { container, unmount } = render(
        <div>
          <section data-art-slot="digest">
            <OhioDigestPhotoArt label={labelA} />
            <OhioDigestPhotoArt label={labelB} />
          </section>
          <section data-art-slot="portrait">
            <MargaretEmilyPortraitArt label={labelA} variant="mantel" />
            <MargaretEmilyPortraitArt label={labelB} variant="phone" />
          </section>
          <section data-art-slot="plaque">
            <RetirementPlaqueArt
              label={labelA}
              headline="34 Năm Cống Hiến — Trường Tiểu học Maple Grove"
              schoolLine="1988 – 2022 · Giáo viên gương mẫu"
              honoreeLine="Margaret Wilson"
            />
            <RetirementPlaqueArt label={labelB} />
          </section>
          <section data-art-slot="privacy">
            <RemotePrivacyDiagramArt
              label={labelA}
              stepLabels={{
                localScreen: '19:22 · Màn hình bị che đen',
                curtainMask: 'Đọc tệp & chuyển khoản ngầm',
                backgroundTransfer: 'Đầu dây chưa xác minh (?)',
              }}
            />
            <RemotePrivacyDiagramArt label={labelB} />
          </section>
          <section data-art-slot="map">
            <OhioHouseMapArt label={labelA} highlightZone="desk" />
            <OhioHouseMapArt label={labelB} highlightZone="parlor" />
          </section>
        </div>,
      );

      try {
        for (const slot of ['digest', 'portrait', 'plaque', 'privacy', 'map']) {
          assertGroupPair(container.querySelector(`[data-art-slot="${slot}"]`), labelA, labelB);
        }

        // Zero external <image> elements or http/https references anywhere across all 10 mounted SVGs
        expect(container.querySelectorAll('image')).toHaveLength(0);
        expect(container.innerHTML).not.toMatch(/https?:\/\//i);

        // Zero internal data-testid or data-evidence attributes
        expect(container.querySelector('[data-testid]')).toBeNull();
        expect(container.querySelector('[data-evidence]')).toBeNull();

        // Zero duplicate IDs across all 10 simultaneously mounted SVGs
        const nodesWithId = container.querySelectorAll('[id]');
        const seenIds = new Set<string>();
        for (const el of nodesWithId) {
          const id = el.getAttribute('id')!;
          expect(seenIds.has(id), `duplicate id="${id}"`).toBe(false);
          seenIds.add(id);
        }
      } finally {
        unmount();
        cleanup();
      }
    },
    25_000,
  );
});
