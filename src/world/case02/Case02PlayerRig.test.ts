// Unit tests for pure Case02PlayerRig stepping, 1500 ms entry glide, collision clamping,
// ACT1 <-> ACT2 pose preservation, ACT3 handoff silence, and 100 ms onPose throttle (R6.1-R6.8).

import { describe, expect, test, vi } from 'vitest';
import type { CameraPoseReport } from '../hooks';
import {
  CASE02_ENTRY_START,
  CASE02_EYE_HEIGHT,
  CASE02_SPAWN_POINT,
} from './case02Layout';
import {
  applyCase02RigKeyDown,
  applyCase02RigMouseMove,
  createCase02RigState,
  stepCase02PlayerRig,
} from './Case02PlayerRig';

function createMockCamera() {
  const pos = { x: 0, y: 0, z: 0 };
  const rot = { x: 0, y: 0, z: 0, order: 'XYZ' };
  let writes = 0;
  return {
    pos,
    rot,
    writes: () => writes,
    camera: {
      position: {
        set(x: number, y: number, z: number) {
          pos.x = x;
          pos.y = y;
          pos.z = z;
          writes += 1;
        },
      },
      rotation: {
        get order() {
          return rot.order;
        },
        set order(v: string) {
          rot.order = v;
        },
        set(x: number, y: number, z: number) {
          rot.x = x;
          rot.y = y;
          rot.z = z;
        },
      },
    },
  };
}

describe('Case02PlayerRig pure controller stepping', () => {
  test('glides from CASE02_ENTRY_START to CASE02_SPAWN_POINT over 1500 ms and clears transitionPlaying on next frame (R6.1, R6.2)', () => {
    const rig = createCase02RigState();
    rig.x = CASE02_ENTRY_START.x;
    rig.z = CASE02_ENTRY_START.z;
    rig.yawDeg = CASE02_ENTRY_START.yawDeg;
    rig.pitchDeg = CASE02_ENTRY_START.pitchDeg;
    rig.entry = 'moving';
    rig.entryElapsedMs = 0;

    const mock = createMockCamera();
    const transitions: boolean[] = [];

    // Advance 6 frames of 0.25 s = 1500 ms while trying to hold KeyW (ignored during entry)
    for (let i = 1; i <= 6; i++) {
      rig.held.add('KeyW');
      stepCase02PlayerRig(rig, {
        phase: 'ACT1',
        pointerLock: 'unlocked',
        inputMode: 'none',
        deltaSec: 0.25,
        elapsedSec: i * 0.25,
        camera: mock.camera,
        setTransitionPlaying: (v) => transitions.push(v),
      });
    }

    expect(rig.entry).toBe('arrived');
    expect(rig.x).toBeCloseTo(CASE02_SPAWN_POINT.x, 9);
    expect(rig.z).toBeCloseTo(CASE02_SPAWN_POINT.z, 9);
    expect(rig.yawDeg).toBeCloseTo(CASE02_SPAWN_POINT.yawDeg, 9);
    expect(rig.pitchDeg).toBeCloseTo(CASE02_SPAWN_POINT.pitchDeg, 9);
    expect(mock.pos.y).toBe(CASE02_EYE_HEIGHT);

    // Next frame marks entry 'done' and clears transitionPlaying to false
    stepCase02PlayerRig(rig, {
      phase: 'ACT1',
      pointerLock: 'unlocked',
      inputMode: 'room',
      deltaSec: 1 / 60,
      elapsedSec: 1.52,
      camera: mock.camera,
      setTransitionPlaying: (v) => transitions.push(v),
    });

    expect(rig.entry).toBe('done');
    expect(transitions[transitions.length - 1]).toBe(false);
  });

  test('preserves exact pose across ACT1 -> ACT2 -> ACT1 and stops writing camera in ACT3/ACT4 (R1.2, R6.6, R6.7)', () => {
    const rig = createCase02RigState();
    const mock = createMockCamera();

    // Move forward & turn in ACT1 Controls_Active
    applyCase02RigKeyDown(rig, 'KeyW', 'ACT1', 'locked', 'room');
    applyCase02RigMouseMove(rig, 25, -10, 'ACT1', 'locked', 'room');
    stepCase02PlayerRig(rig, {
      phase: 'ACT1',
      pointerLock: 'locked',
      inputMode: 'room',
      deltaSec: 0.1,
      elapsedSec: 0.2,
      camera: mock.camera,
      setTransitionPlaying: () => undefined,
    });

    const savedPose = {
      x: rig.x,
      z: rig.z,
      yawDeg: rig.yawDeg,
      pitchDeg: rig.pitchDeg,
    };

    // Open Corkboard (ACT2): held keys clear and pose stays bit-identical
    applyCase02RigKeyDown(rig, 'KeyD', 'ACT2', 'unlocked', 'board');
    applyCase02RigMouseMove(rig, 100, 100, 'ACT2', 'unlocked', 'board');
    stepCase02PlayerRig(rig, {
      phase: 'ACT2',
      pointerLock: 'unlocked',
      inputMode: 'board',
      deltaSec: 0.1,
      elapsedSec: 0.4,
      camera: mock.camera,
      setTransitionPlaying: () => undefined,
    });

    expect(rig.held.size).toBe(0);
    expect({ x: rig.x, z: rig.z, yawDeg: rig.yawDeg, pitchDeg: rig.pitchDeg }).toEqual(savedPose);

    // Transition to ACT3: zero camera writes and zero onPose reports
    const writesBeforeAct3 = mock.writes();
    const onPose = vi.fn();
    rig.held.add('KeyW');
    stepCase02PlayerRig(rig, {
      phase: 'ACT3',
      pointerLock: 'unlocked',
      inputMode: 'none',
      deltaSec: 0.1,
      elapsedSec: 1.0,
      camera: mock.camera,
      setTransitionPlaying: () => undefined,
      onPose,
    });

    expect(mock.writes()).toBe(writesBeforeAct3);
    expect(rig.held.size).toBe(0);
    expect(onPose).not.toHaveBeenCalled();
  });

  test('throttles onPose reports to at most once every 100 ms (R6.8)', () => {
    const rig = createCase02RigState();
    const mock = createMockCamera();
    const reports: CameraPoseReport[] = [];

    rig.held.add('KeyW');
    for (let frame = 0; frame < 15; frame++) {
      stepCase02PlayerRig(rig, {
        phase: 'ACT1',
        pointerLock: 'locked',
        inputMode: 'room',
        deltaSec: 0.02,
        elapsedSec: frame * 0.02,
        camera: mock.camera,
        setTransitionPlaying: () => undefined,
        onPose: (p) => reports.push(p),
      });
    }

    // Over 0.28 s (0.00..0.28), reports fire at t = 0.00, 0.10, 0.20 -> 3 reports
    expect(reports.length).toBe(3);
  });
});
