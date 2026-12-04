// Unit tests for pure Case #02 Craftsman 3-Zone shell & furnishing block descriptors.

import { describe, expect, test } from 'vitest';
import { CASE02_ROOM_BOUNDS, CASE02_ROOM_HEIGHT, CASE02_WALL_THICKNESS } from './case02Layout';
import {
  CASE02_PRESENT_PLACEHOLDER_BLOCKS,
  CASE02_SHELL_BLOCKS,
  type Case02StudyBlock,
} from './case02StudyBlocks';

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

describe('case02StudyBlocks architectural & placeholder block descriptors', () => {
  test('every shell and placeholder block has unique id, positive finite dimensions, and valid hex colors', () => {
    const all: readonly Case02StudyBlock[] = [
      ...CASE02_SHELL_BLOCKS,
      ...CASE02_PRESENT_PLACEHOLDER_BLOCKS,
    ];
    expect(CASE02_SHELL_BLOCKS.length).toBeGreaterThanOrEqual(30);
    expect(CASE02_PRESENT_PLACEHOLDER_BLOCKS.length).toBeGreaterThanOrEqual(20);

    const ids = new Set<string>();
    for (const block of all) {
      expect(block.id.length).toBeGreaterThan(0);
      expect(ids.has(block.id), `duplicate block id ${block.id}`).toBe(false);
      ids.add(block.id);

      for (const v of block.position) expect(Number.isFinite(v), `${block.id} position`).toBe(true);
      for (const s of block.size) {
        expect(Number.isFinite(s), `${block.id} size finite`).toBe(true);
        expect(s, `${block.id} size > 0`).toBeGreaterThan(0);
      }
      expect(HEX_COLOR.test(block.color), `${block.id} color ${block.color}`).toBe(true);
      if (block.emissive !== undefined) {
        expect(HEX_COLOR.test(block.emissive), `${block.id} emissive`).toBe(true);
      }
    }
  });

  test('covers all three Craftsman architectural zones plus outer shell and recessed North Bay Alcove', () => {
    const zones = new Set(CASE02_SHELL_BLOCKS.map((b) => b.zone));
    expect(zones).toEqual(new Set(['shell', 'foyer', 'study', 'parlor']));

    const maxEnvelope = CASE02_WALL_THICKNESS + 0.5;
    for (const block of [...CASE02_SHELL_BLOCKS, ...CASE02_PRESENT_PLACEHOLDER_BLOCKS]) {
      const [px, py, pz] = block.position;
      const [sx, sy, sz] = block.size;
      expect(px - sx / 2, `${block.id} minX`).toBeGreaterThanOrEqual(CASE02_ROOM_BOUNDS.minX - maxEnvelope);
      expect(px + sx / 2, `${block.id} maxX`).toBeLessThanOrEqual(CASE02_ROOM_BOUNDS.maxX + maxEnvelope);
      expect(py - sy / 2, `${block.id} minY`).toBeGreaterThanOrEqual(-maxEnvelope);
      expect(py + sy / 2, `${block.id} maxY`).toBeLessThanOrEqual(CASE02_ROOM_HEIGHT + maxEnvelope);
      expect(pz - sz / 2, `${block.id} minZ`).toBeGreaterThanOrEqual(CASE02_ROOM_BOUNDS.minZ - maxEnvelope);
      expect(pz + sz / 2, `${block.id} maxZ`).toBeLessThanOrEqual(CASE02_ROOM_BOUNDS.maxZ + maxEnvelope);
    }
  });
});
