import { describe, expect, it } from 'vitest';
import { advanceBeat, confirmTestDeposit } from '../../engine';
import type { SequenceKind } from '../../interaction/presentationContract';
import { createHarness } from '../../presentation/__fixtures__/harness';
import { SEQUENCES } from '../../presentation/sequences';
import { DESK } from '../room/layout';
import { PHONE_AT, flashbackBlocksFor } from './flashbackBlocks';
import {
  PHONE_VIBRATION_STARTS,
  PHONE_VIBRATION_WINDOW_MS,
  ZERO_PHONE_OFFSET,
  phoneOffsetAt,
  phoneVibrationStartsFor,
} from './phoneVibrationMath';

const stepAt = (kind: SequenceKind, id: string): number => {
  const found = SEQUENCES[kind].steps.find((step) => step.id === id);
  if (found === undefined) throw new Error(`Missing step ${kind}.${id}`);
  return found.atMs;
};

describe('phoneVibrationStartsFor', () => {
  it('reads text-message steps g1..g4 of beat2 and officer/follow1/follow2 of beat4 from SEQUENCES, never call', () => {
    expect(phoneVibrationStartsFor('beat2')).toEqual([
      stepAt('beat2', 'g1'),
      stepAt('beat2', 'g2'),
      stepAt('beat2', 'g3'),
      stepAt('beat2', 'g4'),
    ]);
    expect(phoneVibrationStartsFor('beat4')).toEqual([
      stepAt('beat4', 'officer'),
      stepAt('beat4', 'follow1'),
      stepAt('beat4', 'follow2'),
    ]);
    expect(phoneVibrationStartsFor('beat4')).not.toContain(stepAt('beat4', 'call'));
    expect(phoneVibrationStartsFor('beat4')).not.toContain(stepAt('beat4', 'enter'));
    expect(phoneVibrationStartsFor('beat4')).not.toContain(stepAt('beat4', 'settled'));

    for (const kind of [null, 'rewind', 'beat1Result', 'beat3', 'consequence'] as const) {
      expect(phoneVibrationStartsFor(kind), String(kind)).toEqual([]);
    }
  });

  it('has non-overlapping windows inside beat2 and beat4', () => {
    for (const kind of ['beat2', 'beat4'] as const) {
      const starts = PHONE_VIBRATION_STARTS[kind];
      for (let i = 1; i < starts.length; i += 1) {
        expect(starts[i] - starts[i - 1], `${kind}[${i}]`).toBeGreaterThan(PHONE_VIBRATION_WINDOW_MS);
      }
    }
  });
});

describe('phoneOffsetAt', () => {
  it('shakes deterministically inside each beat2 text-message window and is zero outside', () => {
    const starts = phoneVibrationStartsFor('beat2');
    for (const start of starts) {
      expect(phoneOffsetAt(start - 1, 'beat2', false), `before ${start}`).toEqual(ZERO_PHONE_OFFSET);

      const atStart = phoneOffsetAt(start, 'beat2', false);
      const mid = phoneOffsetAt(start + Math.floor(PHONE_VIBRATION_WINDOW_MS / 2), 'beat2', false);
      expect(atStart.active, `at ${start}`).toBe(true);
      expect(Math.hypot(atStart.x, atStart.z), `mag at ${start}`).toBeGreaterThan(0);
      expect(atStart.y).toBe(0);
      expect(mid).toEqual(phoneOffsetAt(start + Math.floor(PHONE_VIBRATION_WINDOW_MS / 2), 'beat2', false));
      expect(mid.active, `mid ${start}`).toBe(true);
      expect(Math.hypot(mid.x, mid.z), `mag mid ${start}`).toBeGreaterThan(0);

      expect(phoneOffsetAt(start + PHONE_VIBRATION_WINDOW_MS, 'beat2', false), `end ${start}`).toEqual(
        ZERO_PHONE_OFFSET,
      );
    }
    expect(phoneOffsetAt(stepAt('beat2', 'explanation'), 'beat2', false)).toEqual(ZERO_PHONE_OFFSET);
  });

  it('shakes inside each beat4 officer text-message window and NEVER at Minh call', () => {
    const starts = phoneVibrationStartsFor('beat4');
    for (const start of starts) {
      expect(phoneOffsetAt(start - 1, 'beat4', false), `before ${start}`).toEqual(ZERO_PHONE_OFFSET);
      const active = phoneOffsetAt(start + 20, 'beat4', false);
      expect(active.active, `at ${start}+20`).toBe(true);
      expect(Math.hypot(active.x, active.z), `mag ${start}+20`).toBeGreaterThan(0);
      expect(active.y).toBe(0);
      expect(phoneOffsetAt(start + PHONE_VIBRATION_WINDOW_MS, 'beat4', false), `end ${start}`).toEqual(
        ZERO_PHONE_OFFSET,
      );
    }

    const callAt = stepAt('beat4', 'call');
    for (let ms = callAt - 50; ms <= stepAt('beat4', 'settled') + 200; ms += 17) {
      expect(phoneOffsetAt(ms, 'beat4', false), `call ms=${ms}`).toEqual(ZERO_PHONE_OFFSET);
    }
  });

  it('is strictly zero under Reduce effects across every text-message step', () => {
    for (const kind of ['beat2', 'beat4'] as const) {
      for (const start of phoneVibrationStartsFor(kind)) {
        for (let dt = 0; dt < PHONE_VIBRATION_WINDOW_MS; dt += 25) {
          expect(phoneOffsetAt(start + dt, kind, true), `${kind}@${start + dt}`).toEqual(ZERO_PHONE_OFFSET);
        }
      }
    }
  });

  it('is strictly zero for non-message sequences, null kind and non-finite times', () => {
    for (const kind of [null, 'rewind', 'beat1Result', 'beat3', 'consequence'] as const) {
      for (const ms of [0, 400, 600, 1400, 2200, 3800]) {
        expect(phoneOffsetAt(ms, kind, false), `${String(kind)}@${ms}`).toEqual(ZERO_PHONE_OFFSET);
      }
    }
    expect(phoneOffsetAt(Number.NaN, 'beat2', false)).toEqual(ZERO_PHONE_OFFSET);
    expect(phoneOffsetAt(Number.POSITIVE_INFINITY, 'beat4', false)).toEqual(ZERO_PHONE_OFFSET);
    expect(phoneOffsetAt(-100, 'beat2', false)).toEqual(ZERO_PHONE_OFFSET);
  });

  it('keeps the vibrating phone flat on the Desk and clear of the laptop', () => {
    const blocks = flashbackBlocksFor({
      variant: 'flashback',
      lights: 'coldRed',
      laptop: 'redFrozen',
      phone: 'onDeskIdle',
      rain: 'heavy',
      framing: 'beat4',
    });
    const laptop = blocks.find((b) => b.id === 'fb-laptop-base')!;
    const phone = blocks.find((b) => b.id === 'fb-phone-body')!;
    const laptopMaxZ = laptop.position[2] + laptop.size[2] / 2;
    const phoneHalfX = phone.size[0] / 2;
    const phoneHalfZ = phone.size[2] / 2;

    for (let dt = 0; dt < PHONE_VIBRATION_WINDOW_MS; dt += 5) {
      const offset = phoneOffsetAt(stepAt('beat4', 'officer') + dt, 'beat4', false);
      expect(offset.y).toBe(0);
      const minX = PHONE_AT.x + offset.x - phoneHalfX;
      const maxX = PHONE_AT.x + offset.x + phoneHalfX;
      const minZ = PHONE_AT.z + offset.z - phoneHalfZ;
      const maxZ = PHONE_AT.z + offset.z + phoneHalfZ;
      expect(minX).toBeGreaterThanOrEqual(DESK.box.minX);
      expect(maxX).toBeLessThanOrEqual(DESK.box.maxX);
      expect(minZ).toBeGreaterThan(laptopMaxZ);
      expect(maxZ).toBeLessThanOrEqual(DESK.box.maxZ);
    }
  });

  it('freezes phone vibration while presentationClock is held on pause and resumes cleanly', () => {
    const h = createHarness({ start: 'ACT2' });
    const clock = h.controller.presentationClock;
    const sample = () => phoneOffsetAt(clock.elapsedMs(), clock.current()?.kind ?? null, false);

    h.reconstruct();
    h.advance(4500);
    h.store.dispatch(confirmTestDeposit());
    h.advance(1000);
    h.store.dispatch(advanceBeat()); // Beat 2 starts
    h.advance(stepAt('beat2', 'g2') + 100);

    const mid = sample();
    expect(mid.active).toBe(true);

    h.openPause();
    h.advance(5000);
    expect(sample()).toEqual(mid);

    h.closePause();
    h.advance(PHONE_VIBRATION_WINDOW_MS); // past end of g2 window, before g3
    expect(sample()).toEqual(ZERO_PHONE_OFFSET);

    h.dispose();
  });
});
