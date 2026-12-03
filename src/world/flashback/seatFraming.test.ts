import { describe, expect, it } from 'vitest';
import { DESK_ANCHOR, PLAYER_RADIUS, ROOM_BOUNDS, ROOM_HEIGHT } from '../room/layout';
import { forwardVector } from '../../interaction/targetGeometry';
import { roomLookFor, type RoomLook } from './roomLook';
import { FRAMING_EASE_MS, SEAT_FRAMINGS, framingFor, framingPose, type FramingId } from './seatFraming';

const IDS: readonly FramingId[] = ['spawn', 'beat1', 'beat2', 'beat3', 'beat4', 'consequence'];

const lookWith = (framing: FramingId): RoomLook => ({
  variant: 'flashback',
  lights: 'warmDim',
  laptop: 'greenProfit',
  phone: 'onDeskIdle',
  rain: 'heavy',
  framing,
});

describe('seat framings', () => {
  it('eases over 800 ms', () => {
    expect(FRAMING_EASE_MS).toBe(800);
  });

  it('has exactly the six framings of RoomLook', () => {
    expect(Object.keys(SEAT_FRAMINGS).sort()).toEqual([...IDS].sort());
  });

  it('is written as offsets from the Desk anchor, which is the literal layout value', () => {
    expect(DESK_ANCHOR).toEqual({ x: -1.1, y: 0.74, z: -0.95 });
  });

  // Literal expected poses: the Desk anchor plus the chosen offsets, then the yaw
  // and pitch of the line to the look-at point.
  it.each([
    ['beat1', { x: -0.9, y: 1.2, z: -0.15, yawDeg: 163.61, pitchDeg: -15.16 }],
    ['beat3', { x: -0.8, y: 1.2, z: -0.4, yawDeg: 165.96, pitchDeg: -21.21 }],
    ['beat4', { x: -1.0, y: 1.1, z: -0.15, yawDeg: 148.39, pitchDeg: -22.75 }],
    ['consequence', { x: -1.1, y: 1.2, z: 0.15, yawDeg: 170.54, pitchDeg: -14.3 }],
  ] as const)('puts the %s framing at its pose', (id, pose) => {
    const actual = framingPose(id);
    expect(actual.x).toBeCloseTo(pose.x, 6);
    expect(actual.y).toBeCloseTo(pose.y, 6);
    expect(actual.z).toBeCloseTo(pose.z, 6);
    expect(actual.yawDeg).toBeCloseTo(pose.yawDeg, 2);
    expect(actual.pitchDeg).toBeCloseTo(pose.pitchDeg, 2);
  });

  it('seats the eye at 1.2 m, except beat4 which is lower', () => {
    for (const id of IDS) {
      const { y } = framingPose(id);
      if (id === 'beat4') expect(y).toBeLessThan(1.2);
      else expect(y).toBeCloseTo(1.2, 9);
    }
  });

  it('centers the laptop in beat1 and beat2 with the same view', () => {
    expect(framingPose('beat2')).toEqual(framingPose('beat1'));
    expect(framingPose('spawn')).toEqual(framingPose('beat1'));
  });

  it('is tighter in beat3 than in beat1, wider in consequence', () => {
    const laptop = { x: -0.65, y: 0.8, z: -0.95 };
    const dist = (id: FramingId) => {
      const p = framingPose(id);
      return Math.hypot(p.x - laptop.x, p.y - laptop.y, p.z - laptop.z);
    };
    expect(dist('beat3')).toBeLessThan(dist('beat1'));
    expect(dist('consequence')).toBeGreaterThan(dist('beat1'));
  });

  it('lowers and turns toward the phone in beat4', () => {
    expect(framingPose('beat4').y).toBeLessThan(framingPose('beat1').y);
    expect(framingPose('beat4').yawDeg).toBeLessThan(framingPose('beat1').yawDeg); // toward +X from facing -Z
    expect(framingPose('beat4').pitchDeg).toBeLessThan(framingPose('beat1').pitchDeg);
  });

  it('looks toward the Desk (-Z) and down at the Desk top in every framing', () => {
    for (const id of IDS) {
      const pose = framingPose(id);
      const f = forwardVector(pose.yawDeg, pose.pitchDeg);
      expect(f.z).toBeLessThan(0);
      expect(f.y).toBeLessThan(0);
      expect(Math.hypot(f.x, f.y, f.z)).toBeCloseTo(1, 9);
    }
  });

  it('keeps every eye inside the Room bounds, clear of the walls by the body radius', () => {
    for (const id of IDS) {
      const p = framingPose(id);
      expect(p.x).toBeGreaterThanOrEqual(ROOM_BOUNDS.minX + PLAYER_RADIUS);
      expect(p.x).toBeLessThanOrEqual(ROOM_BOUNDS.maxX - PLAYER_RADIUS);
      expect(p.z).toBeGreaterThanOrEqual(ROOM_BOUNDS.minZ + PLAYER_RADIUS);
      expect(p.z).toBeLessThanOrEqual(ROOM_BOUNDS.maxZ - PLAYER_RADIUS);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(ROOM_HEIGHT);
    }
  });

  it('keeps every look-at point inside the Room bounds', () => {
    for (const id of IDS) {
      const { target } = SEAT_FRAMINGS[id];
      const x = DESK_ANCHOR.x + target.x;
      const z = DESK_ANCHOR.z + target.z;
      expect(x).toBeGreaterThanOrEqual(ROOM_BOUNDS.minX);
      expect(x).toBeLessThanOrEqual(ROOM_BOUNDS.maxX);
      expect(z).toBeGreaterThanOrEqual(ROOM_BOUNDS.minZ);
      expect(z).toBeLessThanOrEqual(ROOM_BOUNDS.maxZ);
    }
  });

  it('sits in front of the Desk (+Z of its front edge), not over it', () => {
    for (const id of IDS) expect(framingPose(id).z).toBeGreaterThan(-0.55);
  });
});

describe('framingFor', () => {
  it.each(IDS)('returns the pose of the %s framing', (id) => {
    expect(framingFor(lookWith(id))).toEqual(framingPose(id));
  });

  it('follows roomLookFor for a Beat 4 and for the Consequence', () => {
    const base = { beat3Step: null, rewindStep: 'done' } as const;
    expect(framingFor(roomLookFor({ ...base, phase: 'ACT3', beat: 4, outcome: null }))).toEqual(framingPose('beat4'));
    expect(framingFor(roomLookFor({ ...base, phase: 'ACT4', beat: null, outcome: 'bad' }))).toEqual(
      framingPose('consequence'),
    );
  });
});
