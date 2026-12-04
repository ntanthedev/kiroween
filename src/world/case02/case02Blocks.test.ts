import { describe, expect, test } from 'vitest';
import {
  CABINET_BOX,
  DESK,
  DESK_ANCHOR,
  OBJ_ANCHORS,
  PLAYER_RADIUS,
  ROOM_BOUNDS,
  ROOM_HEIGHT,
  SHELF_PARTS,
  WINDOW,
} from '../room/layout';
import type { Block } from '../room/roomBlocks';
import { FRAMING_EASE_MS, framingPose } from '../flashback/seatFraming';
import {
  CASE02_ATTENTION_EASE_REDUCED_S,
  CASE02_ATTENTION_EASE_S,
  CASE02_FB_PHONE_AT,
  CASE02_FLASHBACK_BLOCKS,
  CASE02_LIGHT_FADE_S,
  CASE02_LIGHT_POSITIONS,
  CASE02_MAX_POINT_LIGHTS,
  CASE02_MAX_SPOT_LIGHTS,
  CASE02_PRESENT_BLOCKS,
  CASE02_RAIN,
  CASE02_RECEIPTS_BLOCKS,
  case02CameraPoseAt,
  case02FlashbackLighting,
  case02PresentLevelStep,
  case02PresentLighting,
  case02RainSeed,
  case02SeatFramingFor,
  case02SeatPoseFor,
  isCase02AttentionAlertActive,
  lerpHexColor,
  stepAttentionEase,
  stepCase02CameraEase,
} from './case02Blocks';

const EPS = 1e-9;

const extent = (b: Block) => ({
  minX: b.position[0] - b.size[0] / 2,
  maxX: b.position[0] + b.size[0] / 2,
  minY: b.position[1] - b.size[1] / 2,
  maxY: b.position[1] + b.size[1] / 2,
  minZ: b.position[2] - b.size[2] / 2,
  maxZ: b.position[2] + b.size[2] / 2,
});

const byId = (blocks: readonly Block[], id: string): Block => {
  const found = blocks.find((b) => b.id === id);
  if (!found) throw new Error(`Missing block ${id}`);
  return found;
};

describe('case02Blocks prop layout', () => {
  test('all block IDs are unique and sizes are strictly positive', () => {
    const all = [
      ...CASE02_PRESENT_BLOCKS,
      ...CASE02_RECEIPTS_BLOCKS,
      ...CASE02_FLASHBACK_BLOCKS,
    ];
    const ids = all.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const block of all) {
      for (const dim of block.size) {
        expect(dim, block.id).toBeGreaterThan(0);
      }
    }
  });

  test('every block sits inside the Room bounds and height', () => {
    const all = [
      ...CASE02_PRESENT_BLOCKS,
      ...CASE02_RECEIPTS_BLOCKS,
      ...CASE02_FLASHBACK_BLOCKS,
    ];
    for (const block of all) {
      const e = extent(block);
      expect(e.minX, block.id).toBeGreaterThanOrEqual(ROOM_BOUNDS.minX - EPS);
      expect(e.maxX, block.id).toBeLessThanOrEqual(ROOM_BOUNDS.maxX + EPS);
      expect(e.minZ, block.id).toBeGreaterThanOrEqual(ROOM_BOUNDS.minZ - EPS);
      expect(e.maxZ, block.id).toBeLessThanOrEqual(ROOM_BOUNDS.maxZ + EPS);
      expect(e.minY, block.id).toBeGreaterThanOrEqual(-EPS);
      expect(e.maxY, block.id).toBeLessThanOrEqual(ROOM_HEIGHT + EPS);
    }
  });

  test('OBJ_01 spiral notebook and pen rest on DESK inside notebookZone', () => {
    for (const id of [
      'c2-present-notebook-cover',
      'c2-present-notebook-pages',
      'c2-present-notebook-spiral',
      'c2-present-notebook-pen',
    ]) {
      const block = byId(CASE02_PRESENT_BLOCKS, id);
      const e = extent(block);
      expect(e.minY, id).toBeGreaterThanOrEqual(DESK.box.maxY - EPS);
      expect(block.position[0], id).toBeGreaterThan(DESK.notebookZone.minX);
      expect(block.position[0], id).toBeLessThan(DESK.notebookZone.maxX);
      expect(block.position[2], id).toBeGreaterThan(DESK.notebookZone.minZ);
      expect(block.position[2], id).toBeLessThan(DESK.notebookZone.maxZ);
    }
    const cover = byId(CASE02_PRESENT_BLOCKS, 'c2-present-notebook-cover');
    expect(Math.hypot(cover.position[0] - OBJ_ANCHORS.OBJ_01.x, cover.position[2] - OBJ_ANCHORS.OBJ_01.z)).toBeLessThan(0.05);
  });

  test('OBJ_02 $48,500 invoices and statements sit under the Desk at OBJ_02', () => {
    expect(CASE02_RECEIPTS_BLOCKS.length).toBeGreaterThanOrEqual(4);
    for (const block of CASE02_RECEIPTS_BLOCKS) {
      const e = extent(block);
      expect(e.minY, block.id).toBeGreaterThanOrEqual(0);
      expect(e.maxY, block.id).toBeLessThan(DESK.box.maxY - 0.1);
      expect(block.position[0], block.id).toBeGreaterThan(DESK.box.minX);
      expect(block.position[0], block.id).toBeLessThan(DESK.box.maxX);
      expect(block.position[2], block.id).toBeGreaterThan(DESK.box.minZ);
      expect(block.position[2], block.id).toBeLessThan(DESK.box.maxZ);
    }
  });

  test('OBJ_03 decorative books and session folder sit on CABINET_BOX', () => {
    for (const id of [
      'c2-cabinet-book-bottom',
      'c2-cabinet-book-middle',
      'c2-cabinet-book-top',
      'c2-cabinet-session-folder',
    ]) {
      const block = byId(CASE02_PRESENT_BLOCKS, id);
      const e = extent(block);
      expect(e.minY, id).toBeGreaterThanOrEqual(CABINET_BOX.maxY - EPS);
      expect(block.position[0], id).toBeGreaterThan(CABINET_BOX.minX);
      expect(block.position[0], id).toBeLessThan(CABINET_BOX.maxX);
      expect(block.position[2], id).toBeGreaterThan(CABINET_BOX.minZ);
      expect(block.position[2], id).toBeLessThan(CABINET_BOX.maxZ);
    }
  });

  test('OBJ_04 computer monitor and glowing alert pop-up sit in laptopZone', () => {
    const base = byId(CASE02_PRESENT_BLOCKS, 'c2-present-monitor-base');
    const baseExtent = extent(base);
    expect(baseExtent.minY).toBeCloseTo(DESK.box.maxY, 9);
    expect(baseExtent.minX).toBeGreaterThan(DESK.laptopZone.minX);
    expect(baseExtent.maxX).toBeLessThan(DESK.laptopZone.maxX);
    expect(Math.hypot(base.position[0] - OBJ_ANCHORS.OBJ_04.x, base.position[2] - OBJ_ANCHORS.OBJ_04.z)).toBeLessThan(0.05);

    const popup = byId(CASE02_PRESENT_BLOCKS, 'c2-present-monitor-popup');
    expect(popup.emissive).toBeDefined();
    expect(popup.emissiveIntensity).toBeGreaterThan(0.5);
  });

  test('OBJ_05 unlocked phone sits face-up on SHELF top board in Present and beside hand in Flashback', () => {
    const shelfTop = SHELF_PARTS[0]!.box;
    const body = byId(CASE02_PRESENT_BLOCKS, 'c2-phone-body');
    const screen = byId(CASE02_PRESENT_BLOCKS, 'c2-phone-screen');
    expect(extent(body).minY).toBeGreaterThanOrEqual(shelfTop.maxY - EPS);
    expect(extent(screen).minY).toBeGreaterThan(extent(body).minY);
    expect(screen.emissive).toBeDefined();
    expect(body.position[0]).toBeGreaterThan(shelfTop.minX);
    expect(body.position[0]).toBeLessThan(shelfTop.maxX);
    expect(Math.hypot(body.position[0] - OBJ_ANCHORS.OBJ_05.x, body.position[2] - OBJ_ANCHORS.OBJ_05.z)).toBeLessThan(0.05);

    const fbPhone = byId(CASE02_FLASHBACK_BLOCKS, 'c2-fb-phone-body');
    expect(fbPhone.position[0]).toBeCloseTo(CASE02_FB_PHONE_AT.x, 6);
    expect(fbPhone.position[2]).toBeCloseTo(CASE02_FB_PHONE_AT.z, 6);
  });

  test('OBJ_06 pinboard is mounted on the west wall at WALL_PHOTO', () => {
    const cork = byId(CASE02_PRESENT_BLOCKS, 'c2-pinboard-cork');
    expect(cork.position[0]).toBeLessThan(ROOM_BOUNDS.minX + 0.1);
    expect(cork.position[1]).toBeCloseTo(OBJ_ANCHORS.OBJ_06.y, 6);
    expect(cork.position[2]).toBeCloseTo(OBJ_ANCHORS.OBJ_06.z, 6);
  });

  test('upright chairs stay clear of Desk and below Seat_View eyes', () => {
    const presentSeat = extent(byId(CASE02_PRESENT_BLOCKS, 'c2-present-chair-seat'));
    expect(presentSeat.minZ).toBeGreaterThan(DESK.box.maxZ);
    // Clear of x = -1.1 walk line
    expect(presentSeat.minX).toBeGreaterThan(-1.05);

    for (const block of CASE02_FLASHBACK_BLOCKS.filter((b) => b.id.startsWith('c2-fb-chair-'))) {
      expect(extent(block).maxY, block.id).toBeLessThan(1.0);
    }
  });

  test('evening rain seeds fall strictly within the north window rain slot', () => {
    expect(CASE02_RAIN.area.minX).toBeGreaterThan(WINDOW.x - WINDOW.width / 2);
    expect(CASE02_RAIN.area.maxX).toBeLessThan(WINDOW.x + WINDOW.width / 2);
    for (let i = 0; i < CASE02_RAIN.streaks; i += 1) {
      const seed = case02RainSeed(i);
      expect(seed.x).toBeGreaterThanOrEqual(CASE02_RAIN.area.minX);
      expect(seed.x).toBeLessThanOrEqual(CASE02_RAIN.area.maxX);
      expect(seed.phase).toBeGreaterThanOrEqual(0);
      expect(seed.phase).toBeLessThan(1);
    }
  });
});

describe('case02Blocks light budget and lighting math', () => {
  test('light budget stays within <= 4 PointLights and 0 SpotLights', () => {
    expect(CASE02_MAX_POINT_LIGHTS).toBeLessThanOrEqual(4);
    expect(CASE02_MAX_SPOT_LIGHTS).toBe(0);
    expect(Object.keys(CASE02_LIGHT_POSITIONS).length).toBeLessThanOrEqual(4);
  });

  test('Present lighting fades cleanly on dark under reduceEffects and holds on pause', () => {
    expect(case02PresentLevelStep(1, false, 0.016, false, false)).toBe(0);
    expect(case02PresentLevelStep(0.5, false, 0.2, true, true)).toBe(0.5);

    let level = 1;
    let elapsed = 0;
    while (level > 0) {
      level = case02PresentLevelStep(level, false, 0.05, true, false);
      elapsed += 0.05;
    }
    expect(elapsed).toBeCloseTo(CASE02_LIGHT_FADE_S, 1);
    expect(case02PresentLevelStep(0.2, true, 0.016, true, false)).toBe(1);
  });

  test('Present lighting stops pulsing when reduceEffects is enabled', () => {
    const a = case02PresentLighting(0.2, 1, true);
    const b = case02PresentLighting(0.7, 1, true);
    expect(a).toEqual(b);
    expect(case02PresentLighting(1.0, 0, false).studyLampIntensity).toBe(0);
    expect(case02PresentLighting(1.0, 0, false).monitorLightIntensity).toBe(0);
  });
});

describe('case02Blocks Seat_View and attention-ease math', () => {
  test('isCase02AttentionAlertActive is true only in ACT3 with attentionActive=true', () => {
    expect(isCase02AttentionAlertActive('ACT3', true)).toBe(true);
    expect(isCase02AttentionAlertActive('ACT3', false)).toBe(false);
    expect(isCase02AttentionAlertActive('ACT4', true)).toBe(false);
    expect(isCase02AttentionAlertActive('ACT1', true)).toBe(false);
  });

  test('stepAttentionEase transitions smoothly from alert (1) to calm (0), freezes when paused, and respects reduceEffects', () => {
    expect(stepAttentionEase(0.6, false, 0.4, false, true)).toBe(0.6);

    let mix = 1;
    let totalS = 0;
    while (mix > 0) {
      mix = stepAttentionEase(mix, false, 0.05, false, false);
      totalS += 0.05;
    }
    expect(mix).toBe(0);
    expect(totalS).toBeGreaterThanOrEqual(CASE02_ATTENTION_EASE_S - 0.05);

    let reducedMix = 1;
    let reducedS = 0;
    while (reducedMix > 0) {
      reducedMix = stepAttentionEase(reducedMix, false, 0.05, true, false);
      reducedS += 0.05;
    }
    expect(reducedMix).toBe(0);
    expect(reducedS).toBeGreaterThanOrEqual(CASE02_ATTENTION_EASE_REDUCED_S - 0.05);
  });

  test('case02FlashbackLighting shifts from amber-red alert glow to calm cool-blue without pulsing under reduceEffects', () => {
    const alert = case02FlashbackLighting(1, 0.3, true);
    const calm = case02FlashbackLighting(0, 0.3, true);

    expect(alert.monitorLightColor).toBe('#ff5a2a');
    expect(calm.monitorLightColor).toBe('#5da8ff');
    expect(alert.monitorEmissiveColor).toBe('#ff5424');
    expect(calm.monitorEmissiveColor).toBe('#4a98e8');
    expect(alert.monitorLightIntensity).toBeGreaterThan(calm.monitorLightIntensity);

    // Steady under reduceEffects even while alert is active
    expect(case02FlashbackLighting(1, 0.25, true)).toEqual(
      case02FlashbackLighting(1, 0.75, true),
    );
    expect(lerpHexColor('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  test('Seat_View reuses seatFraming and DESK_ANCHOR math and eases cleanly', () => {
    expect(case02SeatFramingFor('ACT3', 'BEAT_1', null)).toBe('beat1');
    expect(case02SeatFramingFor('ACT3', 'BEAT_2', null)).toBe('beat2');
    expect(case02SeatFramingFor('ACT3', 'DECISION', null)).toBe('beat3');
    expect(case02SeatFramingFor('ACT3', 'OUTCOME', 'CALL_EMILY')).toBe('beat4');
    expect(case02SeatFramingFor('ACT3', 'OUTCOME', 'BOOKMARKED_SUPPORT')).toBe('beat1');
    expect(case02SeatFramingFor('ACT4', null, 'CALL_EMILY')).toBe('consequence');

    const pose = case02SeatPoseFor('ACT3', 'BEAT_1', null);
    expect(pose).toEqual(framingPose('beat1'));
    expect(pose.x).toBeGreaterThanOrEqual(ROOM_BOUNDS.minX + PLAYER_RADIUS);
    expect(pose.x).toBeLessThanOrEqual(ROOM_BOUNDS.maxX - PLAYER_RADIUS);
    expect(pose.z).toBeGreaterThan(DESK.box.maxZ);
    expect(pose.y).toBeCloseTo(DESK_ANCHOR.y + 0.46, 6);

    const start = framingPose('beat1');
    let ease = stepCase02CameraEase(null, 'beat1', start, 0);
    expect(case02CameraPoseAt(ease)).toEqual(start);

    ease = stepCase02CameraEase(ease, 'beat3', start, 0);
    expect(ease.elapsedMs).toBe(0);
    expect(case02CameraPoseAt(ease)).toEqual(start);

    ease = stepCase02CameraEase(ease, 'beat3', start, FRAMING_EASE_MS / 2);
    const mid = case02CameraPoseAt(ease);
    const end = framingPose('beat3');
    expect(mid.z).toBeLessThan(start.z);
    expect(mid.z).toBeGreaterThan(end.z);

    // Pause (deltaMs = 0) holds the midpoint pose
    const pausedEase = stepCase02CameraEase(ease, 'beat3', mid, 0);
    expect(case02CameraPoseAt(pausedEase)).toEqual(mid);

    ease = stepCase02CameraEase(ease, 'beat3', mid, FRAMING_EASE_MS);
    expect(case02CameraPoseAt(ease)).toEqual(end);
  });
});
