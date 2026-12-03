// The pure Pointer Lock reducer, one example per state and event (design
// "Pointer Lock state machine", R9.2–R9.12, R1.2). The property test is 2.2.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { pointerLockReducer, type PointerLockEvent, type PointerLockState } from './pointerLock';

const TOKEN = { runId: 1, phase: 'ACT1' } as const;
const REQUEST: PointerLockEvent = { type: 'REQUEST', token: TOKEN };
const GRANT: PointerLockEvent = { type: 'LOCK_CHANGE', lockedToTarget: true, acceptable: true };
const LATE_GRANT: PointerLockEvent = { type: 'LOCK_CHANGE', lockedToTarget: true, acceptable: false };
const UNLOCK: PointerLockEvent = { type: 'LOCK_CHANGE', lockedToTarget: false, acceptable: false };
const UNLOCK_ACCEPTABLE: PointerLockEvent = { type: 'LOCK_CHANGE', lockedToTarget: false, acceptable: true };
const ERROR: PointerLockEvent = { type: 'LOCK_ERROR' };
const RELEASE: PointerLockEvent = { type: 'RELEASE' };

const rows: [PointerLockState, string, PointerLockEvent, PointerLockState][] = [
  ['unlocked', 'REQUEST', REQUEST, 'pending'],
  ['pending', 'REQUEST', REQUEST, 'pending'],
  ['locked', 'REQUEST', REQUEST, 'locked'],
  ['unlocked', 'acceptable grant', GRANT, 'unlocked'],
  ['pending', 'acceptable grant', GRANT, 'locked'],
  ['locked', 'acceptable grant', GRANT, 'locked'],
  ['unlocked', 'late grant', LATE_GRANT, 'unlocked'],
  ['pending', 'late grant', LATE_GRANT, 'unlocked'],
  ['locked', 'late grant', LATE_GRANT, 'unlocked'],
  ['unlocked', 'lock left the target', UNLOCK, 'unlocked'],
  ['pending', 'lock left the target', UNLOCK, 'unlocked'],
  ['locked', 'lock left the target', UNLOCK, 'unlocked'],
  ['locked', 'lock left the target (acceptable flag set)', UNLOCK_ACCEPTABLE, 'unlocked'],
  ['unlocked', 'LOCK_ERROR', ERROR, 'unlocked'],
  ['pending', 'LOCK_ERROR', ERROR, 'unlocked'],
  ['locked', 'LOCK_ERROR', ERROR, 'unlocked'],
  ['unlocked', 'RELEASE', RELEASE, 'unlocked'],
  ['pending', 'RELEASE', RELEASE, 'unlocked'],
  ['locked', 'RELEASE', RELEASE, 'unlocked'],
];

describe('pointerLockReducer', () => {
  test.each(rows)('%s + %s -> %s', (from, _name, event, to) => {
    expect(pointerLockReducer(from, event)).toBe(to);
  });

  test('a double click before the first lock change stays one pending request', () => {
    const afterFirst = pointerLockReducer('unlocked', REQUEST);
    expect(pointerLockReducer(afterFirst, REQUEST)).toBe('pending');
  });

  test('Esc after a lock, then a new click and grant, locks again', () => {
    let state: PointerLockState = 'unlocked';
    for (const event of [REQUEST, GRANT, UNLOCK, REQUEST, GRANT]) {
      state = pointerLockReducer(state, event);
    }
    expect(state).toBe('locked');
  });
});

describe('no native Pointer Lock access (DD-12)', () => {
  test.each(['pointerLock.ts', 'channel.ts'])('%s names no native API', (file) => {
    const source = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
    expect(source).not.toMatch(/document|requestPointerLock|exitPointerLock/);
  });
});
